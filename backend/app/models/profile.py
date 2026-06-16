from sqlalchemy import Column, Integer, ForeignKey, String, Text
from sqlalchemy.orm import relationship
from app.db.base import Base

class Profile(Base):
    __tablename__ = 'profiles'

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), unique=True, nullable=False)
    bio = Column(Text, default='')
    location = Column(String(255), default='')
    skills = Column(String(1024), default='')
    additional_skills = Column(String(1024), default='')
    interests = Column(String(1024), default='')
    preferred_roles = Column(String(1024), default='')
    completed_projects = Column(Integer, default=0)
    released_projects = Column(Integer, default=0)
    ghosted_projects = Column(Integer, default=0)

    user = relationship('User', back_populates='profile')
