const playerStorageKey = "taskin-player-state";
const playerCommandKey = "taskin-player-command";

const previousTrackButton = document.getElementById("previous-track");
const playPauseButton = document.getElementById("play-pause");
const nextTrackButton = document.getElementById("next-track");
const audioPlayer = document.getElementById("audio-player");
const trackName = document.getElementById("track-name");
const trackArtist = document.getElementById("track-artist");
const currentTimeLabel = document.getElementById("current-time");
const totalTimeLabel = document.getElementById("total-time");
const trackProgress = document.getElementById("track-progress");
const volumeSlider = document.getElementById("volume-slider");
const playerLibrary = document.getElementById("player-library");
const playerLibraryToggle = document.getElementById("player-library-toggle");
const trackLibrary = document.getElementById("track-library");
const uploadMusicButton = document.getElementById("upload-music-button");
const uploadMusicInput = document.getElementById("upload-music-input");
let savedPlayerState = null;

const builtInPlaylist = [
    {
        name: "Magiksolo - Autumn",
        artist: "Lo-fi local mix",
        src: "music/Magiksolo - Autumn.mp3"
    },
    {
        name: "Magiksolo - Autumn (Alt)",
        artist: "Lo-fi local mix",
        src: "music/Magiksolo - Autumn (1).mp3"
    }
];

let playlist = builtInPlaylist.slice();
let currentTrackIndex = 0;
let shouldResumePlayback = false;

restorePlayerState();
renderTrackLibrary();
loadTrack(currentTrackIndex);

if (savedPlayerState && savedPlayerState.currentTime > 0) {
    audioPlayer.currentTime = savedPlayerState.currentTime;
}

audioPlayer.volume = Number(volumeSlider.value) / 100;

if (shouldResumePlayback) {
    audioPlayer.play().catch(function () {
        playPauseButton.textContent = ">";
    });
}

playPauseButton.addEventListener("click", function () {
    if (audioPlayer.paused) {
        audioPlayer.play();
        return;
    }

    audioPlayer.pause();
});

previousTrackButton.addEventListener("click", function () {
    currentTrackIndex = (currentTrackIndex - 1 + playlist.length) % playlist.length;
    loadTrack(currentTrackIndex);
    audioPlayer.play();
    savePlayerState();
});

nextTrackButton.addEventListener("click", function () {
    currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
    loadTrack(currentTrackIndex);
    audioPlayer.play();
    savePlayerState();
});

playerLibraryToggle.addEventListener("click", function () {
    const willExpand = playerLibrary.classList.contains("player-library-collapsed");
    playerLibrary.classList.toggle("player-library-collapsed", !willExpand);
    playerLibraryToggle.setAttribute("aria-expanded", String(willExpand));
    savePlayerState();
});

uploadMusicButton.addEventListener("click", function () {
    uploadMusicInput.click();
});

uploadMusicInput.addEventListener("change", function () {
    const selectedFiles = Array.from(uploadMusicInput.files || []);

    if (selectedFiles.length === 0) {
        return;
    }

    selectedFiles.forEach(function (file) {
        playlist.push({
            name: file.name.replace(/\.[^.]+$/, ""),
            artist: "Your music",
            src: URL.createObjectURL(file),
            isUploaded: true
        });
    });

    renderTrackLibrary();
    currentTrackIndex = playlist.length - selectedFiles.length;
    loadTrack(currentTrackIndex);
    audioPlayer.play().catch(function () {
        playPauseButton.textContent = ">";
    });
    savePlayerState();
    uploadMusicInput.value = "";
});

audioPlayer.addEventListener("play", function () {
    playPauseButton.textContent = "||";
    playPauseButton.setAttribute("aria-label", "Pause");
    savePlayerState();
});

audioPlayer.addEventListener("pause", function () {
    playPauseButton.textContent = ">";
    playPauseButton.setAttribute("aria-label", "Play");
    savePlayerState();
});

audioPlayer.addEventListener("loadedmetadata", function () {
    totalTimeLabel.textContent = formatPlaybackTime(audioPlayer.duration);

    if (savedPlayerState && savedPlayerState.currentTrackIndex === currentTrackIndex) {
        audioPlayer.currentTime = savedPlayerState.currentTime || 0;
    }
});

audioPlayer.addEventListener("timeupdate", function () {
    updateProgressDisplay();
    savePlayerState();
});

audioPlayer.addEventListener("ended", function () {
    currentTrackIndex = (currentTrackIndex + 1) % playlist.length;
    loadTrack(currentTrackIndex);
    audioPlayer.play();
    savePlayerState();
});

trackProgress.addEventListener("input", function () {
    if (Number.isNaN(audioPlayer.duration) || audioPlayer.duration <= 0) {
        return;
    }

    audioPlayer.currentTime =
        (Number(trackProgress.value) / 100) * audioPlayer.duration;
    updateProgressDisplay();
    savePlayerState();
});

volumeSlider.addEventListener("input", function () {
    audioPlayer.volume = Number(volumeSlider.value) / 100;
    savePlayerState();
});

window.addEventListener("beforeunload", savePlayerState);
window.addEventListener("storage", function (event) {
    if (event.key === playerCommandKey) {
        runExternalPlayerCommand();
    }
});

function loadTrack(index) {
    const selectedTrack = playlist[index];

    if (!selectedTrack) {
        return;
    }

    audioPlayer.src = selectedTrack.src;
    trackName.textContent = selectedTrack.name;
    trackArtist.textContent = selectedTrack.artist;
    trackProgress.value = "0";
    currentTimeLabel.textContent = "0:00";
    totalTimeLabel.textContent = "0:00";
    renderTrackLibrary();
}

function updateProgressDisplay() {
    const duration = audioPlayer.duration;
    const currentTime = audioPlayer.currentTime;

    currentTimeLabel.textContent = formatPlaybackTime(currentTime);

    if (Number.isNaN(duration) || duration <= 0) {
        totalTimeLabel.textContent = "0:00";
        trackProgress.value = "0";
        return;
    }

    totalTimeLabel.textContent = formatPlaybackTime(duration);
    trackProgress.value = String((currentTime / duration) * 100);
}

function formatPlaybackTime(timeInSeconds) {
    if (Number.isNaN(timeInSeconds) || timeInSeconds < 0) {
        return "0:00";
    }

    const totalSeconds = Math.floor(timeInSeconds);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");

    return minutes + ":" + seconds;
}

function restorePlayerState() {
    const savedState = localStorage.getItem(playerStorageKey);

    if (!savedState) {
        return;
    }

    try {
        savedPlayerState = JSON.parse(savedState);
    } catch (error) {
        savedPlayerState = null;
        return;
    }

    if (
        typeof savedPlayerState.currentTrackIndex === "number" &&
        playlist[savedPlayerState.currentTrackIndex]
    ) {
        currentTrackIndex = savedPlayerState.currentTrackIndex;
    }

    if (typeof savedPlayerState.volume === "number") {
        volumeSlider.value = String(savedPlayerState.volume);
    }

    if (savedPlayerState.libraryExpanded) {
        playerLibrary.classList.remove("player-library-collapsed");
        playerLibraryToggle.setAttribute("aria-expanded", "true");
    }

    shouldResumePlayback = Boolean(savedPlayerState.isPlaying);
}

function savePlayerState() {
    const selectedTrack = playlist[currentTrackIndex];

    localStorage.setItem(
        playerStorageKey,
        JSON.stringify({
            currentTrackIndex: currentTrackIndex,
            currentTime: audioPlayer.currentTime || 0,
            volume: Number(volumeSlider.value),
            isPlaying: !audioPlayer.paused,
            libraryExpanded: !playerLibrary.classList.contains("player-library-collapsed"),
            trackName: selectedTrack ? selectedTrack.name : "",
            trackArtist: selectedTrack ? selectedTrack.artist : ""
        })
    );
}

function renderTrackLibrary() {
    trackLibrary.innerHTML = "";

    playlist.forEach(function (track, index) {
        const trackButton = document.createElement("button");
        trackButton.type = "button";
        trackButton.className = "track-library-item";
        trackButton.classList.toggle("active-track", index === currentTrackIndex);

        const trackTitle = document.createElement("span");
        trackTitle.className = "track-library-title";
        trackTitle.textContent = track.name;

        const trackMeta = document.createElement("span");
        trackMeta.className = "track-library-meta";
        trackMeta.textContent = track.isUploaded ? "Uploaded track" : "Built-in track";

        trackButton.appendChild(trackTitle);
        trackButton.appendChild(trackMeta);
        trackButton.addEventListener("click", function () {
            currentTrackIndex = index;
            loadTrack(currentTrackIndex);
            audioPlayer.play().catch(function () {
                playPauseButton.textContent = ">";
            });
            savePlayerState();
        });

        trackLibrary.appendChild(trackButton);
    });
}

function runExternalPlayerCommand() {
    const rawCommand = localStorage.getItem(playerCommandKey);

    if (!rawCommand) {
        return;
    }

    let parsedCommand;

    try {
        parsedCommand = JSON.parse(rawCommand);
    } catch (error) {
        return;
    }

    if (!parsedCommand || !parsedCommand.command) {
        return;
    }

    if (parsedCommand.command === "previous") {
        previousTrackButton.click();
        return;
    }

    if (parsedCommand.command === "next") {
        nextTrackButton.click();
        return;
    }

    if (parsedCommand.command === "playPause") {
        playPauseButton.click();
    }
}
