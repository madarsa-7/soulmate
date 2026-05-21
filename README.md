# Soulmate AGI — Digital Companion

An emotionally-aware digital companion that understands your emotions, remembers past conversations via vector similarity search (PostgreSQL + pgvector), maintains a personal diary for context-aware responses, and provides emotional analytics.

## Tech Stack

- **Frontend**: React + Vite
- **Backend**: Python FastAPI
- **Embeddings**: sentence-transformers (all-MiniLM-L6-v2)
- **Emotion Detection**: HuggingFace RoBERTa (GoEmotions - 28 categories)
- **LLM Chat**: Google Gemini API
- **Database**: PostgreSQL + pgvector
- **Charts**: Chart.js

## Prerequisites

- Python 3.9+
- Node.js 18+
- PostgreSQL 15+ with pgvector extension
- Google Gemini API key (free from https://aistudio.google.com/)

## Setup

### 1. Database

```sql
-- Create database
CREATE DATABASE soulmate_agi;

-- Connect to it and enable pgvector
\c soulmate_agi
CREATE EXTENSION vector;
```

### 2. Environment Variables

Edit `.env` in the project root:

```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/soulmate_agi
GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Backend

```bash
pip install -r server/requirements.txt
uvicorn server.main:app --reload --port 8000
```

The server will auto-create tables and download ML models on first start (~600MB, cached after).

### 4. Frontend

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Features

- **💬 Emotional Chat** — AI companion that detects your emotions and responds empathetically
- **🧠 Memory** — Vector similarity search retrieves relevant past conversations
- **📔 Personal Diary** — Journal with semantic search; diary context informs chat
- **📊 Analytics** — Emotion trends, chat activity, diary streaks, AI weekly summary
- **🔍 Semantic Search** — Find diary entries by meaning, not just keywords
