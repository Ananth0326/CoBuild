from pydantic_settings import BaseSettings
from pydantic import AnyHttpUrl


class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    FRONTEND_URL: AnyHttpUrl
    GITHUB_CLIENT_ID: str
    GITHUB_CLIENT_SECRET: str
    # Optional token for calling GitHub APIs (insights, languages, etc.)
    GITHUB_API_TOKEN: str | None = None

    class Config:
        env_file = '.env'
        env_file_encoding = 'utf-8'

settings = Settings()
