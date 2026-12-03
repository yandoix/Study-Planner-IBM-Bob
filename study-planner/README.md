# 📚 Study Planner

A lightweight, browser-based task manager that helps students track assignments by subject and due date — no build tools, no server, no dependencies.

---

## Overview

Study Planner is a single-page application that lets you create, filter, complete, and delete study tasks. All data is saved to the browser's `localStorage`, so your task list survives page refreshes without any back-end. Opening `index.html` directly in a browser is all it takes to run the app.

---

## Features

| Feature | Description |
|---|---|
| **Add tasks** | Enter a task name, subject, and due date via a simple form. |
| **Mark complete** | Check the checkbox on any task card to toggle it between pending and done. Completed tasks are visually dimmed and struck through. |
| **Delete tasks** | Remove a task permanently with the ✕ button on each card. |
| **Filter by subject** | The subject dropdown is built dynamically from the subjects that actually exist in your task list and updates as you add or remove tasks. |
| **Filter by status** | Narrow the list to All, Pending, or Done tasks at any time. |
| **Persistent storage** | Tasks are serialised to `localStorage` after every add, toggle, or delete, so they survive page refreshes and browser restarts. |
| **Seed data** | On first visit (empty storage), three sample tasks are pre-loaded so the app never starts blank. |
| **XSS-safe rendering** | All user-supplied text (task name, subject) is set via `textContent`, never `innerHTML`, preventing script injection. |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Markup** | HTML5 (semantic elements: `<header>`, `<main>`, `<section>`, `<form>`) |
| **Styles** | Vanilla CSS3 — CSS custom properties, Flexbox, responsive `flex-wrap` layout |
| **Logic** | Vanilla JavaScript (ES2020) — no frameworks, no bundler |
| **Persistence** | Browser `localStorage` API |

No `npm install`, no build step, no external CDN links — the entire app ships as three plain files.

---

## How to Run

1. Clone or download this repository.
2. Open `index.html` in any modern browser (Chrome, Firefox, Safari, Edge).

```
study-planner/
└── index.html   ← double-click this, or drag it into a browser tab
```

That's it. Because the app is entirely client-side, there is no server to start and no port to open.

> **Tip:** If you later want to serve it over HTTP (e.g. to test from a mobile device on the same network), you can run `npx serve .` or Python's `python -m http.server` in the project directory — but this is entirely optional.

---

## Project Structure

```
study-planner/
├── index.html   # Page shell — header, filter bar, add-task form, task list
├── style.css    # All styles — design tokens, layout, component styles
└── app.js       # All logic — state, rendering, event handling, localStorage
```

### `index.html`

Defines the static scaffold of the page. No task data lives here; the `<ul id="tasks">` list and the subject `<select>` are populated entirely by `app.js` at runtime. Script is loaded at the bottom of `<body>` so the DOM is ready before the initial render runs.

### `style.css`

Organised into clearly labelled sections:

- **Design tokens** — a single `--color-accent` CSS variable controls the primary blue used by the header, focus rings, checkbox accent colour, and the Add button. Re-theming the app is a one-line change.
- **Reset & base** — `box-sizing: border-box`, zero margins/padding, system font stack.
- **Layout** — `.container` centres content and caps it at 700 px.
- **Components** — filter bar, add-task form, task cards, action buttons, completed-state styles.

### `app.js`

Organised into named sections with JSDoc comments:

| Section | Responsibility |
|---|---|
| `loadTasks` / `saveTasks` | Read from and write to `localStorage`. |
| State | The `tasks` array and auto-incrementing `nextId`. |
| `formatDate` | Converts `YYYY-MM-DD` to a short human-readable label (e.g. `Dec 5`). |
| `buildTaskItem` | Creates a single `<li>` task card DOM node with its event listeners. |
| `renderSubjectFilter` | Rebuilds the subject `<select>` from unique subjects in the data, preserving the current selection. |
| `render` | Applies active filters and redraws the full task list. Called after every state change. |
| `addTask` | Form submit handler — validates inputs, appends a new task, persists, re-renders. |
| `toggleDone` | Flips a task's `done` flag, persists, re-renders. |
| `deleteTask` | Removes a task by id, persists, re-renders. |
| Event listeners | Wires the form submit and both filter dropdowns to their handlers. |
| Initial render | Calls `render()` once on load to paint the starting state. |
