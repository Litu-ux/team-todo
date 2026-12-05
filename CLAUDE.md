# CLAUDE.md — Team To-Do (mobile-first)

Read this before writing any code. It defines what we are building, what we are *not* building, and the UI patterns to follow. The patterns come from a review of the top to-do apps on Mobbin (Dec 2026).

---

## 1. Product in one sentence

A simple shared to-do list for small teams (2–15 people): add a task, give it a due date, assign it to a teammate, mark it done. It has to feel fast and natural on a phone.

### Core jobs (MVP: build these and nothing else)

1. **Add a task**: title required; due date and assignee optional; done in under 5 seconds.
2. **Set a due date**: quick presets plus a date picker; time is optional.
3. **Assign to a teammate**: one assignee per task, picked from the team.
4. **Mark as done**: one tap, with undo.
5. **See what matters**: "My tasks" by default, grouped by when they're due.

### Out of scope for v1 (do not build unless asked)

Projects/sections, labels/tags, priorities, subtasks, comments, attachments, recurring tasks, voice input, AI features, calendar view, kanban board, multiple assignees, paid plans. These come up a lot in the reference apps, but they are exactly what makes those apps heavy. Keep the data model ready for them; leave them out of the UI.

---

## 2. Research summary (Mobbin, iOS)

| App | Mobbin rating | Pattern worth copying | Pattern to avoid for us |
|---|---|---|---|
| **Superlist** | 5.0 (3) | Shared lists with member avatars in the header; "create tasks at the speed of thought" | Notes-and-tasks hybrid, paywall during onboarding |
| **Things 3** | 4.56 (6) | Calm, clean list; **Today / Upcoming / Anytime**; completed tasks move to a **Logbook** ("All done"); short 3–4 step onboarding tooltips | Personal only, no assignment |
| **Todoist** | 4.17 (8) | **Quick-add sheet sitting on the keyboard** with a row of chips (Date, Deadline, Priority) and a round red send button; natural-language parsing ("by fri 4 pm"); task detail as a bottom sheet with icon rows (list, date, priority, reminder) | Too many chips, plus voice and location features |
| **Asana** | 3.67 (2) | **Assignee shown as avatar + name chip**; "A task is due in 3 days" card on Home; Edit form: Name → Description → Owner → Due date; bottom tabs (Home, My tasks, Inbox, Search, Account) | Table views and theming are too heavy on mobile |
| **TickTick** | n/a | Due dates on the right of each row, **overdue in red**; blue FAB bottom-right; colored checkbox ring | Calendar grid, emoji-heavy section headers |
| **Apple Reminders** | n/a | Smart-list tiles (Today / Scheduled / All / Completed) with counts; "New Reminder" modal with Date and Time toggles; FAB | Too many toggles in the new-item form |
| **Slack ("Assigned to you")** | n/a | Segmented control **All / Open items / Completed items** with due date shown on each row | — |

**What the top apps have in common** (treat these as rules):

- One primary action: a **floating "+" button, bottom-right**, always within thumb reach.
- **Creating a task is a bottom sheet over the keyboard**, not a full-page form.
- The list row is **checkbox · title · meta line (due date, assignee avatar)**. Nothing else.
- Completing a task is **one tap on the circle**, with a short animation; the task leaves the list and can be undone.
- **Grouping by time** (Overdue, Today, Upcoming, No date) does more for clarity than any filter.
- Editing a task opens a **bottom sheet with icon rows**, and changes **save automatically**.

---

## 3. Tech stack (default, swap if the team prefers)

- **Next.js (App Router) + TypeScript**, built as an installable **PWA** (one codebase for phone and desktop).
- **Capacitor** wraps the static export (`npm run build:demo`) as the Android app; GitHub Actions builds the APK. Keep every route statically exportable.
- **Tailwind CSS v4**, mobile-first. Design tokens live in `app/globals.css` (`:root` / `.dark` variables mapped through `@theme`); v4 has no `tailwind.config.ts`.
- **Supabase**: Postgres, Auth (magic link + Google), Row Level Security, Realtime for live updates across teammates.
- **TanStack Query** for server state with optimistic updates.
- **Framer Motion** for the sheet, checkbox and list-exit animations.
- **date-fns** for dates; **Vaul** (or Radix Dialog) for bottom sheets.
- Testing: **Vitest** (logic) + **Playwright** with mobile viewports (iPhone 14, Pixel 7).

---

## 4. Data model

```sql
teams        (id uuid pk, name text, invite_code text unique, created_at)
profiles     (id uuid pk = auth.users.id, name text, avatar_url text, color text)
memberships  (team_id fk, user_id fk, role text check (role in ('owner','member')), joined_at,
              primary key (team_id, user_id))
tasks        (id uuid pk, team_id fk, title text not null check (length(title) between 1 and 200),
              notes text, due_date date, due_time time null,
              assignee_id uuid null fk profiles,
              status text not null default 'open' check (status in ('open','done')),
              completed_at timestamptz, completed_by uuid fk profiles,
              created_by uuid fk profiles, created_at, updated_at,
              sort_order double precision)
```

Rules:

- RLS: a user can read and write tasks only for teams they belong to. Only owners can remove members.
- Unassigned tasks are allowed and appear in "All".
- `due_date` is a date, not a timestamp. Store `due_time` separately so "today" doesn't drift across time zones.
- Soft delete is not needed in v1. Deleting asks for confirmation and is permanent.

---

## 5. Screens and navigation

Bottom tab bar, 3 tabs (fewer than Asana on purpose): **My tasks · Team · Settings**. The FAB "+" floats above the tab bar on the task screens.

### 5.1 My tasks (home)
- Header: team name (tap to switch team) + avatars of teammates (Superlist pattern).
- Segmented control: **Mine · All · Done** (Slack pattern). "Mine" is the default.
- Sections, in this order, each with a count: **Overdue** (red), **Today**, **Upcoming** (next 7 days, then later), **No date**.
- Row: `○ Title` / meta line `📅 Fri 4 PM · (avatar) Sam`. Overdue dates in red, today in accent color (TickTick/Todoist).
- Swipe right = complete, swipe left = reveal "Assign" and "Date" quick actions. Long-press = edit.
- Empty state per tab: friendly one-liner + "Add a task" button (no illustrations bigger than 120px).

### 5.2 Quick add (bottom sheet)
- Opens from the FAB with the keyboard already up and the title field focused.
- Chips row above the keyboard: **📅 Date**, **👤 Assignee**. Selected values replace the chip label ("Tomorrow", "Sam").
- Light natural-language parsing in the title: `today`, `tomorrow`, weekday names, `@name` → assignee. Highlight the parsed tokens like Todoist does. Parsing must never block saving.
- Return key or the round send button saves and **keeps the sheet open** for the next task (fast batch entry). Swipe down to close.
- Default assignee: **me** when adding from "Mine", unassigned from "All".

### 5.3 Date picker
- Presets first: **Today, Tomorrow, This weekend, Next week, No date**, then a compact month calendar, then an optional time toggle.

### 5.4 Assignee picker
- Searchable list of team members (avatar, name), "Me" pinned on top, "Unassigned" at the bottom.

### 5.5 Task detail (bottom sheet, ~90% height)
- Large editable title with the checkbox beside it.
- Icon rows (Todoist/Asana pattern): 👤 Assignee · 📅 Due date · 📝 Notes.
- Footer meta: "Created by Ana · 2d ago", "Completed by Sam · 1h ago".
- Changes autosave (debounced 400 ms). The "…" menu holds Delete.

### 5.6 Done
- Completed tasks, newest first, grouped by day ("Logbook" idea from Things). Tapping the filled circle reopens the task.

### 5.7 Team
- Member list with roles, an "Invite" button that shares a link or code (native share sheet), and Leave team.

### 5.8 Onboarding
- Sign in → create a team or join one with a code → optional 3-step tooltip tour (Things style: "Add", "Assign", "Done") → land on My tasks. No paywall and no multi-screen carousel.

---

## 6. Interaction rules

- **Optimistic everything**: add, complete, assign and re-date update the UI immediately and roll back with a toast if they fail.
- **Complete**: the circle fills with a check (150 ms), the row strikes through and fades/collapses after 600 ms, then a toast says "Task completed · Undo" for 4 s.
- **Realtime**: changes from teammates appear without a refresh; new items get a brief highlight.
- **Notifications (v1, in-app only)**: a badge on "Mine" when someone assigns you a task. Push notifications are a later phase.
- Never show a spinner for longer than 300 ms without a skeleton.

---

## 7. Mobile requirements (non-negotiable)

- Design at **360 px wide first**, then scale up to tablet and desktop (desktop = centered column, max 640 px, with an optional side panel for detail).
- Touch targets **≥ 44×44 px**; the checkbox hit area is the full row height.
- Respect `env(safe-area-inset-*)`; the FAB and sheets must clear the home indicator.
- Sheets must stay above the on-screen keyboard (`visualViewport` handling), with no layout jump.
- PWA: manifest, icons, `display: standalone`, theme color, offline shell. Cached task list readable offline, and writes queued and retried.
- Performance: list interactions at 60 fps on a mid-range Android; keep first-load JS for `/tasks` as small as possible. Measured at v1: ~190 KB gzipped, of which ~115 KB is the React + Next.js runtime. Sheets, pickers, the tour, animation features and the Supabase client are lazy-loaded; keep new heavy code out of the first load too.
- Accessibility: WCAG 2.1 AA contrast; checkbox is a real `button` with `aria-pressed`; announce completion and undo via a live region; support Dynamic Type / 200% zoom; respect `prefers-reduced-motion`.

---

## 8. Visual style

- Calm and neutral, closest to Things 3: white / near-white background, one accent color, generous spacing.
- Tokens: `--accent` (brand), `--danger` (overdue), `--success` (done), neutral gray scale; radius 12 px on cards and 20 px on sheets; 16 px base text, 15 px meta, 13 px captions.
- Avatars: initials on a stable color per user (Asana style), 20 px in rows, 32 px in pickers.
- Dark mode from day one, using the same tokens.
- Icons: one consistent set (Lucide). Emoji are allowed only in user content.

---

## 9. Project conventions

- `app/` routes: `(auth)/sign-in`, `(auth)/onboarding`, `(app)/tasks`, `(app)/team`, `(app)/settings`, `(legal)/privacy|terms|support|about`, `join` (invite links use `/join?code=XXXX` so every route stays static).
- `components/` UI primitives (Sheet, Chip, Avatar, Checkbox, TaskRow, SegmentedControl); `features/tasks/*` for task logic and hooks.
- `lib/dates.ts` holds all grouping logic (overdue/today/upcoming/no-date), with unit tests, including time-zone edge cases.
- Server mutations go through typed functions in `features/tasks/api.ts`; components never call Supabase directly. Persistence sits behind the `Repository` interface in `features/data/` (Supabase in production, an on-device demo backend when no env vars are set).
- Strict TypeScript, ESLint and Prettier. No `any`.
- Every PR includes a Playwright run on a mobile viewport for the flows it touches.

---

## 10. Definition of done for v1

- [ ] A new user can sign in, create a team, invite a teammate, and add their first task in under 60 seconds on a phone.
- [ ] Add, set date, assign, complete and undo all work offline-tolerantly and sync in real time between two devices.
- [ ] My tasks shows the correct Overdue / Today / Upcoming / No date grouping across time zones.
- [ ] Lighthouse mobile: Performance ≥ 90, Accessibility ≥ 95, PWA installable.
- [ ] Playwright suite passes on iPhone and Pixel viewports.

## 11. Later phases (parking lot)

Push notifications and due-date reminders → comments on tasks → lists or projects per team → recurring tasks → priorities and labels → calendar view → native wrapper (Capacitor) if the app needs store distribution.
