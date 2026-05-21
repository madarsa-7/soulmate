from fastapi import APIRouter, HTTPException
from server.models import ChatRequest, ChatResponse, EmotionResult, MessageOut
from server.database import execute_query, execute_insert
from server.services.embedding_service import generate_embedding
from server.services.emotion_service import detect_emotion
from server.services.chat_service import get_chat_response
import uuid

router = APIRouter(prefix="/api/chat", tags=["chat"])


# ─── Session Management ────────────────────────────────────────

@router.get("/sessions")
async def list_sessions():
    """List all chat sessions with preview info."""
    sessions = execute_query(
        """
        SELECT
            cs.id,
            cs.title,
            cs.created_at,
            cs.updated_at,
            COUNT(m.id) AS message_count,
            (SELECT content FROM messages WHERE session_id = cs.id AND role = 'user' ORDER BY created_at ASC LIMIT 1) AS preview
        FROM chat_sessions cs
        LEFT JOIN messages m ON m.session_id = cs.id
        GROUP BY cs.id
        ORDER BY cs.updated_at DESC
        """
    ) or []
    return {"sessions": sessions}


@router.post("/sessions")
async def create_session():
    """Create a new chat session."""
    session_id = str(uuid.uuid4())[:12]
    execute_insert(
        "INSERT INTO chat_sessions (id, title) VALUES (%s, %s)",
        (session_id, "New Chat")
    )
    return {"session_id": session_id, "title": "New Chat"}


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    """Delete a chat session and all its messages."""
    execute_query(
        "DELETE FROM messages WHERE session_id = %s",
        (session_id,)
    )
    execute_query(
        "DELETE FROM chat_sessions WHERE id = %s",
        (session_id,)
    )
    return {"status": "ok", "message": "Session deleted"}


# ─── Chat Messages ─────────────────────────────────────────────

@router.post("/", response_model=ChatResponse)
async def send_message(req: ChatRequest):
    """Process a chat message: detect emotion, search memories, call Gemini, store everything."""

    # Ensure session exists
    existing = execute_query(
        "SELECT id FROM chat_sessions WHERE id = %s", (req.session_id,)
    )
    if not existing:
        execute_insert(
            "INSERT INTO chat_sessions (id, title) VALUES (%s, %s)",
            (req.session_id, "New Chat")
        )

    # 1. Detect emotion
    emotion_data = detect_emotion(req.message)

    # 2. Generate embedding for user message
    user_embedding = generate_embedding(req.message)

    # 3. Vector search: find top-5 similar past messages
    similar_messages = execute_query(
        """
        SELECT id, role, content, emotion, created_at,
               1 - (embedding <=> %s::vector) AS similarity
        FROM messages
        WHERE embedding IS NOT NULL
        ORDER BY embedding <=> %s::vector
        LIMIT 5
        """,
        (user_embedding, user_embedding)
    ) or []

    # Filter out low-similarity results
    similar_messages = [m for m in similar_messages if m.get("similarity", 0) > 0.3]

    # 4. Vector search: find top-3 relevant diary entries
    diary_context = execute_query(
        """
        SELECT id, title, content, mood, created_at,
               1 - (embedding <=> %s::vector) AS similarity
        FROM diary_entries
        WHERE embedding IS NOT NULL
        ORDER BY embedding <=> %s::vector
        LIMIT 3
        """,
        (user_embedding, user_embedding)
    ) or []

    diary_context = [d for d in diary_context if d.get("similarity", 0) > 0.25]

    # 5. Get recent messages for conversation continuity
    recent_messages = execute_query(
        """
        SELECT role, content FROM messages
        WHERE session_id = %s
        ORDER BY created_at DESC
        LIMIT 10
        """,
        (req.session_id,)
    ) or []
    recent_messages.reverse()

    # 6. Call Gemini with full context
    ai_response = await get_chat_response(
        user_message=req.message,
        emotion_data=emotion_data,
        similar_messages=similar_messages,
        diary_context=diary_context,
        recent_messages=recent_messages
    )

    # 7. Generate embedding for AI response
    ai_embedding = generate_embedding(ai_response)

    # 8. Store user message
    execute_insert(
        """
        INSERT INTO messages (role, content, emotion, emotion_score, embedding, session_id)
        VALUES ('user', %s, %s, %s, %s::vector, %s)
        RETURNING id
        """,
        (req.message, emotion_data["emotion"], emotion_data["score"],
         user_embedding, req.session_id)
    )

    # 9. Store AI response
    execute_insert(
        """
        INSERT INTO messages (role, content, embedding, session_id)
        VALUES ('assistant', %s, %s::vector, %s)
        RETURNING id
        """,
        (ai_response, ai_embedding, req.session_id)
    )

    # 10. Log emotion
    execute_insert(
        """
        INSERT INTO emotion_logs (emotion, score, source)
        VALUES (%s, %s, 'chat')
        """,
        (emotion_data["emotion"], emotion_data["score"])
    )

    # 11. Auto-title session from the first user message
    msg_count = execute_query(
        "SELECT COUNT(*) as count FROM messages WHERE session_id = %s AND role = 'user'",
        (req.session_id,)
    )
    if msg_count and msg_count[0]["count"] == 1:
        title = req.message[:60] + ("..." if len(req.message) > 60 else "")
        execute_query(
            "UPDATE chat_sessions SET title = %s WHERE id = %s",
            (title, req.session_id)
        )

    # Update session timestamp
    execute_query(
        "UPDATE chat_sessions SET updated_at = NOW() WHERE id = %s",
        (req.session_id,)
    )

    return ChatResponse(
        response=ai_response,
        emotion=EmotionResult(
            emotion=emotion_data["emotion"],
            score=emotion_data["score"],
            all_emotions=emotion_data.get("all_emotions")
        ),
        memories_used=len(similar_messages),
        diary_context_used=len(diary_context)
    )


@router.get("/history")
async def get_history(session_id: str = "default", page: int = 1, limit: int = 50):
    """Get paginated chat history."""
    offset = (page - 1) * limit
    messages = execute_query(
        """
        SELECT id, role, content, emotion, emotion_score, created_at
        FROM messages
        WHERE session_id = %s
        ORDER BY created_at ASC
        LIMIT %s OFFSET %s
        """,
        (session_id, limit, offset)
    ) or []

    total = execute_query(
        "SELECT COUNT(*) as count FROM messages WHERE session_id = %s",
        (session_id,)
    )
    total_count = total[0]["count"] if total else 0

    return {
        "messages": messages,
        "total": total_count,
        "page": page,
        "limit": limit
    }


@router.delete("/history")
async def clear_history(session_id: str = "default"):
    """Clear chat history for a session."""
    execute_query(
        "DELETE FROM messages WHERE session_id = %s",
        (session_id,)
    )
    return {"status": "ok", "message": "Chat history cleared"}
