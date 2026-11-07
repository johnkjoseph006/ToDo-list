# Focus — To-Do List

A clean, modern, and fully responsive to-do list built with vanilla HTML, CSS, and JavaScript. Add tasks, tick them off when they're done, and keep everything saved right in the browser.

## Features

- **Plan up to 7 days ahead** — a week strip lets you pick today or any of the next six days, then add tasks for that day.
- **See each day separately** — switch between days to review what's planned; every day shows its own task list, progress, and counts.
- **Add tasks** — type a task and press `Enter` or the **Add task** button.
- **Check off tasks** — click the circular checkbox to mark a task complete (or active again).
- **Edit tasks** — double-click any task to rename it. `Enter` saves, `Esc` cancels.
- **Delete tasks** — use the trash icon on any row.
- **Filter views** — switch between **All**, **Active**, and **Done**, each with a live count for the selected day.
- **Progress tracking** — a live progress bar and percentage show how much of the selected day is done.
- **Clear completed** — remove the finished tasks for the selected day in one click.
- **Overdue carry-over** — unfinished tasks from earlier days stay visible in today's list with an overdue label, so nothing slips through.
- **Autosave** — tasks, the selected day, and your theme preference are stored in `localStorage`, so they survive a refresh.
- **Light & dark themes** — toggle with the button in the header; the app respects your system preference on first visit.
- **Keyboard friendly** — press `/` anywhere to jump to the input.
- **Polished UI** — glassmorphism card, ambient gradients, smooth animations, custom scrollbar, and a responsive layout for mobile.
- **Accessible** — semantic markup, ARIA labels on checkboxes and controls, visible focus states, and reduced-motion support.

## Getting started

No build step or dependencies are required.

1. Open `todo.html` in any modern browser.
2. Pick a day from the week strip (today is selected by default).
3. Type a task and press **Add task**.
4. Click the circle to complete it — or double-click the text to edit it.
5. Switch days to see and manage the rest of your week.

> Tip: run a local server (for example `npx serve .`) if you prefer serving the files over HTTP.

## Project structure

```
todo.html   Markup and app layout
todo.css    Design system, layout, themes, and animations
todo.js     State management, rendering, and localStorage persistence
```

## Notes

- Tasks are saved per browser/device. There is no account or cloud sync.
- If `localStorage` is unavailable (for example in strict private browsing), the app still works for the current session.
