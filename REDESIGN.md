# Redesign brief: easier navigation, better interface

The site works (see BRIEF.md for what it does). Keep every feature, the data model, the calculations, the role permissions and the localStorage key. This pass is about making it easier to find your way around and making it look more polished. Keep plain HTML/CSS/JS, no build step, no libraries.

Also: rewrite `js/app.js` and `styles.css` as readable, normally formatted code (one statement per line, sections with short comments). Split views into `js/views/*.js` files if that helps (load them in index.html). Run `node --check` on every js file at the end.

## Routing
Keep plain hashes only (no `#/`): `#home`, `#dashboard`, `#dashboard-<dept>`, `#strategy`, `#tasks`, `#reports`, `#chat`, `#team`. Unknown hash → `#home`. Never use the names settings, sidebar, customize, upgrade, downloads or anything starting comment-.

## 1. Choosing who you are (replace the 21-item dropdown)
- At first visit (no saved user) show a full-screen welcome: Eden Valley logo, one line "See how strategy, delegation and reporting work at Eden Valley", and three large cards: **President**, **Department head**, **Staff member**, each with a one-line description of what they can do. Department head and Staff ask for the department (5 buttons), then pick a person (staff: 3 buttons with name + job title; heads: auto-pick the department's head). Also a "Start the guided demo" button (see section 6).
- After that, the sidebar shows the current person as a compact profile block (coloured initials avatar, name, title, department) with a "Switch person" button that opens the same picker as a dialog. No long select box anywhere.
- Each person gets a stable avatar colour (derived from department: Lifestyle teal, Education blue #4585A9, Farm green #618342, Store gold #C98A1B, Administration slate #5B6B73, President deep teal).

## 2. New "Home" page (first thing after choosing a person)
Title: "Good morning, <first name>" (morning/afternoon/evening by local time) and today's date.
- **Needs your attention** list, built from real data, each row a clickable action with an icon and a short reason:
  - President: department reports waiting for review; departments that haven't submitted this week; departments whose implementation dropped vs last week; overdue tasks assigned to department heads.
  - Department head: staff reports to review; staff who haven't submitted; their own department report not yet submitted; overdue tasks in their department; KPIs not updated this week (if tracked; otherwise skip).
  - Staff: their overdue tasks; tasks due in the next 7 days; weekly report not yet submitted; reviewer comments on their reports they haven't seen (can just be "latest review comment").
  - Empty state: a calm "You're all caught up" with a small check illustration (inline SVG).
- **At a glance**: 3–4 small stat tiles relevant to the role (President: institution implementation, outcome achievement, reports in x/5, overdue; Head: department numbers; Staff: my open tasks, completed this week, my report status).
- **Quick actions** row of buttons: New task, Write weekly report (or Review reports), Open dashboard, Team chat.
- **Recent activity**: last 6 events (task completed, report submitted/reviewed, chat message) with time ago.

## 3. Navigation
- Sidebar order: Home, Dashboard, Tasks, Weekly reports, Strategy, Team chat, Team. Show **count badges** on Tasks (my overdue + due soon), Weekly reports (items waiting for me) and Team chat (messages since last visit to that channel; store last-seen per person).
- Sidebar bottom: "Guided demo", "Reset demo data", small fictional-data note.
- Top bar (replaces the current one that only repeats the page name): breadcrumb ("Dashboard › Lifestyle Center"), a global search box (searches tasks, objectives, KPIs and people the current person may see; results in a dropdown, Enter/arrow keys work, Escape closes; press "/" to focus), a primary "+ New task" button (hidden for nobody: everyone can create a task within their permissions), and the avatar.
- Remove the repeated "EDEN VALLEY · 2023–2028 STRATEGIC PLAN" eyebrow from every page; show the plan period once, in the sidebar under the logo ("Strategic plan 2023–2028").
- **Phone (under 820px)**: no sidebar. A slim top bar (logo mark, page title, search icon, avatar that opens the profile/switch sheet) and a fixed **bottom tab bar** with 5 items: Home, Dashboard, Tasks, Reports, More. "More" opens a bottom sheet with Strategy, Team chat, Team, Guided demo, Switch person, Reset demo data. Badges show on the tabs. Respect `env(safe-area-inset-bottom)`.
- Keyboard: visible focus everywhere, dialogs trap focus and close with Escape, return focus to the opener.

## 4. Page improvements
- **Dashboard**: for the President, replace the department select with a row of pill tabs: "Entire institution · Lifestyle Center · Education Center · Farm Operations · Country Store · Administration" (scrolls sideways on phones). Heads and staff see only their department (no tabs). Put the explanation of the two scores in a small "?" popover next to the score titles instead of a beige box on every page. Make chart text readable (axis labels at least 12px, real dates like "Nov 30"), add a hover/tap tooltip on line chart points showing both values, and give the department comparison chart one combined view: each department row shows two thin bars (implementation and outcome) with a legend, sorted high to low, clickable.
- **Tasks**: quick filter chips at the top: All · Mine · Overdue · Due this week · Completed (with counts), plus the existing selects under a "More filters" toggle. A **List / Board** toggle: Board = columns Not started, In progress, Overdue, Completed with cards (title, owner avatar, due date, progress bar, pillar colour dot). On phones the list becomes cards, not a wide table. Task detail opens as a right-side panel on desktop (full-screen sheet on phone) with progress slider, status, notes history and "Mark complete".
- **Weekly reports**: tabs at the top depending on role: Staff: "This week" · "History". Head: "To review (n)" · "My department report" · "History". President: "To review (n)" · "All departments" · "History". Each report shows a status timeline (Draft → Submitted → Reviewed). Show missing reports clearly with the person's name and a "Send reminder" button that posts a friendly message into the department chat (demo).
- **Strategy**: keep the three pillar columns, but add the pillar's overall numbers at the top of each column, collapse each objective to one line by default (title, department, two small progress numbers) and expand on click to show KPIs and linked tasks. Department filter as pills.
- **Team chat**: unread badges per channel, date separators, your own messages right-aligned in teal, others left, Enter sends, Shift+Enter new line.
- **Team**: a proper org chart: President at top centred, five department cards in a responsive grid below (head avatar + name, staff count, department implementation %). Clicking a department expands its staff list (for the President show names and job titles only, no individual task numbers; for that department's head show each person's open/overdue counts).

## 5. Visual design
Keep the Eden Valley identity: teal-900/800/700, gold accent, Archivo Black for page titles only, Montserrat for everything else. Refine:
- Light, calm content area (#F5F8F9), white cards, 1px #DCE6E9 borders, 12px radius, subtle shadow only on hover/raised items. More whitespace, consistent 8px spacing scale.
- Type scale: page title 28–32px, section title 18px Montserrat 700 (not Archivo), body 15–16px, labels 13px. No uppercase tracked labels except tiny table headers.
- Status colours used consistently everywhere with icons + text (not colour alone): Not started grey, In progress blue, Overdue red #B42318, Completed green #2E7D32, Submitted gold, Reviewed green, Missing red outline.
- Pillar colours: Focus teal-700, Innovate gold #E5A93B, Resource green #618342, shown as small dots/left borders.
- Simple inline SVG icon set (stroke 1.75) for nav, actions and status.
- Buttons: primary teal, secondary white with border, subtle text buttons; 40px min height (44px on touch).
- Toasts bottom-centre, auto-hide.
- The sample-data ribbon becomes a small dismissible pill in the sidebar bottom / More sheet, not a full-width banner.
- Smooth but minimal motion (150–200ms), disabled under prefers-reduced-motion.
- Must look good at 375px, 768px, 1024px, 1280px and 1440px. Nothing may cause sideways scrolling of the page.

## 6. Guided demo
A small floating panel (bottom-right on desktop, above the tab bar on phones) that walks through the 8-step cycle from the meeting plan, switching person and page automatically at each step and highlighting the relevant element with an outline:
1. President reviews the institution dashboard.
2. President opens the Lifestyle Center dashboard.
3. President creates a task for the Lifestyle Center director (open the New task dialog pre-filled).
4. Director creates a supporting task for a staff member.
5. Staff member marks it complete (show the progress jump).
6. Staff member submits a weekly report.
7. Director reviews it and submits the department report.
8. President reviews the department report and sees updated progress.
Each step: title, one sentence, Back / Next / Exit. Users still click the real buttons; "Next" just moves on (no fake automation needed beyond switching person and page and opening the right dialog).

## Quality bar
- Every existing feature still works; no console errors.
- All user text escaped.
- Test mentally each role on each page at phone and desktop width.
- Summarise what you changed at the end.
