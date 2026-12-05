# Team To-Do

A simple, mobile-first shared to-do list for small teams: **add a task, set a due date, assign it to a teammate, mark it done.**
It runs as a web app (installable PWA) and as an Android app, from one codebase. The product brief and UI rules live in [`CLAUDE.md`](./CLAUDE.md).

### [Download the latest Android APK](https://github.com/Litu-ux/team-todo/releases/latest)

Open the link on your Android phone while signed in to GitHub, tap the `.apk` file and install it ([step-by-step guide](#install-the-android-test-app)). A new build is published automatically after every push to `main`.

| | |
|---|---|
| **Web** | Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · TanStack Query · Framer Motion · Vaul · date-fns |
| **Backend** | Supabase: Postgres, Auth (magic link + Google), Row Level Security, Realtime. Optional: without it the app runs in demo mode |
| **Android** | Capacitor 9. The APK is built automatically by GitHub Actions |
| **Tests** | Vitest (logic, 3 time zones) · Playwright on iPhone 14 + Pixel 7 viewports · axe WCAG 2.1 AA · offline check |

---

## Install the Android test app

Every push to `main` builds a new APK (see [`.github/workflows/android.yml`](.github/workflows/android.yml)).

1. On your Android phone, sign in to GitHub in the browser and open **[the latest release](https://github.com/Litu-ux/team-todo/releases/latest)** (all builds: [Releases](https://github.com/Litu-ux/team-todo/releases)). Because the repository is private you must be signed in. In the GitHub mobile app: repository → **Releases**.
2. Open the latest **Test build 1.0.N** and tap `team-todo-1.0.N.apk` to download it.
3. Open the downloaded file. If Android asks, allow your browser (or Files app) to **install unknown apps**, then tap **Install**.
4. Open **Team To-Do**. Sign in with any name and join the sample team with code **`DESIGN`**.

New builds install over the old one (same signing key, higher version number), and your data is kept.

> The test APK runs in **demo mode**: all data is stored on the phone only, so teammates on other phones won't see your tasks. Connect Supabase (below) for real multi-device sync. Uninstalling the app deletes its data.

If a build fails, open the **Actions** tab, select the failed run, and read the red step. You can re-run it with **Run workflow**.

---

## Run it on your computer

Requires Node.js 22+ (Node 24+ for the Capacitor commands).

```bash
npm install
npm run dev          # http://localhost:3000
```

With no environment variables the app runs in **demo mode**: a full on-device backend (localStorage) with a seeded team, code **`DESIGN`**. Tips:

- Open two tabs to see realtime updates.
- **Settings → Demo mode → Be Ana** lets you act as a teammate and assign tasks to yourself (that's how the "new" badge appears).
- **Settings → Reset demo data** starts over.

## Connect Supabase (production)

1. Create a Supabase project.
2. In the SQL editor run, in order:
   - `supabase/migrations/0001_init.sql`: tables, triggers, `create_team` / `join_team`, Row Level Security, Realtime
   - `supabase/migrations/0002_delete_account.sql`: in-app account deletion
3. **Auth → Providers:** enable Email (magic link) and optionally Google. Add your site URL + `/tasks` to the redirect URLs.
4. Copy `.env.example` to `.env.local` and fill in:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```

The app switches to Supabase automatically when both are set. For the Android build, add the same two values as **repository secrets** and pass them as `env:` to the "Build the web app" step in the workflow. The anon key is designed to be public: security comes from RLS.

## Android development

```bash
npm run android:sync   # static build -> out/ -> copied into android/
npm run android:open   # open in Android Studio, then Run ▶ on a phone or emulator
npm run android:apk    # build the debug APK locally (needs Android SDK + JDK 21)
```

- App id `com.mutaherhossain.teamtodo`. Icons and splash are in `android/app/src/main/res`.
- Debug builds are signed with the committed `android/app/debug.keystore` (the standard public Android debug credentials) so each build can update the previous one. **For Google Play, create a private upload key and never commit it.**
- The hardware back button closes an open sheet first, then goes back (`features/app/native-bridge.tsx`).

## Legal & support pages

| Page | Path | Purpose |
|---|---|---|
| Privacy Policy | `/privacy` | What is stored, why, retention, rights. Required by Google Play |
| Terms of Use | `/terms` | Acceptable use, test builds, liability |
| Help & Support | `/support` | FAQ, contact, and **how to delete your account and data** (Play's data-deletion requirement) |
| About | `/about` | Version and open-source licences |

They're linked from the sign-in screen and Settings. **Before sharing outside your test group:** put your contact email in [`lib/site.ts`](lib/site.ts) (it shows a placeholder until then) and have the texts reviewed for your situation; they are a solid starting point, not legal advice. Settings → **Delete account** deletes the account in the app.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build && npm start` | Production web build (service worker only in production) |
| `npm run build:demo` | Static export to `out/` (any static host, and the Android app) |
| `npm test` / `npm run test:tz` | Unit tests / the same in Dhaka, Los Angeles and Kiritimati time zones |
| `npm run test:e2e` | Playwright flows, accessibility, offline and legal-page tests |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |

## Project map

```
app/
  (auth)/sign-in, onboarding        sign in · create or join a team
  (app)/tasks, team, settings       the three tabs (layout = bottom tab bar + auth guard)
  (legal)/privacy, terms, support, about
  join/                             invite links: /join?code=XXXX
components/                         Sheet, TaskRow, pickers, toast, legal page layout, ui.tsx
features/
  data/                             Repository interface + demo (local) and Supabase backends
  tasks/                            api.ts (typed hooks, optimistic mutations), sheets, badge
  app/                              app context, team switcher, Android bridge
  onboarding/                       3-step tour
lib/                                dates.ts, parse.ts, site.ts (legal details), storage, types
supabase/migrations/                schema, RLS, account deletion
android/                            Capacitor Android project
tests/e2e/                          Playwright specs
.github/workflows/android.yml       builds and releases the APK
```

## Design notes

- **Dates:** `due_date` is a calendar date and `due_time` is stored separately, so "Today" never drifts across time zones.
- **Optimistic UI:** every change shows immediately and rolls back with a message if the server rejects it. Offline changes are retried when back online.
- **Security:** all access rules are in Postgres RLS. Members only see their own teams, only owners remove people, and assignees must be team members (checked by a trigger).

---

© 2026 Mutaher Hossain. All rights reserved. Private repository.
