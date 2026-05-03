from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field


class ExecuteRequest(BaseModel):
    code: str = Field(min_length=1, max_length=20000)


class ExecuteResponse(BaseModel):
    ok: bool
    output: str
    commands: list[dict[str, Any]]
    error: str | None = None


class ProjectMetadata(BaseModel):
    id: str
    name: str
    created_at: datetime
    updated_at: datetime


class SaveProjectRequest(BaseModel):
    id: str | None = None
    name: str = Field(min_length=1, max_length=120)
    workspace: dict[str, Any]


class ProjectResponse(BaseModel):
    metadata: ProjectMetadata
    workspace: dict[str, Any]


class ProjectListResponse(BaseModel):
    projects: list[ProjectMetadata]


# ---------------------------------------------------------------------------
# Hardware schemas
# ---------------------------------------------------------------------------


class PortListResponse(BaseModel):
    ports: list[str]


class ConnectRequest(BaseModel):
    mode: str = Field(pattern=r"^(simulation|arduino|esp32)$")
    # Arduino
    port: str | None = None
    baud: int | None = None
    # ESP32
    host: str | None = None
    esp32_port: int | None = None


class ConnectResponse(BaseModel):
    ok: bool
    mode: str
    message: str


class HardwareStatusResponse(BaseModel):
    mode: str
    connected: bool


class HardwareExecuteRequest(BaseModel):
    code: str = Field(min_length=1, max_length=20000)


class HardwareExecuteResponse(BaseModel):
    ok: bool
    output: str
    commands: list[dict[str, Any]]
    error: str | None = None
    mode: str = "simulation"
