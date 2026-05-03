from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.execution import router as execution_router
from app.routes.hardware import router as hardware_router
from app.routes.projects import router as projects_router


app = FastAPI(
    title="Robotics Blockly Platform API",
    version="1.0.0",
    description="Backend APIs for code execution and project storage.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(execution_router)
app.include_router(hardware_router)
app.include_router(projects_router)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
