from fastapi import APIRouter, HTTPException
from server.models import DiaryCreate, DiaryUpdate, DiaryOut
from server.database import execute_query, execute_insert
from server.services.embedding_service import generate_embedding
from server.services.emotion_service import detect_emotion

router = APIRouter(prefix="/api/diary", tags=["diary"])


@router.post("/")
async def create_entry(entry: DiaryCreate):
    """Create a new diary entry with embedding."""
    
    # Generate embedding for semantic search
    embedding = generate_embedding(entry.content)
    
    # Detect emotion (used for both auto-mood and logging)
    emotion_data = detect_emotion(entry.content)
    
    # Auto-detect emotion if no mood specified
    mood = entry.mood
    if not mood:
        mood = emotion_data.get("emoji", "") + " " + emotion_data.get("emotion", "neutral")
    
    result = execute_insert(
        """
        INSERT INTO diary_entries (title, content, mood, tags, embedding)
        VALUES (%s, %s, %s, %s, %s::vector)
        RETURNING id, title, content, mood, tags, created_at, updated_at
        """,
        (entry.title, entry.content, mood, entry.tags or [], embedding)
    )
    
    # Log emotion
    execute_insert(
        """
        INSERT INTO emotion_logs (emotion, score, source, reference_id)
        VALUES (%s, %s, 'diary', %s)
        """,
        (emotion_data["emotion"], emotion_data["score"], result["id"])
    )
    
    return result


@router.get("/")
async def list_entries(page: int = 1, limit: int = 20):
    """List diary entries, newest first."""
    offset = (page - 1) * limit
    
    entries = execute_query(
        """
        SELECT id, title, content, mood, tags, created_at, updated_at
        FROM diary_entries
        ORDER BY created_at DESC
        LIMIT %s OFFSET %s
        """,
        (limit, offset)
    ) or []
    
    total = execute_query("SELECT COUNT(*) as count FROM diary_entries")
    total_count = total[0]["count"] if total else 0
    
    return {
        "entries": entries,
        "total": total_count,
        "page": page,
        "limit": limit
    }


@router.get("/search")
async def search_entries(q: str, limit: int = 10):
    """Semantic search through diary entries using vector similarity."""
    
    query_embedding = generate_embedding(q)
    
    results = execute_query(
        """
        SELECT id, title, content, mood, tags, created_at, updated_at,
               1 - (embedding <=> %s::vector) AS similarity
        FROM diary_entries
        WHERE embedding IS NOT NULL
        ORDER BY embedding <=> %s::vector
        LIMIT %s
        """,
        (query_embedding, query_embedding, limit)
    ) or []
    
    # Filter low relevance
    results = [r for r in results if r.get("similarity", 0) > 0.2]
    
    return {"results": results, "query": q}


@router.get("/{entry_id}")
async def get_entry(entry_id: int):
    """Get a single diary entry."""
    result = execute_query(
        """
        SELECT id, title, content, mood, tags, created_at, updated_at
        FROM diary_entries WHERE id = %s
        """,
        (entry_id,)
    )
    if not result:
        raise HTTPException(status_code=404, detail="Entry not found")
    return result[0]


@router.put("/{entry_id}")
async def update_entry(entry_id: int, entry: DiaryUpdate):
    """Update a diary entry and re-embed."""
    
    # Get existing entry
    existing = execute_query(
        "SELECT * FROM diary_entries WHERE id = %s", (entry_id,)
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Entry not found")
    
    existing = existing[0]
    new_content = entry.content or existing["content"]
    new_title = entry.title if entry.title is not None else existing["title"]
    new_mood = entry.mood if entry.mood is not None else existing["mood"]
    new_tags = entry.tags if entry.tags is not None else existing["tags"]
    
    # Re-generate embedding if content changed
    embedding = generate_embedding(new_content) if entry.content else None
    
    if embedding:
        result = execute_insert(
            """
            UPDATE diary_entries
            SET title = %s, content = %s, mood = %s, tags = %s,
                embedding = %s::vector, updated_at = NOW()
            WHERE id = %s
            RETURNING id, title, content, mood, tags, created_at, updated_at
            """,
            (new_title, new_content, new_mood, new_tags, embedding, entry_id)
        )
    else:
        result = execute_insert(
            """
            UPDATE diary_entries
            SET title = %s, mood = %s, tags = %s, updated_at = NOW()
            WHERE id = %s
            RETURNING id, title, content, mood, tags, created_at, updated_at
            """,
            (new_title, new_mood, new_tags, entry_id)
        )
    
    return result


@router.delete("/{entry_id}")
async def delete_entry(entry_id: int):
    """Delete a diary entry."""
    existing = execute_query(
        "SELECT id FROM diary_entries WHERE id = %s", (entry_id,)
    )
    if not existing:
        raise HTTPException(status_code=404, detail="Entry not found")
    
    execute_query("DELETE FROM diary_entries WHERE id = %s", (entry_id,))
    execute_query(
        "DELETE FROM emotion_logs WHERE source = 'diary' AND reference_id = %s",
        (entry_id,)
    )
    
    return {"status": "ok", "message": "Entry deleted"}
