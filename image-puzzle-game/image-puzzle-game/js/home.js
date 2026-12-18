(function () {
  "use strict";

  const levels = window.PUZZLE_LEVELS || [];
  const progress = window.PuzzleProgress;
  const profile = window.PuzzleProfile;
  const utils = window.PuzzleUtils;

  const AVATAR_ICONS = {
    explorer: "🧭",
    trainer: "⚡",
    ninja: "🥷",
    hero: "🚀"
  };

  // Header & Banner DOM
  const headerAvatarEl = document.getElementById("headerAvatarIcon");
  const headerNameEl = document.getElementById("headerPlayerName");
  const summaryTextEl = document.getElementById("progressSummaryText");
  const navPlayLink = document.getElementById("navPlayLink");
  const editProfileBtn = document.getElementById("editProfileBtn");
  const resetBtn = document.getElementById("resetProgressBtn");

  const zoneKickerEl = document.getElementById("zoneKicker");
  const milestoneHeadlineEl = document.getElementById("milestoneHeadline");
  const milestoneSubtextEl = document.getElementById("milestoneSubtext");
  const roadProgressFillEl = document.getElementById("roadProgressFill");
  const roadProgressLabelEl = document.getElementById("roadProgressLabel");
  const nextStageImgEl = document.getElementById("nextStageImg");
  const nextStageGridEl = document.getElementById("nextStageGrid");
  const heroPlayBtn = document.getElementById("heroPlayBtn");

  // Road Map DOM
  const roadStageEl = document.getElementById("roadStage");
  const roadSvgEl = document.getElementById("roadSvg");
  const roadZonesEl = document.getElementById("roadZones");
  const roadNodesEl = document.getElementById("roadNodes");
  const explorerActorEl = document.getElementById("explorerActor");
  const explorerNameTagEl = document.getElementById("explorerNameTag");
  const locateBtn = document.getElementById("locateExplorerBtn");
  const zoneTabs = Array.from(document.querySelectorAll(".zone-tab"));

  // Toast & Modal DOM
  const roadToastEl = document.getElementById("roadToast");
  const celebrateCanvas = document.getElementById("homeCelebrateCanvas");
  const profileModal = document.getElementById("profileModal");
  const profileModalForm = document.getElementById("profileModalForm");
  const modalNameInput = document.getElementById("modalNameInput");
  const modalErrorEl = document.getElementById("modalError");
  const modalCancelBtn = document.getElementById("modalCancelBtn");
  const modalAvatars = Array.from(document.querySelectorAll(".m-avatar"));

  let modalSelectedAvatar = "explorer";
  let toastTimer = null;
  let cachedPoints = [];
  let cachedSegmentPaths = [];
  let isWalkingAnimation = false;

  function showToast(msg) {
    if (!roadToastEl) return;
    roadToastEl.textContent = msg;
    roadToastEl.classList.remove("hidden");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      roadToastEl.classList.add("hidden");
    }, 4200);
  }

  function launchConfetti() {
    if (!celebrateCanvas) return;
    const ctx = celebrateCanvas.getContext("2d");
    if (!ctx) return;

    celebrateCanvas.width = window.innerWidth;
    celebrateCanvas.height = window.innerHeight;
    const colors = ["#2dd4bf", "#38bdf8", "#facc15", "#ec4899", "#a855f7"];
    const particles = Array.from({ length: 85 }, () => ({
      x: Math.random() * celebrateCanvas.width,
      y: -20 - Math.random() * 120,
      w: 6 + Math.random() * 6,
      h: 7 + Math.random() * 7,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.18,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function tick() {
      frame += 1;
      ctx.clearRect(0, 0, celebrateCanvas.width, celebrateCanvas.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.06;
        p.rot += p.vRot;
        if (p.y < celebrateCanvas.height + 24) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive && frame < 180) {
        window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, celebrateCanvas.width, celebrateCanvas.height);
      }
    }
    window.requestAnimationFrame(tick);
  }

  function getPlayerInfo() {
    const p = profile ? profile.get() : null;
    return {
      name: p && p.name ? p.name : "Explorer",
      avatar: p && p.avatar ? p.avatar : "explorer"
    };
  }

  function renderHeaderAndMilestone() {
    if (!progress || !levels.length) return;
    const summary = progress.getSummary();
    const player = getPlayerInfo();
    const highest = summary.highestUnlocked;
    const currentLevelObj = levels.find((l) => l.id === highest) || levels[0];

    if (headerAvatarEl) headerAvatarEl.textContent = AVATAR_ICONS[player.avatar] || "🧭";
    if (headerNameEl) headerNameEl.textContent = player.name;
    if (summaryTextEl) {
      summaryTextEl.textContent =
        "Lv. " +
        highest +
        " \u2022 " +
        summary.solvedCount +
        "/" +
        summary.totalLevels +
        " Solved \u2022 " +
        summary.totalStars +
        "/" +
        summary.maxStars +
        " \u2605";
    }

    if (navPlayLink) {
      navPlayLink.href = "game.html?level=" + highest;
      navPlayLink.textContent = "Play Lv. " + highest;
    }

    const stageLabel =
      highest <= 10
        ? "Stage 1 \u2022 3\u00D73 Starter Grid"
        : highest <= 20
          ? "Stage 2 \u2022 4\u00D74 Challenger Grid"
          : "Stage 3 \u2022 5\u00D75 Master Grid";

    if (zoneKickerEl) zoneKickerEl.textContent = stageLabel;

    if (milestoneHeadlineEl) {
      if (summary.allCompleted) {
        milestoneHeadlineEl.textContent =
          "Champion " + player.name + "! You completed all 30 levels!";
      } else if (highest === 1) {
        milestoneHeadlineEl.textContent =
          "Welcome, " + player.name + "! You are on Level 1";
      } else {
        milestoneHeadlineEl.textContent =
          "Great job, " + player.name + "! You reached Level " + highest;
      }
    }

    if (milestoneSubtextEl) {
      milestoneSubtextEl.textContent = summary.allCompleted
        ? "Replay any stage along the road to earn 3 stars on all 30 characters!"
        : "Complete Level " +
          highest +
          " within 4\u00D7 best-case moves to extend the road and unlock Level " +
          Math.min(30, highest + 1) +
          ".";
    }

    const pct = Math.round((summary.solvedCount / summary.totalLevels) * 100);
    if (roadProgressFillEl) roadProgressFillEl.style.width = pct + "%";
    if (roadProgressLabelEl) {
      roadProgressLabelEl.textContent = summary.solvedCount + " / " + summary.totalLevels + " Cleared";
    }

    if (nextStageImgEl) {
      nextStageImgEl.src = currentLevelObj.image;
      nextStageImgEl.alt = "Level " + currentLevelObj.id;
    }
    if (nextStageGridEl) {
      nextStageGridEl.textContent = currentLevelObj.gridSize + "\u00D7" + currentLevelObj.gridSize;
    }
    if (heroPlayBtn) {
      heroPlayBtn.href = "game.html?level=" + highest;
      heroPlayBtn.textContent = "Play Level " + highest + " \u2192";
    }

    if (explorerNameTagEl) {
      explorerNameTagEl.textContent = player.name + " \u2022 Lv. " + highest;
    }
  }

  function renderStarsHTML(starsCount) {
    let html = "";
    for (let i = 1; i <= 3; i++) {
      html += i <= starsCount ? "<span>&#9733;</span>" : '<span class="dim">&#9733;</span>';
    }
    return html;
  }

  function computeLayoutPoints(width) {
    const isNarrow = width < 600;
    const stepY = isNarrow ? 160 : 168;
    const ampX = isNarrow ? width * 0.23 : Math.min(265, width * 0.27);
    const centerX = width / 2;

    let extraY = 0;
    const points = [];
    const zonePositions = [];

    for (let i = 0; i < levels.length; i++) {
      const lvl = levels[i];
      if (lvl.id === 1) {
        zonePositions.push({ y: 26, text: "Stage 1 (Levels 1\u201310) \u2022 3\u00D73 Easy Grid" });
        extraY += 46;
      } else if (lvl.id === 11) {
        extraY += 68;
        zonePositions.push({ y: 95 + i * stepY + extraY - 72, text: "Stage 2 (Levels 11\u201320) \u2022 4\u00D74 Challenger Grid" });
      } else if (lvl.id === 21) {
        extraY += 68;
        zonePositions.push({ y: 95 + i * stepY + extraY - 72, text: "Stage 3 (Levels 21\u201330) \u2022 5\u00D75 Master Grid" });
      }

      const x = centerX + Math.sin(i * 0.85) * ampX;
      const y = 95 + i * stepY + extraY;
      points.push({ x, y, level: lvl });
    }

    const totalHeight = points[points.length - 1].y + 135;
    return { points, zonePositions, totalHeight };
  }

  function buildSegmentD(p1, p2) {
    const midY = (p1.y + p2.y) / 2;
    return "M " + p1.x + " " + p1.y + " C " + p1.x + " " + midY + ", " + p2.x + " " + midY + ", " + p2.x + " " + p2.y;
  }

  function placeExplorerAt(levelId) {
    if (!explorerActorEl || !cachedPoints.length) return;
    const pt = cachedPoints[Math.max(0, Math.min(cachedPoints.length - 1, levelId - 1))];
    const offsetX = pt.x > roadStageEl.clientWidth * 0.62 ? -64 : 64;
    explorerActorEl.style.left = pt.x + offsetX + "px";
    explorerActorEl.style.top = pt.y + 8 + "px";
  }

  function animateExplorerWalk(fromLevel, toLevel) {
    if (!explorerActorEl || !cachedPoints.length || fromLevel >= toLevel) {
      placeExplorerAt(toLevel);
      return;
    }

    const player = getPlayerInfo();
    const segPath = cachedSegmentPaths[fromLevel - 1];
    if (!segPath || typeof segPath.getTotalLength !== "function") {
      placeExplorerAt(toLevel);
      return;
    }

    isWalkingAnimation = true;
    const totalLen = segPath.getTotalLength();

    // Animate glowing road segment extending forward
    segPath.style.strokeDasharray = String(totalLen);
    segPath.style.strokeDashoffset = String(totalLen);
    segPath.getBoundingClientRect();
    segPath.style.transition = "stroke-dashoffset 1.3s cubic-bezier(0.22, 1, 0.36, 1)";
    segPath.style.strokeDashoffset = "0";

    // Scroll target area smoothly into view
    const targetPt = cachedPoints[toLevel - 1];
    const targetAbsTop = roadStageEl.getBoundingClientRect().top + window.scrollY + targetPt.y - window.innerHeight * 0.45;
    window.scrollTo({ top: Math.max(0, targetAbsTop), behavior: "smooth" });

    explorerActorEl.classList.add("walking");
    if (explorerNameTagEl) {
      explorerNameTagEl.textContent = player.name + " \u2192 Lv. " + toLevel;
    }

    const duration = 1350;
    const start = performance.now();

    function stepAnim(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pt = segPath.getPointAtLength(eased * totalLen);

      const offsetX = pt.x > roadStageEl.clientWidth * 0.62 ? -60 : 60;
      explorerActorEl.style.left = pt.x + offsetX + "px";
      explorerActorEl.style.top = pt.y + 8 + "px";

      if (t < 1) {
        window.requestAnimationFrame(stepAnim);
      } else {
        explorerActorEl.classList.remove("walking");
        isWalkingAnimation = false;
        placeExplorerAt(toLevel);
        if (explorerNameTagEl) {
          explorerNameTagEl.textContent = player.name + " \u2022 Lv. " + toLevel;
        }
        launchConfetti();
        showToast("🎉 Awesome " + player.name + "! You reached Level " + toLevel + "!");
      }
    }

    window.requestAnimationFrame(stepAnim);
  }

  function renderAdventureRoad(animateFromLevel, animateToLevel) {
    if (!roadStageEl || !roadSvgEl || !roadNodesEl || !roadZonesEl) return;

    const width = Math.max(300, roadStageEl.clientWidth);
    const { points, zonePositions, totalHeight } = computeLayoutPoints(width);
    cachedPoints = points;
    cachedSegmentPaths = [];

    roadStageEl.style.height = totalHeight + "px";
    roadSvgEl.setAttribute("viewBox", "0 0 " + width + " " + totalHeight);
    roadSvgEl.setAttribute("width", String(width));
    roadSvgEl.setAttribute("height", String(totalHeight));

    const highest = progress ? progress.getHighestUnlockedLevel() : 1;

    // SVG Definitions for glowing road
    const svgNS = "http://www.w3.org/2000/svg";
    roadSvgEl.innerHTML =
      '<defs>' +
        '<linearGradient id="activeRoadGrad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0%" stop-color="#2dd4bf"/>' +
          '<stop offset="50%" stop-color="#38bdf8"/>' +
          '<stop offset="100%" stop-color="#facc15"/>' +
        '</linearGradient>' +
        '<filter id="roadGlow" x="-20%" y="-20%" width="140%" height="140%">' +
          '<feGaussianBlur stdDeviation="5" result="blur"/>' +
          '<feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>' +
        '</filter>' +
      '</defs>';

    // Draw base locked road segments + active lit road segments
    for (let i = 0; i < points.length - 1; i++) {
      const d = buildSegmentD(points[i], points[i + 1]);

      // Outer road bed
      const bed = document.createElementNS(svgNS, "path");
      bed.setAttribute("d", d);
      bed.setAttribute("fill", "none");
      bed.setAttribute("stroke", "#0f2242");
      bed.setAttribute("stroke-width", "24");
      bed.setAttribute("stroke-linecap", "round");
      roadSvgEl.appendChild(bed);

      // Dashed future track
      const dash = document.createElementNS(svgNS, "path");
      dash.setAttribute("d", d);
      dash.setAttribute("fill", "none");
      dash.setAttribute("stroke", "#27477a");
      dash.setAttribute("stroke-width", "4");
      dash.setAttribute("stroke-dasharray", "10 10");
      roadSvgEl.appendChild(dash);

      // Lit road for unlocked path segments (i+1 < highest)
      const segLevel = i + 1;
      if (segLevel < highest) {
        const activePath = document.createElementNS(svgNS, "path");
        activePath.setAttribute("d", d);
        activePath.setAttribute("fill", "none");
        activePath.setAttribute("stroke", "url(#activeRoadGrad)");
        activePath.setAttribute("stroke-width", "8");
        activePath.setAttribute("stroke-linecap", "round");
        activePath.setAttribute("filter", "url(#roadGlow)");
        roadSvgEl.appendChild(activePath);
        cachedSegmentPaths[i] = activePath;
      }
    }

    // Zone banners
    roadZonesEl.innerHTML = "";
    for (const z of zonePositions) {
      const div = document.createElement("div");
      div.className = "zone-divider";
      div.style.top = z.y + "px";
      div.textContent = z.text;
      roadZonesEl.appendChild(div);
    }

    // Level Nodes
    roadNodesEl.innerHTML = "";
    for (const pt of points) {
      const lvl = pt.level;
      const rec = progress ? progress.getLevel(lvl.id) : null;
      const isSolved = Boolean(rec && rec.solved);
      const isUnlocked = progress ? progress.isLevelUnlocked(lvl.id) : lvl.id === 1;
      const isCurrent = lvl.id === highest && !isSolved;

      const node = document.createElement("a");
      node.href = isUnlocked ? "game.html?level=" + lvl.id : "#locked";
      node.className =
        "road-node" +
        (isSolved ? " solved" : "") +
        (isCurrent ? " current" : "") +
        (!isUnlocked ? " locked" : "");
      node.style.left = pt.x + "px";
      node.style.top = pt.y + "px";
      node.setAttribute("data-level", String(lvl.id));

      if (!isUnlocked) {
        node.addEventListener("click", (e) => {
          e.preventDefault();
          node.classList.remove("shake");
          void node.offsetWidth;
          node.classList.add("shake");
          showToast("🔒 Complete Level " + (lvl.id - 1) + " first to unlock Level " + lvl.id + "!");
        });
      }

      const starsHTML = isSolved
        ? '<div class="node-stars">' + renderStarsHTML(rec.stars || 1) + "</div>"
        : "";

      const subText = isSolved
        ? (rec.bestMoves != null ? "Best: " + rec.bestMoves + " mv" : "Cleared")
        : isUnlocked
          ? '<span class="node-play-tag">PLAY NOW</span>'
          : '<span class="node-sub">Locked</span>';

      node.innerHTML =
        '<div class="node-circle">' +
          '<img src="' + lvl.image + '" alt="Level ' + lvl.id + '" loading="lazy" />' +
          (!isUnlocked ? '<div class="node-lock-overlay" aria-hidden="true">🔒</div>' : "") +
          '<span class="node-level-pill">Lv.' + lvl.id + "</span>" +
          '<span class="node-grid-pill">' + lvl.gridSize + "\u00D7" + lvl.gridSize + "</span>" +
        "</div>" +
        '<div class="node-label-card">' +
          '<div class="node-title">' + (isUnlocked ? lvl.title : "Level " + lvl.id) + "</div>" +
          starsHTML +
          subText +
        "</div>";

      roadNodesEl.appendChild(node);
    }

    if (animateFromLevel && animateToLevel) {
      placeExplorerAt(animateFromLevel);
      window.setTimeout(() => {
        animateExplorerWalk(animateFromLevel, animateToLevel);
      }, 280);
    } else if (!isWalkingAnimation) {
      placeExplorerAt(highest);
    }
  }

  function scrollToLevel(levelId, instant) {
    const pt = cachedPoints[levelId - 1];
    if (!pt || !roadStageEl) return;
    const absTop = roadStageEl.getBoundingClientRect().top + window.scrollY + pt.y - window.innerHeight * 0.42;
    window.scrollTo({
      top: Math.max(0, absTop),
      behavior: instant ? "auto" : "smooth"
    });
  }

  // Zone jump buttons
  zoneTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      zoneTabs.forEach((t) => t.classList.toggle("active", t === tab));
      const target = parseInt(tab.getAttribute("data-target-level") || "1", 10);
      scrollToLevel(target, false);
    });
  });

  if (locateBtn) {
    locateBtn.addEventListener("click", () => {
      const highest = progress ? progress.getHighestUnlockedLevel() : 1;
      scrollToLevel(highest, false);
    });
  }

  // Profile Modal
  function openProfileModal(allowCancel) {
    if (!profileModal) return;
    const current = getPlayerInfo();
    modalSelectedAvatar = current.avatar;
    modalAvatars.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-avatar") === modalSelectedAvatar);
    });
    if (modalNameInput) {
      modalNameInput.value = profile && profile.hasProfile() ? current.name : "";
    }
    if (modalErrorEl) modalErrorEl.classList.add("hidden");
    if (modalCancelBtn) modalCancelBtn.classList.toggle("hidden", !allowCancel);
    profileModal.classList.remove("hidden");
    if (modalNameInput) modalNameInput.focus();
  }

  modalAvatars.forEach((btn) => {
    btn.addEventListener("click", () => {
      modalSelectedAvatar = btn.getAttribute("data-avatar") || "explorer";
      modalAvatars.forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  if (editProfileBtn) {
    editProfileBtn.addEventListener("click", () => openProfileModal(true));
  }

  if (modalCancelBtn && profileModal) {
    modalCancelBtn.addEventListener("click", () => {
      profileModal.classList.add("hidden");
    });
  }

  if (profileModalForm) {
    profileModalForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = modalNameInput ? modalNameInput.value.trim() : "";
      if (!val) {
        if (modalErrorEl) modalErrorEl.classList.remove("hidden");
        return;
      }
      if (profile) {
        profile.save(val, modalSelectedAvatar);
      }
      if (profileModal) profileModal.classList.add("hidden");
      renderHeaderAndMilestone();
      showToast("Welcome, " + val + "! Your adventure road is ready.");
    });
  }

  // Reset stats
  if (resetBtn && progress) {
    resetBtn.addEventListener("click", () => {
      if (window.confirm("Reset all 30 levels back to Level 1?")) {
        progress.resetAll();
        renderHeaderAndMilestone();
        renderAdventureRoad(null, null);
        scrollToLevel(1, false);
        showToast("Progress reset! Start your journey from Level 1.");
      }
    });
  }

  // Handle locked redirect message (?locked=N)
  const params = new URLSearchParams(window.location.search);
  const lockedParam = parseInt(params.get("locked") || "0", 10);

  // Initialize
  renderHeaderAndMilestone();
  const transition = progress ? progress.consumeRoadTransition() : null;
  renderAdventureRoad(
    transition ? transition.fromLevel : null,
    transition ? transition.toLevel : null
  );

  if (!transition) {
    const highest = progress ? progress.getHighestUnlockedLevel() : 1;
    if (highest > 1) {
      window.setTimeout(() => scrollToLevel(highest, true), 60);
    }
  }

  if (lockedParam > 1) {
    showToast("🔒 Level " + lockedParam + " is locked! Complete Level " + (lockedParam - 1) + " first.");
  }

  if (profile && !profile.hasProfile()) {
    openProfileModal(false);
  }

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!isWalkingAnimation) {
        renderAdventureRoad(null, null);
      }
    }, 150);
  });
})();
