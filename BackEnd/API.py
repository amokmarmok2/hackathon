from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from migrate import run_migrations
from routers import auth, users, problems, organization, tasks, ai, slots
import media

run_migrations()

app = FastAPI(title="EcoVolunteers Production MVP API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(problems.router)
app.include_router(slots.router)
app.include_router(organization.router)
app.include_router(tasks.router)
app.include_router(ai.router)
app.include_router(media.router)
