from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from config import settings
from DB import Session, User
from migrate import run_migrations
from routers import auth, users, problems, organization, tasks, ai, slots
import media

run_migrations()

with Session() as _db:
    if _db.query(User).count() == 0:
        from seed import seed
        seed()

app = FastAPI(title="EcoVolunteers Production MVP API")

ERRORS_DIR = Path(__file__).resolve().parent.parent / "frontend" / "errors"


@app.exception_handler(StarletteHTTPException)
async def custom_http_exception_handler(request: Request, exc: StarletteHTTPException):
    accept = request.headers.get("accept", "")
    if "text/html" in accept and not request.url.path.startswith("/api/"):
        page = ERRORS_DIR / f"{exc.status_code}.html"
        if page.is_file():
            return HTMLResponse(page.read_text(encoding="utf-8"), status_code=exc.status_code)
    return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)


@app.exception_handler(Exception)
async def custom_500_handler(request: Request, exc: Exception):
    accept = request.headers.get("accept", "")
    if "text/html" in accept and not request.url.path.startswith("/api/"):
        page = ERRORS_DIR / "500.html"
        if page.is_file():
            return HTMLResponse(page.read_text(encoding="utf-8"), status_code=500)
    return JSONResponse({"detail": "Internal Server Error"}, status_code=500)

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


@app.api_route("/api/health", methods=["GET", "HEAD"], include_in_schema=False)
async def health_check():
    return {"status": "ok"}

PROJECT_ROOT = Path(__file__).resolve().parent.parent
FRONTEND_DIR = PROJECT_ROOT / "frontend"

if FRONTEND_DIR.is_dir():
    app.mount("/frontend", StaticFiles(directory=str(FRONTEND_DIR)), name="frontend")


@app.api_route("/", methods=["GET", "HEAD"], include_in_schema=False)
@app.api_route("/index.html", methods=["GET", "HEAD"], include_in_schema=False)
async def serve_index():
    return FileResponse(str(PROJECT_ROOT / "index.html"))


@app.get("/errors/{status_code}", include_in_schema=False)
async def trigger_error_page(request: Request, status_code: int):
    if status_code == 500:
        accept = request.headers.get("accept", "")
        if "text/html" in accept:
            page = ERRORS_DIR / "500.html"
            if page.is_file():
                return HTMLResponse(page.read_text(encoding="utf-8"), status_code=500)
        return JSONResponse({"detail": "Internal Server Error (Simulated)"}, status_code=500)
    if status_code in (403, 404):
        detail = "Forbidden" if status_code == 403 else "Not Found"
        raise StarletteHTTPException(status_code=status_code, detail=detail)
    raise StarletteHTTPException(status_code=404, detail="Unknown error code")
