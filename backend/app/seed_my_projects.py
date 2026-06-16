import os
import sys
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + '/..'))

import app.models.user
import app.models.profile
import app.models.project
import app.models.team_membership
import app.models.join_request
import app.models.notification
import app.models.chat_message

from app.models.user import User
from app.models.project import Project
from app.models.team_membership import TeamMembership
from app.db.session import SessionLocal

db = SessionLocal()
try:
    print("Running candidates seeding...")
    # Make sure candidates seed ran
    from app.seed_candidates import candidates_data
    # Re-run or ensure
    
    # Get users
    anantha = db.query(User).filter(User.id == 1).first()
    if not anantha:
        # Fallback to email search
        anantha = db.query(User).filter(User.email.ilike("%ananthkashyap%")).first()
    if not anantha:
        print("Anantha user not found! Please sign in first.")
        sys.exit(1)
        
    priya = db.query(User).filter(User.email == "priya@example.com").first()
    arjun = db.query(User).filter(User.email == "arjun@example.com").first()
    sneha = db.query(User).filter(User.email == "sneha@example.com").first()
    
    # Define mockup projects data
    projects_data = [
        {
            "title": "AI Code Reviewer",
            "description": "AI-powered code review tool that helps developers write better code.",
            "problem_statement": "Manual code reviews are slow and inconsistent.",
            "tech_stack": "Python, FastAPI, React, PostgreSQL",
            "required_roles": "Backend Dev, UI/UX",
            "team_size": 5,
            "project_type": "Side Project",
            "status": "active",
            "applications_open": True,
            "progress": 68,
            "members": [priya, arjun]
        },
        {
            "title": "Startup Landing Page",
            "description": "Modern landing page for SaaS startup with analytics and A/B testing.",
            "problem_statement": "Startups need high converting, customizable landing pages.",
            "tech_stack": "Next.js, Tailwind CSS, TypeScript",
            "required_roles": "Frontend Dev, Growth Marketer",
            "team_size": 4,
            "project_type": "Startup",
            "status": "active",
            "applications_open": False,
            "progress": 45,
            "members": [sneha, priya]
        },
        {
            "title": "Data Visualization Dashboard",
            "description": "Interactive dashboard for real-time data analytics and insights.",
            "problem_statement": "Organizations struggle to visualize complex real-time streaming data.",
            "tech_stack": "React, D3.js, Node.js, MongoDB",
            "required_roles": "Data Engineer, Frontend Dev",
            "team_size": 4,
            "project_type": "Open Source",
            "status": "active",
            "applications_open": True,
            "progress": 30,
            "members": [arjun]
        }
    ]
    
    for p_data in projects_data:
        # Check if project exists
        project = db.query(Project).filter(Project.title == p_data["title"], Project.lead_id == anantha.id).first()
        if not project:
            project = Project(
                title=p_data["title"],
                description=p_data["description"],
                problem_statement=p_data["problem_statement"],
                tech_stack=p_data["tech_stack"],
                required_roles=p_data["required_roles"],
                team_size=p_data["team_size"],
                project_type=p_data["project_type"],
                lead_id=anantha.id,
                status=p_data["status"],
                applications_open=p_data["applications_open"],
                progress=p_data["progress"]
            )
            db.add(project)
            db.flush()
        else:
            project.description = p_data["description"]
            project.problem_statement = p_data["problem_statement"]
            project.tech_stack = p_data["tech_stack"]
            project.required_roles = p_data["required_roles"]
            project.team_size = p_data["team_size"]
            project.project_type = p_data["project_type"]
            project.status = p_data["status"]
            project.applications_open = p_data["applications_open"]
            project.progress = p_data["progress"]
            
        # Seed memberships
        db.query(TeamMembership).filter(TeamMembership.project_id == project.id).delete()
        for member in p_data["members"]:
            if member:
                membership = TeamMembership(
                    project_id=project.id,
                    user_id=member.id,
                    assigned_role="Developer",
                    status="working"
                )
                db.add(membership)
                
    db.commit()
    print("Database seeding of projects completed successfully!")
except Exception as e:
    db.rollback()
    print("Failed to seed projects database:", e)
finally:
    db.close()
