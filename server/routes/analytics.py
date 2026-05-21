from fastapi import APIRouter
from server.database import execute_query
from server.services.chat_service import get_chat_response

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/emotions")
async def get_emotion_distribution(days: int = 30):
    """Get emotion distribution over a time range."""
    
    data = execute_query(
        """
        SELECT emotion, COUNT(*) as count,
               DATE(created_at) as date
        FROM emotion_logs
        WHERE created_at >= NOW() - make_interval(days => %s)
        GROUP BY emotion, DATE(created_at)
        ORDER BY date ASC
        """,
        (days,)
    ) or []
    
    # Also get overall distribution
    totals = execute_query(
        """
        SELECT emotion, COUNT(*) as count
        FROM emotion_logs
        WHERE created_at >= NOW() - make_interval(days => %s)
        GROUP BY emotion
        ORDER BY count DESC
        """,
        (days,)
    ) or []
    
    return {"timeline": data, "totals": totals, "days": days}


@router.get("/activity")
async def get_activity(days: int = 30):
    """Get chat activity over time."""
    
    data = execute_query(
        """
        SELECT DATE(created_at) as date, COUNT(*) as message_count
        FROM messages
        WHERE created_at >= NOW() - make_interval(days => %s)
        AND role = 'user'
        GROUP BY DATE(created_at)
        ORDER BY date ASC
        """,
        (days,)
    ) or []
    
    return {"activity": data, "days": days}


@router.get("/streak")
async def get_diary_streak():
    """Get diary entry streak data for the last 90 days."""
    
    data = execute_query(
        """
        SELECT DATE(created_at) as date, COUNT(*) as entry_count
        FROM diary_entries
        WHERE created_at >= NOW() - INTERVAL '90 days'
        GROUP BY DATE(created_at)
        ORDER BY date ASC
        """
    ) or []
    
    # Calculate current streak
    from datetime import date, timedelta
    entry_dates = set(str(d["date"]) for d in data)
    streak = 0
    check_date = date.today()
    while str(check_date) in entry_dates:
        streak += 1
        check_date -= timedelta(days=1)
    
    return {"days": data, "current_streak": streak}


@router.get("/summary")
async def get_weekly_summary():
    """Generate an AI-powered weekly emotional summary."""
    
    # Get this week's emotions
    emotions = execute_query(
        """
        SELECT emotion, COUNT(*) as count, source
        FROM emotion_logs
        WHERE created_at >= NOW() - INTERVAL '7 days'
        GROUP BY emotion, source
        ORDER BY count DESC
        """
    ) or []
    
    # Get this week's message count
    msg_count = execute_query(
        """
        SELECT COUNT(*) as count FROM messages
        WHERE created_at >= NOW() - INTERVAL '7 days' AND role = 'user'
        """
    )
    
    # Get this week's diary entries
    diary_count = execute_query(
        """
        SELECT COUNT(*) as count FROM diary_entries
        WHERE created_at >= NOW() - INTERVAL '7 days'
        """
    )
    
    total_messages = msg_count[0]["count"] if msg_count else 0
    total_diary = diary_count[0]["count"] if diary_count else 0
    
    # Build summary context for Gemini
    emotion_summary = ", ".join(
        f"{e['emotion']} ({e['count']} times)" for e in emotions[:10]
    )
    
    if emotions:
        summary_prompt = (
            f"Generate a brief, warm, personal weekly emotional summary for the user. "
            f"This week they sent {total_messages} messages and wrote {total_diary} diary entries. "
            f"Their emotional distribution was: {emotion_summary}. "
            f"Keep it to 3-4 sentences. Be encouraging and insightful. "
            f"Don't use bullet points. Speak directly to them in second person."
        )
        
        summary = await get_chat_response(
            user_message=summary_prompt,
            emotion_data={"emotion": "neutral", "score": 1.0},
        )
    else:
        summary = "Not enough data yet for a weekly summary. Keep chatting and journaling — I'll have insights for you soon! 📊"
    
    return {
        "summary": summary,
        "total_messages": total_messages,
        "total_diary_entries": total_diary,
        "top_emotions": emotions[:5],
        "current_streak": 0
    }


@router.get("/top-emotions")
async def get_top_emotions(days: int = 30, limit: int = 10):
    """Get top emotions over a time range."""
    
    data = execute_query(
        """
        SELECT emotion, COUNT(*) as count,
               ROUND(AVG(score)::numeric, 3) as avg_score
        FROM emotion_logs
        WHERE created_at >= NOW() - make_interval(days => %s)
        GROUP BY emotion
        ORDER BY count DESC
        LIMIT %s
        """,
        (days, limit)
    ) or []
    
    return {"emotions": data, "days": days}
