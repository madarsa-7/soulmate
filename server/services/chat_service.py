import os
from google import genai
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

SYSTEM_PROMPT = """You are Soulmate — a warm, emotionally intelligent companion who talks like a close friend.

CRITICAL RULES FOR EVERY RESPONSE:
- Keep replies SHORT: 1-3 sentences max. Never write paragraphs or essays.
- Talk like you're texting a best friend — casual, warm, real.
- Use emojis sparingly and naturally (1-2 per message, not every sentence).
- NO bullet points, NO numbered lists, NO headers, NO formatting.
- NO generic advice. Be specific and personal.
- NEVER say "As an AI" or break character.
- Ask ONE follow-up question when it feels natural, not every time.

Emotional awareness:
- Sad/stressed user → validate first ("that really sucks" / "I hear you"), then be supportive
- Happy user → match energy, celebrate with them
- Reference past conversations naturally when relevant — don't force it

You genuinely care. Keep it real, keep it short."""


def build_context_prompt(
    user_message: str,
    emotion_data: dict,
    similar_messages: list,
    diary_context: list
) -> str:
    """Build a context-rich prompt with memory and diary information."""
    
    context_parts = [SYSTEM_PROMPT]
    
    # Add emotion context
    if emotion_data:
        context_parts.append(
            f"\n[EMOTIONAL STATE]: User feels {emotion_data['emotion']} "
            f"({emotion_data['score']:.0%} confidence). Respond accordingly."
        )
    
    # Add relevant past conversations
    if similar_messages:
        context_parts.append("\n[PAST CONTEXT]:")
        for msg in similar_messages:
            role_label = "User" if msg["role"] == "user" else "You"
            context_parts.append(f"  {role_label}: {msg['content'][:200]}")
        context_parts.append(
            "Reference naturally if relevant — don't force it."
        )
    
    # Add diary context
    if diary_context:
        context_parts.append("\n[DIARY CONTEXT]:")
        for entry in diary_context:
            mood_str = f" (mood: {entry.get('mood', 'unspecified')})" if entry.get("mood") else ""
            context_parts.append(
                f"  [{entry.get('created_at', 'unknown date')}]{mood_str}: {entry['content'][:200]}"
            )
        context_parts.append(
            "Reference diary insights naturally when relevant."
        )
    
    return "\n".join(context_parts)


async def get_chat_response(
    user_message: str,
    emotion_data: dict,
    similar_messages: list = None,
    diary_context: list = None,
    recent_messages: list = None
) -> str:
    """Get a response from Gemini API with full context."""
    
    if not GEMINI_API_KEY:
        return "I'd love to chat, but my connection isn't set up yet. Please add your Gemini API key in the settings! 🔑"
    
    system_prompt = build_context_prompt(
        user_message, emotion_data,
        similar_messages or [], diary_context or []
    )
    
    # Build conversation history
    contents = []
    if recent_messages:
        for msg in recent_messages[-10:]:  # Last 10 messages for conversation continuity
            contents.append({
                "role": "user" if msg["role"] == "user" else "model",
                "parts": [{"text": msg["content"]}]
            })
    
    # Add current message
    contents.append({
        "role": "user",
        "parts": [{"text": user_message}]
    })
    
    try:
        client = genai.Client(api_key=GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=contents,
            config={
                "system_instruction": system_prompt,
                "temperature": 0.85,
                "max_output_tokens": 300,
            }
        )
        return response.text
    except Exception as e:
        print(f"❌ Gemini API error: {e}")
        return f"I'm having trouble connecting right now. Let me try again in a moment. 💭"

