# gym

Repository for the gym application. This project uses `mise` for toolchain management, `just` for task automation, and `bun` as the JavaScript and TypeScript runtime and package manager.

## Prerequisites

Install the following tools before setting up the project:

- **Git**: Version control.
- **mise**: Manages language runtimes and CLI tools consistently across machines.
  - macOS (Homebrew): `brew install mise`
  - Activate `mise` in your shell configuration (for example, `eval "$(mise activate zsh)"` in `~/.zshrc`).
- **just** and **bun**: Installed and managed through `mise` (see `mise.toml` when configured, or global `mise` config).

Verify your toolchain is active:

```sh
mise ls
just --version
bun --version
```

## Installation

1. Clone the repository:

```sh
git clone <repository-url>
cd gym
```

2. Trust the project configuration (when `mise.toml` is present) and install pinned tools:

```sh
mise trust
mise install
```

3. Install project dependencies (once `package.json` is added):

```sh
bun install
```

## Task Recipes (`justfile`)

Project tasks are defined in `justfile` instead of `Makefile`. Run `just` from the repository root to execute recipes.

List all available recipes:

```sh
just --list
```

Run a specific recipe:

```sh
just <recipe>
```

Recipes will be documented here as the application modules (frontend, backend, database, and test suites) are added.

## Repository Structure

```text
.
├── .gitignore    Ignored build, environment, and local tool files
├── AGENTS.md     Project conventions for coding agents
├── GEMINI.md     Project conventions for Gemini agents
└── README.md     Project overview, setup, and troubleshooting
```

This layout is kept current as new packages, services, `mise.toml`, and `justfile` are introduced.

## Git Workflow

- **Branches**: Use `<type>/<scope>/<short-description>` in lowercase kebab-case (for example, `feat/frontend/workout-log-form` or `fix/backend/auth-token-expiry`).
- **Commits**: Follow Conventional Commits with `<type>(<scope>): <imperative summary>` (for example, `feat(frontend): add workout log form`).

## Troubleshooting

### `mise`, `just`, or `bun` command not found

Ensure `mise` is activated in your shell profile (`~/.zshrc` or `~/.bashrc`), then reload your shell:

```sh
source ~/.zshrc
mise install
```

### Wrong runtime or tool version active

Check which tool versions `mise` resolves in the repository directory:

```sh
mise current
mise ls
```

If `mise.toml` was updated recently, run `mise trust && mise install` to sync local versions.

### `just` fails with missing recipe or environment error

Run `just --list` to confirm the exact recipe name. If a recipe depends on environment variables, verify your `.env` file matches `.env.example` (once added).

### Dependency or cache errors with `bun`

Clear installed modules and reinstall from the lockfile:

```sh
rm -rf node_modules
bun install
```
