"""Browser integration fixture: only an in-memory DB and synthetic notices.

Run from frontend/playwright.config.mjs. Never connects to server/.env's DB.
"""

from tests.conftest import add_notice  # Sets isolated test env before app imports.
from app.database import Base, SessionLocal, engine
from app.main import app  # noqa: F401 - uvicorn entry point

Base.metadata.create_all(engine)
with SessionLocal() as db:
    add_notice(
        db, title="통합 검증 취업 프로그램", category="취업",
        requirements=[
            {"type": "year", "operator": "gte", "value": "3", "logic_group": 1, "mandatory": True},
            {"type": "residence", "operator": "eq", "value": "DORM", "logic_group": 1, "mandatory": True},
        ],
    )
    for index in range(23):
        add_notice(db, title=f"분석 대기 공지 {index + 1:02}", with_analysis=False)
