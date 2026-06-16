from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.api.deps import get_db, get_current_user
from app.models.project import Project
from app.models.user import User
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectOut
from app.core.websockets import manager

router = APIRouter()

@router.post('/', response_model=ProjectOut)
def create_project(project_in: ProjectCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = Project(
        title=project_in.title,
        description=project_in.description,
        problem_statement=project_in.problem_statement,
        tech_stack=project_in.tech_stack,
        required_roles=project_in.required_roles,
        team_size=project_in.team_size,
        project_type=project_in.project_type,
        lead_id=current_user.id,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project

from fastapi.security import OAuth2PasswordBearer
from fastapi import HTTPException, status
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl='api/v1/auth/login', auto_error=False)

def get_current_user_optional(token: str | None = Depends(oauth2_scheme_optional), db: Session = Depends(get_db)) -> User | None:
    if not token:
        return None
    try:
        from app.core.jwt import decode_access_token
        payload = decode_access_token(token)
        user_id = payload.get('sub')
        if user_id is None:
            return None
        return db.get(User, int(user_id))
    except Exception:
        return None

@router.get('/', response_model=list[ProjectOut])
def list_projects(
    tech_stack: str | None = None,
    role_needed: str | None = None,
    project_type: str | None = None,
    search: str | None = None,
    sort_by: str | None = None,
    filter: str | None = None,
    current_user: User | None = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    from app.models.team_membership import TeamMembership
    query = db.query(Project)
    
    if filter == 'my':
        if not current_user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Not authenticated')
        query = query.outerjoin(TeamMembership).filter(
            or_(
                Project.lead_id == current_user.id,
                TeamMembership.user_id == current_user.id
            )
        )
        
    if tech_stack:
        query = query.filter(Project.tech_stack.ilike(f'%{tech_stack}%'))
    if role_needed:
        query = query.filter(Project.required_roles.ilike(f'%{role_needed}%'))
    if project_type and project_type != 'All':
        if project_type == 'AI/ML':
            query = query.filter(
                or_(
                    Project.tech_stack.ilike('%AI%'),
                    Project.tech_stack.ilike('%ML%'),
                    Project.tech_stack.ilike('%machine learning%'),
                    Project.tech_stack.ilike('%deep learning%'),
                    Project.title.ilike('%AI%'),
                    Project.title.ilike('%ML%'),
                    Project.title.ilike('%machine learning%')
                )
            )
        elif project_type == 'Web Development':
            query = query.filter(
                or_(
                    Project.tech_stack.ilike('%react%'),
                    Project.tech_stack.ilike('%node%'),
                    Project.tech_stack.ilike('%next%'),
                    Project.tech_stack.ilike('%django%'),
                    Project.tech_stack.ilike('%fastapi%'),
                    Project.tech_stack.ilike('%vue%'),
                    Project.tech_stack.ilike('%angular%'),
                    Project.tech_stack.ilike('%postgres%'),
                    Project.tech_stack.ilike('%mongodb%'),
                    Project.tech_stack.ilike('%html%'),
                    Project.tech_stack.ilike('%css%'),
                    Project.tech_stack.ilike('%tailwind%'),
                    Project.title.ilike('%web%')
                )
            )
        elif project_type == 'Mobile':
            query = query.filter(
                or_(
                    Project.tech_stack.ilike('%flutter%'),
                    Project.tech_stack.ilike('%react native%'),
                    Project.tech_stack.ilike('%android%'),
                    Project.tech_stack.ilike('%ios%'),
                    Project.tech_stack.ilike('%swift%'),
                    Project.tech_stack.ilike('%kotlin%'),
                    Project.title.ilike('%mobile%'),
                    Project.title.ilike('%app%')
                )
            )
        else:
            query = query.filter(Project.project_type.ilike(f'%{project_type}%'))
    if search:
        query = query.filter(
            or_(
                Project.title.ilike(f'%{search}%'),
                Project.description.ilike(f'%{search}%'),
                Project.tech_stack.ilike(f'%{search}%'),
                Project.required_roles.ilike(f'%{search}%')
            )
        )
    if sort_by == 'oldest':
        query = query.order_by(Project.created_at.asc())
    else:
        query = query.order_by(Project.created_at.desc())

    results = query.limit(50).all()
    if sort_by == 'most_members':
        results = sorted(results, key=lambda p: p.current_size, reverse=True)
    return results

@router.get('/my-workspaces', response_model=list[ProjectOut])
def list_my_workspaces(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.models.team_membership import TeamMembership
    projects = db.query(Project).outerjoin(TeamMembership).filter(
        or_(
            Project.lead_id == current_user.id,
            (TeamMembership.user_id == current_user.id) & (TeamMembership.status.in_(['working', 'release_requested']))
        )
    ).order_by(Project.created_at.desc()).all()
    return projects

@router.get('/{project_id}', response_model=ProjectOut)
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(status_code=404, detail='Project not found')
    return project

@router.put('/{project_id}', response_model=ProjectOut)
async def update_project(project_id: int, project_in: ProjectUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project or project.lead_id != current_user.id:
        raise HTTPException(status_code=404, detail='Project not found or unauthorized')
    
    old_status = project.status
    for field, value in project_in.model_dump(exclude_unset=True).items():
        setattr(project, field, value)
        
    if old_status != 'completed' and project.status == 'completed':
        if project.lead and project.lead.profile:
            project.lead.profile.completed_projects += 1
            
        from app.models.team_membership import TeamMembership
        from app.models.notification import Notification
        memberships = db.query(TeamMembership).filter_by(project_id=project_id, status='working').all()
        for m in memberships:
            m.status = 'completed'
            if m.member and m.member.profile:
                m.member.profile.completed_projects += 1
                db.add(Notification(
                    recipient_id=m.user_id,
                    title='Project completed',
                    message=f'Congratulations! The project {project.title} has been completed successfully.',
                    category='project_completed'
                ))
                await manager.send_to_user(str(m.user_id), {
                    "type": "project_completed",
                    "project_id": project_id,
                    "title": project.title
                })
                await manager.send_to_user(str(m.user_id), {
                    "type": "sidebar_update"
                })
        
        await manager.send_to_user(str(project.lead_id), {
            "type": "sidebar_update"
        })
        
    db.commit()
    db.refresh(project)
    return project

@router.delete('/{project_id}', status_code=204)
def delete_project(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project or project.lead_id != current_user.id:
        raise HTTPException(status_code=404, detail='Project not found or unauthorized')
    db.delete(project)
    db.commit()
    return
