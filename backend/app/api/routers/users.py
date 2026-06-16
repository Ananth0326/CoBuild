from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.schemas.user import UserOut
from app.models.profile import Profile

router = APIRouter()

@router.get('/me', response_model=UserOut)
def read_current_user(current_user: User = Depends(get_current_user)):
    return current_user

@router.get('/search', response_model=list[UserOut])
def search_users(skill: Optional[str] = None, technology: Optional[str] = None, role: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(User).join(Profile)
    if skill:
        query = query.filter(Profile.skills.ilike(f'%{skill}%'))
    if technology:
        query = query.filter(or_(User.github_languages.ilike(f'%{technology}%'), Profile.skills.ilike(f'%{technology}%')))
    if role:
        query = query.filter(Profile.preferred_roles.ilike(f'%{role}%'))
    return query.limit(50).all()


@router.get('/dashboard', response_model=dict)
def get_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.models.project import Project
    from app.models.join_request import JoinRequest
    from app.models.team_membership import TeamMembership
    from app.models.notification import Notification

    # 1. Metrics
    active_led = db.query(Project).filter(Project.lead_id == current_user.id).all()
    active_member = db.query(Project).join(TeamMembership).filter(
        TeamMembership.user_id == current_user.id,
        TeamMembership.status == 'working'
    ).all()
    
    all_active_projects = list({p.id: p for p in (active_led + active_member)}.values())
    active_projects_count = len(all_active_projects)
    
    applications_sent_count = db.query(JoinRequest).filter(JoinRequest.user_id == current_user.id).count()
    
    team_invites_count = db.query(JoinRequest).join(Project).filter(
        Project.lead_id == current_user.id,
        JoinRequest.status == 'pending'
    ).count()
    
    # 2. Compile active projects list
    active_projects_data = []
    for project in all_active_projects:
        role = 'Lead' if project.lead_id == current_user.id else 'Collaborator'
        
        member_avatars = []
        if project.lead and project.lead.avatar_url:
            member_avatars.append(project.lead.avatar_url)
        for m in project.memberships:
            if m.member and m.member.avatar_url and m.member.avatar_url not in member_avatars:
                member_avatars.append(m.member.avatar_url)
        
        current_team_size = len(project.memberships) + (1 if project.lead_id else 0)
        
        active_projects_data.append({
            'id': project.id,
            'title': project.title,
            'description': project.description,
            'role': role,
            'status': 'In Progress' if project.status == 'active' else project.status.capitalize(),
            'team_size': project.team_size,
            'current_size': current_team_size,
            'avatars': member_avatars[:5],
            'extra_avatars': max(0, len(member_avatars) - 5)
        })
        
    # 3. Recent applications
    recent_apps = db.query(JoinRequest).filter(JoinRequest.user_id == current_user.id).order_by(JoinRequest.created_at.desc()).limit(5).all()
    apps_data = []
    for req in recent_apps:
        apps_data.append({
            'id': req.id,
            'project_title': req.project.title if req.project else 'Unknown Project',
            'role_requested': req.role_requested,
            'status': req.status.capitalize(),
            'created_at': req.created_at.isoformat()
        })
        
    # 4. Team Activity (based on notifications)
    recent_notifications = db.query(Notification).filter(
        Notification.recipient_id == current_user.id
    ).order_by(Notification.created_at.desc()).limit(4).all()
    
    activity_data = []
    for notif in recent_notifications:
        activity_data.append({
            'id': notif.id,
            'title': notif.title,
            'message': notif.message,
            'category': notif.category,
            'created_at': notif.created_at.isoformat()
        })
        
    # 5. Recommendations
    excluded_ids = [p.id for p in all_active_projects]
    recommended_projects = db.query(Project).filter(
        Project.lead_id != current_user.id,
        ~Project.id.in_(excluded_ids) if excluded_ids else True
    ).limit(3).all()
    
    recommendations_data = []
    for project in recommended_projects:
        current_team_size = len(project.memberships) + (1 if project.lead_id else 0)
        tech_tags = [t.strip() for t in project.tech_stack.split(',')] if project.tech_stack else []
        roles = [r.strip() for r in project.required_roles.split(',')] if project.required_roles else []
        
        recommendations_data.append({
            'id': project.id,
            'title': project.title,
            'tech_stack': tech_tags[:3],
            'looking_for': roles[0] if roles else 'Developer',
            'current_size': current_team_size,
            'team_size': project.team_size
        })
        
    # 6. Profile and reliability score
    reliability = 100
    if current_user.profile:
        p = current_user.profile
        total = p.completed_projects + p.released_projects + p.ghosted_projects
        if total > 0:
            reliability = round((p.completed_projects + p.released_projects) / total * 100)
            
    return {
        'user': {
            'id': current_user.id,
            'full_name': current_user.full_name or current_user.email.split('@')[0].capitalize(),
            'avatar_url': current_user.avatar_url,
            'email': current_user.email
        },
        'metrics': {
            'active_projects': active_projects_count,
            'applications_sent': applications_sent_count,
            'team_invites': team_invites_count,
            'profile_views': 38
        },
        'active_projects': active_projects_data,
        'recent_applications': apps_data,
        'team_activity': activity_data,
        'recommendations': recommendations_data,
        'reliability_percentage': reliability
    }


@router.get('/{user_id}', response_model=UserOut)
def read_user(user_id: int, db: Session = Depends(get_db)):
    user = db.get(User, user_id)
    return user
