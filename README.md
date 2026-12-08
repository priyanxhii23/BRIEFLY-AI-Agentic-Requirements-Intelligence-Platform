# BRIEFLY AI: Agentic Requirements Intelligence Platform

**Clarity before code.** BRIEFLY AI turns a vague, incomplete or contradictory request into an evidence-backed, editable project brief. It asks **five questions written for your request**, runs a **RAG-assisted six-agent analysis**, and checks every quote in code before anything is called *confirmed*.

> **No evidence, no confirmation.** Only your own words (the request, or your explicit answers) can confirm a requirement. Knowledge-base suggestions and AI inferences can only raise questions.

Built by **Priyanshi Sahu (Team 27)** for CodeAstra India 2026.

---

## Run it on Windows (step by step)

You need two programs running at the same time: the **backend** (Python, the AI engine) and the **frontend** (Node.js, the website). Each runs in its own terminal.

### 0. Install the tools (once)

| Tool | Version | Download |
|---|---|---|
| Python | 3.11, 3.12 or 3.13 | https://www.python.org/downloads/ (tick **"Add python.exe to PATH"** in the installer) |
| Node.js | 20 or newer (LTS) | https://nodejs.org/ |
| VS Code | any | https://code.visualstudio.com/ |

You also need an internet connection the first time, so the backend can download its small embedding model and the AI can be reached.

### 1. Extract the ZIP

Right-click `BRIEFLY_AI_FINAL.zip` → **Extract All…** → choose a folder such as `C:\Projects`. You get a folder called `BRIEFLY_AI_FINAL` containing `backend` and `frontend`.

### 2. Open it in VS Code

VS Code → **File → Open Folder…** → select the `BRIEFLY_AI_FINAL` folder → **Select Folder**. If asked whether you trust the authors, choose **Yes**.

### 3. Open a terminal

**Terminal → New Terminal**. A PowerShell terminal opens at the bottom, already inside the project folder.

### 4. Set up the backend (once)

In the terminal, run each line:

```powershell
cd backend
```
```powershell
python -m venv .venv
```
```powershell
.venv\Scripts\Activate.ps1
```
You should now see `(.venv)` at the start of the line. Then install the packages (this takes a few minutes):
```powershell
pip install -r requirements.txt
```

### 5. Add your API key

Create your private settings file from the example:
```powershell
copy .env.example .env.local
```
Open `backend\.env.local` in VS Code and replace the placeholder on this line with your new key:
```
LLM_API_KEY=YOUR_REPLACEMENT_API_KEY
```
Save the file. That is the only place the key goes: never in the frontend, never in a file you commit or share. `.env.local` is already ignored by git. (A free Gemini key: https://aistudio.google.com/apikey.)

### 6. Start the backend

Still in the same terminal (with `(.venv)` showing):
```powershell
uvicorn app.main:app --reload --port 8000
```
Leave it running. Check it in your browser: http://localhost:8000/api/health should show `"llm_configured": true`. The first start takes about a minute while the knowledge base is indexed.

### 7. Start the frontend

Open a **second** terminal with the **+** button in the terminal panel, then:
```powershell
cd frontend
```
```powershell
npm install
```
```powershell
npm run dev
```
`npm install` may print warnings about peer dependencies; they are harmless.

### 8. Open the app

Go to **http://localhost:3000**.

### Every time after that

- **Terminal 1:** `cd backend`, then `.venv\Scripts\Activate.ps1`, then `uvicorn app.main:app --reload --port 8000`
- **Terminal 2:** `cd frontend`, then `npm run dev`

### Troubleshooting

| What you see | What to do |
|---|---|
| `Activate.ps1 cannot be loaded because running scripts is disabled` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, answer `Y`, then activate again. Or use Command Prompt and run `.venv\Scripts\activate.bat`. |
| `python` is not recognised | Reinstall Python with "Add python.exe to PATH" ticked, or use `py -m venv .venv`. |
| `npm` is not recognised | Install Node.js, then close and reopen VS Code. |
| "Can't reach the BRIEFLY AI engine" in the app | The backend in Terminal 1 isn't running, or it stopped with an error. Start it again. |
| `"llm_configured": false`, or "The AI engine is not configured" | The file must be named exactly `.env.local` and be inside `backend`. Check the `LLM_API_KEY=` line, save, and restart the backend. |
| "API key was rejected" | The key is wrong or revoked. Create a new one and paste it into `backend\.env.local`. |
| "The AI engine is busy" (429 / 503) | The free tier is rate-limited. Wait a few seconds and press **Try again**. |
| Port 8000 or 3000 already in use | Close the old terminal that is still running the app, or use another port (for the backend, also set `NEXT_PUBLIC_API_URL` in `frontend\.env.local`). |
| The 3D world doesn't appear | Your browser or device has WebGL turned off. The app automatically shows an illustrated version instead; everything else works the same. |

---

## What you can do in the app

1. **Welcome**: a floating 3D island world with Brie, the companion character. The scenery changes with the kind of project (café, campus, festival, supply, marketing, product launch, software, travel, healthcare, retail, or a general fallback). Drag to turn it.
2. **Describe your idea** on a notebook-style canvas, or start from one of **10 inspiration examples** (they fill the canvas; nothing is sent until you choose). The world on the right adapts as you type.
3. **Five personalised questions** on a stepping-stone path, each with "Not decided yet" and room for your own answer.
4. **Agent council in 3D**: six distinct agents (Navigator, Collector, Fog Spotter, Balancer, Guardian, Questioner) that move only while they are actually working, driven by real progress events.
5. **Clarity World**: your analysis as an archipelago. Confirmed requirements are lit buildings, unclear ones half-built frames, missing decisions empty plots, conflicts clashing slabs, risks warning beacons, and dependencies the bridges. Select an island for its key items and evidence.
6. **Brief Studio**: a layered, editable brief (overview, original request, your answers, nine finding sections) with progressive disclosure, autosave, copy all or per section, restore, and reanalyse.
7. **Requirement Graph**: your project at the centre with typed nodes in orbit; relationship types (related to, depends on, conflicts with, risk to) are drawn differently. Pan, zoom, fit, filter and select.
8. **Decision Quest**: settle open decisions, grouped by type. Options come from the Decision Guide agent; your choice is sent with the next analysis as your own answer, so it can become evidence.
9. **Toolkit**:
   - **Brief Health Check**: coverage, open decisions, high risks, deliverables and blocked dependencies, each judged by visible rules (deliberately no overall readiness score).
   - **Smart Deliverable Builder**: the Deliverable Builder agent turns confirmed requirements into deliverables (each must cite a confirmed requirement). Edit, prioritise, group by phase, tick off, export `.md` / `.csv`.
   - **Scope Guard**: the Scope Guard agent classifies a proposed addition as already covered, related, new, or scope-expanding, with its likely impact. You accept or reject; accepted additions are re-analysed as your own words.
   - **Client Question Pack**: every open question phrased for a client; select, edit, copy, download or print.
   - **Project Snapshot**: a one-glance summary to copy, download or print.
10. **History**: every analysed project in this browser, with timestamps, its last five analyses, what changed between them, reopen and restore.
11. **Two worlds**: *Dreamy Clarity* (light) and *After Hours* (dark), switched with a full-screen wave that also re-lights the 3D scenes. Your page and inputs are kept. `prefers-reduced-motion` is respected.

## How the analysis works

| Stage | Component | Type |
|---|---|---|
| 0 | Knowledge retrieval: LlamaIndex + ChromaDB + all-MiniLM-L6-v2 (ONNX) over `backend/knowledge_base/*.md`, plus a coverage check | deterministic |
| 1 | **Intent Agent** | LLM |
| 2 | **Requirement Extraction** and **Ambiguity** agents, in parallel | LLM |
| 3 | **Contradiction** and **Technical Risk** agents, in parallel | LLM |
| 4 | **Clarification Agent**: prioritised follow-ups and next steps | LLM |
| 5 | **Validator**: quote verification (exact, normalised, fuzzy), status gate, ID validation, clarity score, graph | deterministic |

Supporting agents: **Decision Guide** (options for open decisions), **Scope Guard**, **Deliverable Builder**. Every agent returns structured output validated by Pydantic; request text is passed as delimited data, never as instructions. A requirement whose quote cannot be found in your text is downgraded to *Unclear*. Invented IDs are dropped everywhere (knowledge-base references, conflicts, dependencies, deliverables, scope links).

The **clarity score** is `confirmed ÷ (confirmed + unclear + missing + unresolved conflicts)`: an indicative measure of requirement coverage, not a guarantee of quality or completeness.

## Project structure

```
backend/
  app/
    main.py            FastAPI routes: /api/health, /api/clarify, /api/analyze (SSE),
                       /api/decision-options, /api/scope-check, /api/deliverables
    orchestrator.py    the six-agent pipeline
    validator.py       evidence gate, ids, score, graph
    scene.py           project-type -> 3D scene classifier
    agents/            intent, extraction, ambiguity, contradiction, risk, clarification,
                       decisions (Decision Guide), scope (Scope Guard + Deliverable Builder)
    llm.py, llm_gemini.py   provider-agnostic LLM layer (Gemini or Claude)
    rag/               LlamaIndex + ChromaDB knowledge base
  knowledge_base/      curated checklists (markdown)
  tests/               pytest suite + UI fixture generator
frontend/
  src/components/
    three/             3D worlds (React Three Fiber): World, Brie3D, scenes, Council3D, ClarityWorld3D
    stages/            Welcome, IdeaInput, Thinking, Questions, AgentsRun, ClarityWorld, BriefStudio, RequirementGraph
    features/          DecisionQuest, HealthCheck, DeliverableBuilder, ScopeGuard, QuestionPack, Snapshot, History
    world/             illustrated (SVG) fallbacks when WebGL is unavailable
  e2e/walkthrough.mjs  Playwright journey test (fixtures in e2e/fixtures)
```

## Tests

```powershell
cd backend
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
python -m pytest -q
```

The browser walkthrough (needs the frontend running and Playwright installed) replays recorded API responses that were produced by the real backend pipeline with a scripted test double:

```powershell
cd frontend
node e2e/walkthrough.mjs
```

## Security

- The API key lives only in `backend/.env.local` (or `backend/.env`, or a host environment variable). Both files are git-ignored.
- All AI calls happen on the server. The frontend never sees the key; `NEXT_PUBLIC_API_URL` is the only frontend variable and contains no secret.
- Projects and History are stored in your browser's local storage only. Nothing is shared publicly; exports are files you choose to send.
