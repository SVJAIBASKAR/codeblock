# Robotics Blockly Platform

A production-oriented Scratch-like programming platform for robotics. The app separates block editing, Python code generation, browser simulation, backend execution, and project storage so each layer can evolve independently.

## File Structure

```text
backend/
  requirements.txt
  app/
    main.py
    config.py
    executor.py
    robot.py
    schemas.py
    services/
      project_store.py
    routes/
      execution.py
      projects.py
frontend/
  package.json
  index.html
  tsconfig.json
  vite.config.ts
  src/
    App.tsx
    main.tsx
    styles.css
    blocks/
      generators.ts
      roboticsBlocks.ts
      toolbox.ts
    components/
      BlocklyEditor.tsx
      CodePanel.tsx
      Header.tsx
      ProjectBar.tsx
      SimulationPanel.tsx
    services/
      api.ts
      projectSerializer.ts
    simulation/
      engine.ts
      parser.ts
      types.ts
```

## Setup

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal. The frontend expects the API at `http://localhost:8000`.

## Architecture

The frontend owns visual programming, Python generation, and local simulation. The backend owns safe execution, project persistence, and the robot abstraction. Simulation does not call the backend, and the backend has no UI dependencies.

Future extension points are intentionally explicit:

- `backend/app/robot.py` can swap or compose robot adapters for serial, WiFi, classroom simulators, or cloud robotics.
- `backend/app/services/project_store.py` is a JSON store behind a small interface so it can be replaced by Postgres/S3 later.
- `frontend/src/blocks` is the block plugin boundary. New block packs can register blocks, toolbox entries, generators, and simulator mappings.
- `frontend/src/simulation` consumes generated Python text through a narrow parser. A later product can replace this with an AST/interpreter without touching Blockly UI.

## Step-by-Step Build

1. Backend FastAPI setup: `app/main.py` configures CORS and mounts feature routes.
2. Robot abstraction layer: `Robot` records commands and returns safe mock sensor values.
3. Execution API: `/execute` validates Python AST, blocks unsafe syntax/imports, applies timeout protection, and returns robot command logs.
4. Frontend React setup: Vite + TypeScript hosts the product shell.
5. Blockly integration: `BlocklyEditor` injects Blockly and keeps workspace state isolated.
6. Custom blocks: movement, sensors, output, events, and control blocks live under `src/blocks`.
7. Code generation: `generators.ts` emits Python using the required `robot.*` API.
8. Simulation engine: Canvas renders a robot, grid, path, rotation, movement, LED state, and mock distance.
9. Frontend/backend connection: `services/api.ts` calls execution and project APIs.
10. Project save/load: Blockly JSON plus metadata are persisted through the backend store.
