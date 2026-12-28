# Gym Management System

Full-stack single-page web application for managing gym memberships, trainers, subscription plans, and payment records. Built with React, TypeScript, a modular Bun REST API, and MySQL 8.4 managed through DBngin and inspectable in TablePlus.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Lucide icons, clean white studio design system documented in `DESIGN.md` (following `VoltAgent/awesome-design-md`)
- **Backend**: Bun runtime, modular TypeScript REST API (`mysql2/promise`)
- **Database**: MySQL 8.4 (DBngin local service on port `3306`, compatible with TablePlus)
- **Tooling**: `mise` for runtime versions (`mise.toml`), `just` for task recipes (`justfile`), `bun` for package management and testing

## Prerequisites

Install the following tools before setting up the project:

- **Git**: Version control.
- **mise**: Manages `bun` and `just` versions pinned in `mise.toml`.
  - macOS (Homebrew): `brew install mise`
  - Activate `mise` in your shell profile (`eval "$(mise activate zsh)"` in `~/.zshrc`).
- **DBngin**: Local database service manager running **MySQL 8.4** on port `3306`.
- **TablePlus** (optional, recommended): Database GUI client to inspect tables, relationships, and seed data.

Verify the toolchain is active:

```sh
mise ls
just --version
bun --version
```

## Installation and Setup

1. Clone the repository and enter the project directory:

```sh
git clone <repository-url>
cd gym
```

2. Trust `mise.toml` and install pinned tools:

```sh
mise trust
mise install
```

3. Create your local environment file from the example template:

```sh
cp .env.example .env
```

Default `.env` values match a standard local DBngin MySQL installation (`127.0.0.1:3306`, user `root`, empty password, database `gym_management`) and enable developer mode (`DEV_MODE=true`), auto-sync (`AUTO_SYNC_MS=30000`), and session signing (`AUTH_SECRET`). Set `DEV_MODE=false` in `.env` to disable the top developer banner and login credential hints without modifying code.

4. Install JavaScript and TypeScript dependencies:

```sh
just install
```

5. Start **MySQL 8.4** in DBngin on port `3306`, then initialize and seed the database:

```sh
just db-init
```

6. Open the database in TablePlus (optional):

```sh
just db-open
```

7. Start both the REST API (`http://localhost:3001`) and React SPA (`http://localhost:5173`):

```sh
just dev
```

## Task Recipes (`justfile`)

Run `just --list` to view all recipes, or execute any recipe directly:

| Recipe | Command | Description |
| --- | --- | --- |
| `install` | `just install` | Install workspace dependencies with `bun install` |
| `dev` | `just dev` | Start backend API and frontend Vite dev server together |
| `dev-api` | `just dev-api` | Run only the Bun REST API in watch mode |
| `dev-web` | `just dev-web` | Run only the Vite React frontend dev server |
| `db-check` | `just db-check` | Verify MySQL connectivity and print server version |
| `db-init` | `just db-init` | Create `gym_management` schema and load seed records |
| `db-reset` | `just db-reset` | Drop, recreate, and re-seed `gym_management` |
| `db-open` | `just db-open` | Open `mysql://root@127.0.0.1:3306/gym_management` in TablePlus |
| `test` | `just test` | Run backend unit/API tests and WCAG 4.5:1 contrast checks |
| `typecheck` | `just typecheck` | Run TypeScript typechecking for backend and frontend |
| `build` | `just build` | Build the production React bundle |

## Architecture Overview

### Database Schema (`db/schema.sql`)

- **`users`**: Authentication accounts for `admin` and `trainer` roles (`id`, `full_name`, `email`, `password_hash`, `role`, `trainer_id`).
- **`subscription_plans`**: Billing tiers (`id`, `name`, `duration_months`, `price`, `description`, `is_active`).
- **`trainers`**: Coaching staff (`id`, `full_name`, `specialty`, `phone`, `email`, `status`).
- **`memberships`**: Member enrollments linked to `subscription_plans(id)` (`ON DELETE RESTRICT`) and `trainers(id)` (`ON DELETE SET NULL`), with `start_date`, `end_date`, and `status`.
- **`payments`**: Payment ledger linked to `memberships(id)` and `subscription_plans(id)` (`ON DELETE RESTRICT`), tracking `amount`, `payment_date`, `payment_method`, `status`, and unique `reference_no`.

### Authentication (`/login`)

The application enforces role-based access control at `/login`:

- **Admin (`admin@gym.local` / `admin123`)**: Full CRUD access across Overview, Memberships, Trainers, Plans, and Payments. Adding new trainers happens directly in the Trainers view without switching accounts.
- **Trainer (`trainer@gym.local` / `trainer123`)**: Scoped access to Overview, assigned Members, Trainers, Plans, and linked Payment records.

### REST API Endpoints (`backend/src/`)

- `GET /api/health` : Database connectivity check
- `GET /api/config` : Public runtime flags (`devMode`, `autoSyncMs`, and test hints when `DEV_MODE=true`)
- `POST /api/auth/login`, `GET /api/auth/me` : Role-based login and session validation
- `PUT /api/auth/profile`, `PUT /api/auth/password` : Update account profile details and password in MySQL
- `GET /api/overview` : Summary metrics, recent payments, and plan enrollment counts
- `GET / POST /api/memberships`, `PUT / DELETE /api/memberships/:id`
- `GET / POST /api/trainers`, `PUT / DELETE /api/trainers/:id`
- `GET / POST /api/plans`, `PUT / DELETE /api/plans/:id`
- `GET / POST /api/payments`, `PUT / DELETE /api/payments/:id`

### Repository Structure

```text
.
├── .env.example          Environment template for MySQL and API port
├── .gitignore            Ignored build artifacts, secrets, and generated reports
├── AGENTS.md             Project conventions for coding agents
├── DESIGN.md             Clean white studio design system tokens and component guide
├── GEMINI.md             Project conventions for Gemini agents
├── README.md             Project documentation and setup guide
├── justfile              Task runner recipes
├── mise.toml             Pinned bun and just versions
├── package.json          Bun workspace root configuration
├── db/
│   ├── schema.sql        MySQL 8.4 DDL with foreign keys and check constraints
│   └── seed.sql          Initial seed data for all four tables
├── backend/
│   ├── src/              Modular Bun HTTP router, MySQL pool, and validation
│   └── tests/            Unit and REST API tests
├── frontend/
│   └── src/              React SPA, DESIGN.md CSS tokens, and CRUD views
└── scripts/
    └── check-contrast.ts WCAG 4.5:1 contrast verifier for light and dark tokens
```

## Troubleshooting

### `Cannot connect to MySQL on 127.0.0.1:3306`

Open DBngin and start the **mysql 8.4.7** service on port `3306`. Then run:

```sh
just db-check
just db-init
```

### Opening the database manually in TablePlus

If `just db-open` does not launch TablePlus automatically, create a MySQL connection in TablePlus with:

- **Host**: `127.0.0.1`
- **Port**: `3306`
- **User**: `root`
- **Password**: leave blank (or enter your `.env` `DB_PASSWORD`)
- **Database**: `gym_management`

### `bun` or `just` command not found

Ensure `mise` is activated in `~/.zshrc` and trust the repository configuration:

```sh
eval "$(mise activate zsh)"
mise trust
mise install
```

### `Cannot delete` error when removing a plan or membership

MySQL enforces `ON DELETE RESTRICT` on active foreign-key relationships so billing and membership history stay consistent. Delete or reassign dependent payment or membership records before deleting the referenced plan or member.

### Stale dependencies or build cache

Remove `node_modules` and reinstall cleanly:

```sh
rm -rf node_modules backend/node_modules frontend/node_modules
just install
```
