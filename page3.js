const statsStorageKey = "taskin-app-state";

const statsOverview = document.getElementById("stats-overview");
const statsPriorityList = document.getElementById("stats-priority-list");
const statsReminderList = document.getElementById("stats-reminder-list");
const statsCategoryList = document.getElementById("stats-category-list");

renderStatsPage();

function renderStatsPage() {
    const categories = loadCategoriesFromStorage();
    const tasks = flattenTasks(categories);

    renderOverviewStats(tasks);
    renderPriorityStats(tasks);
    renderReminderStats(tasks);
    renderCategoryStats(categories);
}

function loadCategoriesFromStorage() {
    const savedState = localStorage.getItem(statsStorageKey);

    if (!savedState) {
        return [];
    }

    let parsedState;

    try {
        parsedState = JSON.parse(savedState);
    } catch (error) {
        return [];
    }

    return Array.isArray(parsedState.categories) ? parsedState.categories : [];
}

function flattenTasks(categories) {
    const tasks = [];

    categories.forEach(function (category) {
        if (!Array.isArray(category.tasks)) {
            return;
        }

        category.tasks.forEach(function (task) {
            tasks.push({
                title: task.title || "Untitled task",
                completed: Boolean(task.completed),
                priority: task.priority || "medium",
                categoryTitle: category.title || "General",
                categoryIcon: category.icon || "\u2022",
                categoryColor: category.color || "#7fb3ff",
                reminderDate: task.reminderDate || "",
                reminderTime: task.reminderTime || "",
                reminderDateTime: buildReminderDate(task.reminderDate, task.reminderTime)
            });
        });
    });

    return tasks;
}

function renderOverviewStats(tasks) {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(function (task) {
        return task.completed;
    }).length;
    const openTasks = totalTasks - completedTasks;
    const completionRate = totalTasks === 0
        ? 0
        : Math.round((completedTasks / totalTasks) * 100);
    const categoryCount = new Set(
        tasks.map(function (task) {
            return task.categoryTitle;
        })
    ).size;

    const statCards = [
        { label: "Total Tasks", value: String(totalTasks) },
        { label: "Open Tasks", value: String(openTasks) },
        { label: "Completed", value: String(completedTasks) },
        { label: "Completion Rate", value: completionRate + "%" },
        { label: "Categories", value: String(categoryCount) }
    ];

    statsOverview.innerHTML = "";

    statCards.forEach(function (item) {
        const card = document.createElement("article");
        card.className = "stats-number-card";

        const value = document.createElement("p");
        value.className = "stats-number-value";
        value.textContent = item.value;

        const label = document.createElement("p");
        label.className = "stats-number-label";
        label.textContent = item.label;

        card.appendChild(value);
        card.appendChild(label);
        statsOverview.appendChild(card);
    });
}

function renderPriorityStats(tasks) {
    const priorityMap = [
        { key: "high", label: "High Priority", colorClass: "stats-priority-high" },
        { key: "medium", label: "Medium Priority", colorClass: "stats-priority-medium" },
        { key: "low", label: "Low Priority", colorClass: "stats-priority-low" }
    ];

    statsPriorityList.innerHTML = "";

    priorityMap.forEach(function (priority) {
        const count = tasks.filter(function (task) {
            return !task.completed && task.priority === priority.key;
        }).length;

        const item = document.createElement("article");
        item.className = "stats-line-item " + priority.colorClass;

        const label = document.createElement("span");
        label.className = "stats-line-label";
        label.textContent = priority.label;

        const value = document.createElement("span");
        value.className = "stats-line-value";
        value.textContent = String(count);

        item.appendChild(label);
        item.appendChild(value);
        statsPriorityList.appendChild(item);
    });
}

function renderReminderStats(tasks) {
    const now = Date.now();
    const tasksWithReminders = tasks.filter(function (task) {
        return !task.completed && task.reminderDateTime;
    });
    const overdueTasks = tasksWithReminders.filter(function (task) {
        return task.reminderDateTime.getTime() < now;
    });
    const nextTask = tasksWithReminders
        .filter(function (task) {
            return task.reminderDateTime.getTime() >= now;
        })
        .sort(function (left, right) {
            return left.reminderDateTime.getTime() - right.reminderDateTime.getTime();
        })[0];

    const reminderItems = [
        {
            label: "Tasks with reminders",
            value: String(tasksWithReminders.length)
        },
        {
            label: "Overdue reminders",
            value: String(overdueTasks.length)
        },
        {
            label: "Next up",
            value: nextTask
                ? nextTask.title + " · " + formatShortDate(nextTask.reminderDateTime)
                : "Nothing scheduled yet"
        }
    ];

    statsReminderList.innerHTML = "";

    reminderItems.forEach(function (item) {
        const row = document.createElement("article");
        row.className = "stats-line-item stats-line-neutral";

        const label = document.createElement("span");
        label.className = "stats-line-label";
        label.textContent = item.label;

        const value = document.createElement("span");
        value.className = "stats-line-value";
        value.textContent = item.value;

        row.appendChild(label);
        row.appendChild(value);
        statsReminderList.appendChild(row);
    });
}

function renderCategoryStats(categories) {
    statsCategoryList.innerHTML = "";

    if (categories.length === 0) {
        const empty = document.createElement("p");
        empty.className = "overview-empty";
        empty.textContent = "No categories yet.";
        statsCategoryList.appendChild(empty);
        return;
    }

    categories.forEach(function (category) {
        const tasks = Array.isArray(category.tasks) ? category.tasks : [];
        const completedCount = tasks.filter(function (task) {
            return task.completed;
        }).length;
        const openCount = tasks.length - completedCount;

        const card = document.createElement("article");
        card.className = "stats-category-card";
        card.style.setProperty("--stats-category-accent", category.color || "#7fb3ff");

        const titleRow = document.createElement("div");
        titleRow.className = "stats-category-title-row";

        const title = document.createElement("h3");
        title.className = "stats-category-title";
        title.textContent = (category.icon || "\u2022") + " " + (category.title || "General");

        const total = document.createElement("span");
        total.className = "stats-category-total";
        total.textContent = tasks.length + " total";

        titleRow.appendChild(title);
        titleRow.appendChild(total);

        const progress = document.createElement("div");
        progress.className = "stats-progress-track";

        const progressFill = document.createElement("div");
        progressFill.className = "stats-progress-fill";
        progressFill.style.width = tasks.length === 0
            ? "0%"
            : Math.round((completedCount / tasks.length) * 100) + "%";
        progress.appendChild(progressFill);

        const details = document.createElement("div");
        details.className = "stats-category-details";

        details.appendChild(createCategoryDetail("Open", String(openCount)));
        details.appendChild(createCategoryDetail("Completed", String(completedCount)));

        card.appendChild(titleRow);
        card.appendChild(progress);
        card.appendChild(details);
        statsCategoryList.appendChild(card);
    });
}

function createCategoryDetail(labelText, valueText) {
    const detail = document.createElement("div");
    detail.className = "stats-category-detail";

    const label = document.createElement("span");
    label.className = "stats-category-detail-label";
    label.textContent = labelText;

    const value = document.createElement("span");
    value.className = "stats-category-detail-value";
    value.textContent = valueText;

    detail.appendChild(label);
    detail.appendChild(value);

    return detail;
}

function buildReminderDate(dateValue, timeValue) {
    if (!dateValue || !timeValue) {
        return null;
    }

    const reminderDate = new Date(dateValue + "T" + timeValue);
    return Number.isNaN(reminderDate.getTime()) ? null : reminderDate;
}

function formatShortDate(dateValue) {
    return dateValue.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}
