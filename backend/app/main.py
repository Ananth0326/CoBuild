from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware
from app.api.api_v1.api import api_router
from app.core.config import settings
from app.db.session import engine
from app.db.base import Base
from app.core.websockets import manager

import logging

try:
    Base.metadata.create_all(bind=engine)
    from sqlalchemy import text
    with engine.connect() as conn:
        # Check applications_open column in projects
        res_apps = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='projects' AND column_name='applications_open'"))
        if not res_apps.fetchone():
            conn.execute(text("ALTER TABLE projects ADD COLUMN applications_open BOOLEAN DEFAULT TRUE"))
            conn.commit()
        # Check progress column in projects
        res_prog = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='projects' AND column_name='progress'"))
        if not res_prog.fetchone():
            conn.execute(text("ALTER TABLE projects ADD COLUMN progress INTEGER DEFAULT 0"))
            conn.commit()
        # Check feedback column in join_requests
        res_feedback = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='join_requests' AND column_name='feedback'"))
        if not res_feedback.fetchone():
            conn.execute(text("ALTER TABLE join_requests ADD COLUMN feedback TEXT"))
            conn.commit()
        # Check location column in profiles
        res_loc = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='profiles' AND column_name='location'"))
        if not res_loc.fetchone():
            conn.execute(text("ALTER TABLE profiles ADD COLUMN location VARCHAR(255) DEFAULT ''"))
            conn.commit()
        # Check additional_skills column in profiles
        res_add_skills = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='profiles' AND column_name='additional_skills'"))
        if not res_add_skills.fetchone():
            conn.execute(text("ALTER TABLE profiles ADD COLUMN additional_skills VARCHAR(1024) DEFAULT ''"))
            conn.commit()
        # Check chat_messages file columns
        res_file_url = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='chat_messages' AND column_name='file_url'"))
        if not res_file_url.fetchone():
            conn.execute(text("ALTER TABLE chat_messages ADD COLUMN file_url VARCHAR(1024)"))
            conn.commit()
        res_file_name = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='chat_messages' AND column_name='file_name'"))
        if not res_file_name.fetchone():
            conn.execute(text("ALTER TABLE chat_messages ADD COLUMN file_name VARCHAR(255)"))
            conn.commit()
        res_file_size = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='chat_messages' AND column_name='file_size'"))
        if not res_file_size.fetchone():
            conn.execute(text("ALTER TABLE chat_messages ADD COLUMN file_size VARCHAR(64)"))
            conn.commit()
        res_is_image = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='chat_messages' AND column_name='is_image'"))
        if not res_is_image.fetchone():
            conn.execute(text("ALTER TABLE chat_messages ADD COLUMN is_image BOOLEAN DEFAULT FALSE"))
            conn.commit()
        # Check last_interaction_at column in team_memberships
        res_last_int = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='team_memberships' AND column_name='last_interaction_at'"))
        if not res_last_int.fetchone():
            conn.execute(text("ALTER TABLE team_memberships ADD COLUMN last_interaction_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()"))
            conn.execute(text("UPDATE team_memberships SET last_interaction_at = NOW() WHERE last_interaction_at IS NULL"))
            conn.commit()
        # Check last_active_at column in users
        res_last_act = conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name='users' AND column_name='last_active_at'"))
        if not res_last_act.fetchone():
            conn.execute(text("ALTER TABLE users ADD COLUMN last_active_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()"))
            conn.execute(text("UPDATE users SET last_active_at = NOW() WHERE last_active_at IS NULL"))
            conn.commit()
except Exception as e:
    logging.warning(f"Could not create DB tables/columns at startup: {e}")

app = FastAPI(title='CoBuild', version='1.0.0')

app.add_middleware(SessionMiddleware, secret_key=settings.SECRET_KEY)

origins = [
    str(settings.FRONTEND_URL).rstrip('/'),
    "http://localhost:5173",
    "http://localhost:4173",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:4173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

from fastapi.staticfiles import StaticFiles
import os

app.include_router(api_router, prefix='/api/v1')

# Mount uploads static folder and create private uploads folder
os.makedirs("static/uploads", exist_ok=True)
os.makedirs("uploads", exist_ok=True)
app.mount("/static", StaticFiles(directory="static"), name="static")

@app.on_event('shutdown')
async def shutdown_event():
    await manager.disconnect_all()
