from sqlalchemy.orm import declarative_base

Base = declarative_base()

# models will be imported by Alembic or other startup scripts when needed
# (avoid importing models here to prevent circular import during app startup)
