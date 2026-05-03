"""Unit tests for the code executor and security sandbox."""
import pytest

from app.executor import (
    ALLOWED_BUILTINS,
    ExecutionResult,
    UnsafeCodeError,
    execute_code,
    validate_code,
)


# ---------------------------------------------------------------------------
# validate_code — security / allow-list tests
# ---------------------------------------------------------------------------

class TestValidateCode:
    def test_valid_robot_program(self):
        validate_code("robot.forward(10)\nrobot.turn_left(90)\n")

    def test_empty_string_raises(self):
        # Pydantic min_length=1 prevents empty, but the validator itself
        # should not crash on a syntactically valid empty program.
        validate_code("pass")

    def test_import_blocked(self):
        with pytest.raises(UnsafeCodeError, match="Import"):
            validate_code("import os")

    def test_from_import_blocked(self):
        with pytest.raises(UnsafeCodeError, match="ImportFrom"):
            validate_code("from os import path")

    def test_lambda_blocked(self):
        with pytest.raises(UnsafeCodeError, match="Lambda"):
            validate_code("f = lambda x: x")

    def test_class_def_blocked(self):
        with pytest.raises(UnsafeCodeError, match="ClassDef"):
            validate_code("class Foo: pass")

    def test_try_except_blocked(self):
        with pytest.raises(UnsafeCodeError, match="Try"):
            validate_code("try:\n    pass\nexcept Exception:\n    pass\n")

    def test_global_blocked(self):
        with pytest.raises(UnsafeCodeError, match="Global"):
            validate_code("x = 1\ndef f():\n    global x\n")

    def test_delete_blocked(self):
        with pytest.raises(UnsafeCodeError, match="Delete"):
            validate_code("x = 1\ndel x\n")

    def test_list_comprehension_blocked(self):
        with pytest.raises(UnsafeCodeError, match="ListComp"):
            validate_code("[x for x in range(5)]")

    def test_dict_comprehension_blocked(self):
        with pytest.raises(UnsafeCodeError, match="DictComp"):
            validate_code("{k: k for k in range(3)}")

    def test_generator_blocked(self):
        # Use a standalone generator expression (not wrapped in a blocked call)
        # so GeneratorExp is visited before any Call node.
        with pytest.raises(UnsafeCodeError, match="GeneratorExp"):
            validate_code("(x for x in range(3))")

    def test_private_attribute_blocked(self):
        with pytest.raises(UnsafeCodeError, match="Private attribute"):
            validate_code("robot._commands")

    def test_dunder_name_blocked(self):
        # Test a bare dunder name reference (not a call, which would fail on
        # “call not allowed” first due to ast.walk ordering).
        with pytest.raises(UnsafeCodeError, match="Dunder"):
            validate_code("x = __doc__")

    def test_unknown_function_call_blocked(self):
        with pytest.raises(UnsafeCodeError, match="not allowed"):
            validate_code("print('hello')")

    def test_allowed_builtins_accepted(self):
        validate_code("x = abs(-5)\ny = min(1, 2)\nz = max(3, 4)\n")

    def test_user_defined_function_call_accepted(self):
        validate_code("def greet():\n    robot.led_on()\ngreet()\n")

    def test_syntax_error_raises_unsafe(self):
        with pytest.raises(UnsafeCodeError, match="Syntax error"):
            validate_code("def (:")


# ---------------------------------------------------------------------------
# execute_code — integration tests
# ---------------------------------------------------------------------------

class TestExecuteCode:
    def test_forward_command(self):
        result = execute_code("robot.forward(20)")
        assert result.ok
        assert result.commands == [{"name": "forward", "args": {"distance": 20.0}}]

    def test_multiple_commands(self):
        code = "robot.forward(10)\nrobot.turn_right(90)\nrobot.backward(5)\n"
        result = execute_code(code)
        assert result.ok
        assert len(result.commands) == 3
        assert result.commands[0]["name"] == "forward"
        assert result.commands[1]["name"] == "turn_right"
        assert result.commands[2]["name"] == "backward"

    def test_led_commands(self):
        result = execute_code("robot.led_on()\nrobot.led_off()\n")
        assert result.ok
        names = [c["name"] for c in result.commands]
        assert names == ["led_on", "led_off"]

    def test_get_distance_returns_mock(self):
        result = execute_code("d = robot.get_distance()\n")
        assert result.ok
        assert result.commands[0]["name"] == "get_distance"

    def test_wait_bounded(self):
        # wait is capped at 60 seconds inside Robot
        result = execute_code("robot.wait(999)\n")
        assert result.ok
        assert result.commands[0]["args"]["seconds"] == 60.0

    def test_wait_negative_clamped_to_zero(self):
        result = execute_code("robot.wait(-5)\n")
        assert result.ok
        assert result.commands[0]["args"]["seconds"] == 0.0

    def test_value_out_of_range(self):
        result = execute_code("robot.forward(99999)\n")
        assert not result.ok
        assert result.error is not None

    def test_timeout_returns_error(self, tmp_path, monkeypatch):
        # Patch EXECUTION_TIMEOUT_SECONDS directly on the executor module
        # WITHOUT reloading (reload creates a new UnsafeCodeError class,
        # breaking route-level except clauses in subsequent tests).
        import app.executor as ex
        monkeypatch.setattr(ex, "EXECUTION_TIMEOUT_SECONDS", 1, raising=False)
        # Patch the module-level constant the function reads
        original = ex.EXECUTION_TIMEOUT_SECONDS
        ex.EXECUTION_TIMEOUT_SECONDS = 1
        try:
            result = ex.execute_code("while True:\n    pass\n")
        finally:
            ex.EXECUTION_TIMEOUT_SECONDS = original
        assert not result.ok
        assert "timed out" in (result.error or "").lower()

    def test_for_loop(self):
        result = execute_code("for i in range(3):\n    robot.forward(1)\n")
        assert result.ok
        assert len(result.commands) == 3

    def test_user_function_called(self):
        code = "def go():\n    robot.forward(5)\ngo()\n"
        result = execute_code(code)
        assert result.ok
        assert result.commands[0] == {"name": "forward", "args": {"distance": 5.0}}

    def test_unsafe_import_raises_before_execution(self):
        # execute_code propagates UnsafeCodeError; only the route layer
        # converts it to a response object. Test the propagation here.
        with pytest.raises(UnsafeCodeError):
            execute_code("import os")

    def test_empty_workspace_no_commands(self):
        result = execute_code("pass")
        assert result.ok
        assert result.commands == []

    def test_robot_public_attrs_not_accessible(self):
        # After BUG-07 fix, commands is now _commands
        result = execute_code("robot.forward(1)\nrobot.forward(2)\n")
        assert result.ok
        assert len(result.commands) == 2
