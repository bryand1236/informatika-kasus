const layoutStorageKey = "taskin-layout-state";
const playerStorageKey = "taskin-player-state";

const layoutSidebar = document.getElementById("sidebar");
const layoutSidebarToggle = document.getElementById("sidebar-toggle");
const openPlayerButtons = document.querySelectorAll("[data-open-player]");
let playerStatusIntervalId = null;

restoreLayoutState();
setupPlayerStatus();

if (layoutSidebar && layoutSidebarToggle) {
    layoutSidebarToggle.addEventListener("click", function () {
        layoutSidebar.classList.toggle("collapsed");
        saveLayoutState();
    });
}

openPlayerButtons.forEach(function (button) {
    button.addEventListener("click", function () {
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

window.addEventListener("storage", function (event) {
    if (event.key === playerStorageKey) {
        updatePlayerStatus();
    }
});

function saveLayoutState() {
    const layoutState = {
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

function setupPlayerStatus() {
    openPlayerButtons.forEach(function (button) {
        const launcher = button.closest(".music-launcher");

        if (!launcher || launcher.querySelector(".music-launch-note")) {
            return;
        }

        const note = document.createElement("p");
        note.className = "music-launch-note";
        launcher.appendChild(note);
    });

    updatePlayerStatus();

    playerStatusIntervalId = window.setInterval(updatePlayerStatus, 1500);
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
