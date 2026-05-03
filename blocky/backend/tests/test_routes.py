"""FastAPI route integration tests (uses TestClient — no real hardware)."""
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


# ---------------------------------------------------------------------------
# /health
# ---------------------------------------------------------------------------

class TestHealth:
    def test_health_ok(self, client: TestClient):
        resp = client.get("/health")
        assert resp.status_code == 200
        assert resp.json() == {"status": "ok"}


# ---------------------------------------------------------------------------
# POST /execute
# ---------------------------------------------------------------------------

class TestExecuteRoute:
    def test_valid_code(self, client: TestClient):
        resp = client.post("/execute", json={"code": "robot.forward(10)\n"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["ok"] is True
        assert data["commands"][0]["name"] == "forward"

    def test_empty_code_rejected_by_schema(self, client: TestClient):
        resp = client.post("/execute", json={"code": ""})
        assert resp.status_code == 422

    def test_code_too_long_rejected(self, client: TestClient):
        resp = client.post("/execute", json={"code": "x" * 20001})
        assert resp.status_code == 422

    def test_import_rejected(self, client: TestClient):
        resp = client.post("/execute", json={"code": "import os"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["ok"] is False
        assert data["error"] is not None

    def test_syntax_error_returns_ok_false(self, client: TestClient):
        resp = client.post("/execute", json={"code": "def (:"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["ok"] is False

    def test_multi_step_program(self, client: TestClient):
        code = (
            "robot.forward(10)\n"
            "robot.turn_left(90)\n"
            "robot.forward(5)\n"
            "robot.led_on()\n"
        )
        resp = client.post("/execute", json={"code": code})
        data = resp.json()
        assert data["ok"] is True
        assert len(data["commands"]) == 4

    def test_print_not_allowed(self, client: TestClient):
        resp = client.post("/execute", json={"code": "print('hello')"})
        data = resp.json()
        assert data["ok"] is False

    def test_list_comprehension_blocked(self, client: TestClient):
        resp = client.post("/execute", json={"code": "[x for x in range(3)]"})
        data = resp.json()
        assert data["ok"] is False

    def test_user_function_works(self, client: TestClient):
        code = "def spin():\n    robot.turn_right(360)\nspin()\n"
        resp = client.post("/execute", json={"code": code})
        data = resp.json()
        assert data["ok"] is True
        assert data["commands"][0]["name"] == "turn_right"


# ---------------------------------------------------------------------------
# /project routes
# ---------------------------------------------------------------------------

class TestProjectRoutes:
    def test_save_and_load(self, client: TestClient):
        save_resp = client.post(
            "/project/save",
            json={"name": "Test Project", "workspace": {"blocks": []}},
        )
        assert save_resp.status_code == 200
        project_id = save_resp.json()["metadata"]["id"]

        load_resp = client.get(f"/project/load?project_id={project_id}")
        assert load_resp.status_code == 200
        assert load_resp.json()["metadata"]["name"] == "Test Project"

    def test_load_nonexistent_returns_404(self, client: TestClient):
        resp = client.get("/project/load?project_id=does-not-exist")
        assert resp.status_code == 404

    def test_list_projects(self, client: TestClient):
        client.post("/project/save", json={"name": "P1", "workspace": {}})
        client.post("/project/save", json={"name": "P2", "workspace": {}})
        resp = client.get("/project/list")
        assert resp.status_code == 200
        assert len(resp.json()["projects"]) >= 2

    def test_save_name_too_short_rejected(self, client: TestClient):
        resp = client.post("/project/save", json={"name": "", "workspace": {}})
        assert resp.status_code == 422

    def test_save_name_too_long_rejected(self, client: TestClient):
        resp = client.post("/project/save", json={"name": "x" * 121, "workspace": {}})
        assert resp.status_code == 422

    def test_update_preserves_created_at(self, client: TestClient):
        save = client.post(
            "/project/save",
            json={"name": "Versioned", "workspace": {}},
        ).json()
        pid = save["metadata"]["id"]
        created_at = save["metadata"]["created_at"]

        update = client.post(
            "/project/save",
            json={"id": pid, "name": "Versioned v2", "workspace": {"v": 2}},
        ).json()
        assert update["metadata"]["created_at"] == created_at
        assert update["metadata"]["name"] == "Versioned v2"


# ---------------------------------------------------------------------------
# /hardware routes (simulation mode only — no real device)
# ---------------------------------------------------------------------------

class TestHardwareRoutes:
    def test_connect_simulation(self, client: TestClient):
        resp = client.post("/hardware/connect", json={"mode": "simulation"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["ok"] is True
        assert data["mode"] == "simulation"

    def test_status_after_simulation_connect(self, client: TestClient):
        client.post("/hardware/connect", json={"mode": "simulation"})
        resp = client.get("/hardware/status")
        assert resp.status_code == 200
        data = resp.json()
        assert data["mode"] == "simulation"

    def test_disconnect(self, client: TestClient):
        resp = client.post("/hardware/disconnect")
        assert resp.status_code == 200
        assert resp.json()["ok"] is True

    def test_arduino_connect_without_port_rejected(self, client: TestClient):
        resp = client.post("/hardware/connect", json={"mode": "arduino"})
        assert resp.status_code == 422

    def test_esp32_connect_without_host_rejected(self, client: TestClient):
        resp = client.post("/hardware/connect", json={"mode": "esp32"})
        assert resp.status_code == 422

    def test_invalid_mode_rejected(self, client: TestClient):
        resp = client.post("/hardware/connect", json={"mode": "bluetooth"})
        assert resp.status_code == 422

    def test_hardware_execute_falls_back_to_simulation(self, client: TestClient):
        # No driver connected → falls back to simulation
        client.post("/hardware/connect", json={"mode": "simulation"})
        resp = client.post(
            "/hardware/execute",
            json={"code": "robot.forward(10)\n"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["ok"] is True
        assert data["mode"] == "simulation"

    def test_list_ports(self, client: TestClient):
        resp = client.get("/hardware/ports")
        assert resp.status_code == 200
        assert "ports" in resp.json()
