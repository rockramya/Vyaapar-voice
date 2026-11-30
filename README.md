# Vyapaar Voice

Vyapaar Voice is a shopkeeping workspace for tracking customer ledgers, cash sales, credit, and repayments. The frontend is built with React, Vite, TypeScript, Tailwind CSS, and the FastAPI backend.

## Project layout

```text
frontend/                 React + Vite + TypeScript app
  src/app/                App routing and route-level code splitting
  src/components/         Shared navigation, forms, feedback, and tables
  src/features/           Dashboard, voice, customers, ledger, transactions, reports, settings
  src/lib/                API client and formatting helpers
  src/types/              Backend API types
  src/main.tsx            Browser entry point
  src/styles.css          Tailwind layers and responsive app styling
  package-lock.json       Locked frontend dependency versions
  Dockerfile              Frontend development container
backend/                  Python API
  app/models/             SQLAlchemy customer and transaction models
  app/schemas/            Pydantic request and response validation
  app/routes/             Customer, transaction, dashboard, and AI status APIs
  app/services/           Ledger calculation and transaction business logic
  app/database.py         SQLite engine, session, and declarative base
  app/main.py             FastAPI app, CORS, and Swagger configuration
  tests/                  Automated API tests
  requirements.txt        Python dependencies
  Dockerfile              Backend development container
docker-compose.yml        Local frontend and backend services
.env.example              Example local environment settings
.gitignore                Generated files and secrets to omit from Git
LICENSE                   MIT license
```

## Run locally

Frontend (Node.js 22 or newer):

```sh
cd frontend
npm install
npm run dev
```

Backend (Python 3.12 or newer):

```sh
cd backend
python -m venv .venv
# Activate the virtual environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The frontend starts at `http://localhost:5173`; the API starts at `http://localhost:8000`. The frontend has responsive pages for the dashboard, voice assistant, customers, customer ledger, transactions, reports, and settings. The dashboard, history, reports, and ledger read live API data; sales charts and today's sales are derived from persisted transaction history. The voice page uses browser speech recognition where available and asks the user to review a parsed transaction before saving. The API root (`/`) returns a basic service status.

The backend creates its SQLite database file automatically when it starts. Interactive Swagger documentation is available at `http://localhost:8000/docs` (ReDoc at `/redoc`). The REST API provides `POST/GET /api/customers`, `GET /api/customers/{id}`, `GET /api/customers/{id}/ledger`, transaction recording at `POST /api/transactions/cash-sale`, `/credit`, and `/repayment`, transaction history at `GET /api/transactions`, and dashboard statistics at `GET /api/dashboard/stats`. Outstanding balances are calculated from credit and repayment history. Cash sales do not affect customer balances.

Run backend tests from the `backend/` folder with `python -m pytest`.

To build the frontend for production, run `npm run build` from `frontend/`. To run both services with Docker Compose, copy `.env.example` to `.env` in the repository root and run `docker compose up --build`.

## File guide

- `frontend/package.json` declares React, Vite, TypeScript, and development scripts.
- `frontend/index.html` is Vite's HTML entry document.
- `frontend/vite.config.ts` enables the React plugin and configures the dev port.
- `frontend/tsconfig*.json` configures strict TypeScript checks for browser and Vite config code.
- `frontend/src/main.tsx` mounts the React app and global styles.
- `frontend/src/app/App.tsx` defines the seven routes and loads feature pages on demand.
- `frontend/src/components/` contains the responsive app shell, shared transaction form/table, page headings, and loading/error/empty states.
- `frontend/src/features/` contains the dashboard, browser voice assistant, customer directory and ledger, transaction history, reports, and API settings pages.
- `frontend/src/lib/api.ts` configures Axios and wraps backend requests; `format.ts` formats dates and Indian rupees.
- `frontend/src/types/api.ts` defines the TypeScript shapes returned by the backend.
- `frontend/tailwind.config.js` and `postcss.config.js` configure Tailwind CSS.
- `frontend/package-lock.json` locks the frontend dependency tree.
- `frontend/Dockerfile` runs the Vite development server in a container.
- `backend/requirements.txt` lists the API and settings dependencies.
- `backend/app/main.py` constructs the FastAPI application, configures CORS, and mounts API routes.
- `backend/app/database.py` configures SQLAlchemy sessions and the SQLite database.
- `backend/app/models/` defines the customer and transaction tables, including positive amount/type constraints.
- `backend/app/schemas/` validates API input and shapes API responses.
- `backend/app/routes/` exposes customer, ledger, transaction, dashboard, and AI provider status routes.
- `backend/app/services/transaction_service.py` records transactions and calculates balances from history.
- `backend/app/services/ai_service.py` is an extension point; it does not generate mock AI output.
- `backend/tests/` covers customer, ledger, payment validation, dashboard, and history behavior using isolated SQLite databases.
- `backend/app/**/__init__.py` files mark the modular Python packages.
- `backend/Dockerfile` runs the API in a development container.
- `docker-compose.yml` starts both development services.
- `.env.example` documents the local settings to copy into `.env`.
- `.gitignore` excludes credentials, dependencies, build output, and local editor files.
- `LICENSE` applies the MIT license to the project.
