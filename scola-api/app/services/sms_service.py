from app.core.config import settings


async def send_sms(phone: str, message: str) -> dict:
    """Stub SMS sender. Wire to a real provider (Africa's Talking, Twilio, etc.)."""
    return {
        "to": phone,
        "from": settings.SMS_SENDER_ID,
        "message": message,
        "status": "queued" if settings.SMS_API_KEY else "skipped:no_api_key",
    }
