import ast
import multiprocessing
import traceback
from dataclasses import dataclass
from multiprocessing.queues import Queue
from typing import Any

from app.config import EXECUTION_TIMEOUT_SECONDS
from app.robot import Robot


class UnsafeCodeError(ValueError):
    pass


ALLOWED_BUILTINS = {
    "abs": abs,
    "min": min,
    "max": max,
    "round": round,
    "range": range,
}

BLOCKED_NODES = (
    ast.Import,
    ast.ImportFrom,
    ast.Global,
    ast.Nonlocal,
    ast.Lambda,
    ast.ClassDef,
    ast.AsyncFunctionDef,
    ast.With,
    ast.AsyncWith,
    ast.Try,
    ast.Raise,
    ast.Delete,
    ast.ListComp,
    ast.SetComp,
    ast.DictComp,
    ast.GeneratorExp,
)

ALLOWED_ROBOT_METHODS = {
    "forward",
    "backward",
    "turn_left",
    "turn_right",
    "get_distance",
    "get_ultrasonic",
    "get_ir",
    "get_light",
    "get_temperature",
    "get_sound",
    "led_on",
    "led_off",
    "wait",
    "set_led_brightness",
    "set_led_color",
    "blink_led",
    "fade_led",
    "play_tone",
    "stop_sound",
    "display",
    "clear_display",
    "move_forward",
    "move_backward",
    "motor_turn_left",
    "motor_turn_right",
    "stop",
    "set_servo",
}


@dataclass
class ExecutionResult:
    ok: bool
    output: str
    commands: list[dict[str, Any]]
    error: str | None = None


def validate_code(source: str) -> None:
    try:
        tree = ast.parse(source, mode="exec")
    except SyntaxError as exc:
        raise UnsafeCodeError(f"Syntax error: {exc}") from exc

    # Collect defined function names for validation
    defined_functions = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef):
            defined_functions.add(node.name)

    for node in ast.walk(tree):
        if isinstance(node, BLOCKED_NODES):
            raise UnsafeCodeError(f"Unsupported or unsafe syntax: {type(node).__name__}")

        if isinstance(node, ast.Call):
            _validate_call(node, defined_functions)

        if isinstance(node, ast.Attribute) and node.attr.startswith("_"):
            raise UnsafeCodeError("Private attribute access is not allowed.")

        if isinstance(node, ast.Name) and node.id.startswith("__"):
            raise UnsafeCodeError("Dunder names are not allowed.")


def execute_code(source: str) -> ExecutionResult:
    validate_code(source)

    queue: multiprocessing.Queue[dict[str, Any]] = multiprocessing.Queue()
    process = multiprocessing.Process(target=_run_in_child, args=(source, queue))
    process.start()
    process.join(EXECUTION_TIMEOUT_SECONDS)

    if process.is_alive():
        process.terminate()
        process.join()
        return ExecutionResult(ok=False, output="", commands=[], error="Execution timed out.")

    if queue.empty():
        return ExecutionResult(ok=False, output="", commands=[], error="Execution failed without output.")

    payload = queue.get()
    return ExecutionResult(
        ok=payload["ok"],
        output=payload.get("output", ""),
        commands=payload.get("commands", []),
        error=payload.get("error"),
    )


def _validate_call(node: ast.Call, defined_functions: set | None = None) -> None:
    if defined_functions is None:
        defined_functions = set()

    if isinstance(node.func, ast.Name):
        if node.func.id in defined_functions or node.func.id in ALLOWED_BUILTINS:
            return
        raise UnsafeCodeError(f"Function call is not allowed: {node.func.id}")

    if isinstance(node.func, ast.Attribute):
        value = node.func.value
        if isinstance(value, ast.Name) and value.id == "robot" and node.func.attr in ALLOWED_ROBOT_METHODS:
            return

    raise UnsafeCodeError("Only robot API calls, safe built-ins, and user-defined functions are allowed.")


def _run_in_child(source: str, queue: Queue[dict[str, Any]]) -> None:
    robot = Robot()
    # Use a single scope dict for both globals and locals so that user-defined
    # functions (placed here by exec) are visible when called from other functions.
    scope: dict[str, Any] = {"__builtins__": ALLOWED_BUILTINS, "robot": robot}

    try:
        exec(compile(source, "<robotics-blockly>", "exec"), scope)
        queue.put({"ok": True, "output": "Program completed.", "commands": robot.as_log()})
    except Exception as exc:
        queue.put(
            {
                "ok": False,
                "output": "",
                "commands": robot.as_log(),
                "error": f"{exc.__class__.__name__}: {exc}\n{traceback.format_exc(limit=2)}",
            }
        )
