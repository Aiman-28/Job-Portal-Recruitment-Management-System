# Kaamyab — Job Portal & Recruitment Management System (Vue 3 frontend)

Production-ready SPA for the Job Portal project. It talks to the separate **Laravel REST API** only through JSON, `multipart/form-data` uploads and authenticated file downloads.

**Stack:** Vue 3 (Composition API, `<script setup>`), Vite 6, Vue Router 4, Pinia, Axios, vuedraggable (SortableJS) for the Kanban board. API: `http://10.0.105.92:8000/api/v1`, Bearer-token auth. No UI framework — a small in-house design system in `src/assets/main.css`.

---

## 1. Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build -> dist/
```

## 2. Configuration — one `.env` file

The project has a single `.env` with only the backend address:

```
VITE_API_BASE_URL=http://10.0.105.92:8000
```

Every request goes to `{VITE_API_BASE_URL}/api/v1/...` with `Authorization: Bearer <token>`.
Other settings (API prefix, currency, polling interval) are fixed in `src/utils/config.js`.
There is **no mock data** in the project (admin dashboard and employer statistics are calculated from real list endpoints). The Laravel server must allow CORS from the frontend address
and allow the `Authorization` header (and expose `Content-Disposition` for CV file names).

### Sign-up flow

**Screens.** `/register` is a split screen: *I'm here for Hiring* (left) and *I'm here Seeking Job* (right). Choosing a side slides the form in over the other half.
`/register?role=employer|candidate` and `/login?role=…` open a side directly. Colours, slide distance and animation timing are in `src/layouts/AuthLayout.vue`; the two drawings are in `src/components/auth/RoleFigure.vue`.

1. **Register** (`POST auth/register`, body `{ role, name, email, password, password_confirmation }`) → "Account created" screen → **Login**.
   Roles on the sign-up page: Candidate, Employer and (only when `VITE_ALLOW_ADMIN_SIGNUP=true`, development only) Admin.
2. **Login** (`POST auth/login`, body `{ email, password, is_remember }`) → dashboard for the user's role. The agreed API has no email-verification endpoints, so there is no verification step.
   A guest's pending Save/Apply action survives login/registration (kept for 24 h).

### Screens waiting for backend endpoints

These screens are in the permission matrix but their endpoints are not in the agreed API list. While `features.<flag>` in `src/utils/config.js` is `false`
they show an "API pending" notice instead of calling a missing URL. Set the flag to `true` when the backend adds the endpoint.

| Flag | Screen | Endpoint needed |
|---|---|---|
| `notifications` | Candidate notifications + bell | `GET notifications`, `PATCH notifications/{id}/read` |
| `jobPause` | Jobs page → Open / Paused in the status menu | `PATCH employer/jobs/{id}/status` with `{ status: 'paused' \| 'open' }` |
| `reportJobs` | "Report" button on job page | `POST jobs/{id}/report` |
| `adminUsers` | Admin → Users | `admin/users` CRUD |
| `adminJobModeration` | Admin → Job moderation | `GET admin/jobs`, `PATCH admin/jobs/{id}/status` |
| `adminReports` | Admin → Reported jobs | `GET/PATCH admin/reports` |
| `adminActivity` | Admin → Activity log | `GET admin/activity` |

### Company pages need sign-in

The server answers guest requests to `GET companies` and `GET companies/{id}` with **401 "Missing authentication token."**,
so guests see a sign-in screen instead of an error. If these pages should be public, remove the auth middleware from the two
routes in Laravel and then set `features.publicCompanies: true` in `src/utils/config.js`.

### Employer features saved in the browser (no backend API yet)

Interviews, interview availability, hiring events, job tags and automations are kept in `localStorage`
(`hirely.hiring.v1.<user>`), separately for each employer account.

- They are **not** shared between browsers or devices, and clearing site data removes them.
- Candidates do **not** see them. Use *Email invite* or the calendar (`.ics`) file to tell a candidate about an interview.
- To move them to the backend, replace the load/save functions in `src/stores/hiring.js` with API calls.

### Note for the backend team — avatar / logo images return 403

`GET api/v1/users/avatar` returns a URL like `http://10.0.105.92:8000/storage/avatars/xxx.jpg`, but the server
answers that URL with **403 Forbidden**, so the browser can't show the photo. Upload itself works — the file
just isn't publicly readable. Fix in Laravel:

1. Save the file on the **public** disk (in Laravel 11 the default `local` disk is `storage/app/private`):
   `$path = $request->file('avatar')->store('avatars', 'public');`
2. Return a public URL: `Storage::disk('public')->url($path)` (or `asset('storage/'.$path)`).
3. Create the link once: `php artisan storage:link` (on Windows run the terminal as Administrator).
4. Set `APP_URL=http://10.0.105.92:8000` in the backend `.env`.
5. Check folder permissions on `storage/app/public` (the web server must be able to read it).

The same applies to company logos. Until it's fixed, the frontend shows the uploaded photo during the
session, falls back to initials after a reload, and shows a warning in Settings.

## 3. Folder structure

```
src/
  assets/main.css            design tokens + base components (buttons, forms, tables, badges…)
  components/
    ui/                      AppButton, FormField, AppModal, ConfirmHost, ToastHost, PaginationBar,
                             EmptyState, ErrorState, SkeletonBlock, FileUpload, StatusBadge, TagInput…
    layout/                  SiteHeader, SiteFooter, DashboardShell, UserMenu, NotificationBell
    jobs/                    JobCard, JobFilters, ApplyModal, ReportModal
    applications/            StatusTimeline, StatusSelect
  composables/               useForm (422 handling), useAsync, useUrlList, usePostAuth,
                             useJobActions (guest redirect), useStatusUpdate, useConfirm
  layouts/                   PublicLayout, AuthLayout, CandidateLayout, EmployerLayout, AdminLayout
  pages/{public,auth,candidate,employer,admin,errors}/
  router/                    routes.js, guards.js (auth / role / verification / account status)
  services/                  http.js (Axios + interceptors), authService, publicService, jobService,
                             settingsService, candidateService, companyService, employerService,
                             adminService, notificationService, media.js (avatar/logo), download.js
  stores/                    auth, intended (guest action), notifications (polling), categories, toast
  utils/                     config, constants (statuses, job types, file rules), format, redirect, files
  pages/settings/            Settings (avatar + change password) shared by all roles
```

## 4. How the key requirements are met

**Layouts & roles.** Five layouts. Route `meta` (`requiresAuth`, `roles`, `verified`, `guestOnly`) is checked in `router/guards.js`; inactive/suspended accounts are sent to the Access Denied page. Buttons are also hidden by role, but the backend stays the source of truth (every 403 is rendered as Access Denied).

**Guest redirect flow** (`useJobActions` → `stores/intended` → `usePostAuth`).
1. Guest clicks *Save* or *Apply*: the current route and the intent `{ action, jobId }` are stored (session + local storage, 1-hour TTL) and the user goes to Login (with a Register link).
2. Only internal paths pass `isSafeInternalPath()` — absolute URLs, `//host`, `/\host`, `javascript:` and control characters are rejected (no open redirects).
3. After login/registration: if email is unverified → Verify Email page, intent kept. If the role can't do it (Employer/Admin) → clear warning toast. Otherwise *Save* completes automatically and *Apply* returns to the job with the apply form open for confirmation.

**Job search.** Keyword, title, location, category, job type, salary range, posted-within, sort (newest / salary) and page all live in the URL query (`/jobs?keyword=vue&category=1&sort=salary&page=2`) — shareable and reload-safe. Active filters show as removable chips.

**Uploads & downloads.** CV (PDF ≤ 5 MB), company logo and avatar (JPG/PNG/WebP ≤ 2 MB) are checked client-side for instant feedback, then sent as `FormData` with upload progress. CVs download through authenticated endpoints with `responseType: 'blob'`; the filename comes from `Content-Disposition` (incl. RFC 5987 `filename*`). No storage URLs are hard-coded.

**Kanban.** 7 columns, drag-and-drop in any direction (touch supported) plus a status dropdown on every card. Both use the same `useStatusUpdate().changeStatus()` → `PATCH /employer/applications/{id}/status`. The card moves immediately; on failure it is put back in its original column and position and the error is shown (banner + toast). Selecting the same status sends no request.

**Notifications.** Unread badge in the top bar and sidebar, dropdown preview, full list with *Unread* filter and mark-as-read. Polls every `VITE_NOTIFICATION_POLL_MS`, pauses while the tab is hidden and refreshes when it becomes visible.

**Screen states.** Every page has skeleton loading, empty state with a call to action, success toasts, and an `ErrorState` that renders 403 / 404 / network / 5xx differently with a retry button. Submit buttons are disabled while a request is in flight.

**HTTP error handling** (`services/http.js`, `services/errors.js`).

| Status | Behaviour |
|---|---|
| 422 | `errors.{field}[0]` is shown under the matching input (nested keys such as `education.0.institution` too) |
| 401 | Session cleared, redirect to Login with `?redirect=` back to the current page |
| 419 | CSRF cookie refreshed and the request retried once; if it fails again → "session expired", re-login |
| 403 | Access Denied view (or Verify Email if the message is about verification) |
| 404 | Not Found state / page |
| 5xx / network | Friendly message, never the server's exception text or stack trace |

## 5. API endpoints

All paths are relative to `{VITE_API_BASE_URL}/api/v1`. Single resources may be wrapped in `{ data: {...} }` or not;
lists may be `{ data: [] }`, a Laravel paginator, or a plain array — `services/http.js` normalises all of them.

### Agreed endpoints (wired exactly as specified)

| Area | Method & path | Used in | Notes |
|---|---|---|---|
| Auth | `POST auth/register` | Register | `{ role: candidate\|employer, name, email, password, password_confirmation }` |
| | `POST auth/login` | Login | `{ email, password, is_remember: true\|false }`. Reads the token from `token` / `access_token` / `data.token`, and the user from `user` / `data.user` / `data`. With `is_remember: true` the token is read from `data.remember_token` when `data.token` is empty |
| | `POST auth/logout` | User menu → Sign out | Token and user are cleared even if the call fails |
| | `POST forgetpassword` | Forgot password | `{ email }` |
| | `POST forgetpassword/{token}` | `/reset-password/:token?email=…` | `{ email, password, password_confirmation }` |
| Settings | `GET users/avatar` | Header, menus, Settings | Accepts an image response **or** JSON with a URL; 404 = initials placeholder |
| | `POST users/avatar` | Settings | multipart `avatar` (JPG/PNG/WebP ≤ 2 MB), with progress |
| | `DELETE users/avatar/remove` | Settings | |
| | `POST change-password` | Settings | **exactly** `{ old_password, new_password }` (the confirm field is checked in the browser only) |
| Candidate | `GET candidate/profile` | Profile, Dashboard | 404 / empty = "create your profile" |
| | `POST candidate/profile` | Profile | **exactly** `name, summary, location, linkedin, skills[], education[], experience[]` — education items use `degree` / `inter` / `matric` + `institute, start_year, end_year` (numbers); experience `end_date` is `null` for current jobs |
| | `DELETE candidate/profile` | Profile (with confirmation) | |
| | `GET candidate/cvs` | CV manager, Apply form, Dashboard | Active CV = `is_current` true/1 |
| | `POST candidate/cv` | CV manager | multipart `attachment` (PDF ≤ 5 MB) |
| | `GET candidate/cv/{id}` | Preview / download | `responseType: 'blob'`, filename from `Content-Disposition` |
| | `DELETE candidate/cv/{id}` | CV manager (with confirmation) | |
| | `POST candidate/cv/current/{id}` | CV manager → *Set as active* | Highlighted instantly, rolled back on error |
| Company | `GET company/profile` | Company page, employer dashboard, job form | 404 / empty = setup prompt (required before posting jobs) |
| | `POST company/profile` | Company page | multipart `name, description, website, location, industry` + optional `logo` |
| | `GET company/logo` | Company page, employer dashboard | Image response or JSON with a URL |
| | `DELETE company/logo` | Company page | |
| Employer jobs | `GET employer/jobs` | My jobs, edit page (job is looked up in this list) | |
| | `POST employer/jobs` | Post a job | **exactly** `title, description, requirements, category_id, job_type, location, salary_min, salary_max, deadline` |
| | `PUT employer/jobs/{job}` | Edit job | same 9 fields |
| | `DELETE employer/jobs/{job}` | My jobs (with confirmation) | |
| Categories | `GET job/categories` | Search filters, job form, admin table | |
| | `POST job/categories` | Admin → Categories | `{ name }`; duplicate → 422 shown under the field |

### Not in the agreed list yet — please confirm with the backend team

These screens are built and call the paths below; until the backend provides them they show a clean
"Not found" / error state instead of breaking. Change the path in the matching `src/services/*.js` file if
the backend uses different URLs.

| Area | Paths currently used |
|---|---|
| Public jobs & companies | `GET jobs?keyword&title&location&category_id&job_type&salary_min&salary_max&posted_within&sort&page`, `GET jobs/{id}`, `GET companies`, `GET companies/{id}` |
| Candidate actions | `POST jobs/{id}/apply`, `GET candidate/applications`, `GET candidate/applications/{id}`, `GET/POST/DELETE candidate/saved-jobs[/{jobId}]`, `POST jobs/{id}/report` |
| Notifications | `GET notifications` (`meta.unread_count`), `PATCH notifications/{id}/read` |
| Employer ATS | `GET employer/jobs/{id}/applications`, `GET employer/applications/{id}`, `GET employer/applications/{id}/cv`, `PATCH employer/applications/{id}/status`, `GET employer/statistics` |
| Admin | `GET admin/statistics`, `admin/users` (CRUD), `admin/companies`, `GET admin/jobs`, `PATCH admin/jobs/{id}/status`, `GET/PATCH admin/reports`, `GET admin/activity` |

## 6. Laravel settings for this SPA

With Bearer tokens you only need CORS (`allowed_origins` = the frontend URL, `allowed_headers` incl. `Authorization`, `exposed_headers` = `Content-Disposition` so CV filenames come through). The block below is only needed for `VITE_AUTH_MODE=cookie` and for email links:

```php
// .env
FRONTEND_URL=http://localhost:5173
SANCTUM_STATEFUL_DOMAINS=localhost:5173
SESSION_DOMAIN=localhost

// config/cors.php
'paths' => ['api/*', 'sanctum/csrf-cookie'],
'allowed_origins' => [env('FRONTEND_URL')],
'supports_credentials' => true,

// AppServiceProvider::boot() — send email links to the SPA
ResetPassword::createUrlUsing(fn ($user, string $token) =>
    config('app.frontend_url')."/reset-password/{$token}?email=".urlencode($user->email));
VerifyEmail::createUrlUsing(function ($notifiable) {
    $signed = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60),
        ['id' => $notifiable->getKey(), 'hash' => sha1($notifiable->getEmailForVerification())]);
    return config('app.frontend_url').'/email/verify/'.$notifiable->getKey().'/'
        .sha1($notifiable->getEmailForVerification()).'?'.parse_url($signed, PHP_URL_QUERY);
});
```

For production on a static host with `history` mode, rewrite all paths to `index.html` (or set `VITE_ROUTER_MODE=hash`).

## 7. Test checklist (maps to brief §7)

- [ ] Guest can browse, search, filter, sort, paginate; reload keeps everything (URL).
- [ ] Guest → *Save* → login → job saved automatically, back on the same page.
- [ ] Guest → *Apply* → register → verify email → apply form opens on the job.
- [ ] Employer/Admin clicking Save/Apply sees an explanatory message.
- [ ] Each role gets Access Denied on other roles' pages; changing an ID in the URL to someone else's record shows Not Found / Access Denied.
- [ ] Non-PDF / >5 MB CV and wrong-type / >2 MB logo are rejected before upload and by the API.
- [ ] Duplicate application and applying to a closed job show clear messages.
- [ ] Dropdown and Kanban status changes add a history entry; candidate sees a notification after the next poll.
- [ ] A failing Kanban move returns the card to its old column and shows the error.
- [ ] 422 errors appear next to fields; 401 / 419 send the user to login and back afterwards.
- [ ] Password reset link (`/reset-password/{token}?email=…`) works; Settings changes the password with only `old_password` + `new_password`.
- [ ] Avatar upload/remove updates the header immediately; company logo upload/remove updates the company page and dashboard.
- [ ] CV upload, preview, download, delete and *Set as active* all work; the Apply form uses the active CV.
- [ ] Layouts work on mobile (≤ 400 px) and desktop.

## 8. Short user guide

- **Candidates:** Register as *I want a job* → verify email → complete *Profile* and upload a *CV* → search jobs → *Save* or *Apply* → follow progress in *Applications* (timeline) and *Notifications*.
- **Employer workspace:** dark side menu with *Create new* (job post, interview, hiring event) and:
  - *Jobs*: all jobs (needs review, status, location, posted date, tag filters, bulk actions) and *Tags*.
  - *Candidates*: all applicants across jobs, schedule an interview, export CSV.
  - *Interviews*: upcoming / pending / action needed / past, weekly availability with exceptions, hiring events.
  - *Analytics*: overview with date range and comparison, jobs report, hiring insights (from Kaamyab's public job listings).
  - *Tools*: action centre, automations, resource library (job and message templates), data exports.
- **Not included:** messages inbox, paid or sponsored job features, Google / Outlook calendar connection, ATS integrations.
- **Employers:** Register as *I want to hire* → create the *Company profile* (+ logo) → *Post a job* (goes to admin review) → open *Applicants* or the *Hiring board* → move candidates through stages, download CVs.
- **Admins:** Created by seeder. Review *Job moderation* (approve / reject with reason / remove), handle *Reported jobs*, manage *Users*, *Companies* and *Categories*, audit via *Activity log*.

## Mock mode (no backend)

This copy runs **without the Laravel API**. `src/services/http.js` uses a mock axios adapter
(`src/mock/adapter.js`), so every service call is answered in the browser by `src/mock/server.js`
from a fake database (`src/mock/db.js`, saved in localStorage under `kaamyab.mockdb`).
Services, stores and pages are unchanged, and all feature flags in `src/utils/config.js` are on.

| Role | Email | Password |
|------|-------|----------|
| Candidate | ali@kaamyab.pk | Password1 |
| Employer | hr@techverse.pk | Password1 |
| Admin | admin@kaamyab.pk | Password1 |

The login page has one-click buttons for these. Forgot password shows the reset link on screen
(no email is sent). Reset all data: run `localStorage.removeItem('kaamyab.mockdb')` in the console and refresh.

To go back to the real API: remove the `adapter: mockAdapter` line in `src/services/http.js`
and put the server address back in `config.apiBaseUrl`.
