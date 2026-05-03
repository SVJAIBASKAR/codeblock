import json
import threading
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from app.config import PROJECTS_FILE
from app.schemas import ProjectMetadata, ProjectResponse, SaveProjectRequest


class ProjectStore:
    """JSON-backed project repository.

    The interface is deliberately small so the implementation can move to SQL,
    object storage, or tenant-scoped classroom storage without changing routes.
    """

    def __init__(self, path: Path = PROJECTS_FILE) -> None:
        self.path = path
        self._lock = threading.Lock()
        self.path.parent.mkdir(parents=True, exist_ok=True)
        if not self.path.exists():
            self.path.write_text("{}", encoding="utf-8")

    def save(self, request: SaveProjectRequest) -> ProjectResponse:
        with self._lock:
            data = self._read()
            now = datetime.now(UTC)
            project_id = request.id or str(uuid4())

            existing = data.get(project_id, {})
            created_at = existing.get("metadata", {}).get("created_at") or now.isoformat()
            metadata = {
                "id": project_id,
                "name": request.name,
                "created_at": created_at,
                "updated_at": now.isoformat(),
            }

            data[project_id] = {"metadata": metadata, "workspace": request.workspace}
            self._write(data)
        return ProjectResponse(metadata=ProjectMetadata(**metadata), workspace=request.workspace)

    def load(self, project_id: str) -> ProjectResponse | None:
        with self._lock:
            project = self._read().get(project_id)
        if project is None:
            return None
        return ProjectResponse(
            metadata=ProjectMetadata(**project["metadata"]),
            workspace=project["workspace"],
        )

    def list(self) -> list[ProjectMetadata]:
        with self._lock:
            projects = list(self._read().values())
        metadata = [ProjectMetadata(**project["metadata"]) for project in projects]
        return sorted(metadata, key=lambda item: item.updated_at, reverse=True)

    def _read(self) -> dict:
        return json.loads(self.path.read_text(encoding="utf-8"))

    def _write(self, data: dict) -> None:
        self.path.write_text(json.dumps(data, indent=2), encoding="utf-8")
