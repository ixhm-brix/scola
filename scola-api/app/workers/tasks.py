from app.workers.celery_app import celery_app


@celery_app.task(name="tasks.send_sms")
def send_sms_task(phone: str, message: str) -> dict:
    return {"phone": phone, "message": message, "status": "queued"}


@celery_app.task(name="tasks.generate_report")
def generate_report_task(report_type: str, params: dict) -> dict:
    return {"report_type": report_type, "params": params, "status": "completed"}
