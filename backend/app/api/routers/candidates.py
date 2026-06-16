from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy import or_
from sqlalchemy.orm import Session
from app.api.deps import get_db
from app.models.user import User
from app.models.profile import Profile
from app.schemas.user import UserOut

router = APIRouter()

@router.get('/', response_model=list[UserOut])
def search_candidates(
    skill: Optional[str] = None,
    technology: Optional[str] = None,
    role: Optional[str] = None,
    search: Optional[str] = None,
    min_reliability: Optional[int] = None,
    sort_by: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(User).outerjoin(Profile)
    
    if skill:
        query = query.filter(Profile.skills.ilike(f'%{skill}%'))
        
    if technology:
        query = query.filter(
            or_(
                Profile.skills.ilike(f'%{technology}%'),
                User.github_languages.ilike(f'%{technology}%')
            )
        )
        
    if role and role != 'All':
        if role == 'Backend':
            query = query.filter(or_(Profile.preferred_roles.ilike('%backend%'), Profile.skills.ilike('%backend%')))
        elif role == 'Frontend':
            query = query.filter(or_(Profile.preferred_roles.ilike('%frontend%'), Profile.skills.ilike('%frontend%')))
        elif role == 'Full Stack':
            query = query.filter(
                or_(
                    Profile.preferred_roles.ilike('%full stack%'),
                    Profile.preferred_roles.ilike('%fullstack%'),
                    Profile.skills.ilike('%full stack%'),
                    Profile.skills.ilike('%fullstack%')
                )
            )
        elif role == 'AI/ML':
            query = query.filter(
                or_(
                    Profile.preferred_roles.ilike('%ai%'),
                    Profile.preferred_roles.ilike('%ml%'),
                    Profile.preferred_roles.ilike('%machine learning%'),
                    Profile.skills.ilike('%ai%'),
                    Profile.skills.ilike('%ml%'),
                    Profile.skills.ilike('%machine learning%')
                )
            )
        elif role == 'Mobile':
            query = query.filter(or_(Profile.preferred_roles.ilike('%mobile%'), Profile.preferred_roles.ilike('%app%'), Profile.skills.ilike('%mobile%')))
        elif role == 'DevOps':
            query = query.filter(or_(Profile.preferred_roles.ilike('%devops%'), Profile.preferred_roles.ilike('%aws%'), Profile.skills.ilike('%devops%')))
        elif role == 'Designer':
            query = query.filter(or_(Profile.preferred_roles.ilike('%designer%'), Profile.preferred_roles.ilike('%ui%'), Profile.preferred_roles.ilike('%ux%'), Profile.skills.ilike('%designer%')))
        elif role == 'QA Engineer':
            query = query.filter(or_(Profile.preferred_roles.ilike('%qa%'), Profile.preferred_roles.ilike('%testing%'), Profile.skills.ilike('%qa%')))
        else:
            query = query.filter(Profile.preferred_roles.ilike(f'%{role}%'))
            
    if search:
        query = query.filter(
            or_(
                User.full_name.ilike(f'%{search}%'),
                Profile.skills.ilike(f'%{search}%'),
                Profile.preferred_roles.ilike(f'%{search}%'),
                User.github_languages.ilike(f'%{search}%')
            )
        )
        
    results = query.order_by(User.created_at.desc()).limit(50).all()
    
    if min_reliability is not None:
        results = [u for u in results if u.reliability_percentage >= min_reliability]
        
    if sort_by == 'reliability':
        results = sorted(results, key=lambda u: u.reliability_percentage, reverse=True)
        
    return results
