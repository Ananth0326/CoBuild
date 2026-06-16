import os
import sys
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + '/..'))

# Import all models to configuration registry
import app.models.user
import app.models.profile
import app.models.project
import app.models.team_membership
import app.models.join_request
import app.models.notification
import app.models.chat_message

from app.models.user import User
from app.models.profile import Profile
from app.db.session import SessionLocal

db = SessionLocal()
try:
    candidates_data = [
        {
            "email": "priya@example.com",
            "full_name": "Priya Patel",
            "avatar_url": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=100&h=100&q=80",
            "github_username": "priya-patel",
            "github_repos": 24,
            "github_languages": "React, Node.js, TypeScript, MongoDB, Tailwind CSS, AWS, Git",
            "github_profile": "https://github.com",
            "profile": {
                "bio": "Full Stack developer specializing in modern web apps using React and Node.",
                "skills": "React, Node.js, TypeScript, MongoDB, Tailwind CSS, AWS, Git",
                "preferred_roles": "Full Stack Developer",
                "completed_projects": 6,
                "released_projects": 2,
                "ghosted_projects": 0
            }
        },
        {
            "email": "arjun@example.com",
            "full_name": "Arjun Singh",
            "avatar_url": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&h=100&q=80",
            "github_username": "arjun-ai",
            "github_repos": 18,
            "github_languages": "Python, TensorFlow, PyTorch, scikit-learn, Pandas, NumPy, MLflow",
            "github_profile": "https://github.com",
            "profile": {
                "bio": "AI/ML Engineer passionate about training and deploying deep learning models.",
                "skills": "Python, TensorFlow, PyTorch, scikit-learn, Pandas, NumPy, MLflow",
                "preferred_roles": "AI/ML Engineer",
                "completed_projects": 4,
                "released_projects": 1,
                "ghosted_projects": 0
            }
        },
        {
            "email": "sneha@example.com",
            "full_name": "Sneha Iyer",
            "avatar_url": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&h=100&q=80",
            "github_username": "sneha-dev",
            "github_repos": 12,
            "github_languages": "React, Next.js, TypeScript, Tailwind CSS, Redux, HTML, CSS",
            "github_profile": "https://github.com",
            "profile": {
                "bio": "Frontend developer focused on building pixel-perfect responsive layouts.",
                "skills": "React, Next.js, TypeScript, Tailwind CSS, Redux, HTML, CSS",
                "preferred_roles": "Frontend Developer",
                "completed_projects": 3,
                "released_projects": 0,
                "ghosted_projects": 0
            }
        }
    ]

    for data in candidates_data:
        # Check if user exists
        user = db.query(User).filter(User.email == data["email"]).first()
        if not user:
            user = User(
                email=data["email"],
                full_name=data["full_name"],
                avatar_url=data["avatar_url"],
                github_username=data["github_username"],
                github_repos=data["github_repos"],
                github_languages=data["github_languages"],
                github_profile=data["github_profile"]
            )
            db.add(user)
            db.flush() # get ID
        else:
            user.full_name = data["full_name"]
            user.avatar_url = data["avatar_url"]
            user.github_username = data["github_username"]
            user.github_repos = data["github_repos"]
            user.github_languages = data["github_languages"]
            user.github_profile = data["github_profile"]
            
        # Seed Profile
        profile = db.query(Profile).filter(Profile.user_id == user.id).first()
        p_data = data["profile"]
        if not profile:
            profile = Profile(
                user_id=user.id,
                bio=p_data["bio"],
                skills=p_data["skills"],
                preferred_roles=p_data["preferred_roles"],
                completed_projects=p_data["completed_projects"],
                released_projects=p_data["released_projects"],
                ghosted_projects=p_data["ghosted_projects"]
            )
            db.add(profile)
        else:
            profile.bio = p_data["bio"]
            profile.skills = p_data["skills"]
            profile.preferred_roles = p_data["preferred_roles"]
            profile.completed_projects = p_data["completed_projects"]
            profile.released_projects = p_data["released_projects"]
            profile.ghosted_projects = p_data["ghosted_projects"]
            
    db.commit()
    print("Database seeding of candidates completed successfully!")
except Exception as e:
    db.rollback()
    print("Failed to seed candidates database:", e)
finally:
    db.close()
