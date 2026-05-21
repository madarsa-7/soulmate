from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


# ─── Chat Models ────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = "default"


class EmotionResult(BaseModel):
    emotion: str
    score: float
    all_emotions: Optional[List[dict]] = None


class ChatResponse(BaseModel):
    response: str
    emotion: EmotionResult
    memories_used: int
    diary_context_used: int


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    emotion: Optional[str] = None
    emotion_score: Optional[float] = None
    created_at: datetime


# ─── Diary Models ───────────────────────────────────────────
class DiaryCreate(BaseModel):
    title: Optional[str] = None
    content: str
    mood: Optional[str] = None
    tags: Optional[List[str]] = []


class DiaryUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    mood: Optional[str] = None
    tags: Optional[List[str]] = None


class DiaryOut(BaseModel):
    id: int
    title: Optional[str] = None
    content: str
    mood: Optional[str] = None
    tags: List[str] = []
    created_at: datetime
    updated_at: datetime


# ─── Analytics Models ───────────────────────────────────────
class EmotionTimePoint(BaseModel):
    date: str
    emotion: str
    count: int


class ActivityPoint(BaseModel):
    date: str
    message_count: int


class StreakDay(BaseModel):
    date: str
    has_entry: bool


class AnalyticsSummary(BaseModel):
    total_messages: int
    total_diary_entries: int
    top_emotions: List[dict]
    current_streak: int
    weekly_summary: Optional[str] = None
