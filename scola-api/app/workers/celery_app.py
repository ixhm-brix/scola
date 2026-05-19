from celery import Celery
from app.core.config import settings

celery_app = Celery(
    "scola",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)
celery_app.conf.task_serializer = "json"
celery_app.conf.result_serializer = "json"
celery_app.conf.accept_content = ["json"]
celery_app.conf.timezone = "Africa/Kigali"

import app.workers.tasks  # noqa: E402,F401
