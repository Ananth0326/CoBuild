from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import relationship
from app.db.base import Base

class Project(Base):
    __tablename__ = 'projects'

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    problem_statement = Column(Text, nullable=False)
    tech_stack = Column(String(512), nullable=False)
    required_roles = Column(String(512), nullable=False)
    team_size = Column(Integer, nullable=False)
    project_type = Column(String(64), nullable=False)
    lead_id = Column(Integer, ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    status = Column(String(32), default='active')
    applications_open = Column(Boolean, default=True)
    progress = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    lead = relationship('User', back_populates='projects')
    memberships = relationship('TeamMembership', back_populates='project', cascade='all, delete-orphan')
    join_requests = relationship('JoinRequest', back_populates='project', cascade='all, delete-orphan')
    messages = relationship('ChatMessage', back_populates='project', cascade='all, delete-orphan')

    @property
    def lead_name(self) -> str | None:
        return self.lead.full_name if self.lead else None

    @property
    def lead_avatar(self) -> str | None:
        return self.lead.avatar_url if self.lead else None

    @property
    def lead_reliability(self) -> int:
        if self.lead and self.lead.profile:
            p = self.lead.profile
            total = p.completed_projects + p.released_projects + p.ghosted_projects
            if total > 0:
                return round((p.completed_projects + p.released_projects) / total * 100)
        return 95

    @property
    def current_size(self) -> int:
        return len(self.memberships) + (1 if self.lead_id else 0)
