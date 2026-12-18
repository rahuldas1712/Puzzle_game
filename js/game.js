(function () {
  "use strict";

  const levels = window.PUZZLE_LEVELS || [];
  const progress = window.PuzzleProgress;
  const profile = window.PuzzleProfile;
  const utils = window.PuzzleUtils;

  if (!levels.length) return;

  const AVATAR_ICONS = {
    explorer: "🧭",
    trainer: "⚡",
    ninja: "🥷",
    hero: "🚀"
  };

  // Resolve requested level from URL (?level=1..30) and enforce sequential unlock!
  const params = new URLSearchParams(window.location.search);
  const requestedId = parseInt(params.get("level") || "1", 10);
  const currentLevel = levels.find((l) => l.id === requestedId) || levels[0];

  if (progress && !progress.isLevelUnlocked(currentLevel.id)) {
    window.location.replace("home.html?locked=" + currentLevel.id);
    return;
  }

  const MAX_HINTS = 3;
  const gridSize = currentLevel.gridSize; // Fixed per level difficulty (3x3, 4x4, or 5x5)

  // DOM Elements
  const headingEl = document.getElementById("levelHeading");
  const gridBadgeEl = document.getElementById("levelGridBadge");
  const playerChipEl = document.getElementById("gamePlayerChip");
  const prevBtn = document.getElementById("prevLevelBtn");
  const nextBtn = document.getElementById("nextLevelBtn");

  const movesEl = document.getElementById("movesValue");
  const bestCaseEl = document.getElementById("bestCaseValue");
  const matchedEl = document.getElementById("matchedValue");
  const timerEl = document.getElementById("timerValue");

  const liveZoneBadgeEl = document.getElementById("liveZoneBadge");
  const limitBarFillEl = document.getElementById("limitBarFill");

  const boardEl = document.getElementById("puzzleBoard");

  const failOverlay = document.getElementById("failOverlay");
  const failTitle = document.getElementById("failTitle");
  const failStatsText = document.getElementById("failStatsText");
  const failRetryBtn = document.getElementById("failRetryBtn");

  const refImg = document.getElementById("refImage");
  const refDiff = document.getElementById("refDifficulty");
  const personalBestEl = document.getElementById("personalBestValue");
  const refBestCaseEl = document.getElementById("refBestCase");
  const quickGridEl = document.getElementById("quickLevelsGrid");
  const unlockedCountBadgeEl = document.getElementById("unlockedCountBadge");

  const toggleSoundBtn = document.getElementById("toggleSoundBtn");
  const restartBtn = document.getElementById("restartBtn");
  const hintBtn = document.getElementById("hintBtn");

  const victoryBanner = document.getElementById("victoryBanner");
  const victoryStarsEl = document.getElementById("victoryStars");
  const victoryTitleEl = document.getElementById("victoryTitle");
  const victoryStatsEl = document.getElementById("victoryStatsText");
  const victoryRoadBtn = document.getElementById("victoryRoadBtn");
  const victoryNextBtn = document.getElementById("victoryNextBtn");

  const confettiCanvas = document.getElementById("confettiCanvas");

  // Settings & Game State
  let settings = progress ? progress.getSettings() : { soundEnabled: true };
  let board = [];
  let bestCaseMoves = 10;
  let maxMoveLimit = 40;
  const timeLimitSeconds = utils && utils.getTimeLimitSeconds
    ? utils.getTimeLimitSeconds(currentLevel.id)
    : (currentLevel.id <= 10 ? 300 : currentLevel.id <= 20 ? 450 : 600);
  let hintPath = []; // Remaining optimal/solution sequence of tile indices to click
  let moves = 0;
  let seconds = 0;
  let hintsLeft = MAX_HINTS;
  let timerHandle = null;
  let hasStarted = false;
  let isSolved = false;
  let isFailed = false;
  let hintTileIndex = -1;

  // Continuous randomized playlist across all tracks in sound/
  const SOUND_TRACKS = [
    "sound/6-Happy-Commercial-Piano.mp3",
    "sound/kulishov-game-game-music-645595.mp3",
    "sound/mondamusic-retro-arcade-game-music-491667.mp3",
    "sound/monume-game-636273.mp3",
    "sound/the_mountain-retro-game-593063.mp3"
  ];

  let trackQueue = [];
  let currentTrack = "";
  let consecutiveAudioErrors = 0;

  function refillTrackQueue() {
    trackQueue = SOUND_TRACKS.slice();
    for (let i = trackQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = trackQueue[i];
      trackQueue[i] = trackQueue[j];
      trackQueue[j] = tmp;
    }
    // Avoid immediate back-to-back repeat across reshuffles
    if (trackQueue.length > 1 && trackQueue[0] === currentTrack) {
      const swapIdx = 1 + Math.floor(Math.random() * (trackQueue.length - 1));
      const tmp = trackQueue[0];
      trackQueue[0] = trackQueue[swapIdx];
      trackQueue[swapIdx] = tmp;
    }
  }

  function nextRandomTrack() {
    if (!trackQueue.length) {
      refillTrackQueue();
    }
    currentTrack = trackQueue.shift();
    return currentTrack;
  }

  const bgMusic = new Audio();
  bgMusic.loop = false;
  bgMusic.volume = 0.45;
  bgMusic.preload = "auto";
  bgMusic.src = nextRandomTrack();

  function playCurrentOrNextTrack() {
    if (!settings.soundEnabled) return;
    if (!bgMusic.src) {
      bgMusic.src = nextRandomTrack();
    }
    try {
      const playPromise = bgMusic.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Browser blocked autoplay until next user gesture
        });
      }
    } catch (_err) {
      // Ignore audio errors
    }
  }

  function advanceRandomTrack() {
    bgMusic.src = nextRandomTrack();
    if (settings.soundEnabled) {
      playCurrentOrNextTrack();
    }
  }

  bgMusic.addEventListener("playing", () => {
    consecutiveAudioErrors = 0;
  });

  bgMusic.addEventListener("ended", () => {
    advanceRandomTrack();
  });

  bgMusic.addEventListener("error", () => {
    consecutiveAudioErrors += 1;
    if (consecutiveAudioErrors < SOUND_TRACKS.length) {
      advanceRandomTrack();
    }
  });

  function startAmbientSound() {
    if (!settings.soundEnabled) return;
    if (!bgMusic.paused) return;
    playCurrentOrNextTrack();
  }

  function stopAmbientSound() {
    try {
      if (!bgMusic.paused) {
        bgMusic.pause();
      }
    } catch (_err) {
      // Ignore audio errors
    }
  }

  function ensureAmbientPlaying() {
    if (settings.soundEnabled) {
      startAmbientSound();
    } else {
      stopAmbientSound();
    }
  }

  // Unlock looping background music on first user gesture if Sound On
  function unlockAudioOnGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest("#toggleSoundBtn")) {
      return;
    }
    if (settings.soundEnabled) {
      startAmbientSound();
    }
  }
  window.addEventListener("pointerdown", unlockAudioOnGesture, { passive: true });
  window.addEventListener("keydown", unlockAudioOnGesture, { passive: true });

  // Attempt immediate start if Sound On (succeeds after prior page navigation)
  if (settings.soundEnabled) {
    startAmbientSound();
  }

  function launchConfetti() {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext("2d");
    if (!ctx) return;

    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;

    const colors = ["#2dd4bf", "#38bdf8", "#facc15", "#ec4899", "#a855f7", "#4ade80"];
    const particles = Array.from({ length: 110 }, () => ({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * 140,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.2,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function tick() {
      frame += 1;
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.rot += p.vRot;
        if (p.y < confettiCanvas.height + 30) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive && frame < 220) {
        window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      }
    }
    window.requestAnimationFrame(tick);
  }

  function getNeighbors(idx, size) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    const list = [];
    if (r > 0) list.push(idx - size);
    if (r < size - 1) list.push(idx + size);
    if (c > 0) list.push(idx - 1);
    if (c < size - 1) list.push(idx + 1);
    return list;
  }

  function isBoardSolved(arr) {
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] !== i) return false;
    }
    return true;
  }

  // Manhattan + Linear Conflict heuristic (admissible for sliding puzzles)
  function heuristicCost(arr, size) {
    const emptyVal = size * size - 1;
    let dist = 0;

    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (v === emptyVal) continue;
      dist += Math.abs(Math.floor(i / size) - Math.floor(v / size)) + Math.abs((i % size) - (v % size));
    }

    // Row linear conflicts
    for (let r = 0; r < size; r++) {
      for (let c1 = 0; c1 < size; c1++) {
        const v1 = arr[r * size + c1];
        if (v1 === emptyVal || Math.floor(v1 / size) !== r) continue;
        for (let c2 = c1 + 1; c2 < size; c2++) {
          const v2 = arr[r * size + c2];
          if (v2 === emptyVal || Math.floor(v2 / size) !== r) continue;
          if ((v1 % size) > (v2 % size)) dist += 2;
        }
      }
    }

    // Column linear conflicts
    for (let c = 0; c < size; c++) {
      for (let r1 = 0; r1 < size; r1++) {
        const v1 = arr[r1 * size + c];
        if (v1 === emptyVal || (v1 % size) !== c) continue;
        for (let r2 = r1 + 1; r2 < size; r2++) {
          const v2 = arr[r2 * size + c];
          if (v2 === emptyVal || (v2 % size) !== c) continue;
          if (Math.floor(v1 / size) > Math.floor(v2 / size)) dist += 2;
        }
      }
    }

    return dist;
  }

  // Exact A* for 3x3 boards
  function solve3x3Optimal(startBoard) {
    const size = 3;
    const emptyVal = 8;
    const goalKey = "0,1,2,3,4,5,6,7,8";
    const startKey = startBoard.join(",");
    if (startKey === goalKey) return [];

    const open = [{ state: startBoard.slice(), empty: startBoard.indexOf(emptyVal), g: 0, f: heuristicCost(startBoard, size), path: [] }];
    const visited = new Map([[startKey, 0]]);
    let iterations = 0;

    while (open.length > 0 && iterations < 12000) {
      iterations += 1;
      let bestIdx = 0;
      for (let i = 1; i < open.length; i++) {
        if (open[i].f < open[bestIdx].f) bestIdx = i;
      }
      const curr = open.splice(bestIdx, 1)[0];

      for (const nextEmpty of getNeighbors(curr.empty, size)) {
        const nextState = curr.state.slice();
        nextState[curr.empty] = nextState[nextEmpty];
        nextState[nextEmpty] = emptyVal;

        const key = nextState.join(",");
        const nextG = curr.g + 1;
        if (visited.has(key) && visited.get(key) <= nextG) continue;
        visited.set(key, nextG);

        const nextPath = curr.path.concat(nextEmpty);
        if (key === goalKey) return nextPath;

        open.push({
          state: nextState,
          empty: nextEmpty,
          g: nextG,
          f: nextG + heuristicCost(nextState, size),
          path: nextPath
        });
      }
    }
    return null;
  }

  // Bounded IDA* for 4x4 and 5x5 boards (guarantees exact shortest path up to maxDepth within node budget)
  function solveIDAStar(startBoard, size, maxDepth) {
    const state = startBoard.slice();
    const emptyVal = size * size - 1;
    let emptyIdx = state.indexOf(emptyVal);
    let nodesVisited = 0;
    const NODE_BUDGET = 45000;
    const path = [];
    let aborted = false;

    function search(g, bound, prevEmpty) {
      nodesVisited += 1;
      if (nodesVisited > NODE_BUDGET) {
        aborted = true;
        return Infinity;
      }

      const h = heuristicCost(state, size);
      const f = g + h;
      if (f > bound) return f;
      if (h === 0) return "FOUND";

      let minExcess = Infinity;
      const curEmpty = emptyIdx;

      for (const nextEmpty of getNeighbors(curEmpty, size)) {
        if (nextEmpty === prevEmpty) continue;

        // Swap
        state[curEmpty] = state[nextEmpty];
        state[nextEmpty] = emptyVal;
        emptyIdx = nextEmpty;
        path.push(nextEmpty);

        const res = search(g + 1, bound, curEmpty);
        if (res === "FOUND") return "FOUND";
        if (aborted) {
          path.pop();
          state[nextEmpty] = state[curEmpty];
          state[curEmpty] = emptyVal;
          emptyIdx = curEmpty;
          return Infinity;
        }
        if (res < minExcess) minExcess = res;

        // Undo swap
        path.pop();
        state[nextEmpty] = state[curEmpty];
        state[curEmpty] = emptyVal;
        emptyIdx = curEmpty;
      }

      return minExcess;
    }

    let bound = heuristicCost(state, size);
    while (bound <= maxDepth) {
      const res = search(0, bound, -1);
      if (res === "FOUND") return path.slice();
      if (aborted || res === Infinity) return null;
      bound = res;
    }
    return null;
  }

  // Generates a solvable board without short cycles and computes exact/tight bestCaseMoves
  function generatePuzzleBoard() {
    const total = gridSize * gridSize;
    const emptyVal = total - 1;
    const targetSteps = currentLevel.targetScramble || (gridSize === 3 ? 12 : gridSize === 4 ? 16 : 18);

    for (let attempt = 0; attempt < 6; attempt++) {
      const arr = Array.from({ length: total }, (_, i) => i);
      let emptyIdx = emptyVal;
      const seenStates = new Set([arr.join(",")]);
      const scrambleEmptyHistory = [emptyIdx]; // positions of empty slot during scramble
      let stepsDone = 0;
      let guard = 0;

      while (stepsDone < targetSteps && guard < targetSteps * 8) {
        guard += 1;
        const neighbors = getNeighbors(emptyIdx, gridSize);
        const shuffled = neighbors.slice().sort(() => Math.random() - 0.5);
        let picked = -1;

        for (const n of shuffled) {
          arr[emptyIdx] = arr[n];
          arr[n] = emptyVal;
          const key = arr.join(",");
          if (!seenStates.has(key)) {
            seenStates.add(key);
            picked = n;
            emptyIdx = n;
            scrambleEmptyHistory.push(emptyIdx);
            stepsDone += 1;
            break;
          }
          // Revert if revisited
          arr[n] = arr[emptyIdx];
          arr[emptyIdx] = emptyVal;
        }

        if (picked === -1) break;
      }

      if (isBoardSolved(arr)) continue;

      // Fallback reversed scramble path: emptyIdx must move back through previous positions
      const fallbackSolution = [];
      for (let i = scrambleEmptyHistory.length - 2; i >= 0; i--) {
        fallbackSolution.push(scrambleEmptyHistory[i]);
      }

      let bestSolution = null;
      if (gridSize === 3) {
        bestSolution = solve3x3Optimal(arr);
      } else {
        bestSolution = solveIDAStar(arr, gridSize, fallbackSolution.length);
      }

      const finalPath = bestSolution && bestSolution.length > 0 ? bestSolution : fallbackSolution;
      if (finalPath.length >= 6) {
        return { initialBoard: arr, solutionPath: finalPath };
      }
    }

    // Guaranteed safe fallback
    const arr = Array.from({ length: total }, (_, i) => i);
    const swaps = [];
    let emptyIdx = emptyVal;
    let prev = -1;
    for (let i = 0; i < 10; i++) {
      const ns = getNeighbors(emptyIdx, gridSize).filter((n) => n !== prev);
      const n = ns[Math.floor(Math.random() * ns.length)];
      swaps.push(emptyIdx);
      arr[emptyIdx] = arr[n];
      arr[n] = emptyVal;
      prev = emptyIdx;
      emptyIdx = n;
    }
    return { initialBoard: arr, solutionPath: swaps.reverse() };
  }

  function populateLevelUI() {
    // Keep puzzle section clean and title-free!
    document.title = "Puzzle Quest 30 - Level " + currentLevel.id;
    if (headingEl) headingEl.textContent = "Level " + currentLevel.id;
    if (gridBadgeEl) gridBadgeEl.textContent = currentLevel.difficulty;

    const p = profile ? profile.get() : null;
    if (playerChipEl) {
      const icon = p && p.avatar ? (AVATAR_ICONS[p.avatar] || "🧭") : "🧭";
      playerChipEl.textContent = icon + " " + (p && p.name ? p.name : "Explorer");
    }

    // Navigation buttons respecting sequential lock
    if (prevBtn) {
      if (currentLevel.id > 1) {
        prevBtn.href = "game.html?level=" + (currentLevel.id - 1);
        prevBtn.classList.remove("disabled");
      } else {
        prevBtn.href = "home.html";
        prevBtn.classList.add("disabled");
      }
    }

    syncNextLevelButtons();

    if (refImg) {
      refImg.src = currentLevel.image;
      refImg.alt = "Level " + currentLevel.id + " reference image";
    }
    if (refDiff) refDiff.textContent = currentLevel.difficulty;

    updateBestDisplay();
    renderQuickLevels();
  }

  function syncNextLevelButtons() {
    const hasNext = currentLevel.id < levels.length;
    const nextUnlocked = hasNext && progress ? progress.isLevelUnlocked(currentLevel.id + 1) : false;

    if (nextBtn) {
      if (hasNext && nextUnlocked) {
        nextBtn.href = "game.html?level=" + (currentLevel.id + 1);
        nextBtn.classList.remove("disabled");
        nextBtn.title = "Go to Level " + (currentLevel.id + 1);
      } else {
        nextBtn.href = "#locked";
        nextBtn.classList.add("disabled");
        nextBtn.title = hasNext ? "Solve Level " + currentLevel.id + " to unlock" : "Final level";
      }
    }

    if (victoryNextBtn) {
      if (hasNext) {
        victoryNextBtn.href = "game.html?level=" + (currentLevel.id + 1);
        victoryNextBtn.textContent = "Next: Lv. " + (currentLevel.id + 1) + " \u2192";
      } else {
        victoryNextBtn.href = "home.html";
        victoryNextBtn.textContent = "Finish Quest \u2192";
      }
    }

    if (victoryRoadBtn) {
      victoryRoadBtn.href = "home.html";
    }
  }

  function updateBestDisplay() {
    if (!personalBestEl || !progress) return;
    const rec = progress.getLevel(currentLevel.id);
    personalBestEl.textContent = rec && rec.bestMoves != null ? rec.bestMoves + " mv" : "--";
  }

  function renderQuickLevels() {
    if (!quickGridEl) return;
    const highest = progress ? progress.getHighestUnlockedLevel() : 1;
    if (unlockedCountBadgeEl) {
      unlockedCountBadgeEl.textContent = highest + " / " + levels.length + " Open";
    }

    quickGridEl.innerHTML = "";
    for (const lvl of levels) {
      const rec = progress ? progress.getLevel(lvl.id) : null;
      const isSolvedLvl = Boolean(rec && rec.solved);
      const isUnlocked = progress ? progress.isLevelUnlocked(lvl.id) : lvl.id === 1;

      const el = document.createElement(isUnlocked ? "a" : "div");
      if (isUnlocked) {
        el.href = "game.html?level=" + lvl.id;
      }
      el.className =
        "quick-lvl-pill" +
        (lvl.id === currentLevel.id ? " active" : "") +
        (isSolvedLvl ? " done" : "") +
        (!isUnlocked ? " locked" : "");
      el.title = isUnlocked ? "Level " + lvl.id : "Locked - Complete Level " + (lvl.id - 1);
      el.innerHTML =
        '<img src="' + lvl.image + '" alt="Level ' + lvl.id + '" loading="lazy" />' +
        "<span>" + (isUnlocked ? "Lv." + lvl.id + (isSolvedLvl ? " \u2713" : "") : "🔒 " + lvl.id) + "</span>";
      quickGridEl.appendChild(el);
    }
  }

  function stopTimer() {
    if (timerHandle) {
      window.clearInterval(timerHandle);
      timerHandle = null;
    }
  }

  function startTimer() {
    if (timerHandle) return;
    timerHandle = window.setInterval(() => {
      if (isSolved || isFailed) {
        stopTimer();
        return;
      }
      seconds += 1;
      updateStatsUI();
      if (seconds >= timeLimitSeconds) {
        failLevel("time");
      }
    }, 1000);
  }

  function syncHintButton() {
    if (!hintBtn) return;
    if (isSolved || isFailed || hintsLeft <= 0) {
      hintBtn.disabled = true;
      hintBtn.textContent = hintsLeft <= 0 ? "Hint (0 left)" : "Hint (" + hintsLeft + " left)";
    } else {
      hintBtn.disabled = false;
      hintBtn.textContent = "Hint (" + hintsLeft + " left)";
    }
  }

  function initBoard() {
    stopTimer();
    isSolved = false;
    isFailed = false;
    hasStarted = false;
    moves = 0;
    seconds = 0;
    hintsLeft = MAX_HINTS;
    hintTileIndex = -1;

    const generated = generatePuzzleBoard();
    board = generated.initialBoard;
    hintPath = generated.solutionPath.slice();
    bestCaseMoves = hintPath.length;
    const thresholds = utils.getStarThresholds(bestCaseMoves);
    maxMoveLimit = thresholds.maxLimit;

    if (bestCaseEl) bestCaseEl.textContent = bestCaseMoves + " mv";
    if (refBestCaseEl) refBestCaseEl.textContent = bestCaseMoves + " mv";

    if (victoryBanner) victoryBanner.classList.add("hidden");
    if (failOverlay) failOverlay.classList.add("hidden");
    if (boardEl) boardEl.classList.remove("solved-complete");

    syncHintButton();
    updateStatsUI();
    renderBoard();
  }

  function updateStatsUI() {
    const total = gridSize * gridSize;
    const nonEmptyCount = total - 1;
    let matched = 0;
    for (let i = 0; i < total; i++) {
      if (board[i] !== total - 1 && board[i] === i) {
        matched += 1;
      }
    }

    if (movesEl) {
      movesEl.textContent = moves + " / " + maxMoveLimit;
      movesEl.classList.toggle("danger", moves > utils.getStarThresholds(bestCaseMoves).twoStarMax);
    }
    if (timerEl) {
      timerEl.textContent = utils.formatTime(seconds) + " / " + utils.formatTime(timeLimitSeconds);
      timerEl.classList.toggle("danger", timeLimitSeconds - seconds <= 30);
    }
    if (matchedEl) matchedEl.textContent = matched + "/" + nonEmptyCount;

    // Update live 3x/6x/8x star meter
    const thresholds = utils.getStarThresholds(bestCaseMoves);
    const pct = Math.min(100, Math.round((moves / thresholds.maxLimit) * 100));
    const overTime = seconds >= timeLimitSeconds;
    const hitMoveLimit = isFailed && moves >= thresholds.maxLimit;
    if (limitBarFillEl) {
      limitBarFillEl.style.width = pct + "%";
      if (overTime || hitMoveLimit || moves > thresholds.maxLimit) {
        limitBarFillEl.style.backgroundColor = "#ef4444";
      } else if (moves > thresholds.twoStarMax) {
        limitBarFillEl.style.backgroundColor = "#fb923c";
      } else if (moves > thresholds.threeStarMax) {
        limitBarFillEl.style.backgroundColor = "#facc15";
      } else {
        limitBarFillEl.style.backgroundColor = "#2dd4bf";
      }
    }

    if (liveZoneBadgeEl) {
      liveZoneBadgeEl.className = "zone-badge ";
      if (overTime) {
        liveZoneBadgeEl.className += "zone-fail";
        liveZoneBadgeEl.textContent = "Time's Up";
      } else if (hitMoveLimit || moves > thresholds.maxLimit) {
        liveZoneBadgeEl.className += "zone-fail";
        liveZoneBadgeEl.textContent = "Limit Reached";
      } else if (moves > thresholds.twoStarMax) {
        liveZoneBadgeEl.className += "zone-1";
        liveZoneBadgeEl.textContent = "1\u2605 Zone (" + (thresholds.maxLimit - moves) + " left)";
      } else if (moves > thresholds.threeStarMax) {
        liveZoneBadgeEl.className += "zone-2";
        liveZoneBadgeEl.textContent = "2\u2605 Zone";
      } else {
        liveZoneBadgeEl.className += "zone-3";
        liveZoneBadgeEl.textContent = "3\u2605 Zone";
      }
    }
  }

  function renderBoard() {
    if (!boardEl) return;
    const total = gridSize * gridSize;
    const emptyVal = total - 1;
    const emptyIdx = board.indexOf(emptyVal);
    const emptyRow = Math.floor(emptyIdx / gridSize);
    const emptyCol = emptyIdx % gridSize;

    boardEl.style.gridTemplateColumns = "repeat(" + gridSize + ", 1fr)";
    boardEl.style.gridTemplateRows = "repeat(" + gridSize + ", 1fr)";
    boardEl.innerHTML = "";

    const bgSizePct = gridSize * 100 + "% " + gridSize * 100 + "%";

    for (let i = 0; i < total; i++) {
      const val = board[i];
      const tile = document.createElement("button");
      tile.type = "button";
      tile.setAttribute("role", "gridcell");

      const origRow = Math.floor(val / gridSize);
      const origCol = val % gridSize;
      const bgPos =
        ((origCol / (gridSize - 1)) * 100) + "% " + ((origRow / (gridSize - 1)) * 100) + "%";

      if (val === emptyVal) {
        tile.className = "tile empty" + (isSolved ? " revealed-final" : "");
        tile.disabled = true;
        tile.setAttribute("aria-label", isSolved ? "Completed corner piece" : "Empty slot");
        if (isSolved) {
          tile.style.backgroundImage = "url('" + currentLevel.image + "')";
          tile.style.backgroundSize = bgSizePct;
          tile.style.backgroundPosition = bgPos;
        }
      } else {
        const r = Math.floor(i / gridSize);
        const c = i % gridSize;
        const isMovable = !isSolved && !isFailed && (r === emptyRow || c === emptyCol);
        const isCorrect = val === i;
        tile.className =
          "tile" +
          (isMovable ? " movable" : "") +
          (isCorrect ? " correct" : "") +
          (i === hintTileIndex ? " hint-target" : "");

        tile.style.backgroundImage = "url('" + currentLevel.image + "')";
        tile.style.backgroundSize = bgSizePct;
        tile.style.backgroundPosition = bgPos;
        tile.setAttribute("aria-label", "Tile " + (val + 1));

        if (!isSolved && !isFailed) {
          tile.addEventListener("click", () => handleTileClick(i));
        }
      }

      boardEl.appendChild(tile);
    }
  }

  function applySingleSwap(tileIdx) {
    const emptyVal = gridSize * gridSize - 1;
    const emptyIdx = board.indexOf(emptyVal);
    if (!getNeighbors(emptyIdx, gridSize).includes(tileIdx)) return false;

    board[emptyIdx] = board[tileIdx];
    board[tileIdx] = emptyVal;
    moves += 1;

    // Keep hintPath synchronized with exact state
    if (hintPath.length > 0 && hintPath[0] === tileIdx) {
      hintPath.shift();
    } else {
      hintPath.unshift(emptyIdx);
    }
    return true;
  }

  function handleTileClick(clickedIdx) {
    if (isSolved || isFailed) return;

    const emptyVal = gridSize * gridSize - 1;
    const emptyIdx = board.indexOf(emptyVal);
    if (clickedIdx === emptyIdx) return;

    const r1 = Math.floor(clickedIdx / gridSize);
    const c1 = clickedIdx % gridSize;
    const r2 = Math.floor(emptyIdx / gridSize);
    const c2 = emptyIdx % gridSize;

    if (r1 !== r2 && c1 !== c2) return;

    if (!hasStarted) {
      hasStarted = true;
      startTimer();
    }

    hintTileIndex = -1;

    const step =
      r1 === r2
        ? c1 < c2 ? -1 : 1
        : r1 < r2 ? -gridSize : gridSize;

    let cursor = emptyIdx + step;
    const path = [];
    while (true) {
      path.push(cursor);
      if (cursor === clickedIdx) break;
      cursor += step;
    }

    for (const idx of path) {
      applySingleSwap(idx);
      if (isBoardSolved(board) && moves <= maxMoveLimit) {
        break;
      }
      if (moves > maxMoveLimit) {
        break;
      }
    }

    updateStatsUI();

    if (isBoardSolved(board) && moves <= maxMoveLimit) {
      renderBoard();
      completePuzzle();
      return;
    }

    if (moves >= maxMoveLimit) {
      failLevel("moves");
      return;
    }

    renderBoard();
  }

  function failLevel(reason) {
    isFailed = true;
    stopTimer();
    updateStatsUI();
    syncHintButton();
    renderBoard();

    if (failTitle) {
      failTitle.textContent = reason === "time" ? "Time's Up!" : "Move Limit Reached!";
    }
    if (failStatsText) {
      if (reason === "time") {
        failStatsText.textContent =
          "You hit the " +
          utils.formatTime(timeLimitSeconds) +
          " time limit on Level " +
          currentLevel.id +
          ". Retry to unlock the next level!";
      } else {
        failStatsText.textContent =
          "You hit the 8\u00D7 limit of " +
          maxMoveLimit +
          " moves (Best case: " +
          bestCaseMoves +
          "). Retry to clear Level " +
          currentLevel.id +
          "!";
      }
    }
    if (failOverlay) failOverlay.classList.remove("hidden");
  }

  function completePuzzle() {
    isSolved = true;
    stopTimer();
    syncHintButton();

    if (boardEl) boardEl.classList.add("solved-complete");
    renderBoard();

    let stars = 1;
    let newlyUnlocked = null;
    if (progress) {
      const res = progress.saveResult(currentLevel.id, {
        moves,
        seconds,
        bestCase: bestCaseMoves
      });
      stars = res.earnedStars;
      newlyUnlocked = res.newlyUnlockedLevel;
    } else {
      stars = utils.computeStars(moves, bestCaseMoves);
    }

    const p = profile ? profile.get() : null;
    const playerName = p && p.name ? p.name : "Explorer";

    if (victoryStarsEl) {
      victoryStarsEl.innerHTML =
        "\u2605".repeat(stars) +
        '<span style="color:#334155">' +
        "\u2605".repeat(3 - stars) +
        "</span>";
    }
    if (victoryTitleEl) {
      victoryTitleEl.textContent = newlyUnlocked
        ? "Level " + currentLevel.id + " Cleared! Level " + newlyUnlocked + " Unlocked!"
        : "Awesome, " + playerName + "! Level " + currentLevel.id + " Solved!";
    }
    if (victoryStatsEl) {
      victoryStatsEl.textContent =
        "Solved in " +
        moves +
        " moves (Best Case: " +
        bestCaseMoves +
        ", Limit: " +
        maxMoveLimit +
        ") \u2022 Time: " +
        utils.formatTime(seconds) +
        ".";
    }
    if (victoryBanner) victoryBanner.classList.remove("hidden");

    updateBestDisplay();
    syncNextLevelButtons();
    renderQuickLevels();
    launchConfetti();
  }

  // Limited Hints (3 per level)
  function triggerHint() {
    if (isSolved || isFailed || hintsLeft <= 0) return;

    // Try finding true optimal next move for 3x3 or short-distance 4x4/5x5
    let nextSteps = null;
    if (gridSize === 3) {
      nextSteps = solve3x3Optimal(board);
    } else if (hintPath.length > 0) {
      const ida = solveIDAStar(board, gridSize, Math.min(hintPath.length, 22));
      if (ida && ida.length > 0) nextSteps = ida;
    }

    if (nextSteps && nextSteps.length > 0) {
      hintPath = nextSteps;
    }

    if (!hintPath.length) return;

    hintsLeft -= 1;
    hintTileIndex = hintPath[0];
    syncHintButton();
    renderBoard();
  }

  // Toggle Continuous Static Sound
  function syncSoundButton() {
    if (!toggleSoundBtn) return;
    toggleSoundBtn.setAttribute("aria-pressed", String(settings.soundEnabled));
    toggleSoundBtn.textContent = settings.soundEnabled ? "Sound On" : "Sound Off";
  }
  syncSoundButton();
  if (toggleSoundBtn) {
    toggleSoundBtn.addEventListener("click", () => {
      settings.soundEnabled = !settings.soundEnabled;
      if (progress) progress.saveSettings({ soundEnabled: settings.soundEnabled });
      syncSoundButton();
      ensureAmbientPlaying();
    });
  }

  // Action Buttons
  if (restartBtn) restartBtn.addEventListener("click", initBoard);
  if (failRetryBtn) failRetryBtn.addEventListener("click", initBoard);
  if (hintBtn) hintBtn.addEventListener("click", triggerHint);

  // Keyboard Navigation (Arrow Keys & WASD)
  window.addEventListener("keydown", (e) => {
    if (isSolved || isFailed) return;
    const emptyIdx = board.indexOf(gridSize * gridSize - 1);
    const r = Math.floor(emptyIdx / gridSize);
    const c = emptyIdx % gridSize;
    let targetIdx = -1;

    switch (e.key) {
      case "ArrowUp":
      case "w":
      case "W":
        if (r < gridSize - 1) targetIdx = emptyIdx + gridSize;
        break;
      case "ArrowDown":
      case "s":
      case "S":
        if (r > 0) targetIdx = emptyIdx - gridSize;
        break;
      case "ArrowLeft":
      case "a":
      case "A":
        if (c < gridSize - 1) targetIdx = emptyIdx + 1;
        break;
      case "ArrowRight":
      case "d":
      case "D":
        if (c > 0) targetIdx = emptyIdx - 1;
        break;
      default:
        return;
    }

    if (targetIdx !== -1) {
      e.preventDefault();
      handleTileClick(targetIdx);
    }
  });

  // Touch Swipe Support on Board
  let touchStartX = 0;
  let touchStartY = 0;
  if (boardEl) {
    boardEl.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    boardEl.addEventListener(
      "touchend",
      (e) => {
        if (isSolved || isFailed || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;

        const emptyIdx = board.indexOf(gridSize * gridSize - 1);
        const r = Math.floor(emptyIdx / gridSize);
        const c = emptyIdx % gridSize;
        let targetIdx = -1;

        if (Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0 && c < gridSize - 1) targetIdx = emptyIdx + 1;
          else if (dx > 0 && c > 0) targetIdx = emptyIdx - 1;
        } else {
          if (dy < 0 && r < gridSize - 1) targetIdx = emptyIdx + gridSize;
          else if (dy > 0 && r > 0) targetIdx = emptyIdx - gridSize;
        }

        if (targetIdx !== -1) {
          handleTileClick(targetIdx);
        }
      },
      { passive: true }
    );
  }

  populateLevelUI();
  initBoard();
})();
