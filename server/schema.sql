CREATE EXTENSION IF NOT EXISTS vector;

-- Chat sessions
CREATE TABLE IF NOT EXISTS chat_sessions (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(200) DEFAULT 'New Chat',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages with vector embeddings
CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    emotion VARCHAR(50),
    emotion_score FLOAT,
    embedding vector(384),
    session_id VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Personal diary entries
CREATE TABLE IF NOT EXISTS diary_entries (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200),
    content TEXT NOT NULL,
    mood VARCHAR(30),
    tags TEXT[] DEFAULT '{}',
    embedding vector(384),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Emotion logs for analytics
CREATE TABLE IF NOT EXISTS emotion_logs (
    id SERIAL PRIMARY KEY,
    emotion VARCHAR(50) NOT NULL,
    score FLOAT NOT NULL,
    source VARCHAR(20) DEFAULT 'chat',
    reference_id INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- HNSW indexes for fast vector similarity search
CREATE INDEX IF NOT EXISTS idx_messages_embedding ON messages USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_diary_embedding ON diary_entries USING hnsw (embedding vector_cosine_ops);
CREATE INDEX IF NOT EXISTS idx_emotion_logs_created ON emotion_logs (created_at);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages (created_at);
CREATE INDEX IF NOT EXISTS idx_messages_session ON messages (session_id);
CREATE INDEX IF NOT EXISTS idx_diary_created ON diary_entries (created_at);
