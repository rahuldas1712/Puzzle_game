/**
 * Shared 30-level definitions, player login profile, sequential locking,
 * and 2x/3x/4x best-case star rules for Image Puzzle Challenge.
 */
(function (global) {
  "use strict";

  const PROGRESS_KEY = "ipc_anime_cn_progress_v2";
  const PROFILE_KEY = "ipc_player_profile_v2";
  const SETTINGS_KEY = "ipc_anime_cn_settings_v2";
  const TRANSITION_KEY = "ipc_road_transition_v2";

  const PUZZLE_LEVELS = [
    // Levels 1 - 10: 3x3 Matrix (Easy / Starter)
    { id: 1,  title: "Pikachu",         character: "Pikachu",         series: "Pokemon",                   category: "Anime",           gridSize: 3, difficulty: "Easy",   image: "images/level-1.png",  accent: "#facc15", targetScramble: 10 },
    { id: 2,  title: "Shin-chan",       character: "Shin-chan",       series: "Crayon Shin-chan",          category: "Anime",           gridSize: 3, difficulty: "Easy",   image: "images/level-2.png",  accent: "#ef4444", targetScramble: 11 },
    { id: 3,  title: "Doraemon",        character: "Doraemon",        series: "Doraemon",                  category: "Anime",           gridSize: 3, difficulty: "Easy",   image: "images/level-3.png",  accent: "#38bdf8", targetScramble: 12 },
    { id: 4,  title: "Tom Cat",         character: "Tom Cat",         series: "Tom and Jerry",             category: "Cartoon Network", gridSize: 3, difficulty: "Easy",   image: "images/level-4.png",  accent: "#60a5fa", targetScramble: 13 },
    { id: 5,  title: "Jerry Mouse",     character: "Jerry Mouse",     series: "Tom and Jerry",             category: "Cartoon Network", gridSize: 3, difficulty: "Easy",   image: "images/level-5.png",  accent: "#f59e0b", targetScramble: 14 },
    { id: 6,  title: "Ben 10",          character: "Ben Tennyson",    series: "Ben 10",                    category: "Cartoon Network", gridSize: 3, difficulty: "Easy",   image: "images/level-6.png",  accent: "#22c55e", targetScramble: 15 },
    { id: 7,  title: "Blossom",         character: "Blossom",         series: "The Powerpuff Girls",       category: "Cartoon Network", gridSize: 3, difficulty: "Easy",   image: "images/level-7.png",  accent: "#ec4899", targetScramble: 16 },
    { id: 8,  title: "Scooby-Doo",      character: "Scooby-Doo",      series: "Scooby-Doo",                category: "Cartoon Network", gridSize: 3, difficulty: "Easy",   image: "images/level-8.png",  accent: "#fb923c", targetScramble: 17 },
    { id: 9,  title: "Bulbasaur",       character: "Bulbasaur",       series: "Pokemon",                   category: "Anime",           gridSize: 3, difficulty: "Easy",   image: "images/level-9.png",  accent: "#10b981", targetScramble: 18 },
    { id: 10, title: "Squirtle",        character: "Squirtle",        series: "Pokemon",                   category: "Anime",           gridSize: 3, difficulty: "Easy",   image: "images/level-10.png", accent: "#3b82f6", targetScramble: 19 },

    // Levels 11 - 20: 4x4 Matrix (Medium / Hard)
    { id: 11, title: "Charmander",      character: "Charmander",      series: "Pokemon",                   category: "Anime",           gridSize: 4, difficulty: "Medium", image: "images/level-11.png", accent: "#f97316", targetScramble: 14 },
    { id: 12, title: "Jigglypuff",      character: "Jigglypuff",      series: "Pokemon",                   category: "Anime",           gridSize: 4, difficulty: "Medium", image: "images/level-12.png", accent: "#f472b6", targetScramble: 15 },
    { id: 13, title: "Psyduck",         character: "Psyduck",         series: "Pokemon",                   category: "Anime",           gridSize: 4, difficulty: "Medium", image: "images/level-13.png", accent: "#eab308", targetScramble: 16 },
    { id: 14, title: "Eevee",           character: "Eevee",           series: "Pokemon",                   category: "Anime",           gridSize: 4, difficulty: "Medium", image: "images/level-14.png", accent: "#d97706", targetScramble: 17 },
    { id: 15, title: "Finn the Human",  character: "Finn",            series: "Adventure Time",            category: "Cartoon Network", gridSize: 4, difficulty: "Medium", image: "images/level-15.png", accent: "#06b6d4", targetScramble: 18 },
    { id: 16, title: "Gumball & Darwin",character: "Gumball",         series: "The Amazing World of Gumball", category: "Cartoon Network", gridSize: 4, difficulty: "Hard", image: "images/level-16.png", accent: "#3b82f6", targetScramble: 18 },
    { id: 17, title: "Pink Panther",    character: "Pink Panther",    series: "The Pink Panther",          category: "Cartoon Network", gridSize: 4, difficulty: "Hard",   image: "images/level-17.png", accent: "#ec4899", targetScramble: 19 },
    { id: 18, title: "Ash Ketchum",     character: "Ash Ketchum",     series: "Pokemon",                   category: "Anime",           gridSize: 4, difficulty: "Hard",   image: "images/level-18.png", accent: "#ef4444", targetScramble: 20 },
    { id: 19, title: "Naruto Uzumaki",  character: "Naruto Uzumaki",  series: "Naruto",                    category: "Anime",           gridSize: 4, difficulty: "Hard",   image: "images/level-19.png", accent: "#fb923c", targetScramble: 21 },
    { id: 20, title: "Son Goku",        character: "Son Goku",        series: "Dragon Ball Z",             category: "Anime",           gridSize: 4, difficulty: "Hard",   image: "images/level-20.png", accent: "#f59e0b", targetScramble: 22 },

    // Levels 21 - 30: 5x5 Matrix (Expert / Master)
    { id: 21, title: "Vegeta",          character: "Vegeta",          series: "Dragon Ball Z",             category: "Anime",           gridSize: 5, difficulty: "Expert", image: "images/level-21.png", accent: "#3b82f6", targetScramble: 16 },
    { id: 22, title: "Piccolo",         character: "Piccolo",         series: "Dragon Ball Z",             category: "Anime",           gridSize: 5, difficulty: "Expert", image: "images/level-22.png", accent: "#22c55e", targetScramble: 17 },
    { id: 23, title: "Gohan",           character: "Gohan",           series: "Dragon Ball Z",             category: "Anime",           gridSize: 5, difficulty: "Expert", image: "images/level-23.png", accent: "#8b5cf6", targetScramble: 18 },
    { id: 24, title: "Frieza",          character: "Frieza",          series: "Dragon Ball Z",             category: "Anime",           gridSize: 5, difficulty: "Expert", image: "images/level-24.png", accent: "#a855f7", targetScramble: 19 },
    { id: 25, title: "Monkey D. Luffy", character: "Luffy",           series: "One Piece",                 category: "Anime",           gridSize: 5, difficulty: "Expert", image: "images/level-25.png", accent: "#ef4444", targetScramble: 20 },
    { id: 26, title: "Sasuke Uchiha",   character: "Sasuke",          series: "Naruto",                    category: "Anime",           gridSize: 5, difficulty: "Master", image: "images/level-26.png", accent: "#6366f1", targetScramble: 21 },
    { id: 27, title: "Charizard",       character: "Charizard",       series: "Pokemon",                   category: "Anime",           gridSize: 5, difficulty: "Master", image: "images/level-27.png", accent: "#f97316", targetScramble: 22 },
    { id: 28, title: "Gengar",          character: "Gengar",          series: "Pokemon",                   category: "Anime",           gridSize: 5, difficulty: "Master", image: "images/level-28.png", accent: "#9333ea", targetScramble: 23 },
    { id: 29, title: "Mewtwo",          character: "Mewtwo",          series: "Pokemon",                   category: "Anime",           gridSize: 5, difficulty: "Master", image: "images/level-29.png", accent: "#c084fc", targetScramble: 24 },
    { id: 30, title: "Lucario",         character: "Lucario",         series: "Pokemon",                   category: "Anime",           gridSize: 5, difficulty: "Master", image: "images/level-30.png", accent: "#0ea5e9", targetScramble: 25 }
  ];

  function loadJSON(key, fallback) {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
    } catch (_err) {
      // Ignore storage quota or private browsing errors
    }
  }

  function formatTime(totalSeconds) {
    const secs = Math.max(0, Math.floor(totalSeconds || 0));
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return String(mins).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
  }

  function getTimeLimitSeconds(levelId) {
    if (levelId <= 10) return 5 * 60;      // Part 1: 5:00
    if (levelId <= 20) return 7 * 60 + 30; // Part 2: 7:30
    return 10 * 60;                        // Part 3: 10:00
  }

  /**
   * Computes 3x / 6x / 8x thresholds from the puzzle's best-case move count B.
   * - <= 3 * B : 3 stars
   * - <= 6 * B : 2 stars
   * - <= 8 * B : 1 star
   * - >  8 * B : Failed (0 stars)
   */
  function getStarThresholds(bestCase) {
    const b = Math.max(1, Math.floor(bestCase || 10));
    return {
      bestCase: b,
      threeStarMax: 3 * b,
      twoStarMax: 5 * b,
      oneStarMax: 7 * b,
      maxLimit: 8 * b
    };
  }

  function computeStars(moves, bestCase) {
    const { threeStarMax, twoStarMax, oneStarMax, maxLimit } = getStarThresholds(bestCase);
    if (moves > maxLimit) return 0;
    if (moves <= threeStarMax) return 3;
    if (moves <= twoStarMax) return 2;
    if (moves <= oneStarMax) return 1;
    return 0;
  }

  const PuzzleProfile = {
    get() {
      return loadJSON(PROFILE_KEY, null);
    },

    hasProfile() {
      const p = this.get();
      return Boolean(p && p.name && p.name.trim().length > 0);
    },

    save(name, avatarId) {
      const clean = String(name || "").trim().slice(0, 24);
      if (!clean) return null;
      const prev = this.get() || {};
      const next = {
        name: clean,
        avatar: avatarId || prev.avatar || "hero",
        createdAt: prev.createdAt || Date.now(),
        updatedAt: Date.now()
      };
      saveJSON(PROFILE_KEY, next);
      return next;
    },

    clear() {
      try {
        global.localStorage.removeItem(PROFILE_KEY);
      } catch (_err) {
        // Ignore
      }
    }
  };

  const PuzzleProgress = {
    getAll() {
      return loadJSON(PROGRESS_KEY, {});
    },

    getLevel(levelId) {
      const all = this.getAll();
      return all[String(levelId)] || null;
    },

    isLevelSolved(levelId) {
      const rec = this.getLevel(levelId);
      return Boolean(rec && rec.solved);
    },

    isLevelUnlocked(levelId) {
      if (levelId <= 1) return true;
      return this.isLevelSolved(levelId - 1);
    },

    getHighestUnlockedLevel() {
      for (let i = 1; i <= PUZZLE_LEVELS.length; i++) {
        if (!this.isLevelSolved(i)) return i;
      }
      return PUZZLE_LEVELS.length;
    },

    saveResult(levelId, { moves, seconds, bestCase }) {
      const all = this.getAll();
      const key = String(levelId);
      const prev = all[key] || {};
      const wasSolvedBefore = Boolean(prev.solved);
      const earnedStars = computeStars(moves, bestCase);
      if (earnedStars <= 0) {
        return { record: prev, earnedStars: 0, newlyUnlockedLevel: null };
      }

      const next = {
        solved: true,
        stars: Math.max(prev.stars || 0, earnedStars),
        bestMoves: prev.bestMoves != null ? Math.min(prev.bestMoves, moves) : moves,
        bestCase: prev.bestCase != null ? Math.min(prev.bestCase, bestCase) : bestCase,
        bestTime: prev.bestTime != null ? Math.min(prev.bestTime, seconds) : seconds,
        lastPlayed: Date.now()
      };

      all[key] = next;
      saveJSON(PROGRESS_KEY, all);

      let newlyUnlockedLevel = null;
      if (!wasSolvedBefore && levelId < PUZZLE_LEVELS.length) {
        newlyUnlockedLevel = levelId + 1;
        this.setRoadTransition(levelId, newlyUnlockedLevel);
      }

      return { record: next, earnedStars, newlyUnlockedLevel };
    },

    setRoadTransition(fromLevel, toLevel) {
      try {
        global.localStorage.setItem(
          TRANSITION_KEY,
          JSON.stringify({ fromLevel, toLevel, timestamp: Date.now() })
        );
      } catch (_err) {
        // Ignore
      }
    },

    consumeRoadTransition() {
      try {
        const raw = global.localStorage.getItem(TRANSITION_KEY);
        if (!raw) return null;
        global.localStorage.removeItem(TRANSITION_KEY);
        const parsed = JSON.parse(raw);
        // Only replay if recent (within 10 minutes)
        if (parsed && Date.now() - (parsed.timestamp || 0) < 600000) {
          return parsed;
        }
        return null;
      } catch (_err) {
        return null;
      }
    },

    getSummary() {
      const all = this.getAll();
      let solvedCount = 0;
      let totalStars = 0;

      for (const level of PUZZLE_LEVELS) {
        const rec = all[String(level.id)];
        if (rec && rec.solved) {
          solvedCount += 1;
          totalStars += rec.stars || 0;
        }
      }

      const highestUnlocked = this.getHighestUnlockedLevel();
      const allCompleted = solvedCount === PUZZLE_LEVELS.length;

      return {
        solvedCount,
        totalLevels: PUZZLE_LEVELS.length,
        totalStars,
        maxStars: PUZZLE_LEVELS.length * 3,
        highestUnlocked,
        allCompleted
      };
    },

    resetAll() {
      try {
        global.localStorage.removeItem(PROGRESS_KEY);
        global.localStorage.removeItem(TRANSITION_KEY);
      } catch (_err) {
        // Ignore
      }
    },

    getSettings() {
      return Object.assign(
        { showNumbers: true, soundEnabled: true },
        loadJSON(SETTINGS_KEY, {})
      );
    },

    saveSettings(partial) {
      const merged = Object.assign(this.getSettings(), partial);
      saveJSON(SETTINGS_KEY, merged);
      return merged;
    }
  };

  global.PUZZLE_LEVELS = PUZZLE_LEVELS;
  global.PuzzleProfile = PuzzleProfile;
  global.PuzzleProgress = PuzzleProgress;
  global.PuzzleUtils = {
    formatTime,
    getTimeLimitSeconds,
    getStarThresholds,
    computeStars
  };
})(window);
