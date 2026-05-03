"""Integration tests for the ProjectStore."""
import json
import threading
from pathlib import Path

import pytest

from app.schemas import SaveProjectRequest
from app.services.project_store import ProjectStore


@pytest.fixture
def store(tmp_path: Path) -> ProjectStore:
    return ProjectStore(path=tmp_path / "projects.json")


class TestProjectStore:
    def test_save_creates_project(self, store: ProjectStore):
        req = SaveProjectRequest(name="Test", workspace={"blocks": []})
        result = store.save(req)
        assert result.metadata.name == "Test"
        assert result.metadata.id is not None

    def test_save_returns_same_id_on_update(self, store: ProjectStore):
        req = SaveProjectRequest(name="MyProject", workspace={})
        first = store.save(req)
        req2 = SaveProjectRequest(id=first.metadata.id, name="MyProject Updated", workspace={})
        second = store.save(req2)
        assert first.metadata.id == second.metadata.id
        assert second.metadata.name == "MyProject Updated"
        assert first.metadata.created_at == second.metadata.created_at

    def test_load_returns_project(self, store: ProjectStore):
        req = SaveProjectRequest(name="Load Me", workspace={"a": 1})
        saved = store.save(req)
        loaded = store.load(saved.metadata.id)
        assert loaded is not None
        assert loaded.metadata.name == "Load Me"
        assert loaded.workspace == {"a": 1}

    def test_load_missing_returns_none(self, store: ProjectStore):
        assert store.load("non-existent-id") is None

    def test_list_sorted_by_updated_at(self, store: ProjectStore):
        store.save(SaveProjectRequest(name="A", workspace={}))
        store.save(SaveProjectRequest(name="B", workspace={}))
        projects = store.list()
        assert len(projects) == 2
        # Most recently updated first
        assert projects[0].updated_at >= projects[1].updated_at

    def test_file_initialised_on_missing(self, tmp_path: Path):
        path = tmp_path / "sub" / "projects.json"
        store = ProjectStore(path=path)
        assert path.exists()
        assert json.loads(path.read_text()) == {}

    def test_concurrent_saves_no_corruption(self, store: ProjectStore):
        """BUG-02 regression: concurrent saves must not corrupt the JSON file."""
        errors: list[Exception] = []

        def worker(name: str):
            try:
                store.save(SaveProjectRequest(name=name, workspace={"n": name}))
            except Exception as exc:
                errors.append(exc)

        threads = [threading.Thread(target=worker, args=(f"P{i}",)) for i in range(20)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()

        assert errors == [], f"Errors during concurrent save: {errors}"
        # All 20 unique projects must be persisted
        assert len(store.list()) == 20

    def test_workspace_payload_preserved(self, store: ProjectStore):
        payload = {"blocks": {"languageVersion": 0, "blocks": []}, "extras": True}
        saved = store.save(SaveProjectRequest(name="Rich", workspace=payload))
        loaded = store.load(saved.metadata.id)
        assert loaded is not None
        assert loaded.workspace == payload


class TestProjectStoreEdgeCases:
    def test_name_at_max_length(self, store: ProjectStore):
        long_name = "x" * 120
        result = store.save(SaveProjectRequest(name=long_name, workspace={}))
        assert result.metadata.name == long_name

    def test_corrupted_file_raises_on_read(self, tmp_path: Path):
        path = tmp_path / "projects.json"
        path.write_text("NOT VALID JSON", encoding="utf-8")
        store = ProjectStore(path=path)
        with pytest.raises(Exception):
            store.list()
