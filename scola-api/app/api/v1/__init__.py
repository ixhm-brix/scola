from fastapi import APIRouter

from app.api.v1.routes import (
    auth,
    users,
    schools,
    academic_years,
    terms,
    classes,
    subjects,
    staff,
    students,
    guardians,
    attendance,
    grades,
    invoices,
    payments,
    discipline,
    parent,
    settings as settings_route,
)

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(users.router, prefix="/users", tags=["users"])
api_router.include_router(schools.router, prefix="/schools", tags=["schools"])
api_router.include_router(academic_years.router, prefix="/academic-years", tags=["academic-years"])
api_router.include_router(terms.router, prefix="/terms", tags=["terms"])
api_router.include_router(classes.router, prefix="/classes", tags=["classes"])
api_router.include_router(subjects.router, prefix="/subjects", tags=["subjects"])
api_router.include_router(staff.router, prefix="/staff", tags=["staff"])
api_router.include_router(students.router, prefix="/students", tags=["students"])
api_router.include_router(guardians.router, prefix="/guardians", tags=["guardians"])
api_router.include_router(attendance.router, prefix="/attendance", tags=["attendance"])
api_router.include_router(grades.router, prefix="/grades", tags=["grades"])
api_router.include_router(invoices.router, prefix="/invoices", tags=["invoices"])
api_router.include_router(payments.router, prefix="/payments", tags=["payments"])
api_router.include_router(discipline.router, prefix="/discipline", tags=["discipline"])
api_router.include_router(parent.router, prefix="/parent", tags=["parent"])
api_router.include_router(settings_route.router, prefix="/settings", tags=["settings"])
