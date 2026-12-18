(function () {
  "use strict";

  const levels = window.PUZZLE_LEVELS || [];
  const progress = window.PuzzleProgress;
  const profile = window.PuzzleProfile;

  const previewEl = document.getElementById("splashPreview");
  const showcaseChipEl = document.getElementById("showcaseChip");
  const loadingFillEl = document.getElementById("loadingFill");
  const loadingLabelEl = document.getElementById("loadingLabel");
  const loadingPctEl = document.getElementById("loadingPct");

  const loginForm = document.getElementById("loginForm");
  const loginHeaderText = document.getElementById("loginHeaderText");
  const nameInputRow = document.getElementById("nameInputRow");
  const nameInput = document.getElementById("playerNameInput");
  const returningBanner = document.getElementById("returningBanner");
  const returningNameEl = document.getElementById("returningName");
  const switchUserBtn = document.getElementById("switchUserBtn");
  const loginErrorEl = document.getElementById("loginError");
  const quickBtn = document.getElementById("quickPlayBtn");
  const avatarBtns = Array.from(document.querySelectorAll(".avatar-opt"));
  const bgCanvas = document.getElementById("splashBgCanvas");

  let selectedAvatar = "explorer";
  let editingName = true;

  // 1. Floating Particle Starfield + Dynamic Lightning Bolts Background
  function initParticles() {
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      bgCanvas.width = window.innerWidth;
      bgCanvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const colors = ["#2dd4bf", "#38bdf8", "#facc15", "#ec4899", "#a855f7"];
    const particles = Array.from({ length: 56 }, () => ({
      x: Math.random() * bgCanvas.width,
      y: Math.random() * bgCanvas.height,
      r: 1.5 + Math.random() * 2.8,
      vx: (Math.random() - 0.5) * 0.55,
      vy: -0.25 - Math.random() * 0.65,
      alpha: 0.25 + Math.random() * 0.55,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let activeBolts = [];
    let tickCount = 0;

    function spawnLightning() {
      const startX = Math.random() * bgCanvas.width;
      const pts = [{ x: startX, y: 0 }];
      let x = startX;
      let y = 0;
      const segs = 6 + Math.floor(Math.random() * 4);
      const stepY = (bgCanvas.height * (0.45 + Math.random() * 0.35)) / segs;
      for (let i = 0; i < segs; i++) {
        x += (Math.random() - 0.5) * 90;
        y += stepY;
        pts.push({ x, y });
      }
      activeBolts.push({
        pts,
        life: 1,
        color: Math.random() > 0.45 ? "#38bdf8" : "#facc15"
      });
    }

    function draw() {
      tickCount += 1;
      ctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = bgCanvas.height + 10;
          p.x = Math.random() * bgCanvas.width;
        }
        if (p.x < -10) p.x = bgCanvas.width + 10;
        if (p.x > bgCanvas.width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }

      if (tickCount % 115 === 20 || (tickCount === 18)) {
        spawnLightning();
      }

      activeBolts = activeBolts.filter((b) => b.life > 0.04);
      for (const b of activeBolts) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(b.pts[0].x, b.pts[0].y);
        for (let i = 1; i < b.pts.length; i++) {
          ctx.lineTo(b.pts[i].x, b.pts[i].y);
        }
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.globalAlpha = b.life * 0.72;
        ctx.stroke();
        ctx.restore();
        b.life *= 0.88;
      }

      ctx.globalAlpha = 1;
      window.requestAnimationFrame(draw);
    }
    window.requestAnimationFrame(draw);
  }

  // 2. Smooth 0 -> 100% Loading Bar Animation
  function initLoader() {
    if (!loadingFillEl || !loadingPctEl || !loadingLabelEl) return;
    let pct = 0;
    const steps = [
      "Loading 30 character worlds...",
      "Preparing adventure chapters...",
      "Calibrating star thresholds...",
      "Ready to play!"
    ];
    const timer = window.setInterval(() => {
      pct = Math.min(100, pct + 5);
      loadingFillEl.style.width = pct + "%";
      loadingPctEl.textContent = pct + "%";
      const msgIdx = Math.min(steps.length - 1, Math.floor((pct / 100) * (steps.length - 0.01)));
      loadingLabelEl.textContent = steps[msgIdx];
      if (pct >= 100) {
        window.clearInterval(timer);
      }
    }, 55);
  }

  // 3. Profile & Avatar State
  function syncProfileUI() {
    const existing = profile ? profile.get() : null;
    const highest = progress ? progress.getHighestUnlockedLevel() : 1;

    if (quickBtn) {
      quickBtn.textContent = "Quick Play Lv. " + highest;
    }

    if (existing && existing.name) {
      selectedAvatar = existing.avatar || "explorer";
      editingName = false;
      if (loginHeaderText) loginHeaderText.textContent = "Explorer Logged In • Level " + highest;
      if (returningNameEl) returningNameEl.textContent = existing.name;
      if (returningBanner) returningBanner.classList.remove("hidden");
      if (nameInputRow) nameInputRow.classList.add("hidden");
      if (nameInput) nameInput.value = existing.name;
    } else {
      editingName = true;
      if (loginHeaderText) loginHeaderText.textContent = "Player Login • Start at Level 1";
      if (returningBanner) returningBanner.classList.add("hidden");
      if (nameInputRow) nameInputRow.classList.remove("hidden");
    }

    avatarBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-avatar") === selectedAvatar);
    });
  }

  avatarBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedAvatar = btn.getAttribute("data-avatar") || "explorer";
      avatarBtns.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  if (switchUserBtn) {
    switchUserBtn.addEventListener("click", () => {
      editingName = true;
      if (returningBanner) returningBanner.classList.add("hidden");
      if (nameInputRow) nameInputRow.classList.remove("hidden");
      if (loginHeaderText) loginHeaderText.textContent = "Switch Explorer Profile";
      if (nameInput) {
        nameInput.focus();
        nameInput.select();
      }
    });
  }

  function submitAndNavigate(targetUrl) {
    if (loginErrorEl) loginErrorEl.classList.add("hidden");
    const existing = profile ? profile.get() : null;
    let finalName = existing && !editingName ? existing.name : (nameInput ? nameInput.value.trim() : "");

    if (!finalName) {
      if (loginErrorEl) loginErrorEl.classList.remove("hidden");
      if (nameInput) nameInput.focus();
      return;
    }

    if (profile) {
      profile.save(finalName, selectedAvatar);
    }
    window.location.href = targetUrl;
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      submitAndNavigate("home.html");
    });
  }

  if (quickBtn) {
    quickBtn.addEventListener("click", () => {
      const highest = progress ? progress.getHighestUnlockedLevel() : 1;
      submitAndNavigate("game.html?level=" + highest);
    });
  }

  // 4. Animated 3x3 Character Showcase Board
  function initShowcase() {
    if (!previewEl || !levels.length) return;

    const showcaseLevels = [levels[0], levels[1], levels[2], levels[5], levels[18], levels[19]].filter(Boolean);
    const size = 3;
    const total = 9;
    let board = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    let lastEmpty = -1;
    let idx = 0;

    function renderMiniBoard() {
      const lvl = showcaseLevels[idx];
      if (showcaseChipEl) {
        showcaseChipEl.textContent = lvl.character + " \u2022 Lv. " + lvl.id;
      }
      previewEl.innerHTML = "";
      for (let i = 0; i < total; i++) {
        const val = board[i];
        const cell = document.createElement("div");
        if (val === total - 1) {
          cell.className = "mini-tile empty-slot";
        } else {
          const origRow = Math.floor(val / size);
          const origCol = val % size;
          cell.className = "mini-tile";
          cell.style.backgroundImage = "url('" + lvl.image + "')";
          cell.style.backgroundPosition =
            (origCol / (size - 1)) * 100 + "% " + (origRow / (size - 1)) * 100 + "%";
        }
        previewEl.appendChild(cell);
      }
    }

    function step() {
      const emptyIdx = board.indexOf(total - 1);
      const r = Math.floor(emptyIdx / size);
      const c = emptyIdx % size;
      const neighbors = [];
      if (r > 0) neighbors.push(emptyIdx - size);
      if (r < size - 1) neighbors.push(emptyIdx + size);
      if (c > 0) neighbors.push(emptyIdx - 1);
      if (c < size - 1) neighbors.push(emptyIdx + 1);
      const choices = neighbors.filter((n) => n !== lastEmpty);
      const pick = choices[Math.floor(Math.random() * choices.length)] ?? neighbors[0];
      lastEmpty = emptyIdx;
      board[emptyIdx] = board[pick];
      board[pick] = total - 1;
      renderMiniBoard();
    }

    for (let s = 0; s < 5; s++) step();
    renderMiniBoard();

    let ticks = 0;
    window.setInterval(() => {
      ticks += 1;
      if (ticks % 7 === 0) {
        idx = (idx + 1) % showcaseLevels.length;
      }
      step();
    }, 620);
  }

  initParticles();
  initLoader();
  syncProfileUI();
  initShowcase();
})();
