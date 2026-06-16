from fastapi import APIRouter, Depends, Request, HTTPException, status
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session
from app.core.oauth import oauth
from app.core.jwt import create_access_token
from app.core.security import get_password_hash, verify_password
from app.core.config import settings
from app.api.deps import get_db, get_current_user
from app.schemas.auth import Token, AccountLink
from app.schemas.user import UserCreate, UserOut
from app.models.user import User
from app.models.profile import Profile

router = APIRouter()


@router.post('/login', response_model=Token)
def login_local(form_data: UserCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.email).first()
    if not user or not user.hashed_password or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid credentials')
    token = create_access_token(subject=user.id)
    return {'access_token': token, 'token_type': 'bearer'}


@router.post('/register', response_model=UserOut)
def register_local(data: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Email already registered')
    user = User(
        email=data.email,
        full_name=data.full_name,
        hashed_password=get_password_hash(data.password),
    )
    db.add(user)
    db.flush()
    db.add(Profile(user_id=user.id))
    db.commit()
    db.refresh(user)
    return user


@router.get('/github/login')
async def login_github(request: Request):
    referer = request.headers.get('referer')
    if referer:
        from urllib.parse import urlparse
        parsed = urlparse(referer)
        if parsed.hostname:
            allowed_hosts = ['localhost', '127.0.0.1']
            frontend_host = urlparse(str(settings.FRONTEND_URL)).hostname
            if frontend_host:
                allowed_hosts.append(frontend_host)
            if parsed.hostname in allowed_hosts or parsed.hostname.endswith('.localhost'):
                origin = f"{parsed.scheme}://{parsed.netloc}"
                request.session['oauth_referrer'] = origin

    redirect_uri = str(request.url_for('github_callback'))
    return await oauth.github.authorize_redirect(request, redirect_uri)


@router.get('/github/callback')
async def github_callback(request: Request, db: Session = Depends(get_db)):
    token = await oauth.github.authorize_access_token(request)
    resp = await oauth.github.get('user', token=token)
    profile = resp.json()
    email = profile.get('email')
    if not email:
        emails_resp = await oauth.github.get('user/emails', token=token)
        emails = emails_resp.json()
        primary = next((item for item in emails if item.get('primary') and item.get('verified')), None)
        email = primary.get('email') if primary else emails[0].get('email')
    if not email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='GitHub login failed')
    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            full_name=profile.get('name') or profile.get('login'),
            avatar_url=profile.get('avatar_url'),
            github_id=str(profile.get('id')),
            github_username=profile.get('login'),
            github_repos=profile.get('public_repos') or 0,
            github_languages='',
            github_profile=profile.get('html_url'),
        )
        db.add(user)
        db.flush()
        db.add(Profile(user_id=user.id))
    else:
        user.github_id = str(profile.get('id'))
        user.github_username = profile.get('login')
        user.github_repos = profile.get('public_repos') or 0
        user.github_profile = profile.get('html_url')
        user.avatar_url = user.avatar_url or profile.get('avatar_url')
        user.full_name = user.full_name or profile.get('name') or profile.get('login')
    db.commit()
    db.refresh(user)
    token_str = create_access_token(subject=user.id)
    frontend_url = request.session.pop('oauth_referrer', None)
    if not frontend_url:
        frontend_url = str(settings.FRONTEND_URL)
    frontend_url = frontend_url.rstrip('/')
    return RedirectResponse(url=f"{frontend_url}/auth/callback?token={token_str}")


@router.post('/link', response_model=UserOut)
def link_account(data: AccountLink, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if data.provider == 'github':
        current_user.github_id = data.provider_id
        current_user.github_username = data.full_name or current_user.github_username
        current_user.github_profile = data.avatar_url or current_user.github_profile
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail='Unsupported provider')
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get('/me', response_model=UserOut)
def get_current_user_endpoint(current_user: User = Depends(get_current_user)):
    return current_user
