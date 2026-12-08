import type { Answer, ClarifyResponse, Preliminary, StreamEvent } from "./types";

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {}

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail)) return body.detail.map((d: { msg: string }) => d.msg).join(" ");
  } catch {
    /* fall through */
  }
  return `The server responded with ${res.status}.`;
}

function networkError(): ApiError {
  return new ApiError(`Can't reach the BRIEFLY AI engine at ${API_BASE}. Check that the backend is running.`);
}

export async function getHealth(): Promise<{ llm_configured: boolean; rag_ready: boolean; knowledge_items: number; model: string } | null> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export async function clarify(request: string, signal?: AbortSignal): Promise<ClarifyResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/clarify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw networkError();
  }
  if (!res.ok) throw new ApiError(await readError(res));
  return res.json();
}

/** Reads a Server-Sent Events body and calls onEvent for every `data:` line. */
async function readSSE(res: Response, onEvent: (e: unknown) => void) {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n\n")) >= 0) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const line = chunk.split("\n").find((l) => l.startsWith("data: "));
      if (line) onEvent(JSON.parse(line.slice(6)));
    }
  }
}

/** Clarify with real stage updates (reading, retrieving, questions) before the five questions arrive. */
export async function clarifyStream(request: string, onStage: (stage: string) => void, signal?: AbortSignal): Promise<ClarifyResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/clarify/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw networkError();
  }
  if (!res.ok || !res.body) throw new ApiError(await readError(res));
  let result: ClarifyResponse | null = null;
  let error: string | null = null;
  await readSSE(res, (raw) => {
    const e = raw as { type: string; stage?: string; data?: ClarifyResponse; message?: string };
    if (e.type === "stage" && e.stage) onStage(e.stage);
    else if (e.type === "result" && e.data) result = e.data;
    else if (e.type === "error") error = e.message ?? "Something went wrong while reading your idea.";
  });
  if (error) throw new ApiError(error);
  if (!result) throw new ApiError("Reading your idea ended without a result. Please try again.");
  return result;
}

/** Streams real progress events from the orchestrator (Server-Sent Events over a POST). */
export async function analyse(
  payload: { request: string; answers: Answer[]; preliminary?: Preliminary | null },
  onEvent: (e: StreamEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw networkError();
  }
  if (!res.ok || !res.body) throw new ApiError(await readError(res));
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf("\n\n")) >= 0) {
      const chunk = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const line = chunk.split("\n").find((l) => l.startsWith("data: "));
      if (line) onEvent(JSON.parse(line.slice(6)) as StreamEvent);
    }
  }
}

/** Suggested answer options for open decisions (Decision Quest). Suggestions only. */
export async function decisionOptions(
  request: string, items: { id: string; decision: string; detail?: string }[], signal?: AbortSignal,
): Promise<Record<string, string[]>> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/decision-options`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request, items }),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw networkError();
  }
  if (!res.ok) throw new ApiError(await readError(res));
  return (await res.json()).options ?? {};
}

async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw networkError();
  }
  if (!res.ok) throw new ApiError(await readError(res));
  return res.json();
}

export type ScopeVerdict = { verdict: "already_covered" | "related" | "new" | "scope_expanding"; related_ids: string[]; impact: string; reason: string };

/** Scope Guard: how a proposed addition relates to the current scope. The user decides what to do. */
export const scopeCheck = (request: string, scope: { id: string; text: string; status: string }[], addition: string, signal?: AbortSignal) =>
  postJson<ScopeVerdict>("/api/scope-check", { request, scope, addition }, signal);

export type BuiltDeliverable = { title: string; phase: "Plan" | "Design" | "Build" | "Test" | "Launch"; priority: "High" | "Medium" | "Low"; requirement_ids: string[] };

/** Deliverable Builder: deliverables grounded in confirmed requirement ids. */
export const buildDeliverables = (request: string, requirements: { id: string; statement: string }[], signal?: AbortSignal) =>
  postJson<{ deliverables: BuiltDeliverable[] }>("/api/deliverables", { request, requirements }, signal).then((r) => r.deliverables);
