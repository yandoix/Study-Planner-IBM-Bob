/* ─────────────────────────────────────────────────────────────
   app.js — Study Planner
   Manages the task array and keeps the DOM in sync with it.
───────────────────────────────────────────────────────────── */

// ── localStorage helpers ─────────────────────────────────────
const STORAGE_KEY = "studyPlanner_tasks";

/**
 * Persists the current tasks array to localStorage as JSON.
 * Called after every mutation (add, toggle, delete) so the
 * data survives page refreshes.
 */
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/**
 * Loads the tasks array from localStorage on page start.
 * Falls back to an empty array when nothing has been saved yet
 * (first visit, or after the user clears their storage).
 *
 * @returns {Array} The restored task objects, or [].
 */
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    // JSON.parse throws if the stored value is somehow corrupted.
    // Return an empty array so the app still starts cleanly.
    return [];
  }
}

// ── State ────────────────────────────────────────────────────
// Load persisted tasks on start; fall back to seed data only
// when localStorage is empty (first visit).
let tasks = loadTasks();
if (tasks.length === 0) {
  tasks = [
    { id: 1, name: "Calculus Homework", subject: "Math",    due: "2026-12-05", done: false },
    { id: 2, name: "Read Chapter 3",    subject: "Physics", due: "2026-12-03", done: true  },
    { id: 3, name: "Essay Draft",       subject: "English", due: "2026-12-08", done: false },
  ];
}

// Set nextId to one above the highest id already in the array.
// Using a hard-coded starting value (e.g. tasks.length + 1) would
// break after deletions — deleted ids leave gaps, so the highest
// existing id is the only safe reference point.
let nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;


// ── DOM references ───────────────────────────────────────────
const taskList      = document.getElementById("tasks");
const form          = document.getElementById("task-form");
const inputName     = document.getElementById("task-name");
const inputSubject  = document.getElementById("task-subject");
const inputDue      = document.getElementById("task-due");
const filterSubject = document.getElementById("filter-subject");
const filterStatus  = document.getElementById("filter-status");


// ── formatDate ───────────────────────────────────────────────
/**
 * Converts an ISO date string ("2026-12-05") into a short
 * human-readable label ("Dec 5") for display in the task card.
 *
 * @param {string} isoDate - Date in YYYY-MM-DD format.
 * @returns {string} Formatted label, e.g. "Dec 5".
 */
function formatDate(isoDate) {
  const date = new Date(isoDate + "T00:00:00"); // force local midnight
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}


// ── buildTaskItem ────────────────────────────────────────────
/**
 * Creates a single <li class="task-card"> DOM node for a task.
 * Attaches the checkbox and delete button event listeners
 * directly on the element so each card is fully self-contained.
 *
 * @param {Object} task - A task object from the tasks array.
 * @returns {HTMLLIElement} The constructed list item.
 */
function buildTaskItem(task) {
  const li = document.createElement("li");
  li.className = "task-card" + (task.done ? " done" : "");
  li.dataset.id = task.id;

  // Build the card structure with createElement + textContent instead of
  // innerHTML so user-supplied text (name, subject) is treated as plain
  // text and can never be interpreted as HTML or execute scripts.
  const checkbox = document.createElement("input");
  checkbox.type      = "checkbox";
  checkbox.className = "task-check";
  checkbox.checked   = task.done;

  const info = document.createElement("div");
  info.className = "task-info";

  const title = document.createElement("span");
  title.className  = "task-title";
  title.textContent = task.name; // safe: rendered as text, not HTML

  const meta = document.createElement("span");
  meta.className  = "task-meta";
  // subject comes from user input — set it via textContent then append
  // the static " · Due …" part as a separate text node.
  meta.textContent = task.subject;
  meta.appendChild(document.createTextNode(` \u00b7 Due ${formatDate(task.due)}`));

  info.appendChild(title);
  info.appendChild(meta);

  const deleteBtn = document.createElement("button");
  deleteBtn.className       = "btn-delete";
  deleteBtn.setAttribute("aria-label", "Delete task");
  deleteBtn.textContent     = "✕";

  li.appendChild(checkbox);
  li.appendChild(info);
  li.appendChild(deleteBtn);

  // Attach checkbox listener — toggles the done state for this task.
  checkbox.addEventListener("change", () => toggleDone(task.id));

  // Attach delete listener — removes this task from the array and re-renders.
  deleteBtn.addEventListener("click", () => deleteTask(task.id));

  return li;
}


// ── renderSubjectFilter ──────────────────────────────────────
/**
 * Rebuilds the Subject filter <select> from the subjects that
 * actually exist in the tasks array.
 *
 * Why: hard-coded <option> values in the HTML go stale as the
 * user adds tasks with new subjects. Deriving the list from the
 * data keeps the filter accurate without any manual maintenance.
 *
 * The current selection is preserved when possible so a re-render
 * triggered by add/delete doesn't silently reset the user's choice.
 */
function renderSubjectFilter() {
  const previous = filterSubject.value; // remember what was selected

  // Collect unique subject names, sorted alphabetically.
  const subjects = [...new Set(tasks.map((t) => t.subject))].sort();

  // Rebuild option list: always keep the "All Subjects" catch-all first.
  filterSubject.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value       = "all";
  allOpt.textContent = "All Subjects";
  filterSubject.appendChild(allOpt);

  subjects.forEach((subject) => {
    const opt = document.createElement("option");
    opt.value = subject;
    // textContent is safe here — subjects come from user input.
    opt.textContent = subject;
    filterSubject.appendChild(opt);
  });

  // Restore the previous selection if the subject still exists.
  if ([...filterSubject.options].some((o) => o.value === previous)) {
    filterSubject.value = previous;
  }
}


// ── render ───────────────────────────────────────────────────
/**
 * Reads the current filter values, filters the tasks array,
 * and re-draws the entire <ul id="tasks"> from scratch.
 * Called after every state change (add, toggle, delete).
 */
function render() {
  renderSubjectFilter(); // keep the subject dropdown in sync with the data

  const subjectFilter = filterSubject.value; // "all" | subject string
  const statusFilter  = filterStatus.value;  // "all" | "pending" | "done"

  const visible = tasks.filter((task) => {
    const matchesSubject = subjectFilter === "all" || task.subject === subjectFilter;
    const matchesStatus  =
      statusFilter === "all" ||
      (statusFilter === "done"    &&  task.done) ||
      (statusFilter === "pending" && !task.done);
    return matchesSubject && matchesStatus;
  });

  // Replace the list contents with freshly built cards.
  taskList.innerHTML = "";
  visible.forEach((task) => taskList.appendChild(buildTaskItem(task)));
}


// ── addTask ──────────────────────────────────────────────────
/**
 * Handles the form's submit event.
 * Reads the three inputs, pushes a new task object onto the
 * array, resets the form, then re-renders the list.
 *
 * @param {SubmitEvent} e - The form submit event.
 */
function addTask(e) {
  e.preventDefault(); // stop the browser from reloading the page

  const newTask = {
    id:      nextId++,
    name:    inputName.value.trim(),
    subject: inputSubject.value.trim(),
    due:     inputDue.value,
    done:    false,
  };

  tasks.push(newTask);
  saveTasks(); // persist before rendering so a crash mid-render doesn't lose data
  form.reset();
  render();
}


// ── toggleDone ───────────────────────────────────────────────
/**
 * Flips the done flag on the task with the given id,
 * then re-renders so the visual state stays in sync.
 *
 * @param {number} id - The id of the task to toggle.
 */
function toggleDone(id) {
  const task = tasks.find((t) => t.id === id);
  if (task) {
    task.done = !task.done;
    saveTasks(); // persist the updated done flag
    render();
  }
}


// ── deleteTask ───────────────────────────────────────────────
/**
 * Removes the task with the given id from the array,
 * then re-renders the list.
 *
 * @param {number} id - The id of the task to remove.
 */
function deleteTask(id) {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks(); // persist the removal
  render();
}


// ── Event listeners ──────────────────────────────────────────
form.addEventListener("submit", addTask);

// Re-render whenever either filter dropdown changes.
filterSubject.addEventListener("change", render);
filterStatus.addEventListener("change", render);


// ── Initial render ───────────────────────────────────────────
// Populate the list as soon as the script loads.
render();
