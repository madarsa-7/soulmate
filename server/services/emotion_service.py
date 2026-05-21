from transformers import pipeline

_classifier = None

# Mapping from GoEmotions 28 categories to simplified display emotions
EMOTION_MAP = {
    "admiration": "admiration",
    "amusement": "joy",
    "anger": "anger",
    "annoyance": "anger",
    "approval": "approval",
    "caring": "love",
    "confusion": "confusion",
    "curiosity": "curiosity",
    "desire": "desire",
    "disappointment": "sadness",
    "disapproval": "disapproval",
    "disgust": "disgust",
    "embarrassment": "embarrassment",
    "excitement": "excitement",
    "fear": "fear",
    "gratitude": "gratitude",
    "grief": "sadness",
    "joy": "joy",
    "love": "love",
    "nervousness": "fear",
    "optimism": "optimism",
    "pride": "pride",
    "realization": "surprise",
    "relief": "relief",
    "remorse": "sadness",
    "sadness": "sadness",
    "surprise": "surprise",
    "neutral": "neutral",
}

EMOTION_EMOJIS = {
    "joy": "😊",
    "sadness": "😢",
    "anger": "😠",
    "fear": "😰",
    "surprise": "😲",
    "love": "❤️",
    "gratitude": "🙏",
    "excitement": "🎉",
    "neutral": "😐",
    "confusion": "😕",
    "curiosity": "🤔",
    "admiration": "🌟",
    "approval": "👍",
    "disapproval": "👎",
    "disgust": "🤢",
    "embarrassment": "😳",
    "desire": "✨",
    "optimism": "🌈",
    "pride": "💪",
    "relief": "😌",
}


def get_classifier():
    global _classifier
    if _classifier is None:
        print("🔄 Loading emotion detection model (roberta-base-go_emotions)...")
        _classifier = pipeline(
            "text-classification",
            model="SamLowe/roberta-base-go_emotions",
            top_k=5,
            device=-1  # CPU
        )
        print("✅ Emotion detection model loaded")
    return _classifier


def detect_emotion(text: str) -> dict:
    """
    Detect the primary emotion in the given text.
    Returns: { emotion: str, score: float, emoji: str, all_emotions: list }
    """
    classifier = get_classifier()
    results = classifier(text[:512])  # Limit input length
    
    if not results or not results[0]:
        return {
            "emotion": "neutral",
            "score": 1.0,
            "emoji": "😐",
            "all_emotions": []
        }
    
    predictions = results[0]
    
    # Map to simplified emotions
    top = predictions[0]
    mapped_emotion = EMOTION_MAP.get(top["label"], top["label"])
    emoji = EMOTION_EMOJIS.get(mapped_emotion, "😐")
    
    all_emotions = [
        {
            "emotion": EMOTION_MAP.get(p["label"], p["label"]),
            "raw_label": p["label"],
            "score": round(p["score"], 4),
            "emoji": EMOTION_EMOJIS.get(EMOTION_MAP.get(p["label"], p["label"]), "😐")
        }
        for p in predictions
    ]
    
    return {
        "emotion": mapped_emotion,
        "score": round(top["score"], 4),
        "emoji": emoji,
        "all_emotions": all_emotions
    }
