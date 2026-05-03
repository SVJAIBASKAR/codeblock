from fastapi import APIRouter, HTTPException, Query

from app.schemas import ProjectListResponse, ProjectResponse, SaveProjectRequest
from app.services.project_store import ProjectStore


router = APIRouter(prefix="/project", tags=["projects"])
store = ProjectStore()


@router.post("/save", response_model=ProjectResponse)
def save_project(request: SaveProjectRequest) -> ProjectResponse:
    return store.save(request)


@router.get("/load", response_model=ProjectResponse)
def load_project(project_id: str = Query(..., min_length=1)) -> ProjectResponse:
    project = store.load(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


@router.get("/list", response_model=ProjectListResponse)
def list_projects() -> ProjectListResponse:
    return ProjectListResponse(projects=store.list())
