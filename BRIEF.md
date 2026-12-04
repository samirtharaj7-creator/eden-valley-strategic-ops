# Eden Valley — Strategic Operations (website prototype)

Build a working website prototype in this folder. It is a management system for Eden Valley Institute of Wellness, so leadership can see how strategy, delegation, weekly reports and performance tracking would work before a real app with accounts and a database is built.

## Technical rules
- Plain HTML, CSS and JavaScript. No build step, no frameworks, no npm. Must run from `python3 -m http.server` in this folder.
- Files: `index.html` (shell), `styles.css`, `js/data.js` (seed data), `js/store.js` (state + localStorage + calculations), `js/app.js` (router + views), `js/charts.js` (small hand-written SVG charts: line chart, horizontal bars, donut/ring). No chart libraries.
- Single page app with hash routes (`#/dashboard`, `#/dashboard/lifestyle`, `#/strategy`, `#/tasks`, `#/reports`, `#/chat`, `#/team`).
- All state in localStorage under key `ev-strategic-ops-v1`. Seed from data.js on first load. A "Reset demo data" link in the footer/sidebar restores the seed.
- Escape all user-entered text when rendering (no innerHTML of raw input).
- Mobile responsive: sidebar becomes a bottom/top menu under 820px; tables scroll horizontally; works on an iPhone width (375px).
- Accessible: real buttons and labels, visible focus, colour contrast AA.

## Look
Match Eden Valley's existing pages: fonts Archivo Black (headings) + Montserrat (body) from Google Fonts. Colours: teal-900 #003B4A, teal-800 #004B5E, teal-700 #00647B, teal-100 #E6F1F3, teal-50 #F2F8F9, line #D5E2E6, gold #E5A93B, gold-soft #FFF4DE, ink #16262B, muted #4A5B61. Pillar colours: Focus = teal-700, Innovate = gold #E5A93B, Resource = green #618342. Logo files: `assets/logo.webp` (colour, for light backgrounds), `assets/logo-white.png` (for the dark teal sidebar), `assets/logo-mark.png` (small mark). Calm, professional dashboard: left dark-teal sidebar, light content area, white cards with 14px radius and thin borders. A thin ribbon at the top says "Demonstration with sample data — changes are saved in this browser only".

## Roles (switcher)
A "Viewing as" switcher at the top of the sidebar lets you change the signed-in person (no passwords; this is a demo). People:
- President: Dr. Daniel Reyes (title "President")
- Department heads (one per department): Lifestyle Center — Grace Mendez; Education Center — David Okafor; Farm Operations — Peter Lindqvist; Country Store — Ruth Albers; Administration — Hannah Cole
- Staff: 3 per department with plausible names and job titles (e.g. Lifestyle Center: Health Coach, Guest Services Coordinator, Hydrotherapy Lead).
All names are fictional samples.

What each role sees (enforce in navigation and views):
| | President | Department head | Staff |
|---|---|---|---|
| Institution dashboard | yes | no | no |
| Every department's dashboard | yes | own only | own only (read-only summary) |
| Individual staff tasks/performance | no (only department totals) | own department | own only |
| Department weekly reports | all, can review | own (write + submit) | no |
| Staff weekly reports | no | own department, can review | own (write + submit) |
| Create tasks | assign to department heads | assign to own staff (or self) | create own tasks |
| Chats | Leadership chat | Leadership chat + own department chat | own department chat |

## Strategic plan (seed data)
Plan period 2023–2028. Three pillars:
1. Focus for Mission
2. Innovate for Mission
3. Resource for Mission
Each department has 3–4 objectives, each linked to one pillar, and each objective has 1–2 KPIs.

Departments and example KPIs (each KPI: name, unit, baseline, target, current value, and a history of 8 weekly values):
- Lifestyle Center: guest enrollment per session, occupancy %, guest satisfaction score, aftercare participation %, program revenue
- Education Center: student enrollment, course completion %, graduation rate %, missionary placements
- Farm Operations: harvest volume (lbs), production cost per lb, produce revenue, % of kitchen produce grown on site
- Country Store: monthly sales, profit margin %, inventory turnover
- Administration: budget variance %, donor revenue, compliance items completed %, staff retention %

Seed 25–35 tasks across departments with mixed statuses (not started, in progress, completed, overdue), each linked to an objective, with owner, assigned-by, start date, due date, progress %, and description. Dates relative to today so the demo always looks current (compute from `new Date()` at seed time).

Seed a few weekly reports: some staff reports (submitted / reviewed with a comment), some department reports (submitted / reviewed by the President). Seed a few chat messages in each chat.

## Two separate measurements (important)
1. **Implementation progress** = how much of the planned work is done. Objective implementation = average progress % of its tasks. Department implementation = average of its objectives. Institution implementation = average of departments (equal weighting, and say so in a small note).
2. **Outcome achievement** = are results happening. KPI achievement = (current − baseline) / (target − baseline), clamped 0–100%. Objective = average of its KPIs, department = average of objectives, institution = average of departments.
Show both side by side everywhere, clearly labelled, with a one-line explanation tooltip/help text. Completing a task changes implementation immediately; updating a KPI value changes outcome achievement.

## Screens
1. **Dashboard (#/dashboard)** — President: a selector "Entire institution / Lifestyle Center / ..." at the top. Institution view: stat cards (Implementation %, Outcome achievement %, Department reports submitted this week x/5, Overdue tasks count), line chart "Strategic implementation over time" (8 weeks of snapshots), progress by pillar (3 rings or bars), department comparison bars (click a bar opens that department's dashboard), and a "Latest department reports" list.
   Department view (#/dashboard/<id>): the department's own stat cards, its KPI cards (each with current vs target, small sparkline of history, and an "Update value" button for the department head), objectives list with both progress numbers, tasks by status, and its weekly report status. Department head lands on their own department view. Staff land on a "My work" view: their tasks, their weekly report status, and their department's summary numbers.
2. **Strategy (#/strategy)** — the strategy map: three pillar columns, under each the objectives from all departments (filter by department), each showing its department, both progress numbers and KPIs. Leadership sees all; others see their department highlighted.
3. **Tasks (#/tasks)** — list/board of tasks the current person may see, filters (department, status, pillar, owner). "New task" opens a form: title, description, objective (which sets pillar and department), assign to (limited by role as above), start date, due date. Task detail: update progress with a slider, status, add a comment/update note; mark complete. Overdue = due date passed and not completed.
4. **Weekly reports (#/reports)** — Staff: write this week's report (accomplishments, challenges, next week's plan, help needed) and submit; see past reports and reviewer comments. Department head: list of staff reports for the week with submitted/missing state, open one and review with a comment; then write and submit the department report, which auto-fills a summary (tasks completed this week, implementation %, outcome %, KPI changes) that they can edit. President: list of department reports, open, review with comment, see which departments have not submitted.
5. **Team chat (#/chat)** — simulated group chat: channels as allowed by role, messages with name, role and time, a composer to post. Stored in localStorage.
6. **Team (#/team)** — organisation chart: President → department heads → staff (president sees heads and staff counts, not individual staff performance; heads see their staff with task counts).

## Snapshots / history
Keep weekly snapshots of implementation and outcome per department (seed 8 weeks of history leading to the current values). When values change, update the current week's snapshot rather than overwriting history. Add a "This week vs last week" change indicator (▲/▼ with percentage points) on stat cards.

## Quality bar
- Everything listed must actually work in the browser with no console errors.
- Realistic, well-written sample content (no lorem ipsum). Do not invent health claims or real staff names.
- Keep code readable, with short comments for the calculations.
- When finished, open nothing; just write the files. Summarise what you built and anything you couldn't do.
