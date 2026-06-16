import os
import sys
from datetime import datetime, timedelta

# Load environment variables from .env before importing app modules
env_path = r"c:\Users\anant\Desktop\CoBuild\backend\.env"
if os.path.exists(env_path):
    with open(env_path) as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                os.environ[key.strip()] = val.strip().strip("'").strip('"')

# Set fallback DATABASE_URL for local execution connecting to localhost instead of db container
if "DATABASE_URL" in os.environ:
    os.environ["DATABASE_URL"] = os.environ["DATABASE_URL"].replace("@db:", "@localhost:")

import requests
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Append backend app path
sys.path.insert(0, r"c:\Users\anant\Desktop\CoBuild\backend")

from app.models.user import User
from app.models.profile import Profile
from app.models.project import Project
from app.models.team_membership import TeamMembership
from app.models.join_request import JoinRequest
from app.models.notification import Notification
from app.models.chat_message import ChatMessage
from app.core.jwt import create_access_token

# Create custom session for cobuild database
engine = create_engine("postgresql://cobuild_user:cobuild_pass@localhost:5432/cobuild", future=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)

# Generate JWT tokens
token_lead = create_access_token(1)  # Anantha K. (User ID 1) - Project Lead
token_member = create_access_token(3)  # Active member (User ID 3)
token_outsider = create_access_token(4) # Outside user (User ID 4)

headers_lead = {"Authorization": f"Bearer {token_lead}"}
headers_member = {"Authorization": f"Bearer {token_member}"}
headers_outsider = {"Authorization": f"Bearer {token_outsider}"}

db = SessionLocal()
try:
    print("=== 1. Setup Test Data ===")
    
    # Let's ensure User 1, 3, and 4 exist and have profiles
    user_lead = db.get(User, 1)
    user_member = db.get(User, 3)
    user_outsider = db.get(User, 4)
    
    assert user_lead and user_member and user_outsider, "Required test users (1, 3, 4) must exist in DB."
    
    # Ensure Project 37 has Lead = User 1
    project = db.get(Project, 37)
    if not project:
        # Create project 37 for testing
        project = Project(id=37, title="Project 37", lead_id=1, status="active", description="Test Project")
        db.add(project)
        db.commit()
    else:
        project.lead_id = 1
        project.status = "active"
        db.commit()

    # Ensure User 3 is an active member of Project 37
    membership_3 = db.query(TeamMembership).filter_by(project_id=37, user_id=3).first()
    if not membership_3:
        membership_3 = TeamMembership(project_id=37, user_id=3, assigned_role="Developer", status="working")
        db.add(membership_3)
    else:
        membership_3.status = "working"
    
    # Ensure User 4 has no active membership in Project 37
    membership_4 = db.query(TeamMembership).filter_by(project_id=37, user_id=4).first()
    if membership_4:
        db.delete(membership_4)
        
    db.commit()
    print("Test data setup completed.")

    print("\n=== 2. Testing Workspace Switcher API ===")
    url_my_workspaces = "http://localhost:8000/api/v1/projects/my-workspaces"
    
    # Lead check
    resp = requests.get(url_my_workspaces, headers=headers_lead)
    assert resp.status_code == 200, f"Lead workspaces listing failed: {resp.status_code}"
    lead_projects = [p['id'] for p in resp.json()]
    print(f"Lead projects: {lead_projects}")
    assert 37 in lead_projects, "Project 37 should be listed for Lead (User 1)."
    
    # Active member check
    resp = requests.get(url_my_workspaces, headers=headers_member)
    assert resp.status_code == 200, f"Member workspaces listing failed: {resp.status_code}"
    member_projects = [p['id'] for p in resp.json()]
    print(f"Member projects: {member_projects}")
    assert 37 in member_projects, "Project 37 should be listed for active member (User 3)."

    # Outsider check
    resp = requests.get(url_my_workspaces, headers=headers_outsider)
    assert resp.status_code == 200
    outsider_projects = [p['id'] for p in resp.json()]
    print(f"Outsider projects: {outsider_projects}")
    assert 37 not in outsider_projects, "Project 37 should NOT be listed for outsider (User 4)."
    print("[SUCCESS] Workspace Switcher API permissions verified.")

    print("\n=== 3. Testing Workspace Access Controls (403 Restrictions) ===")
    # URLs to test
    url_messages = "http://localhost:8000/api/v1/chat/37/messages"
    url_members = "http://localhost:8000/api/v1/teams/37/members"
    
    # Check messages endpoint
    # Lead: 200
    resp = requests.get(url_messages, headers=headers_lead)
    assert resp.status_code == 200, f"Lead access to chat messages blocked: {resp.status_code}"
    # Active Member: 200
    resp = requests.get(url_messages, headers=headers_member)
    assert resp.status_code == 200, f"Active member access to chat messages blocked: {resp.status_code}"
    # Outsider: 403
    resp = requests.get(url_messages, headers=headers_outsider)
    assert resp.status_code == 403, f"Outsider got status {resp.status_code} instead of 403 for chat messages"
    print("[SUCCESS] Chat messages access control works.")

    # Check members endpoint
    # Lead: 200
    resp = requests.get(url_members, headers=headers_lead)
    assert resp.status_code == 200, f"Lead access to members list blocked: {resp.status_code}"
    members_data = resp.json()
    # Confirm last_active_at is returned
    for m in members_data:
        print(f"Member {m['name']} ({m['role']}): onlineStatus={m['onlineStatus']}, last_active_at={m.get('last_active_at')}")
        assert 'last_active_at' in m, "last_active_at missing from members payload!"
    # Active Member: 200
    resp = requests.get(url_members, headers=headers_member)
    assert resp.status_code == 200, f"Active member access to members list blocked: {resp.status_code}"
    # Outsider: 403
    resp = requests.get(url_members, headers=headers_outsider)
    assert resp.status_code == 403, f"Outsider got status {resp.status_code} instead of 403 for members list"
    print("[SUCCESS] Members list access control and payload verified.")

    print("\n=== 4. Testing Activity Tracking & Ghost Delta Calculation ===")
    # 4.1 Update last_active_at on request
    # Trigger request as User 3, verify last_active_at updates
    time_before = datetime.utcnow()
    # Hit profiles endpoint as User 3
    resp = requests.get("http://localhost:8000/api/v1/profiles/me", headers=headers_member)
    assert resp.status_code == 200
    
    db.refresh(user_member)
    print(f"User 3 last active at before request: {time_before}")
    print(f"User 3 last active at after request: {user_member.last_active_at}")
    assert user_member.last_active_at >= time_before - timedelta(seconds=5), "User last_active_at did not update on authenticated request!"
    print("[SUCCESS] Global activity tracking middleware successfully updates last_active_at.")

    # 4.2 Enforce 7-day rule on user.last_active_at (not membership.last_interaction_at)
    # Set User 3 active time to recently (e.g., now)
    user_member.last_active_at = datetime.utcnow()
    # Even if membership last_interaction_at is old:
    membership_3.last_interaction_at = datetime.utcnow() - timedelta(days=10)
    db.commit()
    
    # Try to ghost User 3 -> Should fail because user.last_active_at is recent!
    url_ghost_3 = "http://localhost:8000/api/v1/teams/37/ghost/3"
    resp = requests.post(url_ghost_3, headers=headers_lead)
    print(f"Ghost active user response: {resp.status_code} - {resp.json()}")
    assert resp.status_code == 400, "Should reject ghosting of active user!"
    assert "was active within the last 7 days" in resp.json()["detail"]
    
    # Set User 3 active time to 10 days ago -> Should succeed
    user_member.last_active_at = datetime.utcnow() - timedelta(days=10)
    db.commit()
    resp = requests.post(url_ghost_3, headers=headers_lead)
    print(f"Ghost inactive user response: {resp.status_code} - {resp.json()}")
    assert resp.status_code == 200, "Should allow ghosting of inactive user!"
    print("[SUCCESS] Ghosting rule correctly enforces delta on user.last_active_at.")

    # Reset User 3 status
    membership_3.status = "working"
    db.commit()

    print("\n=== 5. Serving and protecting private uploads files ===")
    # Create a dummy file locally to upload
    local_file_path = "test_upload_file.txt"
    with open(local_file_path, "w") as f:
        f.write("Secret content via API.")
        
    try:
        url_upload = "http://localhost:8000/api/v1/chat/37/upload"
        with open(local_file_path, "rb") as f:
            files = {"file": ("test_upload_file.txt", f, "text/plain")}
            resp = requests.post(url_upload, headers=headers_member, files=files)
            
        assert resp.status_code == 200, f"Member upload failed: {resp.status_code} - {resp.text}"
        upload_data = resp.json()
        file_url = f"http://localhost:8000{upload_data['file_url']}"
        print(f"Uploaded file url: {file_url}")
        
        # Lead download check: 200
        resp = requests.get(file_url, headers=headers_lead)
        assert resp.status_code == 200, f"Lead blocked from downloading file: {resp.status_code}"
        assert resp.text == "Secret content via API."
        
        # Active Member download check: 200
        resp = requests.get(file_url, headers=headers_member)
        assert resp.status_code == 200, f"Member blocked from downloading file: {resp.status_code}"
        assert resp.text == "Secret content via API."
        
        # Outsider download check: 403
        resp = requests.get(file_url, headers=headers_outsider)
        assert resp.status_code == 403, f"Outsider downloaded private file: {resp.status_code}"
        print("[SUCCESS] Private files are protected and served with active membership checks.")
    finally:
        if os.path.exists(local_file_path):
            os.remove(local_file_path)

    print("\n=== All integration security checks passed successfully! ===")

except Exception as e:
    print("\n[ERROR] Error during verification checks:", e)
    sys.exit(1)
finally:
    db.close()
