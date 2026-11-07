/* ============================================================
   Focus — To-Do List logic
   Plan tasks across the next 7 days, complete them, and keep
   everything saved locally in the browser.
   ============================================================ */

(() => {
    "use strict";

    const STORAGE_KEY = "focus.todos.v1";
    const THEME_KEY = "focus.theme";
    const DAY_KEY = "focus.selectedDay";
    const DAY_COUNT = 7;

    const form = document.getElementById("todoForm");
    const input = document.getElementById("inp");
    const todoList = document.getElementById("todoList");
    const weekStrip = document.getElementById("weekStrip");
    const emptyState = document.getElementById("emptyState");
    const emptyTitle = document.getElementById("emptyTitle");
    const emptyText = document.getElementById("emptyText");
    const itemsLeft = document.getElementById("itemsLeft");
    const clearCompletedBtn = document.getElementById("clearCompleted");
    const progressFill = document.getElementById("progressFill");
    const progressTrack = document.getElementById("progressTrack");
    const progressLabel = document.getElementById("progressLabel");
    const progressPercent = document.getElementById("progressPercent");
    const todayLabel = document.getElementById("todayLabel");
    const themeToggle = document.getElementById("themeToggle");
    const toastEl = document.getElementById("toast");
    const filterButtons = Array.from(document.querySelectorAll(".filter"));
    const countEls = Array.from(document.querySelectorAll("[data-count]"));

    const state = {
        todos: loadTodos(),
        filter: "all",
        selectedDate: loadSelectedDay(),
        editingId: null,
    };

    let toastTimer = null;
    let lastToday = todayKey();

    /* ---------- Date helpers ---------- */

    function pad2(value) {
        return String(value).padStart(2, "0");
    }

    function dateKey(date) {
        return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
    }

    function todayKey() {
        return dateKey(new Date());
    }

    function addDays(date, amount) {
        return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
    }

    function parseKey(value) {
        if (typeof value !== "string") return null;
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
        if (!match) return null;
        const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
        if (Number.isNaN(date.getTime())) return null;
        return dateKey(date) === value ? date : null;
    }

    function isValidKey(value) {
        return parseKey(value) !== null;
    }

    function getWeekDays() {
        const base = new Date();
        return Array.from({ length: DAY_COUNT }, (_, index) => {
            const date = addDays(base, index);
            return {
                key: dateKey(date),
                date,
                dayNumber: date.getDate(),
                weekday: date.toLocaleDateString(undefined, { weekday: "short" }),
                weekdayLong: date.toLocaleDateString(undefined, { weekday: "long" }),
                fullLabel: date.toLocaleDateString(undefined, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                }),
                shortLabel:
                    index === 0
                        ? "Today"
                        : date.toLocaleDateString(undefined, {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                          }),
                chipLabel:
                    index === 0
                        ? "Today"
                        : date.toLocaleDateString(undefined, { weekday: "short" }),
            };
        });
    }

    function getWeekDaysEnsured() {
        const days = getWeekDays();
        if (!days.some((day) => day.key === state.selectedDate)) {
            state.selectedDate = days[0].key;
            saveSelectedDay();
        }
        return days;
    }

    function dayByKey(days, key) {
        return days.find((day) => day.key === key) || days[0];
    }

    function isTodaySelected() {
        return state.selectedDate === todayKey();
    }

    function isTaskInSelectedDay(todo) {
        const today = todayKey();
        if (todo.dueDate === state.selectedDate) return true;
        /* Unfinished tasks from earlier days carry over into today's list. */
        return state.selectedDate === today && todo.dueDate < today && !todo.completed;
    }

    function getSelectedTasks() {
        return state.todos
            .filter(isTaskInSelectedDay)
            .sort((a, b) => {
                if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
                return a.createdAt - b.createdAt;
            });
    }

    function formatDayLabel(key) {
        const date = parseKey(key);
        if (!date) return key;
        return date.toLocaleDateString(undefined, {
            weekday: "short",
            month: "short",
            day: "numeric",
        });
    }

    /* ---------- Persistence ---------- */

    function loadTodos() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed
                .filter((item) => item && typeof item.text === "string" && item.text.trim())
                .map((item) => ({
                    id: typeof item.id === "string" ? item.id : makeId(),
                    text: item.text.trim().slice(0, 140),
                    completed: Boolean(item.completed),
                    createdAt: Number(item.createdAt) || Date.now(),
                    dueDate: isValidKey(item.dueDate) ? item.dueDate : todayKey(),
                }));
        } catch {
            return [];
        }
    }

    function saveTodos() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
        } catch {
            /* Storage may be unavailable (private mode); the app still works in memory. */
        }
    }

    function loadSelectedDay() {
        try {
            const stored = localStorage.getItem(DAY_KEY);
            if (isValidKey(stored)) return stored;
        } catch {
            /* Ignore storage failures. */
        }
        return todayKey();
    }

    function saveSelectedDay() {
        try {
            localStorage.setItem(DAY_KEY, state.selectedDate);
        } catch {
            /* Ignore storage failures. */
        }
    }

    function makeId() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }
        return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    }

    /* ---------- Small utilities ---------- */

    function formatMeta(timestamp) {
        const date = new Date(timestamp);
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const startOfYesterday = startOfToday - 86400000;
        const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

        if (date.getTime() >= startOfToday) return `Added today at ${time}`;
        if (date.getTime() >= startOfYesterday) return `Added yesterday at ${time}`;
        const day = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
        return `Added ${day} at ${time}`;
    }

    function setTodayLabel() {
        const text = new Intl.DateTimeFormat(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
        }).format(new Date());
        todayLabel.textContent = text;
    }

    function showToast(message) {
        toastEl.textContent = message;
        toastEl.classList.add("show");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => toastEl.classList.remove("show"), 2200);
    }

    function matchesFilter(todo) {
        if (state.filter === "active") return !todo.completed;
        if (state.filter === "completed") return todo.completed;
        return true;
    }

    function findItem(id) {
        return Array.from(todoList.children).find((el) => el.dataset.id === id) || null;
    }

    /* ---------- Week strip ---------- */

    function countActiveForDay(key, today) {
        let count = 0;
        for (const todo of state.todos) {
            if (todo.completed) continue;
            if (todo.dueDate === key) count += 1;
            else if (key === today && todo.dueDate < today) count += 1;
        }
        return count;
    }

    function renderWeekStrip(days) {
        const today = todayKey();
        weekStrip.innerHTML = "";

        days.forEach((day) => {
            const isActive = day.key === state.selectedDate;
            const chip = document.createElement("button");
            chip.type = "button";
            chip.className = "day-chip" + (isActive ? " is-active" : "");
            chip.dataset.date = day.key;
            chip.setAttribute("role", "tab");
            chip.setAttribute("aria-selected", String(isActive));
            chip.setAttribute("aria-label", day.fullLabel);
            chip.title = day.fullLabel;

            const name = document.createElement("span");
            name.className = "day-name";
            name.textContent = day.chipLabel;

            const number = document.createElement("span");
            number.className = "day-number";
            number.textContent = String(day.dayNumber);

            const count = document.createElement("span");
            count.className = "day-count";
            const activeCount = countActiveForDay(day.key, today);
            count.textContent = String(activeCount);
            if (activeCount === 0) count.classList.add("is-empty");

            chip.append(name, number, count);
            chip.addEventListener("click", () => selectDay(day.key));
            weekStrip.appendChild(chip);
        });
    }

    function scrollActiveDayIntoView() {
        window.requestAnimationFrame(() => {
            const active = weekStrip.querySelector(".day-chip.is-active");
            if (!active) return;
            if (weekStrip.scrollWidth <= weekStrip.clientWidth) return;
            const left = active.offsetLeft - weekStrip.offsetLeft;
            weekStrip.scrollTo({
                left: left - (weekStrip.clientWidth - active.offsetWidth) / 2,
                behavior: "smooth",
            });
        });
    }

    function selectDay(key) {
        if (key === state.selectedDate) return;
        state.selectedDate = key;
        state.editingId = null;
        saveSelectedDay();
        render();
        scrollActiveDayIntoView();
    }

    /* ---------- Rendering ---------- */

    function render() {
        const days = getWeekDaysEnsured();
        setTodayLabel();
        renderWeekStrip(days);
        renderList();
        updateComposer(days);
    }

    function renderList() {
        const tasks = getSelectedTasks();
        const visible = tasks.filter(matchesFilter);

        todoList.innerHTML = "";
        visible.forEach((todo) => todoList.appendChild(buildItem(todo)));

        updateEmptyState(visible.length, tasks.length);
        updateStats(tasks);
    }

    function updateComposer(days) {
        const index = days.findIndex((day) => day.key === state.selectedDate);
        let when = "today";
        if (index === 1) when = "tomorrow";
        else if (index > 1) when = `on ${days[index].weekdayLong}`;
        input.placeholder = `What needs to get done ${when}?`;
    }

    function buildItem(todo) {
        const li = document.createElement("li");
        li.className = "todo-item" + (todo.completed ? " completed" : "");
        li.dataset.id = todo.id;

        /* Checkbox */
        const check = document.createElement("button");
        check.type = "button";
        check.className = "check";
        check.setAttribute("role", "checkbox");
        check.setAttribute("aria-checked", String(todo.completed));
        check.setAttribute("aria-label", todo.completed ? "Mark as active" : "Mark as completed");
        check.innerHTML =
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
        check.addEventListener("click", () => toggleTodo(todo.id));
        li.appendChild(check);

        /* Content */
        const content = document.createElement("div");
        content.className = "todo-content";

        if (state.editingId === todo.id) {
            li.classList.add("editing");
            const editInput = document.createElement("input");
            editInput.type = "text";
            editInput.className = "edit-input";
            editInput.value = todo.text;
            editInput.maxLength = 140;
            editInput.setAttribute("aria-label", "Edit task");
            editInput.addEventListener("keydown", (event) => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    commitEdit(todo.id, editInput.value);
                } else if (event.key === "Escape") {
                    event.preventDefault();
                    state.editingId = null;
                    renderList();
                }
            });
            editInput.addEventListener("blur", () => {
                if (state.editingId === todo.id) commitEdit(todo.id, editInput.value);
            });
            content.appendChild(editInput);
            queueMicrotask(() => {
                editInput.focus();
                editInput.select();
            });
        } else {
            const text = document.createElement("span");
            text.className = "todo-text";
            text.textContent = todo.text;
            text.title = "Double-click to edit";
            text.addEventListener("dblclick", () => startEdit(todo.id));

            const meta = document.createElement("span");
            meta.className = "todo-meta";
            const today = todayKey();
            const overdue = todo.dueDate < today && !todo.completed;
            if (overdue) {
                meta.textContent = `Overdue · planned for ${formatDayLabel(todo.dueDate)}`;
                meta.classList.add("is-overdue");
            } else {
                meta.textContent = formatMeta(todo.createdAt);
            }

            content.appendChild(text);
            content.appendChild(meta);
        }

        li.appendChild(content);

        /* Delete */
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "delete-button";
        remove.setAttribute("aria-label", `Delete "${todo.text}"`);
        remove.title = "Delete task";
        remove.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/></svg>';
        remove.addEventListener("click", () => deleteTodo(todo.id));
        li.appendChild(remove);

        return li;
    }

    function updateStats(tasks) {
        const days = getWeekDaysEnsured();
        const day = dayByKey(days, state.selectedDate);
        const isToday = day.key === todayKey();

        const total = tasks.length;
        const completed = tasks.filter((todo) => todo.completed).length;
        const active = total - completed;
        const percent = total ? Math.round((completed / total) * 100) : 0;

        progressFill.style.width = `${percent}%`;
        progressPercent.textContent = `${percent}%`;
        progressTrack.setAttribute("aria-valuenow", String(percent));
        progressLabel.textContent =
            total > 0 && active === 0
                ? "All done"
                : isToday
                  ? "Today's progress"
                  : `Progress · ${day.shortLabel}`;

        if (total === 0) {
            itemsLeft.textContent = "No tasks yet";
        } else if (active === 0) {
            itemsLeft.textContent = "All tasks complete";
        } else {
            itemsLeft.textContent = `${active} task${active === 1 ? "" : "s"} left`;
        }

        clearCompletedBtn.disabled = completed === 0;

        const counts = { all: total, active, completed };
        countEls.forEach((el) => {
            const key = el.dataset.count;
            el.textContent = String(counts[key] ?? 0);
        });
    }

    function updateEmptyState(visibleCount, taskCount) {
        emptyState.hidden = visibleCount > 0;
        if (visibleCount > 0) return;

        const isToday = isTodaySelected();

        if (taskCount === 0) {
            if (isToday) {
                emptyTitle.textContent = "Nothing planned for today";
                emptyText.textContent = "Add your first task and start building momentum.";
            } else {
                emptyTitle.textContent = "This day is wide open";
                emptyText.textContent = "Add a task to make it count.";
            }
        } else if (state.filter === "active") {
            emptyTitle.textContent = "Nothing left for this day";
            emptyText.textContent = "Every task planned for this day is complete. Nicely done.";
        } else if (state.filter === "completed") {
            emptyTitle.textContent = "No completed tasks here";
            emptyText.textContent = "Tick off a task and it will show up here.";
        } else {
            emptyTitle.textContent = "Nothing here";
            emptyText.textContent = "Add a task to get started.";
        }
    }

    /* ---------- Actions ---------- */

    function addTodo(rawText) {
        const text = rawText.trim();
        if (!text) {
            form.classList.remove("shake");
            void form.offsetWidth; /* restart the animation */
            form.classList.add("shake");
            window.setTimeout(() => form.classList.remove("shake"), 450);
            showToast("Please enter a task first");
            input.focus();
            return;
        }

        const todo = {
            id: makeId(),
            text: text.slice(0, 140),
            completed: false,
            createdAt: Date.now(),
            dueDate: state.selectedDate,
        };

        state.todos.push(todo);
        saveTodos();
        render();

        input.value = "";
        input.focus();

        const item = findItem(todo.id);
        if (item) {
            item.classList.add("is-new");
            item.scrollIntoView({ block: "nearest" });
        } else {
            showToast("Task added");
        }
    }

    function toggleTodo(id) {
        const todo = state.todos.find((item) => item.id === id);
        if (!todo) return;

        todo.completed = !todo.completed;
        saveTodos();

        const item = findItem(id);
        const remainsVisible = isTaskInSelectedDay(todo) && matchesFilter(todo);

        if (item && !remainsVisible) {
            /* The task no longer belongs to the current day or filter view. */
            item.classList.add("removing");
            window.setTimeout(() => {
                item.remove();
                updateEmptyState(todoList.children.length, getSelectedTasks().length);
            }, 200);
        } else if (item) {
            item.classList.toggle("completed", todo.completed);
            const check = item.querySelector(".check");
            if (check) {
                check.setAttribute("aria-checked", String(todo.completed));
                check.setAttribute("aria-label", todo.completed ? "Mark as active" : "Mark as completed");
            }
        }

        updateStats(getSelectedTasks());
        renderWeekStrip(getWeekDaysEnsured());

        if (!item) renderList();

        const dayTasks = getSelectedTasks();
        if (todo.completed && dayTasks.length > 0 && dayTasks.every((entry) => entry.completed)) {
            showToast("All done — great work!");
        }
    }

    function startEdit(id) {
        if (state.editingId === id) return;
        state.editingId = id;
        renderList();
    }

    function commitEdit(id, value) {
        const todo = state.todos.find((item) => item.id === id);
        state.editingId = null;
        if (!todo) {
            renderList();
            return;
        }

        const text = value.trim();
        if (!text) {
            renderList();
            return;
        }

        if (text !== todo.text) {
            todo.text = text.slice(0, 140);
            saveTodos();
            showToast("Task updated");
        }
        renderList();
    }

    function deleteTodo(id) {
        const item = findItem(id);
        state.todos = state.todos.filter((todo) => todo.id !== id);
        if (state.editingId === id) state.editingId = null;
        saveTodos();

        updateStats(getSelectedTasks());
        renderWeekStrip(getWeekDaysEnsured());

        if (item) {
            item.classList.add("removing");
            window.setTimeout(() => {
                item.remove();
                updateEmptyState(todoList.children.length, getSelectedTasks().length);
            }, 200);
        } else {
            renderList();
        }
    }

    function clearCompleted() {
        const tasks = getSelectedTasks();
        const completed = tasks.filter((todo) => todo.completed);
        if (!completed.length) return;

        const ids = new Set(completed.map((todo) => todo.id));
        state.todos = state.todos.filter((todo) => !ids.has(todo.id));
        if (state.editingId && ids.has(state.editingId)) state.editingId = null;
        saveTodos();

        updateStats(getSelectedTasks());
        renderWeekStrip(getWeekDaysEnsured());

        const finishedItems = Array.from(todoList.querySelectorAll(".todo-item.completed"));
        if (!finishedItems.length) {
            renderList();
            showToast("Completed tasks cleared");
            return;
        }

        finishedItems.forEach((item) => item.classList.add("removing"));

        window.setTimeout(() => {
            renderList();
            showToast("Completed tasks cleared");
        }, 210);
    }

    /* ---------- Events ---------- */

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        addTodo(input.value);
    });

    filterButtons.forEach((button) => {
        button.addEventListener("click", () => {
            if (state.filter === button.dataset.filter) return;
            state.filter = button.dataset.filter;
            state.editingId = null;
            filterButtons.forEach((other) => {
                const active = other === button;
                other.classList.toggle("is-active", active);
                other.setAttribute("aria-selected", String(active));
            });
            renderList();
        });
    });

    clearCompletedBtn.addEventListener("click", clearCompleted);

    themeToggle.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        document.documentElement.dataset.theme = next;
        try {
            localStorage.setItem(THEME_KEY, next);
        } catch {
            /* Ignore storage failures. */
        }
    });

    document.addEventListener("keydown", (event) => {
        const target = event.target;
        const typing =
            target instanceof HTMLElement &&
            (target.tagName === "INPUT" ||
                target.tagName === "TEXTAREA" ||
                target.tagName === "SELECT" ||
                target.isContentEditable);

        if (event.key === "/" && !typing) {
            event.preventDefault();
            input.focus();
        }

        if (event.key === "Escape" && target === input) {
            input.blur();
        }
    });

    function checkDayRollover() {
        const current = todayKey();
        if (current === lastToday) return;
        lastToday = current;
        render();
        scrollActiveDayIntoView();
    }

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) checkDayRollover();
    });
    window.addEventListener("focus", checkDayRollover);

    /* ---------- Init ---------- */

    (function initTheme() {
        let stored = null;
        try {
            stored = localStorage.getItem(THEME_KEY);
        } catch {
            stored = null;
        }
        const prefersLight =
            window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
        document.documentElement.dataset.theme =
            stored === "light" || stored === "dark" ? stored : prefersLight ? "light" : "dark";
    })();

    render();
    scrollActiveDayIntoView();
})();
