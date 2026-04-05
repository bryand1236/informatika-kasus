const appStorageKey = "taskin-app-state";

const upcomingList = document.getElementById("upcoming-list");
const pendingList = document.getElementById("pending-list");
const completedList = document.getElementById("completed-list");
const calendarGrid = document.getElementById("calendar-grid");
const calendarMonthLabel = document.getElementById("calendar-month-label");
const calendarPrevButton = document.getElementById("calendar-prev");
const calendarNextButton = document.getElementById("calendar-next");
const calendarDayPopup = document.getElementById("calendar-day-popup");
const calendarDayPopupTitle = document.getElementById("calendar-day-popup-title");
const calendarDayPopupSubtitle = document.getElementById("calendar-day-popup-subtitle");
const calendarDayPopupList = document.getElementById("calendar-day-popup-list");
const calendarDayPopupCloseButtons = document.querySelectorAll("[data-close-day-popup]");

let currentCalendarDate = new Date();

calendarPrevButton.addEventListener("click", function () {
    currentCalendarDate = new Date(
        currentCalendarDate.getFullYear(),
        currentCalendarDate.getMonth() - 1,
        1
    );
    renderCalendar(loadTasksFromStorage());
});

calendarNextButton.addEventListener("click", function () {
    currentCalendarDate = new Date(
        currentCalendarDate.getFullYear(),
        currentCalendarDate.getMonth() + 1,
        1
    );
    renderCalendar(loadTasksFromStorage());
});

calendarDayPopupCloseButtons.forEach(function (button) {
    button.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        closeDayPopup();
    });
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !calendarDayPopup.hidden) {
        closeDayPopup();
    }
});

renderPage();

function renderPage() {
    const tasks = loadTasksFromStorage();

    renderUpcoming(tasks);
    renderHighestPriority(tasks);
    renderCompleted(tasks);
    renderCalendar(tasks);
}

function loadTasksFromStorage() {
    const savedState = localStorage.getItem(appStorageKey);

    if (!savedState) {
        return [];
    }

    let parsedState;

    try {
        parsedState = JSON.parse(savedState);
    } catch (error) {
        return [];
    }

    if (!Array.isArray(parsedState.categories)) {
        return [];
    }

    const tasks = [];

    parsedState.categories.forEach(function (category) {
        if (!Array.isArray(category.tasks)) {
            return;
        }

        category.tasks.forEach(function (task) {
            tasks.push({
                title: task.title || "Untitled task",
                note: task.note || "",
                completed: Boolean(task.completed),
                priority: task.priority || "medium",
                reminderDate: task.reminderDate || "",
                reminderTime: task.reminderTime || "",
                category: category.title || "General",
                categoryIcon: category.icon || "\u2022",
                categoryColor: category.color || "#7fb3ff",
                reminderDateTime: buildReminderDate(task.reminderDate, task.reminderTime)
            });
        });
    });

    return tasks;
}

function renderUpcoming(tasks) {
    const now = Date.now();
    const upcomingTasks = tasks
        .filter(function (task) {
            return !task.completed && task.reminderDateTime && task.reminderDateTime.getTime() >= now;
        })
        .sort(function (left, right) {
            return left.reminderDateTime.getTime() - right.reminderDateTime.getTime();
        })
        .slice(0, 3);

    renderOverviewList(
        upcomingList,
        upcomingTasks,
        "No upcoming tasks with reminders yet."
    );
}

function renderHighestPriority(tasks) {
    const priorityRank = { high: 0, medium: 1, low: 2 };

    const highestPriorityTasks = tasks
        .filter(function (task) {
            return !task.completed;
        })
        .sort(function (left, right) {
            const priorityDifference =
                (priorityRank[left.priority] ?? 1) - (priorityRank[right.priority] ?? 1);

            if (priorityDifference !== 0) {
                return priorityDifference;
            }

            if (left.reminderDateTime && right.reminderDateTime) {
                return left.reminderDateTime.getTime() - right.reminderDateTime.getTime();
            }

            if (left.reminderDateTime) {
                return -1;
            }

            if (right.reminderDateTime) {
                return 1;
            }

            return left.title.localeCompare(right.title);
        })
        .slice(0, 3);

    renderOverviewList(
        pendingList,
        highestPriorityTasks,
        "No priority tasks right now."
    );
}

function renderCompleted(tasks) {
    const completedTasks = tasks
        .filter(function (task) {
            return task.completed;
        })
        .sort(function (left, right) {
            if (left.reminderDateTime && right.reminderDateTime) {
                return right.reminderDateTime.getTime() - left.reminderDateTime.getTime();
            }

            if (left.reminderDateTime) {
                return -1;
            }

            if (right.reminderDateTime) {
                return 1;
            }

            return left.title.localeCompare(right.title);
        })
        .slice(0, 3);

    renderOverviewList(
        completedList,
        completedTasks,
        "No completed tasks yet."
    );
}

function renderOverviewList(target, tasks, emptyText) {
    target.innerHTML = "";

    if (tasks.length === 0) {
        target.appendChild(createEmptyState(emptyText));
        return;
    }

    tasks.forEach(function (task) {
        const taskCard = document.createElement("article");
        taskCard.className = "overview-item";
        taskCard.dataset.priority = task.priority;
        taskCard.classList.toggle("overview-item-completed", task.completed);
        taskCard.style.setProperty("--task-category-accent", task.categoryColor);

        const title = document.createElement("h3");
        title.className = "overview-item-title";

        const titleIcon = document.createElement("span");
        titleIcon.className = "task-inline-icon";
        titleIcon.textContent = task.categoryIcon;

        const titleText = document.createElement("span");
        titleText.textContent = task.title;

        title.appendChild(titleIcon);
        title.appendChild(titleText);

        const meta = document.createElement("p");
        meta.className = "overview-item-meta";
        meta.textContent =
            task.category +
            " - " +
            (task.reminderDateTime
                ? formatOverviewDate(task.reminderDateTime)
                : "No reminder");

        taskCard.appendChild(title);
        taskCard.appendChild(meta);
        target.appendChild(taskCard);
    });
}

function renderCalendar(tasks) {
    calendarGrid.innerHTML = "";

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startWeekday = firstDay.getDay();
    const totalDays = lastDay.getDate();

    calendarMonthLabel.textContent = firstDay.toLocaleString("en-US", {
        month: "long",
        year: "numeric"
    });

    const tasksByDate = {};

    tasks.forEach(function (task) {
        if (!task.reminderDateTime || task.completed) {
            return;
        }

        const taskYear = task.reminderDateTime.getFullYear();
        const taskMonth = task.reminderDateTime.getMonth();

        if (taskYear !== year || taskMonth !== month) {
            return;
        }

        const dayKey = String(task.reminderDateTime.getDate());

        if (!tasksByDate[dayKey]) {
            tasksByDate[dayKey] = [];
        }

        tasksByDate[dayKey].push(task);
    });

    for (let i = 0; i < startWeekday; i += 1) {
        const emptyCell = document.createElement("div");
        emptyCell.className = "calendar-day empty-day";
        calendarGrid.appendChild(emptyCell);
    }

    for (let day = 1; day <= totalDays; day += 1) {
        const dayCell = document.createElement("article");
        dayCell.className = "calendar-day";
        dayCell.tabIndex = 0;
        dayCell.setAttribute("role", "button");

        const dayNumber = document.createElement("div");
        dayNumber.className = "calendar-day-number";
        dayNumber.textContent = String(day);

        const dayTasks = document.createElement("div");
        dayTasks.className = "calendar-day-tasks";

        (tasksByDate[String(day)] || []).slice(0, 3).forEach(function (task) {
            const taskChip = document.createElement("div");
            taskChip.className = "calendar-task-chip";
            taskChip.dataset.priority = task.priority;
            taskChip.classList.toggle("calendar-task-chip-completed", task.completed);
            taskChip.style.setProperty("--task-category-accent", task.categoryColor);

            const chipIcon = document.createElement("span");
            chipIcon.className = "task-inline-icon";
            chipIcon.textContent = task.categoryIcon;

            const chipText = document.createElement("span");
            chipText.textContent = task.title;

            taskChip.appendChild(chipIcon);
            taskChip.appendChild(chipText);
            dayTasks.appendChild(taskChip);
        });

        if ((tasksByDate[String(day)] || []).length > 3) {
            const moreText = document.createElement("div");
            moreText.className = "calendar-more";
            moreText.textContent =
                "+" + ((tasksByDate[String(day)] || []).length - 3) + " more";
            dayTasks.appendChild(moreText);
        }

        dayCell.addEventListener("click", function () {
            openDayPopup(year, month, day, tasksByDate[String(day)] || []);
        });
        dayCell.addEventListener("keydown", function (event) {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openDayPopup(year, month, day, tasksByDate[String(day)] || []);
            }
        });

        dayCell.appendChild(dayNumber);
        dayCell.appendChild(dayTasks);
        calendarGrid.appendChild(dayCell);
    }
}

function createEmptyState(text) {
    const empty = document.createElement("p");
    empty.className = "overview-empty";
    empty.textContent = text;
    return empty;
}

function buildReminderDate(dateValue, timeValue) {
    if (!dateValue || !timeValue) {
        return null;
    }

    const reminderDate = new Date(dateValue + "T" + timeValue);
    return Number.isNaN(reminderDate.getTime()) ? null : reminderDate;
}

function formatOverviewDate(dateValue) {
    return dateValue.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}

function openDayPopup(year, month, day, tasks) {
    const selectedDate = new Date(year, month, day);

    calendarDayPopupTitle.textContent = selectedDate.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric"
    });

    calendarDayPopupSubtitle.textContent =
        tasks.length === 0
            ? "Nothing is scheduled here yet."
            : tasks.length === 1
                ? "1 task is waiting on this day."
                : String(tasks.length) + " tasks are waiting on this day.";

    calendarDayPopupList.innerHTML = "";

    if (tasks.length === 0) {
        calendarDayPopupList.appendChild(
            createDayPopupEmptyState("No reminders are set for this date.")
        );
    } else {
        tasks
            .slice()
            .sort(function (left, right) {
                return left.reminderDateTime.getTime() - right.reminderDateTime.getTime();
            })
            .forEach(function (task) {
                calendarDayPopupList.appendChild(createDayPopupItem(task));
            });
    }

    calendarDayPopup.hidden = false;
}

function closeDayPopup() {
    calendarDayPopup.hidden = true;
}

function createDayPopupItem(task) {
    const item = document.createElement("article");
    item.className = "calendar-day-popup-item";
    item.dataset.priority = task.priority;
    item.style.setProperty("--task-category-accent", task.categoryColor);

    const title = document.createElement("h3");
    title.className = "calendar-day-popup-item-title";

    const titleIcon = document.createElement("span");
    titleIcon.className = "task-inline-icon";
    titleIcon.textContent = task.categoryIcon;

    const titleText = document.createElement("span");
    titleText.textContent = task.title;

    title.appendChild(titleIcon);
    title.appendChild(titleText);

    const meta = document.createElement("p");
    meta.className = "calendar-day-popup-item-meta";
    meta.textContent =
        task.category +
        " - " +
        (task.reminderDateTime
            ? task.reminderDateTime.toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit"
            })
            : "No reminder time");

    const note = document.createElement("p");
    note.className = "calendar-day-popup-item-note";
    note.textContent = task.note ? task.note : "No note yet.";

    item.appendChild(title);
    item.appendChild(meta);
    item.appendChild(note);

    return item;
}

function createDayPopupEmptyState(text) {
    const empty = document.createElement("p");
    empty.className = "calendar-day-popup-empty";
    empty.textContent = text;
    return empty;
}
