"""
Seed the database with realistic Rwandan demo data.

Usage:
    python -m seeds.seed
"""
import asyncio
import random
from datetime import date, timedelta
from decimal import Decimal

from sqlalchemy import delete

from app.core.database import AsyncSessionLocal, Base, engine
from app.core.security import hash_password
from app.models import (
    AcademicYear,
    Attendance,
    AttendanceStatus,
    Gender,
    Grade,
    GradeType,
    Guardian,
    GuardianRelationship,
    Invoice,
    InvoiceStatus,
    Payment,
    PaymentMethod,
    School,
    SchoolClass,
    Staff,
    StaffRole,
    Student,
    Subject,
    TeacherAssignment,
    Term,
    UserPreference,
    Infraction,
    InfractionCategory,
    InfractionSeverity,
    InfractionStatus,
)

FIRST_NAMES_M = [
    "Jean", "Eric", "Patrick", "Emmanuel", "Olivier", "Bosco", "Aimable",
    "Innocent", "Pacifique", "Jean Claude", "Fidele", "Theogene", "Damien",
]
FIRST_NAMES_F = [
    "Marie", "Claudine", "Diane", "Aline", "Sandrine", "Esther", "Solange",
    "Yvette", "Joselyne", "Chantal", "Beatrice", "Liliane", "Gloriose",
]
LAST_NAMES = [
    "Mugisha", "Uwimana", "Habimana", "Ndayisenga", "Niyonsenga", "Mukamana",
    "Kayitesi", "Mukandayisenga", "Nshimiyimana", "Ingabire", "Iradukunda",
    "Hakizimana", "Uwase", "Tuyishime", "Bizimana", "Rwema", "Mutoni",
]

SUBJECTS_PRIMARY = ["Mathematics", "English", "Kinyarwanda", "Science", "Social Studies"]
SUBJECTS_SECONDARY = ["Mathematics", "English", "Physics", "Chemistry", "Biology"]


def rname(gender: Gender) -> tuple[str, str]:
    first = random.choice(FIRST_NAMES_M if gender == Gender.M else FIRST_NAMES_F)
    return first, random.choice(LAST_NAMES)


async def reset_schema() -> None:
    """Nuke and rebuild the `public` schema.

    `drop_all` only drops tables; PostgreSQL ENUM types and other objects can
    linger and cause `invalid input value for enum …` errors when models are
    changed. Dropping the whole schema is the only safe reset for dev.
    """
    from sqlalchemy import text

    async with engine.begin() as conn:
        await conn.execute(text("DROP SCHEMA IF EXISTS public CASCADE"))
        await conn.execute(text("CREATE SCHEMA public"))
        await conn.execute(text("GRANT ALL ON SCHEMA public TO PUBLIC"))
        await conn.run_sync(Base.metadata.create_all)


async def run() -> None:
    await reset_schema()
    async with AsyncSessionLocal() as db:
        # School
        school = School(
            name="Kigali Bright Academy",
            location="Kigali",
            address="KN 3 Ave, Kigali, Rwanda",
            phone="+250 788 000 000",
            email="info@kigalibright.rw",
        )
        db.add(school)
        await db.flush()

        # Academic year + terms
        year = AcademicYear(school_id=school.id, label="2024-2025", is_active=True)
        db.add(year)
        await db.flush()

        terms = [
            Term(year_id=year.id, number=1, start_date=date(2024, 9, 2),
                 end_date=date(2024, 12, 13), is_current=True),
            Term(year_id=year.id, number=2, start_date=date(2025, 1, 13),
                 end_date=date(2025, 4, 4), is_current=False),
            Term(year_id=year.id, number=3, start_date=date(2025, 4, 28),
                 end_date=date(2025, 7, 18), is_current=False),
        ]
        db.add_all(terms)
        await db.flush()
        current_term = terms[0]

        # Classes: P1-P6 and S1-S6
        classes: list[SchoolClass] = []
        for i in range(1, 7):
            classes.append(SchoolClass(year_id=year.id, name=f"P{i}A", level=i, capacity=40))
        for i in range(1, 7):
            classes.append(SchoolClass(year_id=year.id, name=f"S{i}A", level=6 + i, capacity=40))
        db.add_all(classes)
        await db.flush()

        # Subjects per class
        all_subjects: list[Subject] = []
        for cls in classes:
            names = SUBJECTS_PRIMARY if cls.level <= 6 else SUBJECTS_SECONDARY
            for nm in names:
                code = (nm[:3] + cls.name).upper().replace(" ", "")
                all_subjects.append(Subject(class_id=cls.id, name=nm, code=code))
        db.add_all(all_subjects)
        await db.flush()

        # Staff: one per role
        staff_specs = [
            (StaffRole.DIRECTOR, "director@kigalibright.rw", "Jean Claude", "Mugisha"),
            (StaffRole.DOS, "dos@kigalibright.rw", "Marie", "Uwimana"),
            (StaffRole.BURSAR, "bursar@kigalibright.rw", "Patrick", "Habimana"),
            (StaffRole.TEACHER, "teacher@kigalibright.rw", "Aline", "Mukamana"),
            (StaffRole.SECRETARY, "secretary@kigalibright.rw", "Diane", "Iradukunda"),
            (StaffRole.ADMIN, "admin@kigalibright.rw", "Eric", "Niyonsenga"),
        ]
        password_hash = hash_password("Demo@1234")
        staff_records: list[Staff] = []
        for role, email, fn, ln in staff_specs:
            s = Staff(
                school_id=school.id,
                first_name=fn,
                last_name=ln,
                email=email,
                phone="+250 788 100 200",
                hashed_password=password_hash,
                role=role,
            )
            db.add(s)
            staff_records.append(s)
        await db.flush()

        # Preferences
        for s in staff_records:
            db.add(UserPreference(staff_id=s.id))

        teacher = next(s for s in staff_records if s.role == StaffRole.TEACHER)

        # Teacher assignments — assign teacher to first 5 subjects of current term
        for sub in all_subjects[:5]:
            db.add(TeacherAssignment(staff_id=teacher.id, subject_id=sub.id, term_id=current_term.id))

        # Students — 10 per class
        students: list[Student] = []
        reg = 1000
        for cls in classes:
            for _ in range(10):
                gender = random.choice([Gender.M, Gender.F])
                first, last = rname(gender)
                reg += 1
                stu = Student(
                    class_id=cls.id,
                    first_name=first,
                    last_name=last,
                    reg_number=f"KBA-{reg}",
                    date_of_birth=date(2010, random.randint(1, 12), random.randint(1, 28)),
                    gender=gender,
                    enrollment_date=date(2024, 9, 2),
                )
                students.append(stu)
        db.add_all(students)
        await db.flush()

        # Guardians, invoices, payments, sample grades & attendance
        for stu in students:
            g_gender = random.choice([Gender.M, Gender.F])
            gfirst, glast = rname(g_gender)
            db.add(
                Guardian(
                    student_id=stu.id,
                    first_name=gfirst,
                    last_name=glast,
                    phone=f"+250 78{random.randint(1000000, 9999999)}",
                    email=f"{gfirst.lower()}.{glast.lower()}@example.rw",
                    relationship_type=GuardianRelationship.FATHER if g_gender == Gender.M else GuardianRelationship.MOTHER,
                    is_primary=True,
                )
            )

            amount = Decimal("150000")
            paid = Decimal(random.choice([0, 50000, 100000, 150000]))
            status = (
                InvoiceStatus.PAID
                if paid >= amount
                else InvoiceStatus.PARTIAL
                if paid > 0
                else InvoiceStatus.PENDING
            )
            invoice = Invoice(
                student_id=stu.id,
                term_id=current_term.id,
                amount=amount,
                paid_amount=paid,
                status=status,
                due_date=date(2024, 10, 15),
                notes="Term 1 tuition",
            )
            db.add(invoice)
            await db.flush()
            if paid > 0:
                db.add(
                    Payment(
                        invoice_id=invoice.id,
                        amount=paid,
                        method=random.choice([PaymentMethod.CASH, PaymentMethod.MOMO, PaymentMethod.BANK_TRANSFER]),
                        reference_number=f"PAY-{random.randint(100000, 999999)}",
                        recorded_by=next(s for s in staff_records if s.role == StaffRole.BURSAR).id,
                    )
                )

        # A few grades and attendance rows
        sample_subjects = all_subjects[:5]
        for stu in students[:30]:
            for sub in sample_subjects[:2]:
                db.add(
                    Grade(
                        student_id=stu.id,
                        subject_id=sub.id,
                        term_id=current_term.id,
                        score=Decimal(random.randint(50, 95)),
                        grade_type=GradeType.CAT1,
                        recorded_by=teacher.id,
                    )
                )
                db.add(
                    Attendance(
                        student_id=stu.id,
                        subject_id=sub.id,
                        date=date.today() - timedelta(days=1),
                        status=random.choice(
                            [AttendanceStatus.PRESENT, AttendanceStatus.PRESENT,
                             AttendanceStatus.PRESENT, AttendanceStatus.ABSENT, AttendanceStatus.LATE]
                        ),
                        recorded_by=teacher.id,
                    )
                )

        # Demo parent — pick three students (one from P1A, P3A, S2A) and rewrite
        # their primary guardian to a known account so we can sign in to the
        # parent portal as one person who has three children.
        from sqlalchemy import select as _select

        demo_classes = ["P1A", "P3A", "S2A"]
        demo_children: list[Student] = []
        for cls_name in demo_classes:
            cls = next((c for c in classes if c.name == cls_name), None)
            if not cls:
                continue
            res = await db.execute(
                _select(Student).where(Student.class_id == cls.id).limit(1)
            )
            stu = res.scalar_one_or_none()
            if stu:
                demo_children.append(stu)

        parent_password_hash = hash_password("Demo@1234")
        for stu in demo_children:
            res = await db.execute(
                _select(Guardian).where(Guardian.student_id == stu.id).limit(1)
            )
            g = res.scalar_one_or_none()
            if g:
                g.first_name = "Solange"
                g.last_name = "Uwimana"
                g.email = "parent@kigalibright.rw"
                g.phone = "+250 788 555 666"
                g.relationship_type = GuardianRelationship.MOTHER
                g.is_primary = True
                g.hashed_password = parent_password_hash
                g.is_active = True

        await db.commit()
        print("✅ Seeded Kigali Bright Academy with demo data.")
        print("   Staff logins: director@, dos@, bursar@, teacher@, secretary@, admin@kigalibright.rw")
        if demo_children:
            kids = ", ".join(f"{c.first_name} {c.last_name} ({c.reg_number})" for c in demo_children)
            print(f"   Parent login: parent@kigalibright.rw → {kids}")
        print("   Password (all accounts): Demo@1234")


if __name__ == "__main__":
    asyncio.run(run())
