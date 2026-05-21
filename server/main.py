from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from server.database import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: initialize DB schema and preload ML models."""
    print("🚀 Starting Soulmate AGI server...")
    
    # Initialize database
    init_db()
    
    # Preload models (so first request isn't slow)
    print("🔄 Preloading ML models...")
    from server.services.embedding_service import get_model
    from server.services.emotion_service import get_classifier
    get_model()
    get_classifier()
    print("✅ All models loaded and ready!")
    
    yield
    
    print("👋 Shutting down Soulmate AGI server...")


app = FastAPI(
    title="Soulmate AGI",
    description="Your emotionally intelligent digital companion",
    version="1.0.0",
    lifespan=lifespan
)

# CORS for Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routes
from server.routes.chat import router as chat_router
from server.routes.diary import router as diary_router
from server.routes.analytics import router as analytics_router

app.include_router(chat_router)
app.include_router(diary_router)
app.include_router(analytics_router)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "Soulmate AGI", "version": "1.0.0"}
