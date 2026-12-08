---
title: BRIEFLY AI API
emoji: 🧭
colorFrom: purple
colorTo: pink
sdk: docker
app_port: 8000
pinned: false
---

# BRIEFLY AI backend (Hugging Face Space)

This Space runs the BRIEFLY AI FastAPI backend from `Dockerfile`.

Set these in **Settings → Variables and secrets**:

- Secret `LLM_API_KEY`: your AI key (never put it in a file in this Space)
- Variable `BRIEFLY_CORS_ORIGINS`: your frontend URL, e.g. `https://briefly-ai.vercel.app`

Health check: `https://<your-space>.hf.space/api/health`
