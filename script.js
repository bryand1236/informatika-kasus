const categoryForm = document.getElementById("category-form");
const categoryInput = document.getElementById("category-input");
const todoList = document.getElementById("todo-list");
const closeAddCategoryButton = document.getElementById("close-add-category");
const addCategoryButton = document.getElementById("add-category-button");
const clearAllButton = document.getElementById("clear-all-button");
const confirmModal = document.getElementById("confirm-modal");
const confirmModalMessage = document.getElementById("confirm-modal-message");
const confirmModalClose = document.getElementById("confirm-modal-close");
const confirmCancelButton = document.getElementById("confirm-cancel-button");
const confirmActionButton = document.getElementById("confirm-action-button");
const storageKey = "taskin-app-state";
let reminderIdCounter = 0;
const activeReminders = new Map();
let isRestoringState = false;
let pendingConfirmAction = null;

const categoryIconOptions = [
    { value: "\u2022", label: "General" },
    { value: "\ud83d\udcda", label: "School" },
    { value: "\ud83c\udfe0", label: "Home" },
    { value: "\ud83d\udc64", label: "Personal" },
    { value: "\ud83d\udcbc", label: "Work" },
    { value: "\ud83d\uded2", label: "Shopping" },
    { value: "\ud83d\udca1", label: "Ideas" },
    { value: "\u2b50", label: "Important" }
];

closeAddCategoryButton.addEventListener("click", function () {
    closeAddCategoryComposer();
});

confirmModalClose.addEventListener("click", hideConfirmModal);
confirmCancelButton.addEventListener("click", hideConfirmModal);
confirmActionButton.addEventListener("click", function () {
    if (typeof pendingConfirmAction === "function") {
        pendingConfirmAction();
    }

    hideConfirmModal();
});

confirmModal.addEventListener("click", function (event) {
    if (event.target.hasAttribute("data-close-confirm")) {
        hideConfirmModal();
    }
});

clearAllButton.addEventListener("click", function () {
    clearAllTasksAndCategories();
});

categoryInput.addEventListener("input", updateCategoryFormState);

categoryForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const categoryText = categoryInput.value.trim();

    if (categoryText === "") {
        return;
    }

    getCategorySection(categoryText);
    categoryInput.value = "";
    closeAddCategoryComposer();
    saveAppState();
});

function addTask(taskText, categorySection, taskOptions) {
    const categoryTaskList = categorySection.querySelector(".category-tasks");
    const defaultReminder = getDefaultReminderValues();
    const options = taskOptions || {};
    const initialPriority = options.priority || "medium";
    const categoryAccent =
        options.categoryColor ||
        categorySection.style.getPropertyValue("--category-accent") ||
        "#7fb3ff";

    const listItem = document.createElement("li");
    listItem.className = "todo-item";
    updateTaskPriority(listItem, initialPriority);
    listItem.style.setProperty("--task-category-accent", categoryAccent.trim());

    const taskContent = document.createElement("div");
    taskContent.className = "task-content";

    const taskMetaRow = document.createElement("div");
    taskMetaRow.className = "task-meta-row";

    const taskCollapseToggle = document.createElement("button");
    taskCollapseToggle.className = "task-collapse-toggle";
    taskCollapseToggle.type = "button";

    const taskCollapseArrow = document.createElement("span");
    taskCollapseArrow.className = "task-collapse-arrow";

    const taskLabel = document.createElement("span");
    taskLabel.className = "task-title";
    taskLabel.textContent = taskText;

    const taskReminderPreview = document.createElement("span");
    taskReminderPreview.className = "task-reminder-preview";
    taskReminderPreview.textContent = "No reminder set";

    const priorityPicker = document.createElement("div");
    priorityPicker.className = "task-priority-picker";

    const priorityButtons = [];

    addPriorityButton(priorityPicker, priorityButtons, listItem, "high", "High");
    addPriorityButton(priorityPicker, priorityButtons, listItem, "medium", "Medium");
    addPriorityButton(priorityPicker, priorityButtons, listItem, "low", "Low");

    setActivePriorityButton(priorityButtons, initialPriority);

    const noteInput = document.createElement("textarea");
    noteInput.className = "task-note-input";
    noteInput.placeholder = "Add a note";
    noteInput.rows = 2;
    noteInput.value = options.note || "";
    noteInput.addEventListener("input", saveAppState);

    const reminderSection = document.createElement("div");
    reminderSection.className = "task-reminder-section";

    const reminderHeader = document.createElement("button");
    reminderHeader.className = "task-reminder-header";
    reminderHeader.type = "button";

    const reminderLabel = document.createElement("span");
    reminderLabel.className = "task-reminder-label";
    reminderLabel.textContent = "Reminder";

    const reminderHeaderSummary = document.createElement("span");
    reminderHeaderSummary.className = "task-reminder-header-summary";
    reminderHeaderSummary.textContent = "No reminder set";

    const reminderHeaderIcon = document.createElement("span");
    reminderHeaderIcon.className = "task-reminder-header-icon";

    const reminderBody = document.createElement("div");
    reminderBody.className = "task-reminder-body";

    const reminderInputRow = document.createElement("div");
    reminderInputRow.className = "task-reminder-input-row";

    const reminderQuickOptions = document.createElement("div");
    reminderQuickOptions.className = "task-reminder-quick-options";

    const reminderDateInput = document.createElement("input");
    reminderDateInput.className = "task-reminder-input task-reminder-date";
    reminderDateInput.type = "date";
    reminderDateInput.value = options.reminderDate || defaultReminder.date;
    reminderDateInput.addEventListener("input", saveAppState);

    const reminderTimeInput = document.createElement("input");
    reminderTimeInput.className = "task-reminder-input task-reminder-time";
    reminderTimeInput.type = "time";
    reminderTimeInput.value = options.reminderTime || defaultReminder.time;
    reminderTimeInput.addEventListener("input", saveAppState);

    const reminderActions = document.createElement("div");
    reminderActions.className = "task-reminder-actions";

    const setReminderButton = document.createElement("button");
    setReminderButton.className = "task-reminder-button";
    setReminderButton.type = "button";
    setReminderButton.textContent = "Set Reminder";

    const clearReminderButton = document.createElement("button");
    clearReminderButton.className = "task-reminder-clear";
    clearReminderButton.type = "button";
    clearReminderButton.textContent = "Clear";

    const reminderStatus = document.createElement("p");
    reminderStatus.className = "task-reminder-status";
    reminderStatus.textContent = "No reminder set";

    const quickReminderOptions = [
        { label: "in 30 minutes", minutes: 30 },
        { label: "in an hour", minutes: 60 },
        { label: "in a day", minutes: 1440 }
    ];

    quickReminderOptions.forEach(function (option) {
        const quickOptionLink = document.createElement("button");
        quickOptionLink.className = "task-reminder-quick-link";
        quickOptionLink.type = "button";
        quickOptionLink.textContent = option.label;
        quickOptionLink.addEventListener("click", function () {
            applyQuickReminder(
                option.minutes,
                reminderDateInput,
                reminderTimeInput
            );
            scheduleTaskReminder(
                listItem,
                taskText,
                reminderDateInput,
                reminderTimeInput,
                reminderStatus,
                reminderSection,
                reminderHeaderSummary
            );
        });
        reminderQuickOptions.appendChild(quickOptionLink);
    });

    reminderInputRow.appendChild(reminderDateInput);
    reminderInputRow.appendChild(reminderTimeInput);
    reminderActions.appendChild(setReminderButton);
    reminderActions.appendChild(clearReminderButton);
    reminderHeader.appendChild(reminderLabel);
    reminderHeader.appendChild(reminderHeaderSummary);
    reminderHeader.appendChild(reminderHeaderIcon);
    reminderBody.appendChild(reminderInputRow);
    reminderBody.appendChild(reminderQuickOptions);
    reminderBody.appendChild(reminderActions);
    reminderBody.appendChild(reminderStatus);
    reminderSection.appendChild(reminderHeader);
    reminderSection.appendChild(reminderBody);

    const buttonGroup = document.createElement("div");
    buttonGroup.className = "button-group";

    const collapsedDoneButton = document.createElement("button");
    collapsedDoneButton.className = "collapsed-done-button";
    collapsedDoneButton.type = "button";
    collapsedDoneButton.textContent = "Done";

    const doneButton = document.createElement("button");
    doneButton.textContent = "Done";
    doneButton.className = "done-button";
    doneButton.type = "button";
    doneButton.addEventListener("click", toggleTaskComplete);
    collapsedDoneButton.addEventListener("click", toggleTaskComplete);

    function toggleTaskComplete() {
        listItem.classList.toggle("completed");
        const isCompleted = listItem.classList.contains("completed");
        doneButton.textContent = isCompleted ? "Undo" : "Done";
        collapsedDoneButton.textContent = isCompleted ? "Undo" : "Done";
        updateCategorySummary(categorySection);
        saveAppState();
    }

    if (options.completed) {
        listItem.classList.add("completed");
        doneButton.textContent = "Undo";
        collapsedDoneButton.textContent = "Undo";
    }

    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Delete";
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.addEventListener("click", function () {
        showConfirmModal(
            'Delete "' + taskText + '"?',
            function () {
                clearTaskReminder(
                    listItem,
                    reminderStatus,
                    reminderSection,
                    reminderHeaderSummary
                );
                listItem.remove();
                updateCategorySummary(categorySection);
                saveAppState();
            }
        );
    });

    setReminderButton.addEventListener("click", function () {
        scheduleTaskReminder(
            listItem,
            taskText,
            reminderDateInput,
            reminderTimeInput,
            reminderStatus,
            reminderSection,
            reminderHeaderSummary
        );
        saveAppState();
    });

    clearReminderButton.addEventListener("click", function () {
        clearTaskReminder(
            listItem,
            reminderStatus,
            reminderSection,
            reminderHeaderSummary
        );
        reminderDateInput.value = "";
        reminderTimeInput.value = "";
        saveAppState();
    });

    reminderHeader.addEventListener("click", function () {
        reminderSection.classList.toggle("reminder-collapsed");
        saveAppState();
    });

    taskCollapseToggle.addEventListener("click", function () {
        listItem.classList.toggle("task-collapsed");
        saveAppState();
    });

    buttonGroup.appendChild(doneButton);
    buttonGroup.appendChild(deleteButton);

    taskCollapseToggle.appendChild(taskCollapseArrow);
    taskMetaRow.appendChild(taskLabel);
    taskMetaRow.appendChild(collapsedDoneButton);
    taskMetaRow.appendChild(taskReminderPreview);
    taskMetaRow.appendChild(priorityPicker);
    taskContent.appendChild(taskMetaRow);
    taskContent.appendChild(noteInput);
    taskContent.appendChild(reminderSection);
    listItem.appendChild(taskContent);
    listItem.appendChild(buttonGroup);
    listItem.appendChild(taskCollapseToggle);

    categoryTaskList.appendChild(listItem);
    if (options.reminderDate && options.reminderTime) {
        scheduleTaskReminder(
            listItem,
            taskText,
            reminderDateInput,
            reminderTimeInput,
            reminderStatus,
            reminderSection,
            reminderHeaderSummary
        );
    } else if (!options.skipAutoReminder) {
        scheduleTaskReminder(
            listItem,
            taskText,
            reminderDateInput,
            reminderTimeInput,
            reminderStatus,
            reminderSection,
            reminderHeaderSummary
        );
    }

    if (options.reminderCollapsed) {
        reminderSection.classList.add("reminder-collapsed");
    } else if (Object.prototype.hasOwnProperty.call(options, "reminderCollapsed")) {
        reminderSection.classList.remove("reminder-collapsed");
    }

    if (options.taskCollapsed) {
        listItem.classList.add("task-collapsed");
    }

    updateCategorySummary(categorySection);
    saveAppState();

    syncTaskReminderPreview(taskReminderPreview, reminderHeaderSummary.textContent);
}

function getCategorySection(categoryText, categoryOptions) {
    const existingCategory = document.querySelector(
        '[data-category="' + categoryText.toLowerCase() + '"]'
    );

    if (existingCategory) {
        return existingCategory;
    }

    const categoryGroup = document.createElement("section");
    categoryGroup.className = "category-group";
    categoryGroup.dataset.category = categoryText.toLowerCase();
    categoryGroup.style.setProperty(
        "--category-accent",
        (categoryOptions && categoryOptions.color) || "#7fb3ff"
    );

    const categoryHeader = document.createElement("div");
    categoryHeader.className = "category-header";

    const categoryTitleRow = document.createElement("div");
    categoryTitleRow.className = "category-title-row";

    const categoryToggleButton = document.createElement("button");
    categoryToggleButton.className = "category-toggle-button";
    categoryToggleButton.type = "button";
    categoryToggleButton.setAttribute("aria-label", "Collapse category");

    const categoryToggleIcon = document.createElement("span");
    categoryToggleIcon.className = "category-toggle-icon";
    categoryToggleButton.appendChild(categoryToggleIcon);

    const categoryTitle = document.createElement("h3");
    categoryTitle.className = "category-title";

    const categoryIcon = document.createElement("span");
    categoryIcon.className = "category-icon";
    categoryIcon.textContent = (categoryOptions && categoryOptions.icon) || "\u2022";
    categoryIcon.title = "Click to change icon";
    categoryIcon.setAttribute("role", "button");
    categoryIcon.setAttribute("tabindex", "0");

    const categoryTitleText = document.createElement("span");
    categoryTitleText.className = "category-title-text";
    categoryTitleText.textContent = categoryText;

    categoryTitle.appendChild(categoryIcon);
    categoryTitle.appendChild(categoryTitleText);

    const categoryControls = document.createElement("div");
    categoryControls.className = "category-controls";

    const categoryColorInput = document.createElement("input");
    categoryColorInput.className = "category-color-input";
    categoryColorInput.type = "color";
    categoryColorInput.value = (categoryOptions && categoryOptions.color) || "#7fb3ff";
    categoryColorInput.setAttribute("aria-label", "Choose category color");
    categoryColorInput.addEventListener("input", function () {
        categoryGroup.style.setProperty("--category-accent", categoryColorInput.value);
        saveAppState();
    });

    const deleteCategoryButton = document.createElement("button");
    deleteCategoryButton.className = "delete-category-button";
    deleteCategoryButton.type = "button";
    deleteCategoryButton.textContent = "Delete Category";
    deleteCategoryButton.addEventListener("click", function () {
        showConfirmModal(
            'Delete the "' + categoryText + '" category and all its tasks?',
            function () {
                Array.from(categoryGroup.querySelectorAll(".todo-item")).forEach(function (taskElement) {
                    clearTaskReminder(
                        taskElement,
                        taskElement.querySelector(".task-reminder-status"),
                        taskElement.querySelector(".task-reminder-section"),
                        taskElement.querySelector(".task-reminder-header-summary")
                    );
                });

                categoryGroup.remove();
                saveAppState();
            }
        );
    });

    const categoryTasks = document.createElement("ul");
    categoryTasks.className = "category-tasks";

    const categoryTaskForm = document.createElement("form");
    categoryTaskForm.className = "category-task-form";

    const categoryTaskInput = document.createElement("input");
    categoryTaskInput.className = "category-task-input";
    categoryTaskInput.type = "text";
    categoryTaskInput.placeholder = "Enter a task";
    categoryTaskInput.autocomplete = "off";

    const categoryTaskSubmit = document.createElement("button");
    categoryTaskSubmit.className = "category-task-submit";
    categoryTaskSubmit.type = "submit";
    categoryTaskSubmit.textContent = "Add";

    categoryTaskForm.appendChild(categoryTaskInput);
    categoryTaskForm.appendChild(categoryTaskSubmit);

    const categorySummary = document.createElement("div");
    categorySummary.className = "category-summary";

    const categoryTaskCount = document.createElement("p");
    categoryTaskCount.className = "category-summary-line";

    const categoryCompletedCount = document.createElement("p");
    categoryCompletedCount.className = "category-summary-line completed-summary-line";

    categorySummary.appendChild(categoryTaskCount);
    categorySummary.appendChild(categoryCompletedCount);

    categoryToggleButton.addEventListener("click", function () {
        categoryGroup.classList.toggle("collapsed");
        updateCategorySummary(categoryGroup);
        saveAppState();
    });

    categoryTaskForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const taskText = categoryTaskInput.value.trim();

        if (taskText === "") {
            return;
        }

        addTask(taskText, categoryGroup);
        categoryTaskInput.value = "";
        updateTaskFormState();
        categoryTaskInput.focus();
        saveAppState();
    });

    categoryTaskInput.addEventListener("input", updateTaskFormState);

    categoryTaskInput.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            categoryTaskInput.value = "";
            updateTaskFormState();
            categoryTaskInput.blur();
        }
    });

    categoryIcon.addEventListener("click", cycleCategoryIcon);
    categoryIcon.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            cycleCategoryIcon();
        }
    });

    categoryTitleRow.appendChild(categoryToggleButton);
    categoryTitleRow.appendChild(categoryTitle);
    categoryHeader.appendChild(categoryTitleRow);
    categoryControls.appendChild(categoryColorInput);
    categoryControls.appendChild(deleteCategoryButton);
    categoryHeader.appendChild(categoryControls);
    categoryGroup.appendChild(categoryHeader);
    categoryGroup.appendChild(categorySummary);
    categoryGroup.appendChild(categoryTasks);
    categoryGroup.appendChild(categoryTaskForm);

    todoList.appendChild(categoryGroup);
    if (categoryOptions && categoryOptions.collapsed) {
        categoryGroup.classList.add("collapsed");
    }
    updateTaskFormState();
    updateCategorySummary(categoryGroup);
    saveAppState();

    return categoryGroup;

    function cycleCategoryIcon() {
        const currentIndex = categoryIconOptions.findIndex(function (option) {
            return option.value === categoryIcon.textContent;
        });
        const nextIndex =
            currentIndex === -1 ? 0 : (currentIndex + 1) % categoryIconOptions.length;

        categoryIcon.textContent = categoryIconOptions[nextIndex].value;
        saveAppState();
    }

    function updateTaskFormState() {
        const isEmpty = categoryTaskInput.value.trim() === "";
        categoryTaskSubmit.classList.toggle("inactive-button", isEmpty);
    }
}

function updateCategorySummary(categoryGroup) {
    const categoryTasks = categoryGroup.querySelector(".category-tasks");
    const categorySummary = categoryGroup.querySelector(".category-summary");
    const categoryTaskCount = categorySummary.querySelector(".category-summary-line");
    const categoryCompletedCount = categorySummary.querySelector(".completed-summary-line");
    const taskCount = categoryTasks.children.length;
    const completedCount = categoryTasks.querySelectorAll(".todo-item.completed").length;

    if (taskCount === 0) {
        categoryTaskCount.textContent = "No tasks yet";
        categoryCompletedCount.textContent = "0 completed";
        return;
    }

    categoryTaskCount.textContent =
        taskCount === 1 ? "1 task inside" : taskCount + " tasks inside";
    categoryCompletedCount.textContent =
        completedCount === 1 ? "1 completed" : completedCount + " completed";
}

function closeAddCategoryComposer() {
    categoryInput.value = "";
    updateCategoryFormState();
}

function clearAllTasksAndCategories() {
    if (clearAllButton.disabled) {
        return;
    }

    showConfirmModal(
        "Clear all categories and tasks? This cannot be undone.",
        function () {
            const allTasks = Array.from(todoList.querySelectorAll(".todo-item"));

            allTasks.forEach(function (taskElement) {
                clearTaskReminder(
                    taskElement,
                    taskElement.querySelector(".task-reminder-status"),
                    taskElement.querySelector(".task-reminder-section"),
                    taskElement.querySelector(".task-reminder-header-summary")
                );
            });

            todoList.innerHTML = "";
            saveAppState();
        }
    );
}

function updateCategoryFormState() {
    const isEmpty = categoryInput.value.trim() === "";

    addCategoryButton.classList.toggle("inactive-button", isEmpty);
    closeAddCategoryButton.classList.toggle("inactive-button", isEmpty);
}

function updateClearAllButtonState() {
    const hasCategories = todoList.querySelector(".category-group") !== null;

    clearAllButton.disabled = !hasCategories;
    clearAllButton.classList.toggle("clear-all-button-disabled", !hasCategories);
}

updateCategoryFormState();
restoreAppState();
updateClearAllButtonState();

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !confirmModal.hidden) {
        hideConfirmModal();
    }
});

function showConfirmModal(message, onConfirm) {
    confirmModalMessage.textContent = message;
    pendingConfirmAction = onConfirm;
    confirmModal.hidden = false;
    document.body.classList.add("modal-open");
    confirmActionButton.focus();
}

function hideConfirmModal() {
    confirmModal.hidden = true;
    pendingConfirmAction = null;
    document.body.classList.remove("modal-open");
}

function getDefaultReminderValues() {
    return getReminderValuesFromOffset(1440);
}

function getReminderValuesFromOffset(offsetMinutes) {
    const reminderTime = new Date(Date.now() + offsetMinutes * 60 * 1000);
    const year = reminderTime.getFullYear();
    const month = String(reminderTime.getMonth() + 1).padStart(2, "0");
    const day = String(reminderTime.getDate()).padStart(2, "0");
    const hours = String(reminderTime.getHours()).padStart(2, "0");
    const minutes = String(reminderTime.getMinutes()).padStart(2, "0");

    return {
        date: year + "-" + month + "-" + day,
        time: hours + ":" + minutes
    };
}

function applyQuickReminder(offsetMinutes, reminderDateInput, reminderTimeInput) {
    const reminderValues = getReminderValuesFromOffset(offsetMinutes);
    reminderDateInput.value = reminderValues.date;
    reminderTimeInput.value = reminderValues.time;
}

function scheduleTaskReminder(
    taskElement,
    taskText,
    reminderDateInput,
    reminderTimeInput,
    reminderStatus,
    reminderSection,
    reminderHeaderSummary
) {
    if (reminderDateInput.value === "" || reminderTimeInput.value === "") {
        reminderStatus.textContent = "Choose both a date and time";
        reminderStatus.classList.add("reminder-warning");
        return;
    }

    const reminderTime = new Date(
        reminderDateInput.value + "T" + reminderTimeInput.value
    );
    const delay = reminderTime.getTime() - Date.now();

    if (Number.isNaN(reminderTime.getTime()) || delay <= 0) {
        reminderStatus.textContent = "Reminder time must be in the future";
        reminderStatus.classList.add("reminder-warning");
        return;
    }

    reminderStatus.classList.remove("reminder-warning");
    clearTaskReminder(
        taskElement,
        reminderStatus,
        reminderSection,
        reminderHeaderSummary
    );

    const reminderId = "reminder-" + reminderIdCounter++;
    taskElement.dataset.reminderId = reminderId;

    const timeoutId = window.setTimeout(function () {
        activeReminders.delete(reminderId);
        delete taskElement.dataset.reminderId;
        showReminder(taskText);
        reminderStatus.textContent = "Reminder sent";
        reminderHeaderSummary.textContent = "Reminder sent";
        syncTaskReminderPreview(
            taskElement.querySelector(".task-reminder-preview"),
            reminderHeaderSummary.textContent
        );
        reminderSection.classList.remove("has-reminder");
        reminderSection.classList.remove("reminder-collapsed");
    }, delay);

    activeReminders.set(reminderId, timeoutId);
    reminderStatus.textContent = "Reminder set for " + formatReminderTime(reminderTime);
    reminderHeaderSummary.textContent = formatReminderTime(reminderTime);
    syncTaskReminderPreview(
        taskElement.querySelector(".task-reminder-preview"),
        reminderHeaderSummary.textContent
    );
    reminderSection.classList.add("has-reminder");
    reminderSection.classList.add("reminder-collapsed");
    saveAppState();
}

function clearTaskReminder(taskElement, reminderStatus, reminderSection, reminderHeaderSummary) {
    const reminderId = taskElement.dataset.reminderId;

    if (reminderId && activeReminders.has(reminderId)) {
        window.clearTimeout(activeReminders.get(reminderId));
        activeReminders.delete(reminderId);
        delete taskElement.dataset.reminderId;
    }

    reminderStatus.classList.remove("reminder-warning");
    reminderSection.classList.remove("has-reminder");
    reminderSection.classList.remove("reminder-collapsed");
    reminderHeaderSummary.textContent = "No reminder set";
    syncTaskReminderPreview(
        taskElement.querySelector(".task-reminder-preview"),
        reminderHeaderSummary.textContent
    );

    if (reminderStatus.textContent !== "Reminder sent") {
        reminderStatus.textContent = "No reminder set";
    }

    saveAppState();
}

function formatReminderTime(reminderTime) {
    return reminderTime.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}

function showReminder(taskText) {
    if ("Notification" in window) {
        if (Notification.permission === "granted") {
            new Notification("Task Reminder", {
                body: taskText
            });
            return;
        }

        if (Notification.permission !== "denied") {
            Notification.requestPermission().then(function (permission) {
                if (permission === "granted") {
                    new Notification("Task Reminder", {
                        body: taskText
                    });
                    return;
                }

                alert("Reminder: " + taskText);
            });
            return;
        }
    }

    alert("Reminder: " + taskText);
}

function addPriorityButton(container, buttonList, taskElement, value, label) {
    const buttonElement = document.createElement("button");
    buttonElement.type = "button";
    buttonElement.className = "task-priority-button";
    buttonElement.dataset.priorityValue = value;
    buttonElement.textContent = label;
    buttonElement.addEventListener("click", function () {
        updateTaskPriority(taskElement, value);
        setActivePriorityButton(buttonList, value);
        saveAppState();
    });

    container.appendChild(buttonElement);
    buttonList.push(buttonElement);
}

function updateTaskPriority(taskElement, priority) {
    taskElement.dataset.priority = priority;
}

function setActivePriorityButton(buttonList, priority) {
    buttonList.forEach(function (buttonElement) {
        buttonElement.classList.toggle(
            "active-priority",
            buttonElement.dataset.priorityValue === priority
        );
    });
}

function syncTaskReminderPreview(previewElement, reminderText) {
    if (!previewElement) {
        return;
    }

    previewElement.textContent =
        reminderText === "No reminder set" ? "No reminder" : reminderText;
}

function saveAppState() {
    if (isRestoringState) {
        return;
    }

    const categories = Array.from(todoList.querySelectorAll(".category-group")).map(function (categoryGroup) {
        const colorInput = categoryGroup.querySelector(".category-color-input");
        const tasks = Array.from(categoryGroup.querySelectorAll(".category-tasks .todo-item")).map(function (taskItem) {
            return {
                title: taskItem.querySelector(".task-title").textContent,
                note: taskItem.querySelector(".task-note-input").value,
                completed: taskItem.classList.contains("completed"),
                priority: taskItem.dataset.priority || "medium",
                taskCollapsed: taskItem.classList.contains("task-collapsed"),
                reminderDate: taskItem.querySelector(".task-reminder-date").value,
                reminderTime: taskItem.querySelector(".task-reminder-time").value,
                reminderCollapsed: taskItem.querySelector(".task-reminder-section").classList.contains("reminder-collapsed")
            };
        });

        return {
            title: categoryGroup.querySelector(".category-title-text").textContent,
            icon: categoryGroup.querySelector(".category-icon").textContent,
            color: colorInput.value,
            collapsed: categoryGroup.classList.contains("collapsed"),
            tasks: tasks
        };
    });

    const appState = {
        categories: categories
    };

    localStorage.setItem(storageKey, JSON.stringify(appState));
    updateClearAllButtonState();
}

function restoreAppState() {
    const savedState = localStorage.getItem(storageKey);

    if (!savedState) {
        return;
    }

    let parsedState;

    try {
        parsedState = JSON.parse(savedState);
    } catch (error) {
        return;
    }

    isRestoringState = true;

    todoList.innerHTML = "";

    if (Array.isArray(parsedState.categories)) {
        parsedState.categories.forEach(function (categoryData) {
            const categorySection = getCategorySection(categoryData.title, {
                icon: categoryData.icon,
                color: categoryData.color,
                collapsed: categoryData.collapsed
            });

            if (Array.isArray(categoryData.tasks)) {
                categoryData.tasks.forEach(function (taskData) {
                    addTask(taskData.title, categorySection, {
                        note: taskData.note,
                        completed: taskData.completed,
                        priority: taskData.priority,
                        taskCollapsed: taskData.taskCollapsed,
                        reminderDate: taskData.reminderDate,
                        reminderTime: taskData.reminderTime,
                        reminderCollapsed: taskData.reminderCollapsed
                    });
                });
            }
        });
    }

    isRestoringState = false;
    saveAppState();
    updateClearAllButtonState();
}
