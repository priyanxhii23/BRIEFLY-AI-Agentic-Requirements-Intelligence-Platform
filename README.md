# BRIEFLY AI: Agentic Requirements Intelligence Platform

### 🔗 Live app: **[briefly-ai-agentic-requirements-int.vercel.app](https://briefly-ai-agentic-requirements-int.vercel.app)**

**CLARITY BEFORE CODE.** Open the link and use it straight away: no sign-up, no API key, nothing to install.

| | |
|---|---|
| **Live app** | https://briefly-ai-agentic-requirements-int.vercel.app |
| **Backend API** | https://briefly-ai-backend-delta.vercel.app |
| **Health check** | https://briefly-ai-backend-delta.vercel.app/api/health |
| **Built by** | Priyanshi Sahu · Team 27 · Individual / Solo Participant · CodeAstra India 2026 |

---

## What I built

Most projects go wrong before any work starts, because the brief sounds clear but isn't. A client writes *"a modern website for my bakery, not too expensive"* and everyone fills the gaps with their own assumptions.

I built BRIEFLY AI to catch those gaps first. You paste a rough project idea, and it:

1. **Reads your request** and works out what is genuinely open in it.
2. **Asks you five questions written for your idea**, never generic ones. You can pick several options where they can coexist, write your own answer, or say "not decided yet".
3. **Runs six specialised AI agents** (intent, requirement extraction, ambiguity, contradictions, technical risks, follow-up questions), supported by a curated knowledge base of 127 checklist items across 8 project domains.
4. **Checks every quote in code before anything is called *confirmed*.** A requirement is Confirmed only if the exact supporting words are found in what you wrote or chose. Everything else becomes **Unclear** or **Missing**, never assumed.
5. **Gives you a brief you can use:** edit it, export it as a PDF, see it as a 3D world or a requirement graph, settle open decisions, and check new ideas against your scope.

> **My rule for the whole system: no evidence, no confirmation.** Knowledge-base suggestions and AI guesses can only raise questions. They can never confirm a requirement.

## Try it in two minutes

1. Open the **[live app](https://briefly-ai-agentic-requirements-int.vercel.app)** → **Enter BRIEFLY AI** → **Start your journey**.
2. Pick one of the ten examples (for instance **College Technology Festival**), or type your own idea, then press **Bring it to life**.
3. Answer the five questions and press **Build my brief**. The agent council works through your request live.
4. Explore the result:
   - **Clarity World:** your project as 3D islands (Confirmed, Unclear, Missing, Conflicts, Risks, Dependencies).
   - **Brief Studio:** the editable brief, with **Download PDF**.
   - **Requirement Graph** and **Decision Quest**, where applying a decision re-runs the analysis.
   - **Toolkit:** Health Check, Deliverable Builder, Scope Guard, Client Question Pack, Project Snapshot.
   - **History:** every project you've made, saved in your own browser.

The backend runs on Vercel's free plan, so if nobody has used it for a while, the first request can take about 20–35 seconds while it starts up and loads the knowledge base. After that it's fast.

## Features

- **Five personalised questions** per request, with single choice, multi-select, your own answer, extra context, skip, or "not decided yet".
- **Evidence-checked classification** into Confirmed, Unclear and Missing, plus **contradictions**, **technical risks** and **dependencies**.
- **Knowledge-base retrieval (RAG)**: 127 curated checklist items across 8 domains, retrieved with ChromaDB and LlamaIndex.
- **Clarity score** that is transparent about what it means: a measure of open points found, not a guarantee.
- **Brief Studio**: inline editing with autosave, restore, re-analysis, and PDF export with ₹ support.
- **Clarity World** (3D), **Requirement Graph**, **Decision Quest**.
- **Toolkit**: Health Check, Deliverable Builder, Scope Guard, Client Question Pack, Project Snapshot.
- **History** with versions and "what changed"; **Start a New Journey** keeps earlier projects.
- **INR by default** for Indian users. A currency you write yourself (for example `$5,000`) is never converted.
- **Dark and light themes**, phone layout, reduced-motion support, and a 2D fallback when 3D isn't available.

## How I built it

| Part | Technology |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, three.js + React Three Fiber, React Flow, jsPDF |
| Backend | Python, FastAPI, Pydantic v2, Server-Sent Events for live progress |
| AI | Google Gemini (`gemini-flash-lite-latest`); Anthropic Claude also supported |
| RAG | LlamaIndex + ChromaDB + all-MiniLM-L6-v2 (ONNX) embeddings |
| Evidence checking | pySBD sentence splitting + RapidFuzz quote matching |
| Hosting | Vercel (frontend and backend, free Hobby plan), deployed from this repository's `main` branch |

**Flow:** browser → FastAPI → preliminary analysis → five questions → knowledge-base retrieval → Intent → Extraction ∥ Ambiguity → Contradiction ∥ Risk → Clarification → evidence validator → brief.

The AI key lives only in the backend's environment variables on Vercel. It never reaches the browser, and it is not in this repository.

## Status (verified on the live deployment, 9 December 2026)

| Check | Result |
|---|---|
| Full journey on the live site with real AI, in a fresh browser with no sign-in | 31 / 31 checks passed |
| All six agents, knowledge retrieval and the evidence validator | All completed |
| Knowledge base (RAG) on the live backend | Ready, 127 items |
| Every Confirmed item backed by the user's own words | Yes |
| Browser walkthrough on the deployed site (all screens, phone layout, PDF, themes) | 69 / 69 checks passed |
| Backend tests | 22 / 22 passed |
| GitHub CI (backend tests, frontend type-check, lint, build) | Passing |
| API key in frontend code or GitHub | None found |

Not measured yet: accuracy on a labelled test set, and behaviour under heavy load (the Gemini free tier is rate-limited).

---

## Contents
- [What I built](#what-i-built) · [Try it in two minutes](#try-it-in-two-minutes) · [Features](#features) · [How I built it](#how-i-built-it) · [Status](#status-verified-on-the-live-deployment-9-december-2026)

1. [Run it locally on Windows](#1-run-it-locally-on-windows)
2. [Build the production version](#2-build-the-production-version)
3. [Deploy it (judges only need the URL)](#3-deploy-it-judges-only-need-the-url)
4. [Verify the deployment](#4-verify-the-deployment)
5. [Troubleshooting](#5-troubleshooting)
6. [What the app does](#6-what-the-app-does)
7. [How the analysis works](#7-how-the-analysis-works)
8. [Security](#8-security)
9. [Tests](#9-tests)

---

## 1. Run it locally on Windows

You run two programs side by side: the **backend** (Python/FastAPI, the AI engine, port 8000) and the **frontend** (Next.js website, port 3000).

### 1.1 Software requirements

| Software | Version | Download |
|---|---|---|
| Python | 3.11, 3.12 or 3.13 | https://www.python.org/downloads/ (tick **Add python.exe to PATH** during setup) |
| Node.js | 20 LTS or newer | https://nodejs.org/ |
| VS Code | any recent | https://code.visualstudio.com/ |
| An AI key | Google Gemini (free tier) | https://aistudio.google.com/apikey |

An internet connection is needed: the backend downloads a small embedding model on first start and calls the AI provider.

### 1.2 Extract the ZIP

Right-click **`BRIEFLY_AI_FINAL.zip`** → **Extract All…** → choose e.g. `C:\Projects` → **Extract**. You get `C:\Projects\BRIEFLY_AI_FINAL` with two folders inside: `backend` and `frontend`.

### 1.3 Open the project in VS Code

VS Code → **File → Open Folder…** → select `BRIEFLY_AI_FINAL` → **Select Folder** → if asked, **Yes, I trust the authors**.

### 1.4 Open a terminal

**Terminal → New Terminal**. A **PowerShell** terminal opens at the bottom, inside the `BRIEFLY_AI_FINAL` folder. (Use the **+** button to open more terminals.)

### 1.5 Install the backend dependencies (once)

```powershell
cd backend
```
```powershell
python -m venv .venv
```
```powershell
.venv\Scripts\Activate.ps1
```
The prompt now starts with `(.venv)`. Then:
```powershell
pip install -r requirements.txt
```

### 1.6 Create your local `.env` file and add the API key (once)

Still inside `backend`:
```powershell
copy .env.example .env.local
```
```powershell
code .env.local
```
In the file that opens, replace the placeholder on this line with your key, then save (**Ctrl+S**):
```
LLM_API_KEY=YOUR_REPLACEMENT_API_KEY
```
`backend\.env.local` is the only place the key goes on your computer. It is git-ignored, and the website never receives it.

### 1.7 Start the backend

```powershell
uvicorn app.main:app --reload --port 8000
```
Leave this terminal running. Open http://localhost:8000/api/health in a browser: you should see `"llm_configured": true`. The first start takes about a minute while the knowledge base is indexed (`"rag_ready"` turns `true`).

### 1.8 Install the frontend dependencies and start it

Open a **second** terminal (**+**), then:
```powershell
cd frontend
```
```powershell
npm install
```
```powershell
npm run dev
```
`npm install` may print peer-dependency warnings; they are harmless. The frontend talks to `http://localhost:8000` by default (no frontend `.env` needed).

### 1.9 Open the application

Go to **http://localhost:3000**. You land on **WELCOME TO BRIEFLY AI** in the dark theme.

### 1.10 Every time after the first

Terminal 1:
```powershell
cd backend
```
```powershell
.venv\Scripts\Activate.ps1
```
```powershell
uvicorn app.main:app --reload --port 8000
```
Terminal 2:
```powershell
cd frontend
```
```powershell
npm run dev
```

---

## 2. Build the production version

From the `frontend` folder:
```powershell
npm run build
```
```powershell
npm start
```
This serves the optimised build at http://localhost:3000 (stop it with **Ctrl+C**). The production build never shows the Next.js development indicator and ships no browser source maps.

The backend runs the same way in production; hosts start it with:
```
uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

---

## 3. Deploy it (judges only need the URL)

**The live version runs entirely on Vercel** (two projects from this repository: `frontend` and `backend`; see [3.2](#32-deploy-the-frontend-on-vercel) and [3.4](#34-backend-on-vercel-how-the-live-version-runs-free-hobby-plan)). Render and Hugging Face Spaces also work for the backend:

| Part | Host | Why |
|---|---|---|
| Frontend (Next.js) | **Vercel** | First-class Next.js hosting, free Hobby plan |
| Backend (FastAPI + ChromaDB + agents) | **Vercel** (live) or **Render** (`render.yaml` included) | Vercel: same platform as the frontend; an idle backend restarts in about 20–35 s. Render: a long-running Python server that sleeps after 15 min on the free plan |

You configure the AI key **once**, on the backend host. After that, judges just open the Vercel URL: no key, no account, no setup. No database is needed: projects and History live in each visitor's browser (localStorage); the knowledge-base vectors are rebuilt by the backend on start.

**First, put the code on GitHub.** Both hosts deploy from a GitHub repository. Create a repository, then from the `BRIEFLY_AI_FINAL` folder:
```powershell
git init
```
```powershell
git add .
```
```powershell
git commit -m "BRIEFLY AI"
```
```powershell
git branch -M main
```
```powershell
git remote add origin https://github.com/<your-user>/<your-repo>.git
```
```powershell
git push -u origin main
```
`.gitignore` already excludes `.env`, `.env.local`, `node_modules`, `.next` and `.venv`, so your key is never pushed.

### 3.1 Deploy the backend on Render (and set the API key once)

1. https://dashboard.render.com → **New → Blueprint** → connect your GitHub repository → Render reads `render.yaml` → **Apply**.
   (Manual alternative: **New → Web Service**, Root Directory `backend`, Build Command `pip install -r requirements.txt`, Start Command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, Health Check Path `/api/health`.)
2. Open the new service **briefly-ai-api → Environment** and add:
   - `LLM_API_KEY` = your AI key → mark it as a secret value. **This is the only place the key is configured.**
   - `BRIEFLY_CORS_ORIGINS` = your frontend URL (you get it in 3.2; you can come back and set it then).
3. **Save Changes**. Render restarts the service and the backend reads the key automatically.
4. Note the backend URL, e.g. `https://briefly-ai-api.onrender.com`.

**Free-tier limits to know:** Render's free web services sleep after about 15 minutes without traffic; the next visit takes up to about a minute to wake (the app shows a friendly "waking up" notice). Before a judging session, open `https://<backend>/api/health` once to wake it, or use Render's paid Starter plan (always on). The AI provider's free tier is rate-limited; the app retries busy responses and shows a clear "try again" message if it persists.

### 3.2 Deploy the frontend on Vercel

1. https://vercel.com/new → import the same GitHub repository.
2. **Root Directory: `frontend`** (Framework Preset: Next.js is detected; Build Command `npm run build`; Output: default).
3. **Environment Variables** → add `NEXT_PUBLIC_API_URL` = your backend URL from 3.1 (no trailing slash). This is a public URL, not a secret; never put the AI key in Vercel.
4. **Deploy**. Note the URL, e.g. `https://briefly-ai.vercel.app`.
5. Back in Render, set `BRIEFLY_CORS_ORIGINS` to that exact URL and save. Optional, for Vercel preview deployments: `BRIEFLY_CORS_ORIGIN_REGEX` = `https://briefly-ai-.*\.vercel\.app`.

`NEXT_PUBLIC_API_URL` is built into the site, so if you change it later, redeploy the frontend in Vercel.

### 3.3 Alternative backend host: Hugging Face Spaces (Docker)

If you prefer more memory and no 15-minute sleep: create a **Space** with **SDK: Docker**, upload the contents of the `backend` folder, and use `deploy/huggingface-space-README.md` as the Space's `README.md` (it sets `app_port: 8000`). In **Settings → Variables and secrets** add the secret `LLM_API_KEY` and the variable `BRIEFLY_CORS_ORIGINS`. Free Spaces sleep after about 48 hours without traffic.

### 3.4 Backend on Vercel (how the live version runs, free Hobby plan)

The backend also runs on Vercel's Python runtime (FastAPI is detected automatically):

1. https://vercel.com/new → import the repository again as a **second project** → **Root Directory: `backend`** (Framework Preset: FastAPI).
2. **Settings → Environment Variables** (Production):
   - `GEMINI_API_KEY` = your Gemini key → tick **Sensitive**. This is the only place the key is configured.
   - `BRIEFLY_CORS_ORIGINS` = your frontend URL, e.g. `https://briefly-ai.vercel.app` (no trailing slash).
3. **Deploy**, then set the frontend's `NEXT_PUBLIC_API_URL` to this backend's URL and redeploy the frontend.

How RAG works there: Vercel's code folder and home directory are read-only and nothing persists between instances, so on Vercel the backend detects the platform (`VERCEL=1`), keeps the ChromaDB index **in memory**, and caches the embedding model in the temp folder. Each new instance downloads the model and indexes the 127 checklist items once (a few seconds); the first analysis on a cold instance waits for that instead of skipping the knowledge base. `/api/health` shows `rag_ready`, `rag_storage` (`in-memory` on Vercel, `persistent` elsewhere) and `rag_build_seconds`.

---

## 4. Verify the deployment

1. **Backend health:** open `https://<backend>/api/health`. Expect `"status": "ok"`, `"llm_configured": true`, and `"rag_ready": true` once the knowledge base is indexed (on Vercel, after the first question request on a fresh instance). The key itself never appears.
2. **Frontend:** open `https://<frontend>` in a private window. You should see **WELCOME TO BRIEFLY AI** in the dark theme, with no black Next.js badge.
3. **End to end:** click **Enter BRIEFLY AI → Start your journey**, pick the **College Technology Festival** example, **Bring it to life**, answer the five questions, and wait for the agents. You should reach Clarity World, then open Brief Studio and **Download PDF**.
4. **CORS:** if step 3 says it can't reach the engine but step 1 works, `BRIEFLY_CORS_ORIGINS` on the backend host doesn't exactly match the frontend URL (including `https://`, no trailing slash).

---

## 5. Troubleshooting

| What you see | What to do |
|---|---|
| `Activate.ps1 cannot be loaded because running scripts is disabled` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, answer `Y`, then activate again. Or use Command Prompt: `.venv\Scripts\activate.bat`. |
| `python` is not recognised | Reinstall Python with "Add python.exe to PATH" ticked, or use `py -m venv .venv`. |
| `npm` is not recognised | Install Node.js, then close and reopen VS Code. |
| "Can't reach the BRIEFLY AI engine" | The backend isn't running (locally: Terminal 1), is waking up (Render free tier: wait a minute), or CORS doesn't match (see 4.4). |
| "no AI key is configured on the server" / `"llm_configured": false` | Locally: the file must be named exactly `.env.local`, inside `backend`, with `LLM_API_KEY=...`; save and restart. On Render: add `LLM_API_KEY` under Environment and save. |
| "The server's Gemini API key was rejected" | The key is wrong or revoked: create a new one and replace it (locally in `backend\.env.local`, or in Render's Environment). |
| "The AI engine is busy" / "took too long" | Free-tier rate limit or a slow response. Wait a few seconds and press **Try again**. |
| Port 8000 or 3000 already in use | Close the other terminal running it, or change the port (and `NEXT_PUBLIC_API_URL`). |
| The 3D world doesn't appear | WebGL is disabled on that device or browser. The app automatically shows an illustrated version; everything else works the same. |
| The PDF doesn't download | Allow downloads for the site in your browser; the file is named `<project>-brief.pdf`. |

---

## 6. What the app does

1. **Welcome** (*WELCOME TO BRIEFLY AI · CLARITY BEFORE CODE*): a metallic 3D floating island with Brie, the companion. **Enter BRIEFLY AI** opens the journey page.
2. **Dark world by default**, with a light world on the toggle. The change is staged: the background crossfades first, then the navigation, then cards and panels, then text, buttons and borders; the 3D lights and materials cross-fade too. Your choice is remembered, with no flash on load.
3. **Start your journey → describe your idea** on a notebook canvas, or start from **ten example prompts** (bakery website, college technology festival, vendor onboarding, product marketing campaign, telemedicine, e-commerce marketplace, event management, inventory management, business analytics dashboard, customer support automation). Examples only fill the canvas. The 3D world on the right adapts to the kind of project as you type.
4. **Currency:** INR (₹, Indian digit grouping such as ₹1,00,000) by default in examples, generated budget options, summaries, risks and briefs. If you write another currency (e.g. `$5,000`), it is kept exactly and never converted.
5. **Reading your request:** the left side shows the real backend stage (reading → knowledge retrieval → writing questions); the right shows a project-specific 3D scene.
6. **Five personalised questions:** multi-select where options can coexist, single choice where they can't, plus **Other** with your own words, **Not decided yet**, optional extra context, and **Skip** (skipped questions become open decisions).
7. **Agent council:** six distinct 3D agents. Each row shows what that agent is doing right now (from real progress events), and a pipeline strip shows how their work flows into the brief.
8. **Clarity World:** a 3D archipelago built from your counts. Confirmed requirements are lit buildings, unclear ones half-built frames, missing decisions empty plots, conflicts clashing slabs, risks warning beacons, dependencies the bridges.
9. **Brief Studio:** title, overview, original request, the five questions and answers, nine finding sections, deliverables and next steps. Every line is editable, with autosave, copy, restore, reanalyse, and **Download PDF** (a real text PDF of your latest edits, with branding and page numbers).
10. **Requirement Graph:** the project at the centre, typed nodes in orbit, distinct styles for depends on / conflicts with / risk to / related to; zoom, pan, fit, filter and click for a short summary.
11. **Decision Quest:** concise decision cards with suggested options or your own answer. Applying re-runs the full analysis with your decisions as evidence.
12. **Toolkit:** Brief Health Check, Smart Deliverable Builder, Scope Guard, Client Question Pack, Project Snapshot.
13. **History:** every analysed project in this browser, with created and updated times, versions, what changed, reopen and restore.
14. **Start a New Journey:** returns to the Welcome page with a clean slate; earlier projects stay in History.

## 7. How the analysis works

| Stage | Component | Type |
|---|---|---|
| 0 | Knowledge retrieval: LlamaIndex + ChromaDB + all-MiniLM-L6-v2 (ONNX) over `backend/knowledge_base/*.md`, plus a coverage check | deterministic |
| 1 | **Intent Agent** | LLM |
| 2 | **Requirement Extraction** and **Ambiguity Detection** agents, in parallel | LLM |
| 3 | **Contradiction Detection** and **Technical Risk** agents, in parallel | LLM |
| 4 | **Clarification Agent**: prioritised follow-ups and next steps | LLM |
| 5 | **Evidence validator**: quote verification (exact, normalised, fuzzy), status gate, ID validation, clarity score, graph | deterministic |

Supporting agents: Preliminary analysis and question writing (before the five questions), **Decision Guide**, **Scope Guard**, **Deliverable Builder**. All AI calls go through one backend client (Google Gemini `gemini-flash-lite-latest` by default; Anthropic Claude also supported) with structured outputs validated by Pydantic, retries for busy responses and a 90-second timeout.

The **clarity score** is `confirmed ÷ (confirmed + unclear + missing + unresolved conflicts)`: an indicative measure of requirement coverage, not a guarantee of quality or completeness.

```
backend/
  app/main.py          routes: /api/health, /api/clarify, /api/clarify/stream, /api/analyze (SSE),
                       /api/decision-options, /api/scope-check, /api/deliverables
  app/orchestrator.py  six-agent pipeline      app/validator.py  evidence gate, ids, score, graph
  app/currency.py      INR default / preserve   app/scene.py      project type -> 3D scene
  app/agents/          all agents              app/rag/          knowledge base
frontend/src/
  components/three/    3D worlds (React Three Fiber)
  components/stages/   Landing, Welcome, IdeaInput, Thinking, Questions, AgentsRun, ClarityWorld, BriefStudio, RequirementGraph
  components/features/ DecisionQuest, HealthCheck, DeliverableBuilder, ScopeGuard, QuestionPack, Snapshot, History
  lib/pdf.ts           PDF export (jsPDF + embedded Noto Sans, OFL licence in public/fonts)
```

## 8. Security

- The API key is read only by the backend, from an environment variable (`LLM_API_KEY`): from `backend/.env.local` locally, or from the hosting platform's environment settings in production. It is never in source code, the frontend, browser storage, network responses or source maps.
- `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), keys and certificates.
- The backend checks the configuration at startup and logs only the provider, the model and whether a key is present. A log filter and the error handlers strip any configured secret from messages.
- The only frontend variable is `NEXT_PUBLIC_API_URL`, a public address.
- Projects and History stay in the visitor's browser. Exports are files the user chooses to share.

## 9. Tests

Backend unit and API tests (21, using a scripted test double instead of the AI):
```powershell
cd backend
```
```powershell
.venv\Scripts\Activate.ps1
```
```powershell
pip install -r requirements-dev.txt
```
```powershell
python -m pytest -q
```

Browser walkthrough: 69 checks covering both themes, multi-select, PDF, History, mobile, errors, reduced motion and no-WebGL. It needs the frontend running and Playwright installed, and replays responses recorded from the real backend pipeline:
```powershell
cd frontend
```
```powershell
node e2e/walkthrough.mjs
```
