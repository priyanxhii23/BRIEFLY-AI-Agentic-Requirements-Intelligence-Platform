# BRIEFLY AI: Agentic Requirements Intelligence Platform

**Clarity before code.** BRIEFLY AI turns a vague, incomplete or contradictory request into an evidence-backed, editable project brief. It first asks **five questions written for your specific request**, then runs a **RAG-assisted, six-agent analysis**, and finally checks every quote in code before anything is called *confirmed*.

> Core principle: **no evidence, no confirmation.** Only the user's own words (the request, or their explicit answers) can confirm a requirement. Knowledge-base suggestions and AI inferences can only raise questions.

Built by **Priyanshi Sahu (Team 27)** for CodeAstra India 2026.

> **LLM provider:** BRIEFLY AI runs on **Google Gemini** (free tier) or **Anthropic Claude**. It auto-detects from whichever key you set. The default model is `gemini-flash-lite-latest`.

---

## What the app does

1. **Welcome**: an animated "clarity field" of particles that moves from scattered to organised as you progress through the app.
2. **Enter your idea**: free text (up to 6,000 characters), with example prompts.
3. **Preliminary analysis**: one Claude call maps the objective, explicit requirements, vague terms, missing decisions and possible conflicts.
4. **Five personalised MCQs**: the Clarification Agent writes exactly five questions for *this* request, using the preliminary analysis and retrieved checklist items. Code validates them and adds "Not decided yet" where useful. You can go back and change answers.
5. **Six-agent analysis**: the orchestrator streams real progress events (Server-Sent Events) as each agent starts and finishes.
6. **Clarity Constellation**: six bubbles (Confirmed, Unclear, Missing, Conflicts, Risks, Dependencies) around the project node, each opening a panel with quotes highlighted inside the original sentence.
7. **Smart Brief Studio**: every section is editable, deliverables can be ticked off, and the brief can be copied whole or per section as Markdown. You can restore the generated version or re-run the analysis. Each line is labelled *Your words*, *AI suggestion* or *Knowledge base*.
8. **Requirement graph**: React Flow graph built from the analysis results (objective, requirements, conflicts, missing decisions, risks, dependency edges), with pan, zoom and node details.
9. **Gamification**: four milestone badges (Idea Explorer, Clarity Seeker, Requirement Detective, Brief Architect) and a transparent clarity score:
   `confirmed ÷ (confirmed + unclear + missing + unresolved conflicts)`. A high score means fewer open points were found, not that nothing else could be missing.
10. **Light and dark themes**: designed separately, persisted, with smooth transitions. The app supports `prefers-reduced-motion`, keyboard navigation and mobile.

## How the analysis works

| Stage | Component | Type |
|---|---|---|
| 0 | Knowledge retrieval: LlamaIndex + ChromaDB + all-MiniLM-L6-v2 (Sentence-Transformers model, ONNX) over `backend/knowledge_base/*.md`, then a coverage check that keeps only items your text doesn't already cover | deterministic |
| 1 | **Intent Agent**: objective, outcomes, project type | Claude |
| 2 | **Requirement Extraction Agent** and **Ambiguity Agent**, run in parallel | Claude |
| 3 | **Contradiction Agent** and **Technical Risk Agent** (risks and dependencies), run in parallel | Claude |
| 4 | **Clarification Agent**: prioritised follow-up questions and next steps | Claude |
| 5 | **Validator**: quote verification (exact, normalised, then fuzzy), status gate, de-duplication, ID validation, clarity score, graph | deterministic |

Every agent returns **structured output validated by Pydantic** (`client.beta.messages.parse`). Request text is passed as delimited data, never as instructions. A "requirement" whose quote cannot be found in your text is **downgraded to Unclear** and shown as such, never silently confirmed. Invented knowledge-base IDs, conflicts without two real quotes, and dependencies pointing to unknown items are all dropped.

## Project structure

```
backend/                 FastAPI service
  app/main.py            API: /api/health, /api/clarify, /api/analyze (SSE)
  app/orchestrator.py    staged multi-agent pipeline
  app/agents/            preliminary + six agent modules
  app/validator.py       evidence gate, consolidation, clarity score, graph
  app/evidence.py        quote verification
  app/rag/knowledge.py   LlamaIndex + ChromaDB retrieval
  app/llm.py             Claude client wrapper and error mapping
  knowledge_base/        curated checklists (8 domains, 127 items)
  tests/                 pytest suite (uses a scripted LLM test double)
frontend/                Next.js 16 + React 19 + Tailwind 4 + Framer Motion + React Flow
  src/components/        Experience (stage machine), ClarityField, stages/*
  src/lib/               API client, brief model and Markdown export, session storage
  e2e/walkthrough.mjs    Playwright run-through of the whole journey
```

## Run it locally

Requirements: Python 3.12+, Node 22+, and one LLM key, either a free **Gemini** key (https://aistudio.google.com/apikey) or an **Anthropic** key (https://platform.claude.com).

**1. Backend** (from `backend/`)

```bash
python3 -m venv .venv
```

```bash
source .venv/bin/activate
```

```bash
pip install -r requirements-dev.txt
```

```bash
cp .env.example .env
```

Put a key in `backend/.env`: `GEMINI_API_KEY=...` (free) or `ANTHROPIC_API_KEY=...`. Then start the server:

```bash
uvicorn app.main:app --reload --port 8000
```

The first start downloads the 80 MB embedding model and indexes the knowledge base, which takes a few seconds. Check `http://localhost:8000/api/health`.

**2. Frontend** (from `frontend/`, in a second terminal)

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Open `http://localhost:3000`.

## Tests

Backend unit and API tests (no API key needed; a scripted LLM checks what the deterministic code does with agent output):

```bash
cd backend && python -m pytest -q
```

End-to-end browser walkthrough (needs the frontend running on port 3000; API responses come from `frontend/e2e/fixtures`, generated from the real pipeline by `python -m tests.make_ui_fixture`):

```bash
cd frontend && node e2e/walkthrough.mjs
```

## Deploy

- **Backend → Render**: New, then Blueprint, then this repository (`render.yaml`). Set `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`) and `BRIEFLY_CORS_ORIGINS` (your Vercel URL). A `backend/Dockerfile` is included for any container host.
- **Frontend → Vercel**: import the repository, set the root directory to `frontend`, and set `NEXT_PUBLIC_API_URL` to the backend URL.

The API key only ever lives on the backend.

## Configuration

| Variable | Where | Default | Purpose |
|---|---|---|---|
| `GEMINI_API_KEY` | backend | none | Google Gemini key (free tier); if set, Gemini is used |
| `GEMINI_MODEL` | backend | `gemini-flash-lite-latest` | Gemini model |
| `BRIEFLY_PROVIDER` | backend | auto | Force `gemini` or `anthropic` |
| `ANTHROPIC_API_KEY` | backend | none | Claude API key (used if no Gemini key) |
| `BRIEFLY_MODEL` | backend | `claude-opus-5-5` | Model used by all agents |
| `BRIEFLY_EFFORT` | backend | `low` | Reasoning effort for agents (the MCQ writer uses `medium`) |
| `BRIEFLY_CORS_ORIGINS` | backend | `http://localhost:3000` | Comma-separated allowed frontend origins |
| `NEXT_PUBLIC_API_URL` | frontend | `http://localhost:8000` | Backend URL |

## Status and known limitations

- The full pipeline has been run end-to-end against the live **Gemini** API (clarify + six-agent analysis + evidence verification), and is also covered by tests that use an LLM test double.
- Sessions are stored in the browser (`localStorage`); there is no server-side persistence or login.
- The graph uses a simple column layout by node type rather than ELK.js.
- Industry-specific knowledge packs beyond the 8 bundled domains are future work.
