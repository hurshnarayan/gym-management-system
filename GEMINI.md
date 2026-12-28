# Project Rules

## Git & Commits
- **No auto-commit or auto-push**: Never run `git commit` or `git push` without explicit user approval.
- **No AI co-author trailers**: When creating commits (after approval), do not add any `Co-authored-by` or similar AI agent attribution trailers.
- **Commit checkpoints**: Proactively speak out whenever work reaches a logical, clean milestone and suggest that it is a good commit checkpoint.
- **Branch naming (`<type>/<scope>/<description>`)**:
  - Always create a dedicated branch for features, bug fixes, or non-trivial changes using lowercase kebab-case separated by `/` (inspired by Conventional Branch and Bitwarden-style scoped paths so branches group cleanly in Git/GitHub and are easy to filter).
  - **Types**: `feat` (new feature), `fix` (bug fix), `hotfix` (urgent production fix), `refactor`, `chore`, `docs`, `ci`.
  - **Scopes**: `frontend`, `backend`, `shared` (or `fullstack`), `infra`, `repo`. Omit scope only when truly repo-wide.
  - **Examples**:
    - `feat/frontend/workout-log-form`
    - `fix/frontend/mobile-nav-overflow`
    - `feat/backend/exercise-crud-api`
    - `fix/backend/auth-token-expiry`
    - `chore/repo/init-project-setup`
- **Commit messages (Conventional Commits)**:
  - Follow `<type>(<scope>): <imperative summary>` (used in repos like `joshmedeski/sesh`), keeping commits atomic and summaries concise (ideally ≤ 50 to 72 characters, lowercase, imperative mood, no trailing period).
  - **Types**: `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `ci`, `perf`, `build`.
  - **Scopes**: Match the branch scope (`frontend`, `backend`, `shared`, `infra`, `repo`, or a specific module once established).
  - **Examples**:
    - `feat(frontend): add workout log form`
    - `fix(backend): handle expired refresh token`
    - `chore(repo): add project rules and gitignore`

## Tooling & Dependencies
- **Toolchain (`mise`)**: Use `mise` for managing project tools and runtime dependencies (tools such as `bun` and `just` are already available through `mise`). Configure project-specific versions in `mise.toml` when needed.
- **Task runner (`justfile`)**: Use `just` and `justfile` for project recipes and scripts. Do not use `make` or `Makefile`.
- **Package manager & runtime (`bun`)**: Use `bun` (and `bunx`) instead of `npm`, `npx`, `pnpm`, or `yarn` for installing dependencies, running scripts, and executing tests.

## Documentation
- **Keep `GEMINI.md` and `AGENTS.md` in sync**: Whenever project rules are added or updated in either `GEMINI.md` or `AGENTS.md`, apply the exact same change to the other file so both remain identical.
- **Keep `README.md` up to date**: Update `README.md` whenever the architecture, prerequisites, `mise.toml` configuration, `justfile` recipes, or setup steps change.
- **Plain English (caveman mode off, then restore)**: Temporarily disable caveman mode while writing or updating `README.md` so documentation uses clear, normal English with essential technical terms. Never use compressed or caveman-style phrasing in `README.md`, and turn caveman mode back on immediately afterward.
- **Clean, professional style**: Follow the clarity and polish of top open-source repositories (such as Hex). Do not use emojis, decorative dashes (em dashes or en dashes), or filler text. Keep instructions direct and uncomplicated.

## UI & Design
- **Real icons only**: Always use a proper icon library (such as Font Awesome 6, Material UI / Material Symbols, or Lucide). Never use emojis as icons anywhere in the UI.
- **Color discipline**: Restrict the UI color palette to 2 to 4 colors maximum, used succinctly and consistently for clear visual hierarchy.
- **Spacing and layout**: Apply clean, generous, consistent padding and margins so layouts feel balanced and uncluttered.

## Design System (`VoltAgent/awesome-design-md`)
- **Reference specification**: Follow the `DESIGN.md` specification pattern from `https://github.com/VoltAgent/awesome-design-md` and keep the project's visual tokens and layout rules documented in `DESIGN.md` at the repository root.
- **No black and blue palette**: Never use pure black (`#000000`) or blue (`#007aff`, `#0071ec`, navy) themes or accents. Use a clean light-first white studio surface hierarchy (`#ffffff` canvas and cards, `#fafafa` sidebar and table headers, `#f4f4f5` subtle fills, `#e4e4e7` hairline borders), paired with charcoal-zinc (`#27272a`) primary actions, emerald green (`#15803d`) for positive status, and crimson (`#b91c1c`) for destructive or error states.
- **Tokens and typography**: Apply the semantic color roles, unified horizontal KPI strips, slide-over right form drawers, crisp `1px` hairline borders, and clean system sans/mono typographic hierarchy defined in `DESIGN.md`.
- **Responsive layout**: Adapt cleanly across viewports at `900px`, rendering a `240px` left sidebar and minimal top search header on desktop screens and a compact bottom navigation bar on mobile screens.
- **Accessibility and contrast**: Maintain at least `4.5:1` text contrast across all text and status pairs, enforce `44x44px` minimum hit targets on touch controls, display clear focus rings, respect `prefers-reduced-motion`, use real icons only (`lucide-react`), and never rely on color alone to convey status.

## Project Report
- **Approval gate**: Do not generate or finalize the academic project report until the user explicitly approves the completed application.
- **Placement and `.gitignore`**: Place the generated report in the repository root (current working directory) and ensure all generated report files are ignored in `.gitignore`.
- **Template fidelity and project details**: Base the report on `/Users/harsh/Downloads/BOOK_STORE_MANAGER_Report_DANISH_v2 (1).pdf` for Topic #27 (`Gym Management System`: manage memberships, trainers, subscription plans, and payment records), authored by `HARSH NARAYAN` (`USN: 1TD25CS115`). Preserve the exact 12-chapter structure, formatting, page layout, font sizes, margins, headers/footers, and visual design while updating project content, schema, APIs, test results, and screenshots of the live application.
