(function () {
  "use strict";

  const levels = window.PUZZLE_LEVELS || [];
  const progress = window.PuzzleProgress;
  const profile = window.PuzzleProfile;

  const AVATAR_ICONS = {
    explorer: "🧭",
    trainer: "⚡",
    ninja: "🥷",
    hero: "🚀"
  };

  // Header & Fixed HUD DOM
  const headerAvatarEl = document.getElementById("headerAvatarIcon");
  const headerNameEl = document.getElementById("headerPlayerName");
  const summaryTextEl = document.getElementById("progressSummaryText");
  const rankBadgeEl = document.getElementById("playerRankBadge");
  const navPlayLink = document.getElementById("navPlayLink");
  const editProfileBtn = document.getElementById("editProfileBtn");
  const resetBtn = document.getElementById("resetProgressBtn");

  const zoneKickerEl = document.getElementById("zoneKicker");
  const milestoneHeadlineEl = document.getElementById("milestoneHeadline");
  const milestoneSubtextEl = document.getElementById("milestoneSubtext");
  const roadProgressFillEl = document.getElementById("roadProgressFill");
  const roadProgressLabelEl = document.getElementById("roadProgressLabel");
  const nextStageImgEl = document.getElementById("nextStageImg");
  const heroPlayBtn = document.getElementById("heroPlayBtn");

  // Scrollable Map DOM
  const mapScrollEl = document.getElementById("mapScrollArea");
  const roadStageEl = document.getElementById("roadStage");
  const worldBiomesEl = document.getElementById("worldBiomes");
  const roadSceneryEl = document.getElementById("roadScenery");
  const roadSvgEl = document.getElementById("roadSvg");
  const roadZonesEl = document.getElementById("roadZones");
  const roadNodesEl = document.getElementById("roadNodes");
  const explorerActorEl = document.getElementById("explorerActor");
  const explorerNameTagEl = document.getElementById("explorerNameTag");
  const locateBtn = document.getElementById("locateExplorerBtn");
  const runDemoBtn = document.getElementById("runDemoBtn");
  const openStatsBtn = document.getElementById("openStatsBtn");
  const zoneTabs = Array.from(document.querySelectorAll(".zone-tab"));

  // Toast & Modals DOM
  const roadToastEl = document.getElementById("roadToast");
  const celebrateCanvas = document.getElementById("homeCelebrateCanvas");
  const statsModal = document.getElementById("statsModal");
  const statsModalIcon = document.getElementById("statsModalIcon");
  const statsModalTitle = document.getElementById("statsModalTitle");
  const statsModalSubtitle = document.getElementById("statsModalSubtitle");
  const statModalSolved = document.getElementById("statModalSolved");
  const statModalStars = document.getElementById("statModalStars");
  const statModalRank = document.getElementById("statModalRank");
  const statModalChapter = document.getElementById("statModalChapter");
  const chapterChecklistEl = document.getElementById("chapterChecklist");
  const closeStatsModalBtn = document.getElementById("closeStatsModalBtn");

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
    const colors = ["#2dd4bf", "#38bdf8", "#facc15", "#ef4444", "#a855f7"];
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

  function getRankTitle(solvedCount) {
    if (solvedCount >= 30) return { icon: "👑", label: "Quest Legend" };
    if (solvedCount >= 20) return { icon: "🏔️", label: "Alpine Master" };
    if (solvedCount >= 10) return { icon: "🌊", label: "River Voyager" };
    return { icon: "🌱", label: "Meadow Scout" };
  }

  function renderHeaderAndMilestone() {
    if (!progress || !levels.length) return;
    const summary = progress.getSummary();
    const player = getPlayerInfo();
    const highest = summary.highestUnlocked;
    const currentLevelObj = levels.find((l) => l.id === highest) || levels[0];
    const rank = getRankTitle(summary.solvedCount);

    if (headerAvatarEl) headerAvatarEl.textContent = AVATAR_ICONS[player.avatar] || "🧭";
    if (headerNameEl) headerNameEl.textContent = player.name;
    if (rankBadgeEl) rankBadgeEl.textContent = rank.icon + " " + rank.label;
    if (summaryTextEl) {
      summaryTextEl.textContent =
        "Lv. " + highest + " \u2022 " +
        summary.solvedCount + "/" + summary.totalLevels + " \u2022 " +
        summary.totalStars + "/" + summary.maxStars + " \u2605";
    }

    if (navPlayLink) {
      navPlayLink.href = "game.html?level=" + highest;
      navPlayLink.textContent = "Play Lv. " + highest;
    }

    const stageLabel =
      highest <= 10
        ? "Part 1 \u2022 Sunny Meadow"
        : highest <= 20
          ? "Part 2 \u2022 River Valley"
          : "Part 3 \u2022 Snowy Peaks";

    if (zoneKickerEl) zoneKickerEl.textContent = stageLabel;

    if (milestoneHeadlineEl) {
      if (summary.allCompleted) {
        milestoneHeadlineEl.textContent = "Champion " + player.name + " \u2022 All 30 Cleared!";
      } else {
        milestoneHeadlineEl.textContent = player.name + " \u2022 Reached Level " + highest;
      }
    }

    if (milestoneSubtextEl) {
      milestoneSubtextEl.textContent = summary.allCompleted
        ? "Replay any stage along the road to earn 3 stars!"
        : "Complete Level " + highest + " within 8\u00D7 moves and the time limit to run forward!";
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
    if (heroPlayBtn) {
      heroPlayBtn.href = "game.html?level=" + highest;
      heroPlayBtn.textContent = "Play Lv. " + highest + " \u2192";
    }

    if (explorerNameTagEl) {
      explorerNameTagEl.textContent = player.name + " \u2022 Lv. " + highest;
    }

    zoneTabs.forEach((tab) => {
      const target = parseInt(tab.getAttribute("data-target-level") || "1", 10);
      const isCurrentZone =
        (target === 1 && highest <= 10) ||
        (target === 11 && highest >= 11 && highest <= 20) ||
        (target === 21 && highest >= 21);
      tab.classList.toggle("active", isCurrentZone);
    });
  }

  function openStatsModal(customTitle, customIcon, customSub) {
    if (!statsModal || !progress) return;
    const summary = progress.getSummary();
    const rank = getRankTitle(summary.solvedCount);
    const highest = summary.highestUnlocked;

    if (statsModalIcon) statsModalIcon.textContent = customIcon || rank.icon;
    if (statsModalTitle) statsModalTitle.textContent = customTitle || "Adventure Progress";
    if (statsModalSubtitle) {
      statsModalSubtitle.textContent = customSub || "Your journey across all 3 puzzle chapters.";
    }
    if (statModalSolved) statModalSolved.textContent = summary.solvedCount + " / " + summary.totalLevels;
    if (statModalStars) statModalStars.textContent = summary.totalStars + " / " + summary.maxStars + " \u2605";
    if (statModalRank) statModalRank.textContent = rank.label;
    if (statModalChapter) {
      statModalChapter.textContent = highest <= 10 ? "Part 1: Meadow" : highest <= 20 ? "Part 2: River" : "Part 3: Snow";
    }

    if (chapterChecklistEl) {
      const countSolved = (start, end) => {
        let c = 0;
        for (let i = start; i <= end; i++) {
          if (progress.isLevelSolved(i)) c += 1;
        }
        return c;
      };
      const p1 = countSolved(1, 10);
      const p2 = countSolved(11, 20);
      const p3 = countSolved(21, 30);

      chapterChecklistEl.innerHTML =
        '<div class="chapter-check-row"><span>🌿 Part 1: Sunny Meadow</span><span>' + p1 + ' / 10</span></div>' +
        '<div class="chapter-check-row"><span>🌉 Part 2: River Valley</span><span>' + (highest >= 11 ? p2 + ' / 10' : '🔒 Closed') + "</span></div>" +
        '<div class="chapter-check-row"><span>🏔️ Part 3: Snowy Peaks</span><span>' + (highest >= 21 ? p3 + ' / 10' : '🔒 Closed') + "</span></div>";
    }

    statsModal.classList.remove("hidden");
  }

  function renderCrownStarsHTML(starsEarned) {
    const classes = ["left", "mid", "right"];
    let html = '<div class="node-stars-crown" aria-hidden="true">';
    for (let i = 1; i <= 3; i++) {
      const dimClass = i <= starsEarned ? "" : " dim";
      html += '<span class="crown-star ' + classes[i - 1] + dimClass + '">&#9733;</span>';
    }
    html += "</div>";
    return html;
  }

  /**
   * Bottom-to-Top 3-Chapter Layout with generous non-overlapping spacing at Chapter Gates!
   */
  function computeLayoutPoints(width) {
    const isNarrow = width < 560;
    const stepY = isNarrow ? 106 : 116;
    const ampX = isNarrow ? width * 0.27 : Math.min(220, width * 0.21);
    const centerX = width / 2;

    const rawFromBottom = [];
    let extraY = 0;

    for (let i = 0; i < levels.length; i++) {
      const lvl = levels[i];

      // Generous 175px separation between Chapters so Dotted Gate & Chapter Title NEVER overlap Level tiles!
      if (lvl.id === 11 || lvl.id === 21) {
        extraY += 175;
      }

      // Clean perpendicular river & stone bridge crossing between Level 13 and Level 14
      if (lvl.id === 14) {
        extraY += 100;
      }

      let x;
      if (lvl.id === 13) {
        x = centerX - 16;
      } else if (lvl.id === 14) {
        x = centerX + 16;
      } else {
        x = centerX + Math.sin(i * 0.92 + 0.35) * ampX;
      }

      const offsetFromBottom = 120 + i * stepY + extraY;
      rawFromBottom.push({ x, offsetFromBottom, level: lvl });
    }

    const totalHeight = rawFromBottom[rawFromBottom.length - 1].offsetFromBottom + 165;

    const points = rawFromBottom.map((item) => ({
      x: item.x,
      y: totalHeight - item.offsetFromBottom,
      level: item.level
    }));

    // Exact non-overlapping boundary lines:
    // div1Y sits well above Lv 10 (points[9].y - 102) and well below Part 2 banner (div1Y - 66)
    const div1Y = points[9].y - 105;
    const div2Y = points[19].y - 105;

    return { points, div1Y, div2Y, totalHeight };
  }

  function buildSegmentD(p1, p2) {
    const midY = (p1.y + p2.y) / 2;
    return "M " + p1.x + " " + p1.y + " C " + p1.x + " " + midY + ", " + p2.x + " " + midY + ", " + p2.x + " " + p2.y;
  }

  /* Full-Width Illustrated Terrain Sections (No Empty Side Margins!) */
  function renderChapterBiomes(div1Y, div2Y, totalHeight, highest) {
    if (!worldBiomesEl) return;

    const part2Open = highest >= 11;
    const part3Open = highest >= 21;

    const snowH = div2Y;
    const valleyH = div1Y - div2Y;
    const meadowH = totalHeight - div1Y;

    const snowTerrainSVG =
      '<svg class="chapter-terrain-svg" viewBox="0 0 1200 ' + Math.round(snowH) + '" preserveAspectRatio="none">' +
        '<defs>' +
          '<linearGradient id="snowSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#87bdd8"/><stop offset="30%" stop-color="#6fa86d"/><stop offset="100%" stop-color="#79be4c"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="1200" height="' + Math.round(snowH) + '" fill="url(#snowSky)"/>' +
        '<path d="M-20 140 Q200 35 440 120 Q720 190 980 75 Q1120 40 1220 110 L1220 0 L-20 0 Z" fill="#dbeafe" opacity="0.58"/>' +
        '<path d="M-20 290 Q280 210 560 295 T1220 265 L1220 440 Q900 490 540 435 T-20 470 Z" fill="#f8fafc"/>' +
        '<path d="M-20 455 Q300 420 620 465 T1220 435 L1220 485 Q900 515 540 475 T-20 495 Z" fill="#cfe6f5"/>' +
        '<path d="M-20 710 Q340 635 720 735 T1220 700 L1220 880 Q860 940 440 860 T-20 910 Z" fill="#f8fafc"/>' +
        '<path d="M-20 895 Q360 855 740 905 T1220 875 L1220 925 Q860 965 440 900 T-20 940 Z" fill="#cfe6f5"/>' +
        '<path d="M-20 1120 Q340 1055 720 1140 T1220 1100 L1220 1300 L-20 1300 Z" fill="#f4fbff"/>' +
      "</svg>";

    const valleyTerrainSVG =
      '<svg class="chapter-terrain-svg" viewBox="0 0 1200 ' + Math.round(valleyH) + '" preserveAspectRatio="none">' +
        '<defs>' +
          '<linearGradient id="valleyGrass" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#76b843"/><stop offset="50%" stop-color="#86c943"/><stop offset="100%" stop-color="#92d348"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="1200" height="' + Math.round(valleyH) + '" fill="url(#valleyGrass)"/>' +
        '<path d="M-20 200 Q300 130 640 210 T1220 175 L1220 380 Q880 430 500 355 T-20 395 Z" fill="#6bab3c" opacity="0.48"/>' +
        '<path d="M-20 760 Q360 675 760 770 T1220 730 L1220 960 Q820 1020 400 940 T-20 985 Z" fill="#9fe052" opacity="0.52"/>' +
        '<path d="M60 75 Q240 20 440 70 Q290 120 110 105 Z" fill="#f4fbff" opacity="0.68"/>' +
      "</svg>";

    const meadowTerrainSVG =
      '<svg class="chapter-terrain-svg" viewBox="0 0 1200 ' + Math.round(meadowH) + '" preserveAspectRatio="none">' +
        '<defs>' +
          '<linearGradient id="meadowGrass" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#8ccf42"/><stop offset="50%" stop-color="#9dd94d"/><stop offset="100%" stop-color="#84c438"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="1200" height="' + Math.round(meadowH) + '" fill="url(#meadowGrass)"/>' +
        '<path d="M-20 220 Q300 145 660 230 T1220 190 L1220 420 Q840 470 460 390 T-20 430 Z" fill="#77b732" opacity="0.44"/>' +
        '<path d="M-20 700 Q340 620 720 710 T1220 670 L1220 920 Q820 980 420 900 T-20 945 Z" fill="#aee65c" opacity="0.46"/>' +
        '<path d="M-20 1120 Q360 1050 760 1140 T1220 1100 L1220 1380 L-20 1380 Z" fill="#78b733" opacity="0.4"/>' +
      "</svg>";

    worldBiomesEl.innerHTML =
      '<div class="chapter-band chapter-snow ' + (part3Open ? "is-open" : "is-closed") + '" style="top:0;height:' + snowH + 'px;">' +
        snowTerrainSVG +
      "</div>" +
      '<div class="chapter-band chapter-valley ' + (part2Open ? "is-open" : "is-closed") + '" style="top:' + div2Y + "px;height:" + valleyH + 'px;">' +
        valleyTerrainSVG +
      "</div>" +
      '<div class="chapter-band chapter-meadow is-open" style="top:' + div1Y + "px;height:" + meadowH + 'px;">' +
        meadowTerrainSVG +
      "</div>";
  }

  /* Rich Full-Width Cartoon Houses, Windmill, River, Bridge, Snowman, Cabin, Castle & Nature */
  function createSceneryHTML(points, width) {
    const parts = [];

    // 1. River & Stone-and-Timber Bridge between Level 13 (index 12) and Level 14 (index 13)
    if (points[12] && points[13]) {
      const riverY = (points[12].y + points[13].y) / 2;
      const bridgeX = (points[12].x + points[13].x) / 2;

      parts.push(
        '<svg class="river-ribbon" style="top:' + riverY + 'px" viewBox="0 0 1200 120" preserveAspectRatio="none">' +
          '<defs>' +
            '<linearGradient id="riverWater" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#198cd4"/><stop offset="50%" stop-color="#2bb5f4"/><stop offset="100%" stop-color="#1479bd"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<path d="M-20 66 Q 260 28, 600 56 T 1220 40 L 1220 98 Q 880 114, 580 90 T -20 108 Z" fill="#6b9f38" opacity="0.55" />' +
          '<path d="M-20 72 Q 260 34, 600 60 T 1220 46 L 1220 90 Q 880 104, 580 84 T -20 100 Z" fill="url(#riverWater)" />' +
          '<path d="M80 78 Q 180 62 290 72 M840 68 Q 950 56 1080 64" stroke="#bae6fd" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.85" />' +
          '<ellipse cx="210" cy="76" rx="18" ry="8" fill="#94a3b8" stroke="#475569" stroke-width="2" />' +
          '<ellipse cx="960" cy="70" rx="16" ry="7" fill="#94a3b8" stroke="#475569" stroke-width="2" />' +
        "</svg>"
      );

      parts.push(
        '<div class="bridge-under" style="left:' + bridgeX + "px;top:" + riverY + 'px;">' +
          '<svg width="96" height="94" viewBox="0 0 96 94">' +
            '<rect x="20" y="6" width="56" height="82" rx="6" fill="#b78852" stroke="#6b4423" stroke-width="3" />' +
            '<line x1="22" y1="22" x2="74" y2="22" stroke="#7c522b" stroke-width="2.5" />' +
            '<line x1="22" y1="38" x2="74" y2="38" stroke="#7c522b" stroke-width="2.5" />' +
            '<line x1="22" y1="54" x2="74" y2="54" stroke="#7c522b" stroke-width="2.5" />' +
            '<line x1="22" y1="70" x2="74" y2="70" stroke="#7c522b" stroke-width="2.5" />' +
          "</svg>" +
        "</div>"
      );

      parts.push(
        '<div class="bridge-rails" style="left:' + bridgeX + "px;top:" + riverY + 'px;">' +
          '<svg width="96" height="94" viewBox="0 0 96 94">' +
            '<rect x="12" y="4" width="12" height="86" rx="5" fill="#cbd5e1" stroke="#475569" stroke-width="2.5" />' +
            '<rect x="72" y="4" width="12" height="86" rx="5" fill="#cbd5e1" stroke="#475569" stroke-width="2.5" />' +
            '<circle cx="18" cy="10" r="6" fill="#e2e8f0" stroke="#475569" stroke-width="2" />' +
            '<circle cx="18" cy="84" r="6" fill="#e2e8f0" stroke="#475569" stroke-width="2" />' +
            '<circle cx="78" cy="10" r="6" fill="#e2e8f0" stroke="#475569" stroke-width="2" />' +
            '<circle cx="78" cy="84" r="6" fill="#e2e8f0" stroke="#475569" stroke-width="2" />' +
          "</svg>" +
        "</div>"
      );
    }

    // Illustrated SVG Library
    const oakTree =
      '<svg width="86" height="92" viewBox="0 0 86 92">' +
        '<ellipse cx="43" cy="84" rx="24" ry="6" fill="rgba(0,0,0,0.18)"/>' +
        '<path d="M37 52 L35 83 Q43 86 51 83 L49 52 Z" fill="#7c4a21"/>' +
        '<circle cx="43" cy="36" r="24" fill="#3f8f29"/>' +
        '<circle cx="25" cy="42" r="16" fill="#4da635"/>' +
        '<circle cx="61" cy="42" r="16" fill="#357a22"/>' +
        '<circle cx="43" cy="24" r="18" fill="#63bd46"/>' +
      "</svg>";

    const snowPine =
      '<svg width="84" height="96" viewBox="0 0 84 96">' +
        '<ellipse cx="42" cy="88" rx="22" ry="6" fill="rgba(0,0,0,0.16)"/>' +
        '<rect x="36" y="64" width="12" height="24" rx="3" fill="#6b4a2b"/>' +
        '<polygon points="12,70 42,30 72,70" fill="#2d6a3e"/>' +
        '<polygon points="18,48 42,14 66,48" fill="#3a824d"/>' +
        '<path d="M26 30 L42 12 L58 30 Q48 25 42 29 Q34 25 26 30 Z" fill="#ffffff"/>' +
        '<path d="M18 52 Q30 42 42 46 Q54 42 66 52 Q54 48 42 52 Q30 48 18 52 Z" fill="#f1f5f9"/>' +
      "</svg>";

    const cottage =
      '<svg width="108" height="98" viewBox="0 0 108 98">' +
        '<ellipse cx="54" cy="90" rx="40" ry="6" fill="rgba(0,0,0,0.16)"/>' +
        '<rect x="72" y="18" width="12" height="22" rx="2" fill="#b91c1c"/>' +
        '<circle class="chimney-smoke" cx="78" cy="11" r="5" fill="rgba(255,255,255,0.65)"/>' +
        '<polygon points="12,48 54,14 96,48" fill="#ef4444" stroke="#7f1d1d" stroke-width="2.5"/>' +
        '<rect x="22" y="48" width="64" height="40" rx="5" fill="#fef3c7" stroke="#92400e" stroke-width="2.5"/>' +
        '<rect x="45" y="60" width="18" height="28" rx="3" fill="#92400e"/>' +
        '<rect x="28" y="57" width="12" height="12" rx="2" fill="#38bdf8" stroke="#0369a1" stroke-width="1.5"/>' +
        '<rect x="68" y="57" width="12" height="12" rx="2" fill="#38bdf8" stroke="#0369a1" stroke-width="1.5"/>' +
      "</svg>";

    const windmill =
      '<svg width="100" height="114" viewBox="0 0 100 114">' +
        '<ellipse cx="50" cy="106" rx="28" ry="6" fill="rgba(0,0,0,0.16)"/>' +
        '<polygon points="34,104 42,34 58,34 66,104" fill="#fef2f2" stroke="#991b1b" stroke-width="2.5"/>' +
        '<polygon points="38,34 50,18 62,34" fill="#ef4444"/>' +
        '<rect x="44" y="78" width="12" height="26" rx="4" fill="#7c2d12"/>' +
        '<g class="windmill-blades">' +
          '<rect x="47" y="4" width="6" height="64" rx="3" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>' +
          '<rect x="18" y="33" width="64" height="6" rx="3" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>' +
        '</g>' +
        '<circle cx="50" cy="36" r="5" fill="#facc15" stroke="#78350f" stroke-width="2"/>' +
      "</svg>";

    const tentAndFire =
      '<svg width="106" height="78" viewBox="0 0 106 78">' +
        '<ellipse cx="42" cy="70" rx="32" ry="5" fill="rgba(0,0,0,0.16)"/>' +
        '<polygon points="10,68 42,16 74,68" fill="#f97316" stroke="#9a3412" stroke-width="2.5"/>' +
        '<polygon points="32,68 42,36 52,68" fill="#431407"/>' +
        '<circle cx="84" cy="64" r="9" fill="#78350f"/>' +
        '<path d="M84 44 Q92 54 84 64 Q76 54 84 44 Z" fill="#facc15"/>' +
      "</svg>";

    const snowman =
      '<svg width="74" height="92" viewBox="0 0 74 92">' +
        '<ellipse cx="37" cy="84" rx="20" ry="5" fill="rgba(0,0,0,0.14)"/>' +
        '<circle cx="37" cy="64" r="18" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>' +
        '<circle cx="37" cy="40" r="13" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>' +
        '<rect x="26" y="49" width="22" height="5" rx="2.5" fill="#ef4444"/>' +
        '<rect x="28" y="18" width="18" height="11" rx="2" fill="#1e293b"/>' +
        '<rect x="23" y="27" width="28" height="4" rx="2" fill="#1e293b"/>' +
        '<polygon points="37,39 48,42 37,44" fill="#f97316"/>' +
        '<circle cx="33" cy="36" r="1.8" fill="#0f172a"/><circle cx="40" cy="36" r="1.8" fill="#0f172a"/>' +
      "</svg>";

    const skiCabin =
      '<svg width="114" height="100" viewBox="0 0 114 100">' +
        '<ellipse cx="57" cy="92" rx="42" ry="6" fill="rgba(0,0,0,0.16)"/>' +
        '<polygon points="10,48 57,12 104,48" fill="#7c4a21"/>' +
        '<path d="M10 48 L57 12 L104 48 L96 42 L57 18 L18 42 Z" fill="#ffffff"/>' +
        '<rect x="22" y="48" width="70" height="40" rx="5" fill="#9a6b3e" stroke="#5c3a1e" stroke-width="2.5"/>' +
        '<rect x="48" y="60" width="18" height="28" rx="3" fill="#451a03"/>' +
        '<rect x="28" y="57" width="14" height="14" rx="2" fill="#fde047" stroke="#78350f" stroke-width="1.5"/>' +
        '<rect x="72" y="57" width="14" height="14" rx="2" fill="#fde047" stroke="#78350f" stroke-width="1.5"/>' +
      "</svg>";

    const summitCastle =
      '<svg width="124" height="116" viewBox="0 0 124 116">' +
        '<ellipse cx="62" cy="108" rx="46" ry="7" fill="rgba(0,0,0,0.2)"/>' +
        '<rect x="18" y="44" width="20" height="62" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>' +
        '<polygon points="14,44 28,22 42,44" fill="#2563eb"/>' +
        '<rect x="86" y="44" width="20" height="62" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>' +
        '<polygon points="82,44 96,22 110,44" fill="#2563eb"/>' +
        '<rect x="38" y="52" width="48" height="54" fill="#e2e8f0" stroke="#475569" stroke-width="2"/>' +
        '<polygon points="34,52 62,20 90,52" fill="#ef4444"/>' +
        '<rect x="52" y="76" width="20" height="30" rx="10" fill="#78350f"/>' +
        '<line x1="62" y1="6" x2="62" y2="20" stroke="#0f172a" stroke-width="2.5"/>' +
        '<polygon points="62,6 82,11 62,16" fill="#facc15"/>' +
      "</svg>";

    const bushGreen =
      '<svg width="74" height="46" viewBox="0 0 74 46">' +
        '<ellipse cx="37" cy="40" rx="28" ry="5" fill="rgba(0,0,0,0.14)"/>' +
        '<circle cx="22" cy="28" r="13" fill="#46962f"/><circle cx="38" cy="22" r="16" fill="#5ab33e"/><circle cx="54" cy="28" r="12" fill="#3a8026"/>' +
      "</svg>";

    const bushSnow =
      '<svg width="76" height="48" viewBox="0 0 76 48">' +
        '<ellipse cx="38" cy="42" rx="28" ry="5" fill="rgba(0,0,0,0.12)"/>' +
        '<circle cx="22" cy="29" r="13" fill="#3e7238"/><circle cx="38" cy="23" r="16" fill="#4f8d46"/><circle cx="54" cy="29" r="12" fill="#34602e"/>' +
        '<path d="M12 24 Q38 4 64 24 Q51 18 38 22 Q25 18 12 24 Z" fill="#ffffff"/>' +
      "</svg>";

    const rockCluster =
      '<svg width="68" height="44" viewBox="0 0 68 44">' +
        '<ellipse cx="34" cy="38" rx="26" ry="5" fill="rgba(0,0,0,0.16)"/>' +
        '<polygon points="10,36 22,12 46,10 58,36" fill="#7c8b9e"/><polygon points="22,12 46,10 38,36 10,36" fill="#cbd5e1"/>' +
      "</svg>";

    const snowPeak =
      '<svg width="128" height="108" viewBox="0 0 128 108">' +
        '<polygon points="8,100 48,14 88,100" fill="#64748b"/><polygon points="48,14 66,50 48,43 32,50" fill="#ffffff"/>' +
        '<polygon points="58,100 90,30 122,100" fill="#7d8da1"/><polygon points="90,30 102,56 90,50 78,56" fill="#f8fafc"/>' +
      "</svg>";

    const cloud =
      '<svg width="110" height="48" viewBox="0 0 110 48">' +
        '<path d="M22 40 H88 A14 14 0 0 0 88 16 A20 20 0 0 0 48 10 A16 16 0 0 0 20 20 A12 12 0 0 0 22 40 Z" fill="rgba(255,255,255,0.68)"/>' +
      "</svg>";

    const flowers =
      '<svg width="56" height="32" viewBox="0 0 56 32">' +
        '<circle cx="14" cy="18" r="5" fill="#f472b6"/><circle cx="14" cy="18" r="2" fill="#facc15"/>' +
        '<circle cx="30" cy="12" r="5" fill="#38bdf8"/><circle cx="30" cy="12" r="2" fill="#facc15"/>' +
        '<circle cx="44" cy="20" r="5" fill="#fb7185"/><circle cx="44" cy="20" r="2" fill="#facc15"/>' +
      "</svg>";

    const signPost =
      '<svg width="66" height="62" viewBox="0 0 66 62">' +
        '<rect x="29" y="30" width="8" height="26" fill="#7c4a1d"/>' +
        '<polygon points="10,12 48,12 58,21 48,30 10,30" fill="#d99b4e" stroke="#6b3e16" stroke-width="2.5"/>' +
      "</svg>";

    // Spread props cleanly across BOTH near-road flanks AND outer edges on wide screens
    const showOuter = width >= 860;

    points.forEach((pt, idx) => {
      const isRightSide = pt.x < width * 0.52;
      const nearX = isRightSide ? Math.min(width - 70, pt.x + 190) : Math.max(70, pt.x - 190);
      const outerX = isRightSide ? width * 0.91 : width * 0.09;
      const lvlId = pt.level.id;

      if (lvlId === 13 || lvlId === 14) return;

      if (lvlId === 1) {
        parts.push('<div class="scenic-prop" style="left:' + Math.max(60, pt.x - 165) + "px;top:" + pt.y + 'px">' + signPost + "</div>");
        parts.push('<div class="scenic-prop" style="left:' + Math.min(width - 70, pt.x + 185) + "px;top:" + (pt.y - 10) + 'px">' + cottage + "</div>");
      } else if (lvlId === 5) {
        parts.push('<div class="scenic-prop" style="left:' + nearX + "px;top:" + pt.y + 'px">' + windmill + "</div>");
      } else if (lvlId === 16) {
        parts.push('<div class="scenic-prop" style="left:' + nearX + "px;top:" + pt.y + 'px">' + tentAndFire + "</div>");
      } else if (lvlId === 24) {
        parts.push('<div class="scenic-prop bob-gentle" style="left:' + nearX + "px;top:" + pt.y + 'px">' + snowman + "</div>");
      } else if (lvlId === 27) {
        parts.push('<div class="scenic-prop" style="left:' + nearX + "px;top:" + pt.y + 'px">' + skiCabin + "</div>");
      } else if (lvlId === 30) {
        parts.push('<div class="scenic-prop" style="left:' + Math.max(85, pt.x - 180) + "px;top:" + (pt.y - 10) + 'px">' + snowPeak + "</div>");
        parts.push('<div class="scenic-prop" style="left:' + Math.min(width - 85, pt.x + 185) + "px;top:" + (pt.y - 12) + 'px">' + summitCastle + "</div>");
      } else if (lvlId >= 21) {
        const sprite = idx % 3 === 0 ? snowPine : idx % 3 === 1 ? bushSnow : rockCluster;
        parts.push('<div class="scenic-prop" style="left:' + nearX + "px;top:" + pt.y + 'px">' + sprite + "</div>");
      } else if (lvlId >= 11) {
        const sprite = idx % 3 === 0 ? oakTree : idx % 3 === 1 ? bushGreen : rockCluster;
        parts.push('<div class="scenic-prop" style="left:' + nearX + "px;top:" + pt.y + 'px">' + sprite + "</div>");
      } else {
        const sprite = idx % 3 === 0 ? oakTree : idx % 3 === 1 ? flowers : bushGreen;
        parts.push('<div class="scenic-prop" style="left:' + nearX + "px;top:" + pt.y + 'px">' + sprite + "</div>");
      }

      if (showOuter && idx % 2 === 0) {
        const outerSprite =
          lvlId >= 21
            ? idx % 4 === 0 ? snowPeak : snowPine
            : idx % 4 === 0 ? cloud : oakTree;
        const extraCls = outerSprite === cloud ? " float-cloud" : "";
        parts.push('<div class="scenic-prop' + extraCls + '" style="left:' + outerX + "px;top:" + (pt.y - 20) + 'px">' + outerSprite + "</div>");
      }
    });

    return parts.join("");
  }

  function placeExplorerAt(levelId) {
    if (!explorerActorEl || !cachedPoints.length) return;
    const pt = cachedPoints[Math.max(0, Math.min(cachedPoints.length - 1, levelId - 1))];
    const offsetX = pt.x > roadStageEl.clientWidth * 0.55 ? -58 : 58;
    explorerActorEl.classList.toggle("facing-left", offsetX > 0);
    explorerActorEl.style.left = pt.x + offsetX + "px";
    explorerActorEl.style.top = pt.y + 10 + "px";
  }

  function scrollMapToY(yPos, instant) {
    if (!mapScrollEl) return;
    const targetTop = Math.max(0, yPos - mapScrollEl.clientHeight * 0.52);
    mapScrollEl.scrollTo({
      top: targetTop,
      behavior: instant ? "auto" : "smooth"
    });
  }

  function scrollToLevel(levelId, instant) {
    const pt = cachedPoints[levelId - 1];
    if (!pt) return;
    scrollMapToY(pt.y, instant);
  }

  function animateExplorerWalk(fromLevel, toLevel, isDemo, onComplete) {
    if (!explorerActorEl || !cachedPoints.length) return;

    const startIdx = Math.max(1, Math.min(levels.length, fromLevel));
    const endIdx = Math.max(1, Math.min(levels.length, toLevel));

    if (startIdx === endIdx) {
      placeExplorerAt(endIdx);
      return;
    }

    const player = getPlayerInfo();
    const stepDir = endIdx > startIdx ? 1 : -1;
    const segmentIds = [];
    for (let id = startIdx; id !== endIdx; id += stepDir) {
      const segIdx = stepDir > 0 ? id - 1 : id - 2;
      if (cachedSegmentPaths[segIdx]) {
        segmentIds.push({ seg: cachedSegmentPaths[segIdx], reverse: stepDir < 0 });
      }
    }

    if (!segmentIds.length) {
      placeExplorerAt(endIdx);
      return;
    }

    isWalkingAnimation = true;
    explorerActorEl.classList.add("walking");
    if (explorerNameTagEl) {
      explorerNameTagEl.textContent = player.name + " \u2192 Lv. " + endIdx;
    }

    if (!isDemo && stepDir > 0 && segmentIds.length === 1) {
      const p = segmentIds[0].seg;
      const len = p.getTotalLength();
      p.style.strokeDasharray = String(len);
      p.style.strokeDashoffset = String(len);
      p.getBoundingClientRect();
      p.style.transition = "stroke-dashoffset 1.3s cubic-bezier(0.22, 1, 0.36, 1)";
      p.style.strokeDashoffset = "0";
    }

    let currentSegPos = 0;
    const msPerSeg = segmentIds.length > 1 ? 400 : 1250;
    let segStartTime = performance.now();
    let prevX = cachedPoints[startIdx - 1].x;

    function runFrame(now) {
      const item = segmentIds[currentSegPos];
      const totalLen = item.seg.getTotalLength();
      const rawT = Math.min(1, (now - segStartTime) / msPerSeg);
      const eased = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      const dist = item.reverse ? (1 - eased) * totalLen : eased * totalLen;
      const pt = item.seg.getPointAtLength(dist);

      if (Math.abs(pt.x - prevX) > 0.4) {
        explorerActorEl.classList.toggle("facing-left", pt.x < prevX);
      }
      prevX = pt.x;

      explorerActorEl.style.left = pt.x + "px";
      explorerActorEl.style.top = pt.y + "px";

      if (mapScrollEl) {
        mapScrollEl.scrollTop = Math.max(0, pt.y - mapScrollEl.clientHeight * 0.52);
      }

      if (rawT < 1) {
        window.requestAnimationFrame(runFrame);
      } else if (currentSegPos < segmentIds.length - 1) {
        currentSegPos += 1;
        segStartTime = now;
        window.requestAnimationFrame(runFrame);
      } else {
        explorerActorEl.classList.remove("walking");
        isWalkingAnimation = false;
        placeExplorerAt(endIdx);
        if (explorerNameTagEl) {
          explorerNameTagEl.textContent = player.name + " \u2022 Lv. " + endIdx;
        }
        if (!isDemo) {
          launchConfetti();
          showToast("🎉 Awesome " + player.name + "! You reached Level " + endIdx + "!");
        }
        if (typeof onComplete === "function") {
          onComplete();
        }
      }
    }

    window.requestAnimationFrame(runFrame);
  }

  function renderAdventureRoad(animateFromLevel, animateToLevel) {
    if (!roadStageEl || !roadSvgEl || !roadNodesEl || !roadZonesEl) return;

    const width = Math.max(300, roadStageEl.clientWidth);
    const { points, div1Y, div2Y, totalHeight } = computeLayoutPoints(width);
    cachedPoints = points;
    cachedSegmentPaths = [];

    const highest = progress ? progress.getHighestUnlockedLevel() : 1;
    const part2Open = highest >= 11;
    const part3Open = highest >= 21;

    roadStageEl.style.height = totalHeight + "px";
    roadSvgEl.setAttribute("viewBox", "0 0 " + width + " " + totalHeight);
    roadSvgEl.setAttribute("width", String(width));
    roadSvgEl.setAttribute("height", String(totalHeight));

    renderChapterBiomes(div1Y, div2Y, totalHeight, highest);

    if (roadSceneryEl) {
      roadSceneryEl.innerHTML = createSceneryHTML(points, width);
    }

    const svgNS = "http://www.w3.org/2000/svg";
    roadSvgEl.innerHTML = "";

    // Draw Winding Road Segments
    for (let i = 0; i < points.length - 1; i++) {
      const d = buildSegmentD(points[i], points[i + 1]);
      const isGateCross1 = i === 9 && !part2Open;
      const isGateCross2 = i === 19 && !part3Open;
      const isClosedCross = isGateCross1 || isGateCross2;
      const isMountainTrail = i >= 19;

      if (isClosedCross) {
        // Subtle unbuilt trail leading up to a closed chapter gate
        const unbuilt = document.createElementNS(svgNS, "path");
        unbuilt.setAttribute("d", d);
        unbuilt.setAttribute("fill", "none");
        unbuilt.setAttribute("stroke", "rgba(15, 23, 42, 0.25)");
        unbuilt.setAttribute("stroke-width", "12");
        unbuilt.setAttribute("stroke-dasharray", "8 12");
        unbuilt.setAttribute("stroke-linecap", "round");
        roadSvgEl.appendChild(unbuilt);
      } else {
        const borderColor = isMountainTrail ? "#8c6d4f" : "#d99b26";
        const fillColor = isMountainTrail ? "#bda07a" : "#fcd162";

        const outer = document.createElementNS(svgNS, "path");
        outer.setAttribute("d", d);
        outer.setAttribute("fill", "none");
        outer.setAttribute("stroke", borderColor);
        outer.setAttribute("stroke-width", "40");
        outer.setAttribute("stroke-linecap", "round");
        roadSvgEl.appendChild(outer);

        const inner = document.createElementNS(svgNS, "path");
        inner.setAttribute("d", d);
        inner.setAttribute("fill", "none");
        inner.setAttribute("stroke", fillColor);
        inner.setAttribute("stroke-width", "30");
        inner.setAttribute("stroke-linecap", "round");
        roadSvgEl.appendChild(inner);

        const dash = document.createElementNS(svgNS, "path");
        dash.setAttribute("d", d);
        dash.setAttribute("fill", "none");
        dash.setAttribute("stroke", "rgba(255,255,255,0.45)");
        dash.setAttribute("stroke-width", "3");
        dash.setAttribute("stroke-dasharray", "10 12");
        roadSvgEl.appendChild(dash);
      }

      const activePath = document.createElementNS(svgNS, "path");
      activePath.setAttribute("d", d);
      activePath.setAttribute("fill", "none");
      activePath.setAttribute("stroke-linecap", "round");

      const segLevel = i + 1;
      if (segLevel < highest) {
        activePath.setAttribute("stroke", "#fff3a1");
        activePath.setAttribute("stroke-width", "10");
      } else {
        activePath.setAttribute("stroke", "transparent");
        activePath.setAttribute("stroke-width", "10");
      }
      roadSvgEl.appendChild(activePath);
      cachedSegmentPaths[i] = activePath;
    }

    // Chapter Banners & Dotted Dividers placed inside #roadZones (z-index 9, ABOVE road SVG!)
    roadZonesEl.innerHTML =
      '<div class="zone-banner" style="top:' + (points[0].y + 70) + 'px;">🌿 Part 1: Sunny Meadow (Levels 1–10)</div>' +
      '<div class="chapter-divider ' + (part2Open ? "is-open" : "is-closed") + '" style="top:' + div1Y + 'px;">' +
        '<span class="chapter-gate-pill">' +
          (part2Open ? "✅ End of Part 1 • Part 2 Open!" : "🔒 End of Part 1 • Clear Level 10 to Open Part 2") +
        "</span>" +
      "</div>" +
      '<div class="zone-banner" style="top:' + (div1Y - 62) + 'px;">🌉 Part 2: River Valley (Levels 11–20)</div>' +
      '<div class="chapter-divider ' + (part3Open ? "is-open" : "is-closed") + '" style="top:' + div2Y + 'px;">' +
        '<span class="chapter-gate-pill">' +
          (part3Open ? "✅ End of Part 2 • Part 3 Open!" : "🔒 End of Part 2 • Clear Level 20 to Open Part 3") +
        "</span>" +
      "</div>" +
      '<div class="zone-banner" style="top:' + (div2Y - 62) + 'px;">🏔️ Part 3: Snowy Peaks (Levels 21–30)</div>';

    // 30 Red & White Star-Crowned Level Tiles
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
          if (lvl.id >= 11 && highest <= 10) {
            showToast("🔒 Part 2 is closed! Complete Part 1 (Level 10) to open this map.");
          } else if (lvl.id >= 21 && highest <= 20) {
            showToast("🔒 Part 3 is closed! Complete Part 2 (Level 20) to open this map.");
          } else {
            showToast("🔒 Complete Level " + (lvl.id - 1) + " first to unlock Level " + lvl.id + "!");
          }
        });
      }

      const earnedStars = isSolved ? (rec.stars || 1) : 0;
      const crownHTML = renderCrownStarsHTML(earnedStars);

      const labelText = isCurrent
        ? "▶ Lv. " + lvl.id + " (Reached)"
        : isSolved
          ? lvl.title
          : "Level " + lvl.id;

      node.innerHTML =
        crownHTML +
        '<div class="node-circle">' +
          '<img src="' + lvl.image + '" alt="Level ' + lvl.id + '" loading="lazy" />' +
          (!isUnlocked ? '<div class="node-lock-overlay" aria-hidden="true">🔒</div>' : "") +
          '<span class="node-level-pill">' + lvl.id + "</span>" +
        "</div>" +
        '<div class="node-label-card">' + labelText + "</div>";

      roadNodesEl.appendChild(node);
    }

    // Add 3 Interactive Treasure Chest Milestones (after Lv 5, Lv 15, Lv 25)
    const milestones = [
      { id: 5, label: "Meadow Chest", xOff: -90 },
      { id: 15, label: "River Chest", xOff: 90 },
      { id: 25, label: "Summit Chest", xOff: -90 }
    ];
    for (const m of milestones) {
      const pt = points[m.id - 1];
      if (!pt) continue;
      const unlockedChest = progress ? progress.isLevelSolved(m.id) : false;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chest-node" + (unlockedChest ? "" : " locked-chest");
      btn.style.left = Math.max(48, Math.min(width - 48, pt.x + m.xOff)) + "px";
      btn.style.top = (pt.y - 24) + "px";
      btn.innerHTML =
        '<svg width="38" height="34" viewBox="0 0 40 36">' +
          '<rect x="4" y="12" width="32" height="20" rx="4" fill="#92400e" stroke="#facc15" stroke-width="2.5"/>' +
          '<path d="M4 14 Q20 2 36 14 Z" fill="#b45309" stroke="#facc15" stroke-width="2.5"/>' +
          '<rect x="17" y="12" width="6" height="10" rx="2" fill="#facc15"/>' +
        "</svg>" +
        '<span class="chest-badge">' + (unlockedChest ? "🎁 " + m.label : "🔒 Lv." + m.id) + "</span>";

      btn.addEventListener("click", () => {
        if (unlockedChest) {
          openStatsModal(m.label + " Unlocked!", "🎁", "Milestone reached at Level " + m.id + "! Keep climbing the road.");
        } else {
          showToast("🎁 Solve Level " + m.id + " to open the " + m.label + "!");
        }
      });
      roadNodesEl.appendChild(btn);
    }

    if (animateFromLevel && animateToLevel) {
      placeExplorerAt(animateFromLevel);
      scrollToLevel(animateFromLevel, true);
      window.setTimeout(() => {
        animateExplorerWalk(animateFromLevel, animateToLevel, false);
      }, 280);
    } else if (!isWalkingAnimation) {
      placeExplorerAt(highest);
    }
  }

  // Chapter Jump Buttons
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

  if (runDemoBtn) {
    runDemoBtn.addEventListener("click", () => {
      if (isWalkingAnimation) return;
      const highest = progress ? progress.getHighestUnlockedLevel() : 1;
      if (highest > 1) {
        animateExplorerWalk(1, highest, true);
      } else {
        animateExplorerWalk(1, 3, true, () => {
          animateExplorerWalk(3, 1, true);
        });
      }
    });
  }

  if (openStatsBtn) {
    openStatsBtn.addEventListener("click", () => openStatsModal());
  }

  if (closeStatsModalBtn && statsModal) {
    closeStatsModalBtn.addEventListener("click", () => statsModal.classList.add("hidden"));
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
    window.setTimeout(() => scrollToLevel(highest, true), 40);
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
