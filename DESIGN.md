# DESIGN.md

Design system specification for the Gym Management System, structured in the [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) format. The interface follows a crisp, light-first white studio aesthetic with zero pure black (`#000000`) and zero blue palettes.

## 1. Visual Theme and Atmosphere

- **Mood**: Clean, airy, high-clarity light workspace inspired by modern minimalist billing and SaaS consoles. Pure white surfaces, subtle `#fafafa` chrome, hairline `#e4e4e7` borders, and generous spacing keep operational data effortless to scan.
- **Navigation and Drawers**: Fixed `240px` left sidebar on desktop (`>= 900px`), minimal top search bar, unified horizontal KPI strip above data tables, and right-anchored slide-over drawers with blurred backdrop for creating and editing records.
- **Color rule**: Strictly neutral white/zinc surfaces paired with deep charcoal-zinc (`#27272a`) primary actions, emerald green (`#15803d`) positive status, and crimson (`#b91c1c`) destructive/error states. Zero pure `#000000` black and zero blue anywhere.

## 2. Color Palette and Roles

| Token | Hex / Value | Role |
| --- | --- | --- |
| `--canvas` | `#ffffff` | Main page workspace and elevated card surfaces |
| `--surface-sidebar` | `#fafafa` | Left navigation sidebar and table column headers |
| `--surface-muted` | `#f4f4f5` | Segmented control track, hover fill, neutral badge fill |
| `--hairline` | `#e4e4e7` | Card borders, table borders, and KPI dividers |
| `--hairline-soft` | `#f0f0f3` | Subtle table row separators |
| `--ink` | `#18181b` | Primary headings, metric figures, and strong labels |
| `--body` | `#3f3f46` | Standard table and body text |
| `--muted` | `#6b7280` | Subtitles, helper captions, and column headers |
| `--placeholder` | `#71717a` | Input placeholder text |
| `--primary` | `#27272a` | Primary CTA fill and active brand badge |
| `--primary-hover` | `#18181b` | Primary CTA hover and active press |
| `--positive` | `#15803d` | Positive status text (Active, Paid) |
| `--positive-tint` | `#ecfdf3` | Positive status pill background |
| `--positive-ring` | `#65a30d` | Crisp input focus border accent |
| `--danger` | `#b91c1c` | Destructive button fill and error text |
| `--danger-tint` | `#fef2f2` | Error banner and destructive hover fill |

## 3. Typography Rules

- **UI and Headings**: `-apple-system, BlinkMacSystemFont, "Inter", "SF Pro Text", "Segoe UI", Roboto, sans-serif`.
- **Monospace IDs and References**: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
- **Scale**:
  - `page-title`: `1.5rem` (`24px`), weight `600`, letter-spacing `-0.02em`
  - `kpi-value`: `1.625rem` (`26px`), weight `600`, `font-variant-numeric: tabular-nums`
  - `drawer-title`: `1.125rem` (`18px`), weight `600`, letter-spacing `-0.01em`
  - `body`: `0.875rem` (`14px`), line-height `1.45`
  - `caption`: `0.75rem` (`12px`), weight `500`

## 4. Component Stylings

- **Unified KPI Strip**: Single bordered white container (`12px` radius) split horizontally by `1px solid var(--hairline-soft)` dividers into 3 or 4 equal stat blocks.
- **Buttons**: `8px` radius, `min-height: 40px` (`44px` on touch controls), verb-first labels. Primary CTA uses `--primary` (`#27272a`) with `#ffffff` ink; secondary uses `#ffffff` with `1px solid var(--hairline)`; destructive uses `--danger` with `#ffffff`.
- **Slide-Over Drawer**: Right-docked full-height white panel (`width: min(460px, 100vw)`) over a frosted backdrop (`backdrop-filter: blur(6px)`), featuring a sticky header with title and helper subtitle, vertical form fields with inline descriptions, and a sticky bottom action footer.
- **Tables**: Bordered white container (`12px` radius), `#fafafa` header strip, clean `52px` rows, tabular currency alignment, and icon-plus-text status pills.
- **Inputs**: `#ffffff` background, `1px solid var(--hairline)` border, `8px` radius, `42px` height, crisp `--positive-ring` focus highlight.

## 5. Layout Principles

- Content container centered up to `1160px` with `28px 32px` desktop padding and `20px` vertical rhythm.
- Responsive breakpoint at `900px`: `240px` fixed sidebar on desktop; bottom floating bar on mobile screens.
- Minimum `4.5:1` WCAG AA contrast on all text and status pills, verified via `scripts/check-contrast.ts`.
- Real `lucide-react` icons only; no emojis anywhere in the UI.
