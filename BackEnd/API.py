from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from DB import engine, Base
from routers import auth, users, problems, organization, tasks, ai

Base.metadata.create_all(bind=engine)

app = FastAPI(title="EcoVolunteers PWA & ESG API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(problems.router)
app.include_router(organization.router)
app.include_router(tasks.router)
app.include_router(ai.router)
