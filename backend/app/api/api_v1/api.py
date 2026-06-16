from fastapi import APIRouter
from app.api.routers import auth, users, profiles, projects, candidates, teams, notifications, chat

api_router = APIRouter()
api_router.include_router(auth.router, prefix='/auth', tags=['auth'])
api_router.include_router(users.router, prefix='/users', tags=['users'])
api_router.include_router(profiles.router, prefix='/profiles', tags=['profiles'])
api_router.include_router(projects.router, prefix='/projects', tags=['projects'])
api_router.include_router(candidates.router, prefix='/candidates', tags=['candidates'])
api_router.include_router(teams.router, prefix='/teams', tags=['teams'])
api_router.include_router(notifications.router, prefix='/notifications', tags=['notifications'])
api_router.include_router(chat.router, prefix='/chat', tags=['chat'])
