const layoutStorageKey = "taskin-layout-state";
const playerStorageKey = "taskin-player-state";
const playerCommandKey = "taskin-player-command";

const layoutSidebar = document.getElementById("sidebar");
const layoutSidebarToggle = document.getElementById("sidebar-toggle");
const settingsToggle = document.getElementById("settings-toggle");
const settingsPanel = document.getElementById("settings-panel");
const themeButtons = document.querySelectorAll("[data-theme-value]");
const openPlayerButtons = document.querySelectorAll("[data-open-player]");
const mobileMusicQuery = window.matchMedia("(max-width: 700px)");
let playerStatusIntervalId = null;

restoreLayoutState();
applyMusicLauncherVisibility();
applySavedTheme();

if (layoutSidebar && layoutSidebarToggle) {
    layoutSidebarToggle.addEventListener("click", function () {
        layoutSidebar.classList.toggle("collapsed");
        if (layoutSidebar.classList.contains("collapsed")) {
            closeSettingsPanel();
        }
        saveLayoutState();
    });
}

if (settingsToggle && settingsPanel) {
    settingsToggle.addEventListener("click", function () {
        const willOpen = settingsPanel.hidden;
        settingsPanel.hidden = !willOpen;
        settingsToggle.classList.toggle("settings-toggle-open", willOpen);
    });
}

themeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        const theme = button.dataset.themeValue || "dark";
        applyTheme(theme);
        saveLayoutState();
    });
});

openPlayerButtons.forEach(function (button) {
    button.addEventListener("click", function () {
        if (isMobileMusicHidden()) {
            return;
        }

        const playerWindow = window.open(
            "player.html",
            "taskinMusicPlayer",
            "width=360,height=320,resizable=yes"
        );

        if (playerWindow) {
            playerWindow.focus();
            return;
        }

        alert("Please allow pop-ups so the music player can stay open between pages.");
    });
});

if (typeof mobileMusicQuery.addEventListener === "function") {
    mobileMusicQuery.addEventListener("change", applyMusicLauncherVisibility);
} else if (typeof mobileMusicQuery.addListener === "function") {
    mobileMusicQuery.addListener(applyMusicLauncherVisibility);
}

window.addEventListener("storage", function (event) {
    if (event.key === playerStorageKey) {
        updatePlayerStatus();
    }

    if (event.key === layoutStorageKey) {
        syncThemeFromStorage();
    }
});

function saveLayoutState() {
    const layoutState = {
        theme: document.body.classList.contains("light-theme") ? "light" : "dark",
        sidebarCollapsed: layoutSidebar
            ? layoutSidebar.classList.contains("collapsed")
            : false
    };

    localStorage.setItem(layoutStorageKey, JSON.stringify(layoutState));
}

function restoreLayoutState() {
    const savedState = localStorage.getItem(layoutStorageKey);

    if (!savedState || !layoutSidebar) {
        return;
    }

    let parsedState;

    try {
        parsedState = JSON.parse(savedState);
    } catch (error) {
        return;
    }

    if (parsedState.sidebarCollapsed) {
        layoutSidebar.classList.add("collapsed");
    }
}

function applySavedTheme() {
    const savedState = localStorage.getItem(layoutStorageKey);

    if (!savedState) {
        applyTheme("dark");
        return;
    }

    let parsedState;

    try {
        parsedState = JSON.parse(savedState);
    } catch (error) {
        applyTheme("dark");
        return;
    }

    applyTheme(parsedState.theme || "dark");
}

function syncThemeFromStorage() {
    const savedState = localStorage.getItem(layoutStorageKey);

    if (!savedState) {
        applyTheme("dark");
        return;
    }

    let parsedState;

    try {
        parsedState = JSON.parse(savedState);
    } catch (error) {
        return;
    }

    applyTheme(parsedState.theme || "dark");
}

function applyTheme(theme) {
    const resolvedTheme = theme === "light" ? "light" : "dark";

    document.body.classList.toggle("light-theme", resolvedTheme === "light");
    document.body.classList.toggle("dark-theme", resolvedTheme === "dark");

    themeButtons.forEach(function (button) {
        button.classList.toggle(
            "active-theme-button",
            button.dataset.themeValue === resolvedTheme
        );
    });
}

function closeSettingsPanel() {
    if (!settingsPanel || !settingsToggle) {
        return;
    }

    settingsPanel.hidden = true;
    settingsToggle.classList.remove("settings-toggle-open");
}

function setupPlayerStatus() {
    openPlayerButtons.forEach(function (button) {
        const launcher = button.closest(".music-launcher");

        if (!launcher) {
            return;
        }

        if (!launcher.querySelector(".music-launch-note")) {
            const note = document.createElement("p");
            note.className = "music-launch-note";
            launcher.appendChild(note);
        }

        if (!launcher.querySelector(".music-controller")) {
            const controller = document.createElement("div");
            controller.className = "music-controller";

            const previousButton = createPlayerControlButton("<<", "previous");
            const playPauseButton = createPlayerControlButton(">", "playPause");
            const nextButton = createPlayerControlButton(">>", "next");

            controller.appendChild(previousButton);
            controller.appendChild(playPauseButton);
            controller.appendChild(nextButton);
            launcher.insertBefore(controller, launcher.querySelector(".music-launch-note"));
        }
    });

    updatePlayerStatus();

    playerStatusIntervalId = window.setInterval(updatePlayerStatus, 1500);
}

function applyMusicLauncherVisibility() {
    const shouldHideMusic = isMobileMusicHidden();

    document.body.classList.toggle("mobile-music-hidden", shouldHideMusic);

    if (shouldHideMusic) {
        if (playerStatusIntervalId !== null) {
            window.clearInterval(playerStatusIntervalId);
            playerStatusIntervalId = null;
        }

        document.querySelectorAll(".music-launch-note").forEach(function (note) {
            note.textContent = "";
        });

        return;
    }

    if (playerStatusIntervalId === null) {
        setupPlayerStatus();
    } else {
        updatePlayerStatus();
    }
}

function isMobileMusicHidden() {
    return mobileMusicQuery.matches;
}

function updatePlayerStatus() {
    const playerState = getPlayerState();

    document.querySelectorAll(".music-launch-note").forEach(function (note) {
        if (!playerState || !playerState.trackName) {
            note.textContent = "Open the mini player to start listening.";
            return;
        }

        note.textContent =
            (playerState.isPlaying ? "Playing: " : "Paused: ") +
            playerState.trackName;
    });

    document.querySelectorAll("[data-player-control='playPause']").forEach(function (button) {
        if (!playerState || !playerState.trackName) {
            button.textContent = ">";
            button.setAttribute("aria-label", "Play");
            return;
        }

        button.textContent = playerState.isPlaying ? "||" : ">";
        button.setAttribute("aria-label", playerState.isPlaying ? "Pause" : "Play");
    });
}

function getPlayerState() {
    const savedState = localStorage.getItem(playerStorageKey);

    if (!savedState) {
        return null;
    }

    try {
        return JSON.parse(savedState);
    } catch (error) {
        return null;
    }
}

function createPlayerControlButton(label, command) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "music-controller-button";
    button.classList.add(
        command === "playPause" ? "music-controller-button-main" : "music-controller-button-side"
    );
    button.dataset.playerControl = command;
    button.textContent = label;
    button.setAttribute("aria-label", getPlayerControlLabel(command));
    button.addEventListener("click", function () {
        sendPlayerCommand(command);
    });
    return button;
}

function getPlayerControlLabel(command) {
    if (command === "previous") {
        return "Previous track";
    }

    if (command === "next") {
        return "Next track";
    }

    return "Play";
}

function sendPlayerCommand(command) {
    localStorage.setItem(
        playerCommandKey,
        JSON.stringify({
            command: command,
            timestamp: Date.now()
        })
    );
}
