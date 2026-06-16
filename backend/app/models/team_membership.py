from datetime import datetime
from sqlalchemy import Column, Integer, ForeignKey, String, DateTime
from sqlalchemy.orm import relationship
from app.db.base import Base

class TeamMembership(Base):
    __tablename__ = 'team_memberships'

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey('projects.id', ondelete='CASCADE'), nullable=False)
    user_id = Column(Integer, ForeignKey('users.id', ondelete='CASCADE'), nullable=False)
    assigned_role = Column(String(128), nullable=False)
    status = Column(String(32), default='working')
    last_interaction_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    project = relationship('Project', back_populates='memberships')
    member = relationship('User', back_populates='memberships')

