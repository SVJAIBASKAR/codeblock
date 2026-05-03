from fastapi import APIRouter

from app.executor import UnsafeCodeError, execute_code
from app.schemas import ExecuteRequest, ExecuteResponse


router = APIRouter(tags=["execution"])


@router.post("/execute", response_model=ExecuteResponse)
def execute(request: ExecuteRequest) -> ExecuteResponse:
    try:
        result = execute_code(request.code)
    except UnsafeCodeError as exc:
        return ExecuteResponse(ok=False, output="", commands=[], error=str(exc))

    return ExecuteResponse(
        ok=result.ok,
        output=result.output,
        commands=result.commands,
        error=result.error,
    )
