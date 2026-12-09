"""Retrieval-Augmented Generation over the curated knowledge base.

Pipeline (offline, at first start-up):
    knowledge_base/*.md -> one chunk per checklist bullet (+ domain/category metadata)
    -> all-MiniLM-L6-v2 sentence embeddings (ONNX, no PyTorch)
    -> ChromaDB persistent collection, managed through LlamaIndex.

Online:
    retrieve(query) returns the most relevant checklist items; coverage_gaps()
    keeps only items that the user's own text does not already cover.

Retrieved items are *suggestions*. They are passed to agents as context and can
only ever become Missing decisions or questions - never confirmed requirements.
"""
from __future__ import annotations

import hashlib
import logging
import math
import os
import re
import tempfile
import threading
import time
from dataclasses import dataclass
from pathlib import Path

import chromadb
from chromadb.utils.embedding_functions import ONNXMiniLM_L6_V2
from llama_index.core import StorageContext, VectorStoreIndex
from llama_index.core.embeddings import BaseEmbedding
from llama_index.core.schema import TextNode
from llama_index.vector_stores.chroma import ChromaVectorStore
from pydantic import PrivateAttr

from ..config import settings
from ..models import KBReference

log = logging.getLogger("briefly.rag")

# Serverless hosts (Vercel, AWS Lambda) give a read-only code folder and home directory; only the temp folder is
# writable, and nothing written there survives the instance. There the index lives in memory and the embedding
# model is cached in the temp folder. Everywhere else (local, Docker, Render) the index persists on disk as before.
SERVERLESS = bool(os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"))


def _writable(path: Path) -> bool:
    try:
        path.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=path):
            pass
        return True
    except OSError:
        return False


def _model_cache_dir() -> Path:
    default = Path(ONNXMiniLM_L6_V2.DOWNLOAD_PATH)
    configured = os.getenv("BRIEFLY_MODEL_CACHE")
    if configured:
        return Path(configured)
    if SERVERLESS or not _writable(default.parent):
        return Path(tempfile.gettempdir()) / "briefly" / "onnx_models" / ONNXMiniLM_L6_V2.MODEL_NAME
    return default


class MiniLMEmbedding(BaseEmbedding):
    """LlamaIndex embedding adapter for the Sentence-Transformers all-MiniLM-L6-v2 model (ONNX build)."""

    _ef: ONNXMiniLM_L6_V2 = PrivateAttr()

    def __init__(self) -> None:
        super().__init__(model_name="all-MiniLM-L6-v2", embed_batch_size=64)
        ONNXMiniLM_L6_V2.DOWNLOAD_PATH = _model_cache_dir()
        self._ef = ONNXMiniLM_L6_V2()

    def _embed(self, texts: list[str]) -> list[list[float]]:
        return [list(map(float, v)) for v in self._ef(texts)]

    def _get_query_embedding(self, query: str) -> list[float]:
        return self._embed([query])[0]

    async def _aget_query_embedding(self, query: str) -> list[float]:
        return self._get_query_embedding(query)

    def _get_text_embedding(self, text: str) -> list[float]:
        return self._embed([text])[0]

    def _get_text_embeddings(self, texts: list[str]) -> list[list[float]]:
        return self._embed(texts)


@dataclass
class KBChunk:
    id: str
    domain: str
    title: str
    category: str
    text: str


def load_chunks(directory: Path) -> list[KBChunk]:
    chunks: list[KBChunk] = []
    for path in sorted(directory.glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        meta = dict(re.findall(r"^(\w+):\s*(.+)$", raw.split("---")[1], re.M)) if raw.startswith("---") else {}
        domain, title = meta.get("domain", path.stem), meta.get("title", path.stem)
        category = "general"
        n = 0
        for line in raw.splitlines():
            if line.startswith("## "):
                category = line[3:].strip()
            elif line.startswith("- "):
                n += 1
                chunks.append(KBChunk(f"{domain}-{n:02d}", domain, title, category, line[2:].strip()))
    return chunks


def _cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return dot / (na * nb) if na and nb else 0.0


class KnowledgeBase:
    def __init__(self, directory: Path | None = None, persist_dir: Path | None = None) -> None:
        self.directory = directory or settings.knowledge_dir
        self.persist_dir = persist_dir or settings.chroma_dir
        self.chunks: list[KBChunk] = []
        self._index: VectorStoreIndex | None = None
        self._embed: MiniLMEmbedding | None = None
        self._lock = threading.Lock()
        self.error: str | None = None
        self.storage: str | None = None
        self.build_seconds: float | None = None
        self._failed_at = 0.0

    @property
    def ready(self) -> bool:
        return self._index is not None

    @property
    def building(self) -> bool:
        return self._lock.locked()

    def _client(self):
        if not SERVERLESS and _writable(self.persist_dir):
            self.storage = "persistent"
            return chromadb.PersistentClient(path=str(self.persist_dir))
        self.storage = "in-memory"
        return chromadb.EphemeralClient()

    def ensure_ready(self) -> bool:
        """Build the index if needed and wait for a build already in progress. Returns whether RAG is ready.

        Called before every retrieval, so an analysis never silently skips the knowledge base just because the
        background build has not finished (serverless instances pause background work between requests)."""
        if self.ready:
            return True
        if self.error and time.monotonic() - self._failed_at < 30:
            return False  # failed moments ago; do not retry on every call
        self.build()
        return self.ready

    def build(self) -> None:
        """Load and index the knowledge base. Re-indexes automatically when the files change."""
        with self._lock:
            if self._index is not None:
                return
            started = time.monotonic()
            try:
                self.error = None
                self.chunks = load_chunks(self.directory)
                digest = hashlib.sha1("".join(c.id + c.text for c in self.chunks).encode()).hexdigest()[:10]
                self._embed = MiniLMEmbedding()
                client = self._client()
                name = f"briefly_kb_{digest}"
                collection = client.get_or_create_collection(name, metadata={"hnsw:space": "cosine"})
                store = ChromaVectorStore(chroma_collection=collection)
                if collection.count() == len(self.chunks):
                    self._index = VectorStoreIndex.from_vector_store(store, embed_model=self._embed)
                else:
                    nodes = [
                        TextNode(
                            id_=c.id,
                            text=c.text,
                            metadata={"domain": c.domain, "category": c.category, "title": c.title},
                        )
                        for c in self.chunks
                    ]
                    ctx = StorageContext.from_defaults(vector_store=store)
                    self._index = VectorStoreIndex(nodes, storage_context=ctx, embed_model=self._embed)
                self.build_seconds = round(time.monotonic() - started, 1)
                log.info("Knowledge base ready: %d chunks in %s (%s, %.1fs)", len(self.chunks), name, self.storage,
                         self.build_seconds)
            except Exception as exc:  # the app still works without RAG, and says so
                self.error = f"{type(exc).__name__}: {exc}"
                self._failed_at = time.monotonic()
                log.exception("Knowledge base failed to build")

    def retrieve(self, query: str, top_k: int = 10) -> list[KBReference]:
        if not self.ready:
            return []
        nodes = self._index.as_retriever(similarity_top_k=top_k).retrieve(query)
        return [
            KBReference(
                id=n.node.node_id,
                domain=n.node.metadata.get("domain", ""),
                category=n.node.metadata.get("category", ""),
                text=n.node.get_content(),
                score=round(float(n.score or 0.0), 3),
            )
            for n in nodes
        ]

    def coverage_gaps(self, items: list[KBReference], user_texts: list[str], threshold: float = 0.55) -> list[KBReference]:
        """Keep only knowledge-base items that nothing the user wrote already covers."""
        if not self.ready or not items:
            return items
        if not user_texts:
            return items
        user_vecs = self._embed._embed(user_texts)
        item_vecs = self._embed._embed([i.text for i in items])
        gaps = []
        for item, vec in zip(items, item_vecs):
            best = max(_cosine(vec, u) for u in user_vecs)
            if best < threshold:
                gaps.append(item)
        return gaps


knowledge_base = KnowledgeBase()
