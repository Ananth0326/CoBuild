from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.orm import relationship
from app.db.base import Base

class User(Base):
    __tablename__ = 'users'

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=True)
    avatar_url = Column(String(1024), nullable=True)
    hashed_password = Column(String(255), nullable=True)
    google_id = Column(String(255), unique=True, index=True, nullable=True)
    github_id = Column(String(255), unique=True, index=True, nullable=True)
    github_username = Column(String(255), nullable=True)
    github_repos = Column(Integer, default=0)
    github_languages = Column(String(1024), nullable=True)
    github_profile = Column(String(1024), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_active_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    profile = relationship('Profile', back_populates='user', uselist=False, cascade='all, delete-orphan')
    projects = relationship('Project', back_populates='lead', cascade='all, delete-orphan')
    memberships = relationship('TeamMembership', back_populates='member', cascade='all, delete-orphan')
    join_requests = relationship('JoinRequest', back_populates='applicant', cascade='all, delete-orphan')
    notifications = relationship('Notification', back_populates='recipient', cascade='all, delete-orphan')
    messages = relationship('ChatMessage', back_populates='author', cascade='all, delete-orphan')

    @property
    def skills(self) -> str:
        return self.profile.skills if self.profile else ""

    @property
    def preferred_roles(self) -> str:
        return self.profile.preferred_roles if self.profile else ""

    @property
    def completed_projects(self) -> int:
        return self.profile.completed_projects if self.profile else 0

    @property
    def reliability_percentage(self) -> int:
        if self.profile:
            p = self.profile
            total = p.completed_projects + p.released_projects + p.ghosted_projects
            if total > 0:
                return round((p.completed_projects + p.released_projects) / total * 100)
        return 95
