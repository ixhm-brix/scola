# Scola Web

Frontend for **Scola** — school management for Rwandan schools. Built with Next.js 14 (app router), TypeScript, Tailwind, shadcn/ui, React Query and next-themes.

## Stack

- Next.js 14 + App Router
- TypeScript (strict)
- Tailwind CSS + shadcn/ui
- React Query (data fetching/cache)
- Axios (with refresh-token interceptor)
- Zustand (auth + UI store)
- React Hook Form + Zod (validation)
- Recharts (dashboards)
- next-themes (light/dark/system)
- sonner (toasts)

## Quick start

```bash
# 1. Install
npm install

# 2. Env
cp .env.example .env.local
# Default NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1

# 3. Run
npm run dev
```

Open <http://localhost:3000>. You will be redirected to `/login`.

## Demo logins (after seeding `scola-api`)

Password for all accounts: `Demo@1234`.

| Role     | Email                          | Lands on               |
| -------- | ------------------------------ | ---------------------- |
| DIRECTOR | director@kigalibright.rw       | /dashboard/director    |
| DOS      | dos@kigalibright.rw            | /dashboard/dos         |
| BURSAR   | bursar@kigalibright.rw         | /dashboard/bursar      |
| TEACHER  | teacher@kigalibright.rw        | /dashboard/teacher     |
| ADMIN    | admin@kigalibright.rw          | /dashboard/director    |

## Project layout

```
src/
  app/
    (auth)/login/         → Login page
    (dashboard)/          → AppShell-wrapped pages
      director/           → Director overview
      dos/                → DOS overview
      bursar/             → Bursar overview
      teacher/            → Teacher overview
      settings/           → Profile · Appearance · Notifications · Security
  components/
    layout/               → AppShell, Sidebar, TopNav, MobileNav, nav config
    ui/                   → shadcn/ui primitives
    shared/               → PageHeader, DataTable, StatCard, EmptyState…
  hooks/                  → useAuth, useTheme, usePermissions
  lib/                    → api (axios), auth (cookies), validators, utils
  store/                  → Zustand stores (auth, ui)
  types/                  → All TypeScript interfaces mirroring the API
  middleware.ts           → Route protection + role landing
```

## Theming

Theme tokens live in [globals.css](src/app/globals.css). There are four themes the
user can pick from on the Appearance settings page:

| Stored as | Class on `<html>` | Label in UI | Feel                           |
| --------- | ----------------- | ----------- | ------------------------------ |
| `LIGHT`   | `light`           | Light       | Clean paper, daytime           |
| `DARK`    | `dark`            | Midnight    | Slate-blue dark — softer       |
| `ONYX`    | `onyx`            | Onyx        | True black, fully monochrome   |
| `SYSTEM`  | (none)            | System      | Follows OS preference          |

Tokens are exposed via Tailwind in [tailwind.config.ts](tailwind.config.ts).
The selected theme is persisted in the backend `UserPreference.theme` field — when
the user picks a theme on the Appearance page, the frontend (a) applies it
through `next-themes` and (b) `PATCH`es `/api/v1/settings/preferences`. On the
next sign-in `AppShell` re-applies the stored theme.

## Design language

Scola has a deliberately editorial, monochrome feel. Treat every new page as a
spread in a printed newspaper: hairline rules, typographic hierarchy, generous
whitespace, restrained color. The canonical reference is the **Students page**
([src/app/dashboard/director/students/page.tsx](src/app/dashboard/director/students/page.tsx)).

The reusable primitives live in
[`src/components/shared/editorial.tsx`](src/components/shared/editorial.tsx) — use
those rather than reinventing.

### Principles

1. **Monochrome by default.** Reach for `text-foreground`, `text-muted-foreground`
   and `border-border` first. Color is a signal, not a decoration. The only
   bright primary is the page's main CTA, and even that uses `bg-foreground`
   (ink black) — *not* the default blue Button — so the eye knows it's the one
   important action on the page.
2. **Hairlines over shadows.** Use `border` and `border-y` to separate sections
   rather than wrapping everything in a rounded `Card` with a drop shadow.
   Sharp 90° corners on data containers; reserve rounded corners for things
   that are actually round (avatars, donuts, dots).
3. **Typography carries the structure.** Every section starts with an
   `<Eyebrow>` (uppercase, tracked, muted) and a section title in regular
   weight at modest size. The page itself opens with a large `<DisplayHeading>`
   set tight. No `<h2 className="text-2xl font-bold">` headings.
4. **Tabular numbers.** Anything that's a count, currency, ratio or ID gets
   `tabular-nums` so columns align cleanly. Currency is RWF and formatted via
   `formatRWF()` from `lib/utils`.
5. **Visualisations are small and custom.** Prefer inline SVG `<Sparkline>`,
   `<Donut>`, `<SplitBar>`, `<FillBar>` over Recharts cards. They sit inside
   text, take less space, and don't carry default styling that screams "data
   dashboard template".
6. **Sparse iconography.** A handful of single-stroke `lucide-react` icons
   (`Search`, `Plus`, `ArrowUpRight`) at small sizes (`h-3.5 w-3.5`). No
   icon-in-a-rounded-square next to every stat. No emoji.
7. **Identity through letterforms.** People are shown as
   `<Monogram first={...} last={...} />` — a hairline-bordered square with
   initials in tracked uppercase. Avoid generic round avatar bubbles unless
   there's a real photo.
8. **Status is a dot.** Use `<StatusDot tone="success|warning|danger|neutral">`
   rather than coloured badge pills.

### The canonical page structure

```tsx
<PageIntro
  eyebrow="Academic year 2024–2025 · Term 1"
  title="Students"
  subtitle="One short sentence of context."
  actions={
    <>
      <GhostButton>Export</GhostButton>
      <InkButton><Plus className="h-3.5 w-3.5" /> Add student</InkButton>
    </>
  }
/>

<PulseStrip>
  <PulseCell label="Enrolled">
    <Stat value={342} /> <Sub>across 12 classes</Sub>
  </PulseCell>
  {/* …more cells… */}
</PulseStrip>

<section>
  <SectionHeading eyebrow="Directory" title="120 students" />
  {/* content */}
</section>
```

### What to avoid

- `bg-primary/10` icon-in-rounded-square next to a number.
- Default Recharts bars with rounded tops and a 4-line legend.
- Two-line gradient hero cards.
- Multiple weights and sizes for "emphasis" on the same line.
- Round avatar circles with a colour generated from the user's name.
- Filled coloured badges for status (use a dot + label instead).
- Every metric wrapped in its own rounded `Card` with a shadow.

When in doubt, look at the Students page and the dashboard overviews — they're
the reference implementation. Pull from `editorial.tsx`, don't reinvent.
