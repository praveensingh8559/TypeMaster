/* ==========================================================================
   TypeMaster — Core Application Logic
   Auth, Session, Guest Migration, Theme, Typing Engine, Virtual Keyboard,
   50-Day Mastery Path, Practice Arena, Final Exam & 1200x850 Certificate
   ========================================================================== */

(function (global) {
  "use strict";

  const { STAGES, LEVELS, PRACTICE_POOLS, FINAL_EXAM_TEXT, buildFromPool } = global.TypeMasterData;
  const Login3D = global.TypeMasterLogin3D;

  const STORAGE_KEYS = {
    USERS: "typemaster_users_v1",
    SESSION: "typemaster_session_v1",
    THEME: "typemaster_theme_v1",
    ACTIVITY: "typemaster_activity_v1",
    CLOUD_CONFIG: "typemaster_cloud_config_v1"
  };

  // Optional: Paste your Supabase Project URL & Anon Public Key here before
  // pushing to GitHub Pages to track all visitors across all devices.
  const CLOUD_CONFIG = {
    supabaseUrl: "",
    supabaseAnonKey: ""
  };

  // Passcode to unlock the Admin Analytics Dashboard from the Login screen
  const ADMIN_PASSCODE = "TypeMaster@2026";

  const SUPABASE_SETUP_SQL = `-- Run this in your Supabase SQL Editor
create table if not exists typemaster_users_sync (
  id text primary key,
  name text not null,
  username text not null,
  completed_count integer default 0,
  unlocked_day integer default 1,
  practice_sessions integer default 0,
  cert_passed boolean default false,
  cert_id text,
  best_wpm integer default 0,
  best_acc integer default 0,
  skill_tier text,
  last_active_at timestamptz default now()
);

create table if not exists typemaster_events (
  id text primary key,
  event_type text not null,
  name text not null,
  username text not null,
  details text,
  created_at timestamptz default now()
);

alter table typemaster_users_sync enable row level security;
alter table typemaster_events enable row level security;

create policy "Allow anon upsert users" on typemaster_users_sync for insert with check (true);
create policy "Allow anon update users" on typemaster_users_sync for update using (true);
create policy "Allow anon read users" on typemaster_users_sync for select using (true);
create policy "Allow anon insert events" on typemaster_events for insert with check (true);
create policy "Allow anon read events" on typemaster_events for select using (true);`;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ========================================================================
  // 1. Utility & Storage Helpers
  // ========================================================================
  function safeStorageGet(storage, key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  }

  function safeStorageSet(storage, key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      showToast("Storage limit or privacy mode prevented saving data.", "error");
      return false;
    }
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  // Pure-JS deterministic salted hash (works on both file:// and https://)
  function hashPassword(password, salt) {
    const input = `${salt}::TypeMaster::${password}`;
    let h1 = 0xdeadbeef ^ input.length;
    let h2 = 0x41c6ce57 ^ input.length;
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }

  function getTodayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatTime(totalSeconds) {
    const clamped = Math.max(0, Math.ceil(totalSeconds));
    const mins = Math.floor(clamped / 60);
    const secs = clamped % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function showToast(message, type = "info") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast ${type === "error" ? "toast-error" : type === "warning" ? "toast-warning" : ""}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3600);
  }

  // ========================================================================
  // 2. Profile & State Management
  // ========================================================================
  function createEmptyProfile({ id, name, username, passwordHash, isGuest = false }) {
    return {
      id,
      name,
      username,
      passwordHash: passwordHash || null,
      isGuest,
      completedLevels: [],
      unlockedDay: 1,
      levelResults: {},
      inProgressLevels: {},
      practiceStats: {
        sessions: 0,
        bestWpm: 0,
        averageWpm: 0,
        totalWpmSum: 0,
        bestAccuracy: 0,
        averageAccuracy: 0,
        totalAccSum: 0
      },
      exam: {
        unlocked: false,
        attempts: [],
        passed: false,
        bestNetWpm: 0,
        bestAccuracy: 0,
        certificateId: null,
        certificateDate: null,
        candidateName: null,
        skillTier: null
      },
      streak: {
        count: 0,
        lastActiveDate: null
      },
      lastActiveAt: new Date().toISOString(),
      theme: getSavedTheme()
    };
  }

  const AppState = {
    currentUser: null, // Active user or guest profile object
    isGuest: false,
    isAdminMode: false,
    isMigratingGuest: false,
    currentView: "path",
    currentLevelId: null,
    activeStageIndex: null,
    keyboardVisible: true,
    activeEngine: null,
    virtualKeyboard: null,
    practiceKeyboard: null,
    adminSnapshot: { users: [], events: [], source: "local" },
    lastPracticeConfig: { difficulty: "moderate", durationSec: 60 }
  };

  function getUsers() {
    const list = safeStorageGet(localStorage, STORAGE_KEYS.USERS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveUsers(users) {
    return safeStorageSet(localStorage, STORAGE_KEYS.USERS, users);
  }

  function ensureUnlockedDay(profile) {
    if (!profile) return 1;
    if (typeof profile.unlockedDay !== "number" || Number.isNaN(profile.unlockedDay)) {
      const maxDone = profile.completedLevels && profile.completedLevels.length > 0
        ? Math.max(...profile.completedLevels)
        : 0;
      profile.unlockedDay = Math.min(50, Math.max(1, maxDone + 1));
    } else {
      profile.unlockedDay = Math.min(50, Math.max(1, profile.unlockedDay));
    }
    return profile.unlockedDay;
  }

  function getEffectiveCloudConfig() {
    const saved = safeStorageGet(localStorage, STORAGE_KEYS.CLOUD_CONFIG, null);
    const url = (saved && saved.supabaseUrl) || CLOUD_CONFIG.supabaseUrl || "";
    const key = (saved && saved.supabaseAnonKey) || CLOUD_CONFIG.supabaseAnonKey || "";
    const cleanUrl = url.trim().replace(/\/+$/, "");
    const cleanKey = key.trim();
    return cleanUrl && cleanKey ? { supabaseUrl: cleanUrl, supabaseAnonKey: cleanKey } : null;
  }

  function getLocalActivityLog() {
    const list = safeStorageGet(localStorage, STORAGE_KEYS.ACTIVITY, []);
    return Array.isArray(list) ? list : [];
  }

  function logActivityEvent(eventType, profile, details) {
    const entry = {
      id: generateId("evt"),
      eventType,
      name: profile ? (profile.isGuest ? "Guest User" : profile.name) : "Unknown",
      username: profile ? profile.username : "unknown",
      details: details || "",
      createdAt: new Date().toISOString()
    };

    const list = getLocalActivityLog();
    list.unshift(entry);
    if (list.length > 500) list.length = 500;
    safeStorageSet(localStorage, STORAGE_KEYS.ACTIVITY, list);

    const cfg = getEffectiveCloudConfig();
    if (cfg && typeof fetch === "function") {
      fetch(`${cfg.supabaseUrl}/rest/v1/typemaster_events`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${cfg.supabaseAnonKey}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          id: entry.id,
          event_type: entry.eventType,
          name: entry.name,
          username: entry.username,
          details: entry.details,
          created_at: entry.createdAt
        })
      }).catch(() => {});
    }
  }

  function syncProfileToCloud(profile) {
    if (!profile || profile.isGuest) return;
    const cfg = getEffectiveCloudConfig();
    if (!cfg || typeof fetch !== "function") return;

    const tier = profile.exam && profile.exam.skillTier ? profile.exam.skillTier.title : null;
    fetch(`${cfg.supabaseUrl}/rest/v1/typemaster_users_sync?on_conflict=id`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        Prefer: "resolution=merge-duplicates,return=minimal"
      },
      body: JSON.stringify({
        id: profile.id,
        name: profile.name,
        username: profile.username,
        completed_count: profile.completedLevels ? profile.completedLevels.length : 0,
        unlocked_day: ensureUnlockedDay(profile),
        practice_sessions: profile.practiceStats ? profile.practiceStats.sessions || 0 : 0,
        cert_passed: Boolean(profile.exam && profile.exam.passed),
        cert_id: profile.exam ? profile.exam.certificateId : null,
        best_wpm: profile.exam ? profile.exam.bestNetWpm || 0 : 0,
        best_acc: profile.exam ? profile.exam.bestAccuracy || 0 : 0,
        skill_tier: tier,
        last_active_at: profile.lastActiveAt || new Date().toISOString()
      })
    }).catch(() => {});
  }

  function persistCurrentProfile() {
    const profile = AppState.currentUser;
    if (!profile) return;

    ensureUnlockedDay(profile);
    profile.lastActiveAt = new Date().toISOString();
    profile.exam.unlocked = profile.completedLevels.length >= 48;

    if (AppState.isGuest) {
      safeStorageSet(sessionStorage, STORAGE_KEYS.SESSION, {
        mode: "guest",
        guestProfile: profile
      });
    } else {
      const users = getUsers();
      const idx = users.findIndex((u) => u.id === profile.id);
      if (idx !== -1) {
        users[idx] = profile;
        saveUsers(users);
      }
      safeStorageSet(sessionStorage, STORAGE_KEYS.SESSION, {
        mode: "user",
        userId: profile.id
      });
      syncProfileToCloud(profile);
    }
  }

  function recordActivityStreak(profile) {
    const today = getTodayISO();
    if (!profile.streak) {
      profile.streak = { count: 1, lastActiveDate: today };
      return;
    }
    if (profile.streak.lastActiveDate === today) return;

    if (profile.streak.lastActiveDate) {
      const prev = new Date(profile.streak.lastActiveDate + "T00:00:00");
      const curr = new Date(today + "T00:00:00");
      const diffDays = Math.round((curr - prev) / 86400000);
      profile.streak.count = diffDays === 1 ? profile.streak.count + 1 : 1;
    } else {
      profile.streak.count = 1;
    }
    profile.streak.lastActiveDate = today;
  }

  // ========================================================================
  // 3. Theme Management
  // ========================================================================
  function getSavedTheme() {
    try {
      const t = localStorage.getItem(STORAGE_KEYS.THEME);
      return t === "light" ? "light" : "dark";
    } catch (e) {
      return "dark";
    }
  }

  function applyTheme(theme) {
    const resolved = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", resolved);
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, resolved);
    } catch (e) {
      // Ignore storage error
    }
    const icon = document.getElementById("theme-icon");
    if (icon) {
      icon.textContent = resolved === "dark" ? "☀️" : "🌙";
    }
    if (AppState.currentUser) {
      AppState.currentUser.theme = resolved;
      persistCurrentProfile();
    }
  }

  // ========================================================================
  // 4. Virtual Keyboard Component
  // ========================================================================
  const KEYBOARD_LAYOUT = [
    [
      { code: "Escape", label: "Esc", width: "sm" },
      { code: "Digit1", label: "1", shift: "!" },
      { code: "Digit2", label: "2", shift: "@" },
      { code: "Digit3", label: "3", shift: "#" },
      { code: "Digit4", label: "4", shift: "$" },
      { code: "Digit5", label: "5", shift: "%" },
      { code: "Digit6", label: "6", shift: "^" },
      { code: "Digit7", label: "7", shift: "&" },
      { code: "Digit8", label: "8", shift: "*" },
      { code: "Digit9", label: "9", shift: "(" },
      { code: "Digit0", label: "0", shift: ")" },
      { code: "Minus", label: "-", shift: "_" },
      { code: "Equal", label: "=", shift: "+" },
      { code: "Backspace", label: "Backspace", width: "lg" }
    ],
    [
      { code: "Tab", label: "Tab", width: "md" },
      { code: "KeyQ", label: "Q" },
      { code: "KeyW", label: "W" },
      { code: "KeyE", label: "E" },
      { code: "KeyR", label: "R" },
      { code: "KeyT", label: "T" },
      { code: "KeyY", label: "Y" },
      { code: "KeyU", label: "U" },
      { code: "KeyI", label: "I" },
      { code: "KeyO", label: "O" },
      { code: "KeyP", label: "P" },
      { code: "BracketLeft", label: "[", shift: "{" },
      { code: "BracketRight", label: "]", shift: "}" },
      { code: "Backslash", label: "\\", shift: "|", width: "sm" }
    ],
    [
      { code: "CapsLock", label: "Caps", width: "md" },
      { code: "KeyA", label: "A" },
      { code: "KeyS", label: "S" },
      { code: "KeyD", label: "D" },
      { code: "KeyF", label: "F" },
      { code: "KeyG", label: "G" },
      { code: "KeyH", label: "H" },
      { code: "KeyJ", label: "J" },
      { code: "KeyK", label: "K" },
      { code: "KeyL", label: "L" },
      { code: "Semicolon", label: ";", shift: ":" },
      { code: "Quote", label: "'", shift: "\"" },
      { code: "Enter", label: "Enter", width: "lg" }
    ],
    [
      { code: "ShiftLeft", label: "Shift", width: "lg" },
      { code: "KeyZ", label: "Z" },
      { code: "KeyX", label: "X" },
      { code: "KeyC", label: "C" },
      { code: "KeyV", label: "V" },
      { code: "KeyB", label: "B" },
      { code: "KeyN", label: "N" },
      { code: "KeyM", label: "M" },
      { code: "Comma", label: ",", shift: "<" },
      { code: "Period", label: ".", shift: ">" },
      { code: "Slash", label: "/", shift: "?" },
      { code: "ShiftRight", label: "Shift", width: "lg" }
    ],
    [
      { code: "Space", label: "Space", width: "space" }
    ]
  ];

  const CHAR_TO_KEY = {
    " ": { code: "Space", shift: false },
    "\n": { code: "Enter", shift: false },
    "\t": { code: "Tab", shift: false },
    "-": { code: "Minus", shift: false },
    "_": { code: "Minus", shift: true },
    "=": { code: "Equal", shift: false },
    "+": { code: "Equal", shift: true },
    "[": { code: "BracketLeft", shift: false },
    "{": { code: "BracketLeft", shift: true },
    "]": { code: "BracketRight", shift: false },
    "}": { code: "BracketRight", shift: true },
    "\\": { code: "Backslash", shift: false },
    "|": { code: "Backslash", shift: true },
    ";": { code: "Semicolon", shift: false },
    ":": { code: "Semicolon", shift: true },
    "'": { code: "Quote", shift: false },
    "\"": { code: "Quote", shift: true },
    ",": { code: "Comma", shift: false },
    "<": { code: "Comma", shift: true },
    ".": { code: "Period", shift: false },
    ">": { code: "Period", shift: true },
    "/": { code: "Slash", shift: false },
    "?": { code: "Slash", shift: true },
    "!": { code: "Digit1", shift: true },
    "@": { code: "Digit2", shift: true },
    "#": { code: "Digit3", shift: true },
    "$": { code: "Digit4", shift: true },
    "%": { code: "Digit5", shift: true },
    "^": { code: "Digit6", shift: true },
    "&": { code: "Digit7", shift: true },
    "*": { code: "Digit8", shift: true },
    "(": { code: "Digit9", shift: true },
    ")": { code: "Digit0", shift: true }
  };

  function resolveKeyInfo(ch) {
    if (!ch) return null;
    if (CHAR_TO_KEY[ch]) return CHAR_TO_KEY[ch];
    if (ch >= "0" && ch <= "9") return { code: `Digit${ch}`, shift: false };
    if (ch >= "a" && ch <= "z") return { code: `Key${ch.toUpperCase()}`, shift: false };
    if (ch >= "A" && ch <= "Z") return { code: `Key${ch}`, shift: true };
    if (ch === "`" || ch === "~") return { code: "Escape", shift: ch === "~" };
    return null;
  }

  class VirtualKeyboard {
    constructor(containerEl) {
      this.container = containerEl;
      this.keyMap = new Map();
      this.render();
    }

    render() {
      if (!this.container) return;
      this.container.innerHTML = "";
      this.keyMap.clear();

      KEYBOARD_LAYOUT.forEach((row) => {
        const rowEl = document.createElement("div");
        rowEl.className = "kbd-row";

        row.forEach((keyDef) => {
          const keyEl = document.createElement("div");
          keyEl.className = `kbd-key ${keyDef.width ? `w-${keyDef.width}` : ""}`;
          keyEl.dataset.code = keyDef.code;

          if (keyDef.shift) {
            const sub = document.createElement("span");
            sub.className = "sub";
            sub.textContent = keyDef.shift;
            keyEl.appendChild(sub);
          }

          const main = document.createElement("span");
          main.textContent = keyDef.label;
          keyEl.appendChild(main);

          rowEl.appendChild(keyEl);
          this.keyMap.set(keyDef.code, keyEl);
        });

        this.container.appendChild(rowEl);
      });
    }

    highlightNext(expectedChar, isFourSpaceIndent) {
      this.keyMap.forEach((el) => {
        el.classList.remove("is-expected", "is-expected-shift");
      });
      if (!expectedChar) return;

      if (isFourSpaceIndent) {
        const tabEl = this.keyMap.get("Tab");
        const spaceEl = this.keyMap.get("Space");
        if (tabEl) tabEl.classList.add("is-expected");
        if (spaceEl) spaceEl.classList.add("is-expected");
        return;
      }

      const info = resolveKeyInfo(expectedChar);
      if (!info) return;

      const keyEl = this.keyMap.get(info.code);
      if (keyEl) keyEl.classList.add("is-expected");

      if (info.shift) {
        const sl = this.keyMap.get("ShiftLeft");
        const sr = this.keyMap.get("ShiftRight");
        if (sl) sl.classList.add("is-expected-shift");
        if (sr) sr.classList.add("is-expected-shift");
      }
    }

    flashKey(code, isCorrect) {
      const keyEl = this.keyMap.get(code);
      if (!keyEl) return;
      const cls = isCorrect ? "is-pressed-ok" : "is-pressed-err";
      keyEl.classList.remove("is-pressed-ok", "is-pressed-err");
      keyEl.classList.add(cls);
      clearTimeout(keyEl._flashTimer);
      keyEl._flashTimer = setTimeout(() => {
        keyEl.classList.remove(cls);
      }, 180);
    }
  }

  // ========================================================================
  // 5. Real-Time Typing Engine
  // ========================================================================
  class TypingEngine {
    constructor(opts) {
      this.textDisplay = opts.textDisplay;
      this.typingBox = opts.typingBox;
      this.hiddenInput = opts.hiddenInput;
      this.focusOverlay = opts.focusOverlay;
      this.keyboard = opts.keyboard || null;
      this.isCode = Boolean(opts.isCode);
      this.allowTabSpaces = Boolean(opts.allowTabSpaces);
      this.countdownSeconds = opts.countdownSeconds || 0;
      this.autoExtendPool = opts.autoExtendPool || null;
      this.onMetrics = opts.onMetrics || (() => {});
      this.onProgressTick = opts.onProgressTick || (() => {});
      this.onComplete = opts.onComplete || (() => {});
      this.onTimeUpdate = opts.onTimeUpdate || (() => {});

      this.targetText = "";
      this.typedChars = [];
      this.spans = [];
      this.startTime = null;
      this.endTime = null;
      this.totalKeystrokes = 0;
      this.correctKeystrokes = 0;
      this.totalErrors = 0;
      this.tickInterval = null;
      this.remainingSec = this.countdownSeconds;
      this.isFinished = false;
      this.isStarted = false;

      this._bindEvents();
      this.setText(opts.text || "");
    }

    _bindEvents() {
      this._onBoxClick = () => this.focus();
      this._onFocus = () => {
        this.typingBox.classList.add("is-focused");
        if (this.focusOverlay) this.focusOverlay.classList.add("hidden");
      };
      this._onBlur = () => {
        this.typingBox.classList.remove("is-focused");
        if (!this.isFinished && this.focusOverlay) {
          this.focusOverlay.classList.remove("hidden");
        }
      };

      this._onKeyDown = (e) => {
        if (this.isFinished) return;

        // Prevent accidental page scrolling or focus escape while typing
        if (e.key === "Tab") {
          e.preventDefault();
          this.handleInputChunk("    ", "Tab");
          return;
        }
        if (e.key === "Enter") {
          e.preventDefault();
          this.handleInputChunk("\n", "Enter");
          return;
        }
        if (e.key === "Backspace") {
          e.preventDefault();
          this.handleBackspace();
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.handleBackspace(true);
          return;
        }
        if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          return;
        }
        if (e.key === " ") {
          // Space is handled via input event, but prevent page scroll if box focused
          if (document.activeElement !== this.hiddenInput) {
            e.preventDefault();
            this.focus();
          }
        }
      };

      this._onInput = () => {
        if (this.isFinished) {
          this.hiddenInput.value = "";
          return;
        }
        const val = this.hiddenInput.value;
        this.hiddenInput.value = "";
        if (!val) return;
        this.handleInputChunk(val);
      };

      this.typingBox.addEventListener("click", this._onBoxClick);
      this.hiddenInput.addEventListener("focus", this._onFocus);
      this.hiddenInput.addEventListener("blur", this._onBlur);
      this.hiddenInput.addEventListener("keydown", this._onKeyDown);
      this.hiddenInput.addEventListener("input", this._onInput);
    }

    destroy() {
      this.stopTimer();
      this.typingBox.removeEventListener("click", this._onBoxClick);
      this.hiddenInput.removeEventListener("focus", this._onFocus);
      this.hiddenInput.removeEventListener("blur", this._onBlur);
      this.hiddenInput.removeEventListener("keydown", this._onKeyDown);
      this.hiddenInput.removeEventListener("input", this._onInput);
    }

    focus() {
      if (this.isFinished) return;
      this.hiddenInput.focus({ preventScroll: true });
    }

    setText(text) {
      this.stopTimer();
      this.targetText = text;
      this.typedChars = [];
      this.startTime = null;
      this.endTime = null;
      this.totalKeystrokes = 0;
      this.correctKeystrokes = 0;
      this.totalErrors = 0;
      this.remainingSec = this.countdownSeconds;
      this.isFinished = false;
      this.isStarted = false;
      this.hiddenInput.value = "";

      this.textDisplay.className = `typing-text ${this.isCode ? "is-code" : ""}`;
      this.renderAllSpans();
      this.updateCursorAndKeyboard();
      this.emitMetrics();
      if (this.countdownSeconds > 0) {
        this.onTimeUpdate(this.remainingSec);
      }
    }

    renderAllSpans() {
      const frag = document.createDocumentFragment();
      this.spans = [];
      for (let i = 0; i < this.targetText.length; i++) {
        const ch = this.targetText[i];
        const span = document.createElement("span");
        span.className = ch === "\n" ? "char char-newline" : "char";
        span.textContent = ch;
        frag.appendChild(span);
        this.spans.push(span);
      }
      this.textDisplay.innerHTML = "";
      this.textDisplay.appendChild(frag);
    }

    appendText(extraText) {
      const startIndex = this.targetText.length;
      const addition = " " + extraText;
      this.targetText += addition;
      const frag = document.createDocumentFragment();
      for (let i = 0; i < addition.length; i++) {
        const ch = addition[i];
        const span = document.createElement("span");
        span.className = ch === "\n" ? "char char-newline" : "char";
        span.textContent = ch;
        frag.appendChild(span);
        this.spans.push(span);
      }
      this.textDisplay.appendChild(frag);
      if (startIndex === this.typedChars.length) {
        this.updateCursorAndKeyboard();
      }
    }

    startIfNeeded() {
      if (this.isStarted) return;
      this.isStarted = true;
      this.startTime = performance.now();

      this.tickInterval = setInterval(() => {
        if (this.isFinished) return;
        if (this.countdownSeconds > 0) {
          const elapsedSec = (performance.now() - this.startTime) / 1000;
          this.remainingSec = Math.max(0, this.countdownSeconds - elapsedSec);
          this.onTimeUpdate(this.remainingSec);
          if (this.remainingSec <= 0) {
            this.finish("timeout");
            return;
          }
        }
        this.emitMetrics();
      }, 250);
    }

    stopTimer() {
      if (this.tickInterval) {
        clearInterval(this.tickInterval);
        this.tickInterval = null;
      }
    }

    handleInputChunk(chunk, overrideKeyCode) {
      this.startIfNeeded();
      const normalized = chunk.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

      for (let i = 0; i < normalized.length; i++) {
        if (this.isFinished) break;
        const ch = normalized[i];

        // If user types Tab in non-code mode, still insert 4 spaces or match next char
        const idx = this.typedChars.length;
        if (idx >= this.targetText.length) {
          if (this.autoExtendPool) {
            const nextChunk = this.autoExtendPool[Math.floor(Math.random() * this.autoExtendPool.length)];
            this.appendText(nextChunk);
          } else {
            break;
          }
        }

        const expected = this.targetText[idx];
        const isCorrect = ch === expected;

        this.totalKeystrokes++;
        if (isCorrect) {
          this.correctKeystrokes++;
        } else {
          this.totalErrors++;
        }

        this.typedChars.push({ char: ch, correct: isCorrect });
        this.updateSpanAt(idx);

        // Flash virtual keyboard on last char of chunk
        if (this.keyboard && i === normalized.length - 1) {
          const info = overrideKeyCode ? { code: overrideKeyCode } : resolveKeyInfo(ch);
          if (info) this.keyboard.flashKey(info.code, isCorrect);
        }

        // Extend endless practice buffer before cursor hits the end
        if (this.autoExtendPool && this.typedChars.length >= this.targetText.length - 15) {
          const nextChunk = this.autoExtendPool[Math.floor(Math.random() * this.autoExtendPool.length)];
          this.appendText(nextChunk);
        }

        if (!this.autoExtendPool && this.typedChars.length >= this.targetText.length) {
          this.finish("completed");
          return;
        }
      }

      this.updateCursorAndKeyboard();
      this.emitMetrics();
      this.onProgressTick(this.getMetrics());
    }

    handleBackspace(silentArrow = false) {
      if (this.typedChars.length === 0 || this.isFinished) return;
      const removedIdx = this.typedChars.length - 1;
      this.typedChars.pop();
      this.updateSpanAt(removedIdx);
      if (this.keyboard && !silentArrow) {
        this.keyboard.flashKey("Backspace", true);
      }
      this.updateCursorAndKeyboard();
      this.emitMetrics();
    }

    updateSpanAt(idx) {
      const span = this.spans[idx];
      if (!span) return;
      const isNewline = this.targetText[idx] === "\n";
      span.className = isNewline ? "char char-newline" : "char";

      if (idx < this.typedChars.length) {
        span.classList.add(this.typedChars[idx].correct ? "char-correct" : "char-incorrect");
      } else if (idx === this.typedChars.length) {
        span.classList.add("char-current");
      }
    }

    updateCursorAndKeyboard() {
      const currIdx = this.typedChars.length;
      if (currIdx < this.spans.length) {
        const span = this.spans[currIdx];
        const isNewline = this.targetText[currIdx] === "\n";
        span.className = isNewline ? "char char-newline char-current" : "char char-current";

        // Smooth scroll inside typing box only (never scroll page)
        const box = this.typingBox;
        const spanTop = span.offsetTop;
        const spanBottom = spanTop + span.offsetHeight;
        const viewTop = box.scrollTop;
        const viewBottom = viewTop + box.clientHeight;
        if (spanBottom > viewBottom - 36) {
          box.scrollTop = spanTop - box.clientHeight * 0.4;
        } else if (spanTop < viewTop + 12) {
          box.scrollTop = Math.max(0, spanTop - 24);
        }
      }

      if (currIdx + 1 < this.spans.length) {
        const nextSpan = this.spans[currIdx + 1];
        if (nextSpan.classList.contains("char-current")) {
          nextSpan.classList.remove("char-current");
        }
      }

      if (this.keyboard) {
        const expected = this.targetText[currIdx];
        const isFourSpace =
          this.allowTabSpaces &&
          this.targetText.slice(currIdx, currIdx + 4) === "    " &&
          (currIdx === 0 || this.targetText[currIdx - 1] === "\n" || this.targetText[currIdx - 1] === " ");
        this.keyboard.highlightNext(expected, isFourSpace);
      }
    }

    getMetrics() {
      const now = this.endTime || performance.now();
      const elapsedMs = this.startTime ? Math.max(now - this.startTime, 1000) : 0;
      const minutes = elapsedMs > 0 ? elapsedMs / 60000 : 0;

      const typedLen = this.typedChars.length;
      let uncorrectedErrors = 0;
      for (let i = 0; i < typedLen; i++) {
        if (!this.typedChars[i].correct) uncorrectedErrors++;
      }

      const grossWpm = minutes > 0 ? Math.round((typedLen / 5) / minutes) : 0;
      const penalty = minutes > 0 ? ((uncorrectedErrors + this.totalErrors * 0.25) / 5) / minutes : 0;
      const netWpm = minutes > 0 ? Math.max(0, Math.round(grossWpm - penalty)) : 0;
      const accuracy = this.totalKeystrokes > 0
        ? Math.round((this.correctKeystrokes / this.totalKeystrokes) * 100)
        : 100;
      const progressPct = this.targetText.length > 0
        ? Math.min(100, Math.round((typedLen / this.targetText.length) * 100))
        : 0;

      return {
        grossWpm,
        netWpm,
        accuracy,
        errors: this.totalErrors,
        uncorrectedErrors,
        typedCount: typedLen,
        totalChars: this.targetText.length,
        progressPct,
        elapsedSec: elapsedMs / 1000
      };
    }

    emitMetrics() {
      this.onMetrics(this.getMetrics());
    }

    finish(reason) {
      if (this.isFinished) return;
      this.isFinished = true;
      this.endTime = performance.now();
      this.stopTimer();
      const metrics = this.getMetrics();
      this.emitMetrics();
      this.onComplete(metrics, reason);
    }
  }

  // ========================================================================
  // 6. Star Rating, Skill Tier & Certificate Canvas Generator
  // ========================================================================
  function calculateStars(stageId, netWpm, accuracy) {
    const stage = STAGES.find((s) => s.id === stageId) || STAGES[0];
    const { twoStarWpm, threeStarWpm } = stage.starThresholds;
    if (netWpm >= threeStarWpm && accuracy >= 95) return 3;
    if (netWpm >= twoStarWpm && accuracy >= 90) return 2;
    return 1;
  }

  function renderStarString(stars) {
    return "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars));
  }

  function determineSkillTier(netWpm, accuracy) {
    if (netWpm >= 65 && accuracy >= 95) {
      return {
        title: "Elite Speedster",
        subtitle: "High-Velocity Software Engineer"
      };
    }
    if (netWpm >= 45) {
      return {
        title: "Proficient Fast Typist",
        subtitle: "Junior Software Developer Ready"
      };
    }
    return {
      title: "Certified Touch Typist",
      subtitle: "Office & Data Operations Ready"
    };
  }

  function generateCertificateId() {
    const year = new Date().getFullYear();
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let suffix = "";
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return `TM-${year}-${suffix}`;
  }

  function drawCertificateCanvas(canvas, details) {
    if (!canvas) throw new Error("Certificate canvas element not found.");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not initialize 2D canvas context.");

    const W = 1200;
    const H = 850;
    canvas.width = W;
    canvas.height = H;

    // 1. Luxury Dark Navy Background
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.5, 760);
    bgGrad.addColorStop(0, "#132247");
    bgGrad.addColorStop(0.55, "#0b1530");
    bgGrad.addColorStop(1, "#060b19");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric lattice accent
    ctx.save();
    ctx.strokeStyle = "rgba(212, 175, 55, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Metallic Gold Outer & Inner Borders
    const goldGrad = ctx.createLinearGradient(0, 0, W, H);
    goldGrad.addColorStop(0, "#b8860b");
    goldGrad.addColorStop(0.25, "#f6e27a");
    goldGrad.addColorStop(0.5, "#d4af37");
    goldGrad.addColorStop(0.75, "#f6e27a");
    goldGrad.addColorStop(1, "#aa771c");

    ctx.strokeStyle = goldGrad;
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, W - 88, H - 88);

    // Corner Ornaments
    const corners = [
      [44, 44, 1, 1],
      [W - 44, 44, -1, 1],
      [44, H - 44, 1, -1],
      [W - 44, H - 44, -1, -1]
    ];
    ctx.fillStyle = goldGrad;
    corners.forEach(([cx, cy, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 36 * dx, cy);
      ctx.lineTo(cx, cy + 36 * dy);
      ctx.closePath();
      ctx.fill();
    });

    // 3. Header: TYPEMASTER / CERTIFICATE OF ACHIEVEMENT
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6e27a";
    ctx.font = "700 22px Inter, sans-serif";
    ctx.fillText("T Y P E M A S T E R", W / 2, 118);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 46px 'Playfair Display', Georgia, serif";
    ctx.fillText("CERTIFICATE OF ACHIEVEMENT", W / 2, 178);

    // Divider line
    ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 220, 206);
    ctx.lineTo(W / 2 + 220, 206);
    ctx.stroke();

    // 4. Candidate Presentation
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 21px Inter, sans-serif";
    ctx.fillText("This certifies that", W / 2, 266);

    ctx.fillStyle = "#f6e27a";
    ctx.font = "700 54px 'Playfair Display', Georgia, serif";
    ctx.fillText(details.candidateName, W / 2, 340);

    // Candidate name underline
    ctx.strokeStyle = "rgba(246, 226, 122, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 290, 360);
    ctx.lineTo(W / 2 + 290, 360);
    ctx.stroke();

    ctx.fillStyle = "#e2e8f0";
    ctx.font = "400 21px Inter, sans-serif";
    ctx.fillText(
      "has successfully passed the TypeMaster Grand Final Certification Examination",
      W / 2,
      412
    );

    // 5. Dynamic Skill Tier Badge Box
    ctx.save();
    ctx.fillStyle = "rgba(212, 175, 55, 0.1)";
    ctx.strokeStyle = "rgba(246, 226, 122, 0.5)";
    ctx.lineWidth = 1.5;
    const boxW = 640;
    const boxH = 92;
    const boxX = (W - boxW) / 2;
    const boxY = 448;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fbbf24";
    ctx.font = "700 28px Inter, sans-serif";
    ctx.fillText(details.tier.title, W / 2, boxY + 42);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 18px Inter, sans-serif";
    ctx.fillText(details.tier.subtitle, W / 2, boxY + 72);
    ctx.restore();

    // 6. Final Exam Score
    ctx.fillStyle = "#34d399";
    ctx.font = "700 26px 'JetBrains Mono', monospace";
    ctx.fillText(`Net WPM: ${details.netWpm}    |    Accuracy: ${details.accuracy}%`, W / 2, 598);

    // 7. Bottom Metadata: Issue Date, Verified Seal, Certificate ID
    // Left: Issue Date
    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 14px Inter, sans-serif";
    ctx.fillText("ISSUE DATE", 110, 694);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "600 20px Inter, sans-serif";
    ctx.fillText(details.issueDate, 110, 724);

    // Right: Certificate ID
    ctx.textAlign = "right";
    ctx.fillStyle = "#94a3b8";
    ctx.font = "600 14px Inter, sans-serif";
    ctx.fillText("CERTIFICATE ID", W - 110, 694);
    ctx.fillStyle = "#f6e27a";
    ctx.font = "700 20px 'JetBrains Mono', monospace";
    ctx.fillText(details.certificateId, W - 110, 724);

    // Center: Verified Seal Badge
    const sealX = W / 2;
    const sealY = 708;
    ctx.save();
    // Rosette spikes
    ctx.beginPath();
    const spikes = 20;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 54 : 46;
      const angle = (i * Math.PI) / spikes;
      const sx = sealX + Math.cos(angle) * r;
      const sy = sealY + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = goldGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(sealX, sealY, 37, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1530";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#f6e27a";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#f6e27a";
    ctx.font = "700 11px Inter, sans-serif";
    ctx.fillText("VERIFIED", sealX, sealY - 4);
    ctx.fillStyle = "#34d399";
    ctx.font = "700 11px Inter, sans-serif";
    ctx.fillText("CERTIFIED", sealX, sealY + 13);
    ctx.restore();
  }

  // ========================================================================
  // 7. Authentication & View Switching
  // ========================================================================
  function showAuthScreen(mode = "login", isMigration = false) {
    destroyActiveEngine();
    AppState.isMigratingGuest = isMigration;

    document.getElementById("app-shell").classList.add("hidden");
    document.getElementById("auth-screen").classList.remove("hidden");

    const migrationBanner = document.getElementById("guest-migration-banner");
    if (isMigration) {
      migrationBanner.classList.remove("hidden");
      switchAuthTab("signup");
    } else {
      migrationBanner.classList.add("hidden");
      switchAuthTab(mode);
    }

    clearAuthErrors();
    Login3D.mount("login-3d-container");
  }

  function enterAppShell() {
    // Completely stop, dispose, and remove Three.js before showing dashboard
    Login3D.unmount();
    AppState.activeStageIndex = null;
    AppState.isAdminMode = false;
    const navbarEl = document.querySelector(".navbar");
    if (navbarEl) navbarEl.classList.remove("hidden");
    document.getElementById("auth-screen").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");

    if (AppState.currentUser && AppState.currentUser.theme) {
      applyTheme(AppState.currentUser.theme);
    }

    updateNavbarUI();
    switchView("path");
  }

  function switchAuthTab(tab) {
    const tabLogin = document.getElementById("tab-login");
    const tabSignup = document.getElementById("tab-signup");
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");

    if (tab === "signup") {
      tabLogin.classList.remove("active");
      tabLogin.setAttribute("aria-selected", "false");
      tabSignup.classList.add("active");
      tabSignup.setAttribute("aria-selected", "true");
      loginForm.classList.add("hidden");
      signupForm.classList.remove("hidden");
    } else {
      tabSignup.classList.remove("active");
      tabSignup.setAttribute("aria-selected", "false");
      tabLogin.classList.add("active");
      tabLogin.setAttribute("aria-selected", "true");
      signupForm.classList.add("hidden");
      loginForm.classList.remove("hidden");
    }
    clearAuthErrors();
  }

  function clearAuthErrors() {
    ["login-error", "signup-error"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = "";
        el.classList.add("hidden");
      }
    });
  }

  function showAuthError(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
  }

  function handleLoginSubmit(e) {
    e.preventDefault();
    clearAuthErrors();

    const username = document.getElementById("login-username").value.trim().toLowerCase();
    const password = document.getElementById("login-password").value;

    if (!username || !password) {
      showAuthError("login-error", "Please enter both your email/username and password.");
      return;
    }

    const users = getUsers();
    const user = users.find((u) => u.username.toLowerCase() === username);
    if (!user) {
      showAuthError("login-error", "No account found with that email or username.");
      return;
    }

    const expectedHash = hashPassword(password, user.id);
    if (user.passwordHash !== expectedHash) {
      showAuthError("login-error", "Incorrect password. Please try again.");
      return;
    }

    AppState.currentUser = user;
    AppState.isGuest = false;
    AppState.isMigratingGuest = false;
    persistCurrentProfile();
    logActivityEvent("login", user, "Signed in");
    e.target.reset();
    showToast(`Welcome back, ${user.name}!`);
    enterAppShell();
  }

  function handleSignupSubmit(e) {
    e.preventDefault();
    clearAuthErrors();

    const name = document.getElementById("signup-name").value.trim();
    const usernameRaw = document.getElementById("signup-username").value.trim();
    const username = usernameRaw.toLowerCase();
    const password = document.getElementById("signup-password").value;
    const confirm = document.getElementById("signup-confirm").value;

    if (name.length < 2) {
      showAuthError("signup-error", "Please enter your full name (at least 2 characters).");
      return;
    }
    if (username.length < 3 || /\s/.test(username)) {
      showAuthError("signup-error", "Username/Email must be at least 3 characters with no spaces.");
      return;
    }
    if (password.length < 6) {
      showAuthError("signup-error", "Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirm) {
      showAuthError("signup-error", "Passwords do not match.");
      return;
    }

    const users = getUsers();
    if (users.some((u) => u.username.toLowerCase() === username)) {
      showAuthError("signup-error", "An account with this email/username already exists.");
      return;
    }

    const newId = generateId("usr");
    const newProfile = createEmptyProfile({
      id: newId,
      name,
      username: usernameRaw,
      passwordHash: hashPassword(password, newId),
      isGuest: false
    });

    // Migrate guest progress seamlessly if coming from Guest Mode
    if (AppState.isMigratingGuest && AppState.currentUser && AppState.isGuest) {
      const guest = AppState.currentUser;
      newProfile.completedLevels = [...(guest.completedLevels || [])];
      newProfile.unlockedDay = ensureUnlockedDay(guest);
      newProfile.levelResults = JSON.parse(JSON.stringify(guest.levelResults || {}));
      newProfile.inProgressLevels = JSON.parse(JSON.stringify(guest.inProgressLevels || {}));
      newProfile.practiceStats = JSON.parse(JSON.stringify(guest.practiceStats || newProfile.practiceStats));
      newProfile.exam = JSON.parse(JSON.stringify(guest.exam || newProfile.exam));
      if (newProfile.exam.passed && !newProfile.exam.candidateName) {
        newProfile.exam.candidateName = name;
      }
      newProfile.streak = JSON.parse(JSON.stringify(guest.streak || newProfile.streak));
      newProfile.theme = guest.theme || getSavedTheme();
      showToast("Account created! Your guest progress has been saved.");
    } else {
      showToast(`Welcome to TypeMaster, ${name}!`);
    }

    users.push(newProfile);
    if (!saveUsers(users)) return;

    AppState.currentUser = newProfile;
    AppState.isGuest = false;
    const wasMigrating = AppState.isMigratingGuest;
    AppState.isMigratingGuest = false;
    persistCurrentProfile();
    logActivityEvent("signup", newProfile, wasMigrating ? "Account created (guest migrated)" : "New account created");
    e.target.reset();
    enterAppShell();
  }

  function handleContinueAsGuest() {
    // Preserve active guest session if migrating was cancelled, otherwise start fresh guest
    if (!(AppState.isMigratingGuest && AppState.isGuest && AppState.currentUser)) {
      AppState.currentUser = createEmptyProfile({
        id: generateId("guest"),
        name: "Guest User",
        username: "guest",
        isGuest: true
      });
    }
    AppState.isGuest = true;
    AppState.isMigratingGuest = false;
    persistCurrentProfile();
    logActivityEvent("guest_start", AppState.currentUser, "Continued as Guest");
    showToast("Entered Guest Mode. Click 'Save Progress' anytime to create an account.");
    enterAppShell();
  }

  function handleLogout() {
    destroyActiveEngine();
    try {
      sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    } catch (e) {
      // Ignore
    }
    AppState.currentUser = null;
    AppState.isGuest = false;
    AppState.isMigratingGuest = false;
    closeMobileDrawer();
    showAuthScreen("login", false);
    showToast("You have been logged out.");
  }

  // ========================================================================
  // 8. Navigation & Navbar UI
  // ========================================================================
  function computeProfileSummary(profile) {
    const completed = profile.completedLevels.length;
    const progressPct = Math.round((completed / 50) * 100);
    const results = Object.values(profile.levelResults || {});
    let bestWpm = profile.practiceStats ? profile.practiceStats.bestWpm : 0;
    let bestAcc = profile.practiceStats ? profile.practiceStats.bestAccuracy : 0;

    let wpmSum = 0;
    let accSum = 0;
    results.forEach((r) => {
      if (r.wpm > bestWpm) bestWpm = r.wpm;
      if (r.accuracy > bestAcc) bestAcc = r.accuracy;
      wpmSum += r.wpm;
      accSum += r.accuracy;
    });

    const pSessions = profile.practiceStats ? profile.practiceStats.sessions : 0;
    const totalCount = results.length + pSessions;
    const totalWpm = wpmSum + (profile.practiceStats ? profile.practiceStats.totalWpmSum || 0 : 0);
    const totalAcc = accSum + (profile.practiceStats ? profile.practiceStats.totalAccSum || 0 : 0);

    const avgWpm = totalCount > 0 ? Math.round(totalWpm / totalCount) : 0;
    const avgAcc = totalCount > 0 ? Math.round(totalAcc / totalCount) : 0;

    return {
      completed,
      progressPct,
      bestWpm,
      bestAcc,
      avgWpm,
      avgAcc,
      streak: profile.streak ? profile.streak.count : 0
    };
  }

  function updateNavbarUI() {
    const profile = AppState.currentUser;
    if (!profile) return;

    const summary = computeProfileSummary(profile);
    document.getElementById("nav-progress-label").textContent = `Progress: ${summary.progressPct}%`;
    document.getElementById("nav-progress-fill").style.width = `${summary.progressPct}%`;
    document.getElementById("nav-progress-track").setAttribute("aria-valuenow", String(summary.progressPct));

    document.getElementById("mobile-progress-label").textContent = `Progress: ${summary.progressPct}%`;
    document.getElementById("mobile-progress-fill").style.width = `${summary.progressPct}%`;

    const displayName = AppState.isGuest ? "Guest User" : profile.name;
    document.getElementById("profile-badge-name").textContent = displayName;
    document.getElementById("profile-avatar").textContent = displayName.charAt(0).toUpperCase();

    const saveBtn = document.getElementById("save-progress-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const mSaveBtn = document.getElementById("mobile-save-progress-btn");
    const mLogoutBtn = document.getElementById("mobile-logout-btn");

    if (AppState.isGuest) {
      saveBtn.classList.remove("hidden");
      mSaveBtn.classList.remove("hidden");
      logoutBtn.textContent = "Exit Guest";
      mLogoutBtn.textContent = "Exit Guest";
    } else {
      saveBtn.classList.add("hidden");
      mSaveBtn.classList.add("hidden");
      logoutBtn.textContent = "Logout";
      mLogoutBtn.textContent = "Logout";
    }
  }

  function closeMobileDrawer() {
    const drawer = document.getElementById("mobile-drawer");
    const btn = document.getElementById("mobile-menu-btn");
    drawer.classList.add("hidden");
    btn.setAttribute("aria-expanded", "false");
  }

  function destroyActiveEngine() {
    if (AppState.activeEngine) {
      AppState.activeEngine.destroy();
      AppState.activeEngine = null;
    }
  }

  function switchView(viewName) {
    destroyActiveEngine();
    closeMobileDrawer();
    AppState.currentView = viewName;

    const views = ["path", "arena", "practice", "exam", "profile", "admin"];
    views.forEach((v) => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.classList.toggle("hidden", v !== viewName);
    });

    // Update active nav indicators
    document.querySelectorAll(".nav-link, .mobile-nav-link").forEach((btn) => {
      const target = btn.dataset.view;
      btn.classList.toggle("active", target === viewName || (viewName === "arena" && target === "path"));
    });

    if (viewName === "path") renderDashboardAndPath();
    else if (viewName === "practice") initPracticeArena();
    else if (viewName === "exam") renderExamView();
    else if (viewName === "profile") renderProfileView();
    else if (viewName === "admin") loadAdminDashboard();
  }

  // ========================================================================
  // 9. Dashboard & 50-Day Mastery Path Rendering (Horizontal Stage Slider)
  // ========================================================================
  function scrollToStageIndex(index, instant = false) {
    const container = document.getElementById("stages-container");
    if (!container) return;
    const totalSlides = STAGES.length + 1; // 5 Stages + Certificate slide after Stage 5
    const clamped = Math.max(0, Math.min(totalSlides - 1, index));
    AppState.activeStageIndex = clamped;
    const slides = container.querySelectorAll(".stage-block");
    const targetSlide = slides[clamped];
    if (targetSlide) {
      container.scrollTo({
        left: targetSlide.offsetLeft,
        behavior: instant ? "auto" : "smooth"
      });
    }
    updateStageCarouselIndicators(clamped);
  }

  function updateStageCarouselIndicators(activeIdx) {
    const totalSlides = STAGES.length + 1;
    const tabs = document.querySelectorAll("#stage-indicators .stage-tab-btn");
    tabs.forEach((btn, i) => {
      const isActive = i === activeIdx;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    const prevBtn = document.getElementById("stage-prev-btn");
    const nextBtn = document.getElementById("stage-next-btn");
    if (prevBtn) prevBtn.disabled = activeIdx <= 0;
    if (nextBtn) nextBtn.disabled = activeIdx >= totalSlides - 1;
  }

  function renderDashboardAndPath() {
    const profile = AppState.currentUser;
    if (!profile) return;

    const unlockedDay = ensureUnlockedDay(profile);
    const summary = computeProfileSummary(profile);
    document.getElementById("dashboard-user-name").textContent = AppState.isGuest ? "Guest User" : profile.name;
    document.getElementById("dash-overall-progress").textContent = `${summary.progressPct}%`;
    document.getElementById("dash-progress-fill").style.width = `${summary.progressPct}%`;
    document.getElementById("dash-levels-completed").textContent = `${summary.completed} / 50`;
    document.getElementById("dash-best-wpm").textContent = String(summary.bestWpm);
    document.getElementById("dash-avg-accuracy").textContent = `${summary.avgAcc}%`;
    document.getElementById("dash-streak").textContent = `${summary.streak} ${summary.streak === 1 ? "Day" : "Days"}`;

    const indicators = document.getElementById("stage-indicators");
    indicators.innerHTML = "";
    STAGES.forEach((stage, idx) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "stage-tab-btn";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", "false");
      tab.innerHTML = `<span class="stage-tab-dot" aria-hidden="true"></span><span>Stage ${stage.id} (${stage.daysRange})</span>`;
      tab.addEventListener("click", () => scrollToStageIndex(idx, false));
      indicators.appendChild(tab);
    });

    // 6th tab right after Stage 5: Certificate
    const certTab = document.createElement("button");
    certTab.type = "button";
    certTab.className = "stage-tab-btn stage-tab-cert";
    certTab.setAttribute("role", "tab");
    certTab.setAttribute("aria-selected", "false");
    certTab.innerHTML = `<span class="stage-tab-dot" aria-hidden="true"></span><span>🎓 Certificate</span>`;
    certTab.addEventListener("click", () => scrollToStageIndex(STAGES.length, false));
    indicators.appendChild(certTab);

    const container = document.getElementById("stages-container");
    container.innerHTML = "";

    STAGES.forEach((stage) => {
      const stageLevels = LEVELS.filter((lvl) => lvl.stage === stage.id);
      const completedInStage = stageLevels.filter((lvl) => profile.completedLevels.includes(lvl.id)).length;

      const stageBlock = document.createElement("section");
      stageBlock.className = "stage-block";
      stageBlock.setAttribute("aria-label", `Stage ${stage.id}: ${stage.title}`);

      const header = document.createElement("div");
      header.className = "stage-header";
      header.innerHTML = `
        <div class="stage-title-wrap">
          <span class="stage-pill">Stage ${stage.id}</span>
          <div>
            <h4>${stage.title}</h4>
            <p class="muted">${stage.subtitle}</p>
          </div>
        </div>
        <span class="stage-progress-text">${completedInStage} / ${stageLevels.length} Completed</span>
      `;
      stageBlock.appendChild(header);

      const grid = document.createElement("div");
      grid.className = "levels-grid";

      stageLevels.forEach((lvl) => {
        const res = profile.levelResults[String(lvl.id)];
        const inProg = profile.inProgressLevels && profile.inProgressLevels[String(lvl.id)];
        const isCompleted = profile.completedLevels.includes(lvl.id) && res;
        const isLocked = lvl.day > unlockedDay;

        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card";
        if (isLocked) {
          card.classList.add("state-locked");
          card.setAttribute("aria-disabled", "true");
        } else if (isCompleted) {
          card.classList.add("state-completed");
        } else if (inProg) {
          card.classList.add("state-in-progress");
        }

        card.setAttribute("aria-label", `Day ${lvl.day}: ${lvl.title}${isLocked ? " (Locked)" : ""}`);
        card.addEventListener("click", () => {
          if (isLocked) {
            showToast(`Day ${lvl.day} is locked! Complete Day ${unlockedDay} with at least 85% accuracy to unlock.`, "warning");
            return;
          }
          openLevelArena(lvl.id);
        });

        const topRow = document.createElement("div");
        topRow.className = "level-card-top";
        topRow.innerHTML = `<span class="level-day">Day ${lvl.day}</span>`;

        if (isLocked) {
          topRow.innerHTML += `<span class="level-lock-icon" aria-hidden="true">🔒</span>`;
        } else if (isCompleted) {
          topRow.innerHTML += `<span class="level-stars" aria-label="${res.stars} stars">${renderStarString(res.stars)}</span>`;
        } else if (inProg) {
          topRow.innerHTML += `<span class="level-stars-empty">In Progress</span>`;
        } else {
          topRow.innerHTML += `<span class="level-stars-empty">Ready</span>`;
        }

        const nameEl = document.createElement("div");
        nameEl.className = "level-name";
        nameEl.textContent = lvl.title;

        const metricsEl = document.createElement("div");
        metricsEl.className = "level-metrics";
        if (isLocked) {
          metricsEl.innerHTML = `<span>${lvl.target} ${lvl.type === "characters" ? "chars" : "words"}</span><span>Locked</span>`;
        } else if (isCompleted) {
          metricsEl.innerHTML = `<span>${res.wpm} WPM</span><span>${res.accuracy}%</span>`;
        } else if (inProg) {
          metricsEl.innerHTML = `<span>${inProg.progressPct}% typed</span><span>Resume</span>`;
        } else {
          metricsEl.innerHTML = `<span>${lvl.target} ${lvl.type === "characters" ? "chars" : "words"}</span><span>Start &rarr;</span>`;
        }

        card.appendChild(topRow);
        card.appendChild(nameEl);
        card.appendChild(metricsEl);
        grid.appendChild(card);
      });

      stageBlock.appendChild(grid);
      container.appendChild(stageBlock);
    });

    // Slide 6 (Right after Stage 5): Certificate Slide
    const completedCount = profile.completedLevels.length;
    const certUnlocked = completedCount >= 48;
    const certPassed = Boolean(profile.exam && profile.exam.passed);

    const certSlide = document.createElement("section");
    certSlide.className = "stage-block";
    certSlide.setAttribute("aria-label", "TypeMaster Certificate");

    const certHeader = document.createElement("div");
    certHeader.className = "stage-header";
    certHeader.innerHTML = `
      <div class="stage-title-wrap">
        <span class="stage-pill badge-gold">Certificate</span>
        <div>
          <h4>TypeMaster Certification</h4>
          <p class="muted">After Stage 5 • Earn your official 1200 × 850 TypeMaster Certificate</p>
        </div>
      </div>
      <span class="stage-progress-text">${certPassed ? "Certified ✓" : certUnlocked ? "Unlocked" : `${completedCount} / 48 Levels`}</span>
    `;
    certSlide.appendChild(certHeader);

    const certBody = document.createElement("div");
    certBody.className = "stage-cert-body";

    if (!certUnlocked) {
      const pct = Math.min(100, Math.round((completedCount / 48) * 100));
      certBody.innerHTML = `
        <div class="exam-icon" aria-hidden="true">🔒</div>
        <h4>Certificate Locked</h4>
        <p class="muted" style="max-width: 520px;">Complete <strong>48 / 50</strong> levels across Stages 1–5 to unlock the TypeMaster Certificate assessment.</p>
        <div class="exam-lock-progress">
          <div class="exam-lock-counts">
            <span>Current Progress:</span>
            <strong>${completedCount} / 50</strong>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    } else if (!certPassed) {
      certBody.innerHTML = `
        <div class="exam-icon" aria-hidden="true">🎓</div>
        <h4>🎓 Certificate Unlocked</h4>
        <p class="muted" style="max-width: 540px;">Pass the 10-minute certification test with at least <strong>25 Net WPM</strong> and <strong>85% Accuracy</strong> to generate your official certificate.</p>
        <div class="exam-rules-grid">
          <div class="rule-box"><span class="rule-label">Duration</span><strong>10 Minutes</strong></div>
          <div class="rule-box"><span class="rule-label">Passing WPM</span><strong>25+ Net WPM</strong></div>
          <div class="rule-box"><span class="rule-label">Passing Accuracy</span><strong>85%+ Accuracy</strong></div>
        </div>
      `;
      const startCertBtn = document.createElement("button");
      startCertBtn.type = "button";
      startCertBtn.className = "btn btn-accent";
      startCertBtn.textContent = "Open Certificate Exam";
      startCertBtn.addEventListener("click", () => switchView("exam"));
      certBody.appendChild(startCertBtn);
    } else {
      const tierTitle = profile.exam.skillTier ? profile.exam.skillTier.title : "Certified";
      certBody.innerHTML = `
        <div class="exam-icon" aria-hidden="true">🏆</div>
        <h4>🎉 Officially TypeMaster Certified</h4>
        <p class="muted">Certificate ID: <strong>${profile.exam.certificateId}</strong> &bull; Tier: <strong>${tierTitle}</strong></p>
        <div class="exam-rules-grid">
          <div class="rule-box"><span class="rule-label">Best Net WPM</span><strong>${profile.exam.bestNetWpm}</strong></div>
          <div class="rule-box"><span class="rule-label">Best Accuracy</span><strong>${profile.exam.bestAccuracy}%</strong></div>
          <div class="rule-box"><span class="rule-label">Status</span><strong>Verified</strong></div>
        </div>
      `;
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "exam-intro-actions";

      const viewBtn = document.createElement("button");
      viewBtn.type = "button";
      viewBtn.className = "btn btn-accent";
      viewBtn.textContent = "View & Download Certificate";
      viewBtn.addEventListener("click", () => {
        const lastPass = [...(profile.exam.attempts || [])].reverse().find((a) => a.passed) || {
          netWpm: profile.exam.bestNetWpm,
          grossWpm: profile.exam.bestNetWpm,
          accuracy: profile.exam.bestAccuracy,
          errors: 0,
          chars: FINAL_EXAM_TEXT.length,
          passed: true
        };
        switchView("exam");
        showExamResult(lastPass);
      });

      const retakeBtn = document.createElement("button");
      retakeBtn.type = "button";
      retakeBtn.className = "btn btn-secondary";
      retakeBtn.textContent = "Retake Certificate Exam";
      retakeBtn.addEventListener("click", () => {
        switchView("exam");
        startFinalExam();
      });

      actionsWrap.appendChild(viewBtn);
      actionsWrap.appendChild(retakeBtn);
      certBody.appendChild(actionsWrap);
    }

    certSlide.appendChild(certBody);
    container.appendChild(certSlide);

    // Sync active indicator on manual horizontal scroll
    if (!container._scrollSyncBound) {
      container._scrollSyncBound = true;
      let scrollTimer = null;
      container.addEventListener("scroll", () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(() => {
          const width = container.clientWidth || 1;
          const idx = Math.round(container.scrollLeft / width);
          const clamped = Math.max(0, Math.min(STAGES.length, idx));
          AppState.activeStageIndex = clamped;
          updateStageCarouselIndicators(clamped);
        }, 50);
      }, { passive: true });
    }

    const defaultIdx = AppState.activeStageIndex !== null
      ? AppState.activeStageIndex
      : Math.floor((unlockedDay - 1) / 10);
    scrollToStageIndex(defaultIdx, true);
  }

  // ========================================================================
  // 10. 50-Day Level Typing Arena (Silent Stopwatch — No Countdown Timer)
  // ========================================================================
  function openLevelArena(levelId, randomizePool = false) {
    const lvl = LEVELS.find((l) => l.id === levelId);
    if (!lvl) return;

    const unlockedDay = ensureUnlockedDay(AppState.currentUser);
    if (lvl.day > unlockedDay) {
      showToast(`Day ${lvl.day} is locked! Complete Day ${unlockedDay} with at least 85% accuracy to unlock.`, "warning");
      return;
    }

    AppState.currentLevelId = levelId;
    switchView("arena");

    const stage = STAGES.find((s) => s.id === lvl.stage);
    document.getElementById("arena-stage-badge").textContent = `Stage ${lvl.stage} • ${stage ? stage.title : ""}`;
    document.getElementById("arena-title").textContent = `Day ${lvl.day} — ${lvl.title}`;
    document.getElementById("arena-instruction").textContent = lvl.instruction;

    const kbdWrap = document.getElementById("arena-keyboard-wrap");
    if (!AppState.virtualKeyboard) {
      AppState.virtualKeyboard = new VirtualKeyboard(kbdWrap);
    }
    kbdWrap.classList.toggle("hidden", !AppState.keyboardVisible);
    document.getElementById("arena-toggle-kbd-btn").textContent = AppState.keyboardVisible ? "Hide Keyboard" : "Show Keyboard";

    const textToType = randomizePool && lvl.pool
      ? buildFromPool(lvl.pool, lvl.target)
      : lvl.content;

    const isCode = lvl.type === "code";

    AppState.activeEngine = new TypingEngine({
      text: textToType,
      textDisplay: document.getElementById("arena-text-display"),
      typingBox: document.getElementById("arena-typing-box"),
      hiddenInput: document.getElementById("arena-hidden-input"),
      focusOverlay: document.getElementById("arena-focus-overlay"),
      keyboard: AppState.virtualKeyboard,
      isCode,
      allowTabSpaces: isCode,
      onMetrics: (m) => {
        document.getElementById("arena-wpm").textContent = String(m.netWpm);
        document.getElementById("arena-accuracy").textContent = `${m.accuracy}%`;
        document.getElementById("arena-progress").textContent = `${m.progressPct}%`;
        document.getElementById("arena-chars").textContent = `${m.typedCount} / ${m.totalChars}`;
        document.getElementById("arena-errors").textContent = String(m.errors);
      },
      onProgressTick: (m) => {
        // Persist in-progress state if user hasn't completed this level yet
        const profile = AppState.currentUser;
        if (profile && !profile.completedLevels.includes(lvl.id) && m.typedCount > 0 && m.progressPct < 100) {
          profile.inProgressLevels[String(lvl.id)] = { progressPct: m.progressPct };
          persistCurrentProfile();
        }
      },
      onComplete: (m) => {
        handleLevelComplete(lvl, m);
      }
    });

    AppState.activeEngine.focus();
  }

  function handleLevelComplete(lvl, metrics) {
    const profile = AppState.currentUser;
    if (!profile) return;

    const key = String(lvl.id);
    const passedAccuracy = metrics.accuracy >= 85;

    if (!passedAccuracy) {
      const retryButtons = [
        {
          label: "Retry Level",
          cls: "btn-primary",
          onClick: () => {
            closeModal();
            openLevelArena(lvl.id, Boolean(lvl.pool));
          }
        },
        {
          label: "Back to 50-Day Path",
          cls: "btn-ghost",
          onClick: () => {
            closeModal();
            switchView("path");
          }
        }
      ];

      openModal({
        badge: "!",
        title: "Accuracy Below 85%",
        subtitle: `Day ${lvl.day}: ${lvl.title} — Reach at least 85% accuracy to complete this level and unlock Day ${Math.min(50, lvl.day + 1)}.`,
        starsHtml: "",
        stats: [
          { label: "WPM", value: String(metrics.netWpm) },
          { label: "Accuracy", value: `${metrics.accuracy}%` },
          { label: "Errors", value: String(metrics.errors) },
          { label: "Required", value: "85%+ Acc" }
        ],
        buttons: retryButtons
      });
      return;
    }

    const stars = calculateStars(lvl.stage, metrics.netWpm, metrics.accuracy);

    if (!profile.completedLevels.includes(lvl.id)) {
      profile.completedLevels.push(lvl.id);
    }
    if (profile.inProgressLevels && profile.inProgressLevels[key]) {
      delete profile.inProgressLevels[key];
    }

    const prev = profile.levelResults[key];
    profile.levelResults[key] = {
      wpm: prev ? Math.max(prev.wpm, metrics.netWpm) : metrics.netWpm,
      accuracy: prev ? Math.max(prev.accuracy, metrics.accuracy) : metrics.accuracy,
      errors: prev ? Math.min(prev.errors, metrics.errors) : metrics.errors,
      stars: prev ? Math.max(prev.stars, stars) : stars
    };

    const prevUnlocked = ensureUnlockedDay(profile);
    if (lvl.day + 1 > prevUnlocked && lvl.day < 50) {
      profile.unlockedDay = lvl.day + 1;
      AppState.activeStageIndex = Math.floor((profile.unlockedDay - 1) / 10);
    }

    recordActivityStreak(profile);
    persistCurrentProfile();
    updateNavbarUI();

    const hasNext = lvl.id < 50 && lvl.day + 1 <= ensureUnlockedDay(profile);
    const buttons = [
      {
        label: "Retry",
        cls: "btn-secondary",
        onClick: () => {
          closeModal();
          openLevelArena(lvl.id, Boolean(lvl.pool));
        }
      },
      {
        label: "Back to 50-Day Path",
        cls: "btn-ghost",
        onClick: () => {
          closeModal();
          switchView("path");
        }
      }
    ];

    if (hasNext) {
      buttons.push({
        label: "Next Level →",
        cls: "btn-primary",
        onClick: () => {
          closeModal();
          openLevelArena(lvl.id + 1, false);
        }
      });
    }

    openModal({
      badge: "★",
      title: "Level Complete!",
      subtitle: `Day ${lvl.day}: ${lvl.title}`,
      starsHtml: renderStarString(stars),
      stats: [
        { label: "WPM", value: String(metrics.netWpm) },
        { label: "Accuracy", value: `${metrics.accuracy}%` },
        { label: "Errors", value: String(metrics.errors) },
        { label: "Rating", value: `${stars} / 3 Stars` }
      ],
      buttons
    });
  }

  // ========================================================================
  // 11. Practice Arena (Visible Countdown Timer)
  // ========================================================================
  function initPracticeArena() {
    const diffSelect = document.getElementById("practice-difficulty");
    const timeSelect = document.getElementById("practice-time");
    diffSelect.value = AppState.lastPracticeConfig.difficulty;
    timeSelect.value = String(AppState.lastPracticeConfig.durationSec);

    const kbdWrap = document.getElementById("practice-keyboard-wrap");
    if (!AppState.practiceKeyboard) {
      AppState.practiceKeyboard = new VirtualKeyboard(kbdWrap);
    }

    startPracticeSession();
  }

  function startPracticeSession() {
    destroyActiveEngine();

    const difficulty = document.getElementById("practice-difficulty").value;
    const durationSec = parseInt(document.getElementById("practice-time").value, 10) || 60;
    AppState.lastPracticeConfig = { difficulty, durationSec };

    const pool = PRACTICE_POOLS[difficulty] || PRACTICE_POOLS.moderate;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const initialText = shuffled.slice(0, 2).join(" ");
    const isCode = difficulty === "hard" || difficulty === "advanced";

    AppState.activeEngine = new TypingEngine({
      text: initialText,
      textDisplay: document.getElementById("practice-text-display"),
      typingBox: document.getElementById("practice-typing-box"),
      hiddenInput: document.getElementById("practice-hidden-input"),
      focusOverlay: document.getElementById("practice-focus-overlay"),
      keyboard: AppState.practiceKeyboard,
      isCode,
      allowTabSpaces: isCode,
      countdownSeconds: durationSec,
      autoExtendPool: pool,
      onTimeUpdate: (rem) => {
        document.getElementById("practice-timer").textContent = formatTime(rem);
      },
      onMetrics: (m) => {
        document.getElementById("practice-wpm").textContent = String(m.netWpm);
        document.getElementById("practice-accuracy").textContent = `${m.accuracy}%`;
        document.getElementById("practice-errors").textContent = String(m.errors);
      },
      onComplete: (m) => {
        handlePracticeComplete(m);
      }
    });

    AppState.activeEngine.focus();
  }

  function handlePracticeComplete(metrics) {
    const profile = AppState.currentUser;
    if (profile) {
      const ps = profile.practiceStats;
      ps.sessions += 1;
      ps.totalWpmSum = (ps.totalWpmSum || 0) + metrics.netWpm;
      ps.totalAccSum = (ps.totalAccSum || 0) + metrics.accuracy;
      ps.bestWpm = Math.max(ps.bestWpm || 0, metrics.netWpm);
      ps.bestAccuracy = Math.max(ps.bestAccuracy || 0, metrics.accuracy);
      ps.averageWpm = Math.round(ps.totalWpmSum / ps.sessions);
      ps.averageAccuracy = Math.round(ps.totalAccSum / ps.sessions);
      recordActivityStreak(profile);
      persistCurrentProfile();
    }

    openModal({
      badge: "⏱",
      title: "Practice Complete",
      subtitle: "Great session! Keep pushing your rhythm.",
      starsHtml: "",
      stats: [
        { label: "WPM", value: String(metrics.netWpm) },
        { label: "Accuracy", value: `${metrics.accuracy}%` },
        { label: "Characters", value: String(metrics.typedCount) },
        { label: "Errors", value: String(metrics.errors) }
      ],
      buttons: [
        {
          label: "Try Again",
          cls: "btn-primary",
          onClick: () => {
            closeModal();
            startPracticeSession();
          }
        },
        {
          label: "Change Difficulty",
          cls: "btn-secondary",
          onClick: () => {
            closeModal();
            document.getElementById("practice-difficulty").focus();
          }
        },
        {
          label: "Back to Dashboard",
          cls: "btn-ghost",
          onClick: () => {
            closeModal();
            switchView("path");
          }
        }
      ]
    });
  }

  // ========================================================================
  // 12. Grand Final Certification Exam & Certificate
  // ========================================================================
  function renderExamView() {
    const profile = AppState.currentUser;
    if (!profile) return;

    const completedCount = profile.completedLevels.length;
    const isUnlocked = completedCount >= 48;
    profile.exam.unlocked = isUnlocked;

    const lockedPanel = document.getElementById("exam-locked-panel");
    const introPanel = document.getElementById("exam-intro-panel");
    const activePanel = document.getElementById("exam-active-panel");
    const resultPanel = document.getElementById("exam-result-panel");

    lockedPanel.classList.add("hidden");
    introPanel.classList.add("hidden");
    activePanel.classList.add("hidden");
    resultPanel.classList.add("hidden");

    if (!isUnlocked) {
      lockedPanel.classList.remove("hidden");
      document.getElementById("exam-lock-count").textContent = `${completedCount} / 50`;
      document.getElementById("exam-lock-fill").style.width = `${Math.min(100, Math.round((completedCount / 48) * 100))}%`;
      return;
    }

    introPanel.classList.remove("hidden");
    const viewCertBtn = document.getElementById("view-existing-cert-btn");
    viewCertBtn.classList.toggle("hidden", !profile.exam.passed);
  }

  function startFinalExam() {
    destroyActiveEngine();
    document.getElementById("exam-intro-panel").classList.add("hidden");
    document.getElementById("exam-result-panel").classList.add("hidden");
    document.getElementById("exam-active-panel").classList.remove("hidden");

    const EXAM_DURATION_SEC = 600; // 10 minutes exact

    AppState.activeEngine = new TypingEngine({
      text: FINAL_EXAM_TEXT,
      textDisplay: document.getElementById("exam-text-display"),
      typingBox: document.getElementById("exam-typing-box"),
      hiddenInput: document.getElementById("exam-hidden-input"),
      focusOverlay: document.getElementById("exam-focus-overlay"),
      keyboard: null,
      isCode: true,
      allowTabSpaces: true,
      countdownSeconds: EXAM_DURATION_SEC,
      onTimeUpdate: (rem) => {
        document.getElementById("exam-timer").textContent = formatTime(rem);
      },
      onMetrics: (m) => {
        document.getElementById("exam-wpm").textContent = String(m.netWpm);
        document.getElementById("exam-accuracy").textContent = `${m.accuracy}%`;
        document.getElementById("exam-progress").textContent = `${m.progressPct}%`;
        document.getElementById("exam-errors").textContent = String(m.errors);
      },
      onComplete: (m) => {
        handleFinalExamComplete(m);
      }
    });

    AppState.activeEngine.focus();
  }

  function handleFinalExamComplete(metrics) {
    const profile = AppState.currentUser;
    if (!profile) return;

    const passed = metrics.netWpm >= 25 && metrics.accuracy >= 85;
    const attempt = {
      date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      netWpm: metrics.netWpm,
      grossWpm: metrics.grossWpm,
      accuracy: metrics.accuracy,
      errors: metrics.errors,
      chars: metrics.typedCount,
      passed
    };

    profile.exam.attempts.push(attempt);

    if (passed) {
      profile.exam.passed = true;
      profile.exam.bestNetWpm = Math.max(profile.exam.bestNetWpm || 0, metrics.netWpm);
      profile.exam.bestAccuracy = Math.max(profile.exam.bestAccuracy || 0, metrics.accuracy);
      if (!profile.exam.certificateId) {
        profile.exam.certificateId = generateCertificateId();
      }
      profile.exam.certificateDate = attempt.date;
      if (!profile.exam.candidateName) {
        profile.exam.candidateName = AppState.isGuest ? "" : profile.name;
      }
      profile.exam.latestScore = { netWpm: metrics.netWpm, accuracy: metrics.accuracy };
      profile.exam.skillTier = determineSkillTier(metrics.netWpm, metrics.accuracy);
      logActivityEvent(
        "certificate_issued",
        profile,
        `ID: ${profile.exam.certificateId} • ${metrics.netWpm} WPM • ${metrics.accuracy}%`
      );
    }

    recordActivityStreak(profile);
    persistCurrentProfile();

    showExamResult(attempt);
  }

  function showExamResult(attempt) {
    document.getElementById("exam-intro-panel").classList.add("hidden");
    document.getElementById("exam-active-panel").classList.add("hidden");
    document.getElementById("exam-result-panel").classList.remove("hidden");

    const titleEl = document.getElementById("exam-result-title");
    const subEl = document.getElementById("exam-result-subtitle");

    document.getElementById("res-net-wpm").textContent = String(attempt.netWpm);
    document.getElementById("res-gross-wpm").textContent = String(attempt.grossWpm);
    document.getElementById("res-accuracy").textContent = `${attempt.accuracy}%`;
    document.getElementById("res-errors").textContent = String(attempt.errors);
    document.getElementById("res-chars").textContent = String(attempt.chars);

    const certStudio = document.getElementById("certificate-studio");

    if (attempt.passed) {
      titleEl.textContent = "🎉 Congratulations!";
      subEl.textContent = "You are officially TypeMaster Certified.";
      certStudio.classList.remove("hidden");
      renderCertificateSection();
    } else {
      titleEl.textContent = "Exam Not Passed";
      subEl.textContent = "Minimum requirement: 25 WPM and 85% Accuracy.";
      certStudio.classList.add("hidden");
    }
  }

  function renderCertificateSection() {
    const profile = AppState.currentUser;
    if (!profile || !profile.exam.passed) return;

    const score = profile.exam.latestScore || {
      netWpm: profile.exam.bestNetWpm,
      accuracy: profile.exam.bestAccuracy
    };
    const tier = determineSkillTier(score.netWpm, score.accuracy);
    profile.exam.skillTier = tier;

    document.getElementById("cert-tier-summary").textContent = `${tier.title} — ${tier.subtitle}`;

    const guestNameBox = document.getElementById("guest-cert-name-box");
    const guestNameInput = document.getElementById("guest-cert-name-input");
    const certNameErr = document.getElementById("cert-name-error");
    certNameErr.classList.add("hidden");

    let candidateName = profile.exam.candidateName || (AppState.isGuest ? "Guest Candidate" : profile.name);

    if (AppState.isGuest) {
      guestNameBox.classList.remove("hidden");
      guestNameInput.value = profile.exam.candidateName || "";
    } else {
      guestNameBox.classList.add("hidden");
      candidateName = profile.name;
    }

    const canvas = document.getElementById("certificate-canvas");
    try {
      drawCertificateCanvas(canvas, {
        candidateName,
        issueDate: profile.exam.certificateDate || new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
        certificateId: profile.exam.certificateId,
        netWpm: score.netWpm,
        accuracy: score.accuracy,
        tier
      });
    } catch (err) {
      showToast("Unable to generate certificate preview: " + err.message, "error");
    }
  }

  function handleGuestCertNameUpdate() {
    const input = document.getElementById("guest-cert-name-input");
    const errEl = document.getElementById("cert-name-error");
    const val = input.value.trim();

    if (val.length < 2) {
      errEl.textContent = "Please enter a valid candidate name (at least 2 characters).";
      errEl.classList.remove("hidden");
      return;
    }
    errEl.classList.add("hidden");
    AppState.currentUser.exam.candidateName = val;
    persistCurrentProfile();
    renderCertificateSection();
    showToast("Certificate updated with your candidate name.");
  }

  function handleDownloadCertificatePNG() {
    const profile = AppState.currentUser;
    if (!profile || !profile.exam.passed) return;

    if (AppState.isGuest && !profile.exam.candidateName) {
      const val = document.getElementById("guest-cert-name-input").value.trim();
      if (val.length < 2) {
        const errEl = document.getElementById("cert-name-error");
        errEl.textContent = "Enter your full name above before downloading your certificate.";
        errEl.classList.remove("hidden");
        document.getElementById("guest-cert-name-input").focus();
        return;
      }
      profile.exam.candidateName = val;
      persistCurrentProfile();
      renderCertificateSection();
    }

    try {
      const canvas = document.getElementById("certificate-canvas");
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `TypeMaster-Certificate-${profile.exam.certificateId}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("Certificate downloaded (1200 × 850 PNG).");
    } catch (err) {
      showToast("Certificate download failed. Please try again.", "error");
    }
  }

  function handlePrintCertificate() {
    const profile = AppState.currentUser;
    if (!profile || !profile.exam.passed) return;

    if (AppState.isGuest && !profile.exam.candidateName) {
      const val = document.getElementById("guest-cert-name-input").value.trim();
      if (val.length < 2) {
        const errEl = document.getElementById("cert-name-error");
        errEl.textContent = "Enter your full name above before printing your certificate.";
        errEl.classList.remove("hidden");
        document.getElementById("guest-cert-name-input").focus();
        return;
      }
      profile.exam.candidateName = val;
      persistCurrentProfile();
      renderCertificateSection();
    }

    try {
      const canvas = document.getElementById("certificate-canvas");
      const img = document.getElementById("print-certificate-img");
      img.src = canvas.toDataURL("image/png");
      setTimeout(() => global.print(), 120);
    } catch (err) {
      showToast("Could not prepare print view.", "error");
    }
  }

  // ========================================================================
  // 13. Profile & Statistics View
  // ========================================================================
  function renderProfileView() {
    const profile = AppState.currentUser;
    if (!profile) return;

    const summary = computeProfileSummary(profile);
    document.getElementById("prof-name").textContent = AppState.isGuest ? "Guest User" : profile.name;
    document.getElementById("prof-username").textContent = AppState.isGuest ? "Temporary Session" : profile.username;
    document.getElementById("prof-progress").textContent = `${summary.progressPct}%`;
    document.getElementById("prof-levels").textContent = `${summary.completed} / 50`;
    document.getElementById("prof-avg-wpm").textContent = String(summary.avgWpm);
    document.getElementById("prof-best-wpm").textContent = String(summary.bestWpm);
    document.getElementById("prof-avg-acc").textContent = `${summary.avgAcc}%`;
    document.getElementById("prof-best-acc").textContent = `${summary.bestAcc}%`;
    document.getElementById("prof-practice-sessions").textContent = String(profile.practiceStats.sessions || 0);

    let examStatus = "Locked";
    if (profile.exam.passed) examStatus = "Passed";
    else if (profile.completedLevels.length >= 48) examStatus = "Unlocked (Ready)";
    document.getElementById("prof-exam-status").textContent = examStatus;

    document.getElementById("prof-cert-status").textContent = profile.exam.passed
      ? `Certified (${profile.exam.certificateId})`
      : "Not Earned";

    document.getElementById("profile-save-progress-btn").classList.toggle("hidden", !AppState.isGuest);

    const certCallout = document.getElementById("profile-cert-callout");
    if (profile.exam.passed) {
      certCallout.classList.remove("hidden");
      document.getElementById("profile-cert-id-text").textContent =
        `Certificate ID: ${profile.exam.certificateId} • ${profile.exam.skillTier ? profile.exam.skillTier.title : ""}`;
    } else {
      certCallout.classList.add("hidden");
    }
  }

  // ========================================================================
  // 14. Reusable Modal Helper
  // ========================================================================
  function openModal({ badge, title, subtitle, starsHtml, stats, buttons }) {
    document.getElementById("modal-badge").textContent = badge || "★";
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-subtitle").textContent = subtitle || "";

    const starsEl = document.getElementById("modal-stars");
    starsEl.textContent = starsHtml || "";
    starsEl.classList.toggle("hidden", !starsHtml);

    const statsEl = document.getElementById("modal-stats");
    statsEl.innerHTML = "";
    (stats || []).forEach((s) => {
      const box = document.createElement("div");
      box.className = "rule-box";
      box.innerHTML = `<span class="rule-label">${s.label}</span><strong>${s.value}</strong>`;
      statsEl.appendChild(box);
    });

    const actionsEl = document.getElementById("modal-actions");
    actionsEl.innerHTML = "";
    (buttons || []).forEach((btnCfg) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `btn ${btnCfg.cls || "btn-secondary"}`;
      b.textContent = btnCfg.label;
      b.addEventListener("click", btnCfg.onClick);
      actionsEl.appendChild(b);
    });

    document.getElementById("modal-backdrop").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modal-backdrop").classList.add("hidden");
  }

  // ========================================================================
  // 15. Event Wiring & Initialization
  // ========================================================================
  function bindGlobalEvents() {
    // Auth tabs & forms
    document.getElementById("tab-login").addEventListener("click", () => switchAuthTab("login"));
    document.getElementById("tab-signup").addEventListener("click", () => switchAuthTab("signup"));
    document.getElementById("login-form").addEventListener("submit", handleLoginSubmit);
    document.getElementById("signup-form").addEventListener("submit", handleSignupSubmit);
    document.getElementById("guest-btn").addEventListener("click", handleContinueAsGuest);

    // Guest -> User migration triggers
    document.getElementById("save-progress-btn").addEventListener("click", () => showAuthScreen("signup", true));
    document.getElementById("mobile-save-progress-btn").addEventListener("click", () => {
      closeMobileDrawer();
      showAuthScreen("signup", true);
    });
    document.getElementById("profile-save-progress-btn").addEventListener("click", () => showAuthScreen("signup", true));
    document.getElementById("cancel-migration-btn").addEventListener("click", () => {
      AppState.isMigratingGuest = false;
      enterAppShell();
    });

    // Logout
    document.getElementById("logout-btn").addEventListener("click", handleLogout);
    document.getElementById("mobile-logout-btn").addEventListener("click", handleLogout);

    // Navbar & view switching
    document.getElementById("brand-home-btn").addEventListener("click", () => switchView("path"));
    document.getElementById("profile-badge-btn").addEventListener("click", () => switchView("profile"));

    document.querySelectorAll(".nav-link, .mobile-nav-link").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.view) switchView(btn.dataset.view);
      });
    });

    document.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.jump));
    });

    // Mobile drawer toggle
    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      const drawer = document.getElementById("mobile-drawer");
      const btn = document.getElementById("mobile-menu-btn");
      const isHidden = drawer.classList.toggle("hidden");
      btn.setAttribute("aria-expanded", String(!isHidden));
    });

    // Theme toggle
    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme") || "dark";
      applyTheme(curr === "dark" ? "light" : "dark");
    });

    // Quick resume next unlocked level
    document.getElementById("quick-resume-btn").addEventListener("click", () => {
      const unlockedDay = ensureUnlockedDay(AppState.currentUser);
      const nextLvl = LEVELS.find((l) => l.day === unlockedDay) || LEVELS[0];
      openLevelArena(nextLvl.id);
    });

    // Horizontal Stage Carousel Left/Right navigation buttons
    document.getElementById("stage-prev-btn").addEventListener("click", () => {
      const curr = AppState.activeStageIndex !== null ? AppState.activeStageIndex : 0;
      scrollToStageIndex(curr - 1, false);
    });
    document.getElementById("stage-next-btn").addEventListener("click", () => {
      const curr = AppState.activeStageIndex !== null ? AppState.activeStageIndex : 0;
      scrollToStageIndex(curr + 1, false);
    });

    // Level Arena controls
    document.getElementById("arena-back-btn").addEventListener("click", () => switchView("path"));
    document.getElementById("arena-restart-btn").addEventListener("click", () => {
      if (AppState.currentLevelId) {
        const lvl = LEVELS.find((l) => l.id === AppState.currentLevelId);
        openLevelArena(AppState.currentLevelId, Boolean(lvl && lvl.pool));
      }
    });
    document.getElementById("arena-toggle-kbd-btn").addEventListener("click", () => {
      AppState.keyboardVisible = !AppState.keyboardVisible;
      document.getElementById("arena-keyboard-wrap").classList.toggle("hidden", !AppState.keyboardVisible);
      const btn = document.getElementById("arena-toggle-kbd-btn");
      btn.textContent = AppState.keyboardVisible ? "Hide Keyboard" : "Show Keyboard";
      btn.setAttribute("aria-pressed", String(AppState.keyboardVisible));
      if (AppState.activeEngine) AppState.activeEngine.focus();
    });

    // Practice Arena controls
    document.getElementById("practice-difficulty").addEventListener("change", startPracticeSession);
    document.getElementById("practice-time").addEventListener("change", startPracticeSession);
    document.getElementById("practice-new-btn").addEventListener("click", startPracticeSession);

    // Final Exam & Certificate controls
    document.getElementById("start-exam-btn").addEventListener("click", startFinalExam);
    document.getElementById("retake-exam-btn").addEventListener("click", startFinalExam);
    document.getElementById("regenerate-cert-btn").addEventListener("click", handleGuestCertNameUpdate);
    document.getElementById("download-cert-btn").addEventListener("click", handleDownloadCertificatePNG);
    document.getElementById("print-cert-btn").addEventListener("click", handlePrintCertificate);

    const viewExistingHandler = () => {
      const profile = AppState.currentUser;
      if (!profile || !profile.exam.passed) return;
      const lastPass = [...(profile.exam.attempts || [])].reverse().find((a) => a.passed) || {
        netWpm: profile.exam.bestNetWpm,
        grossWpm: profile.exam.bestNetWpm,
        accuracy: profile.exam.bestAccuracy,
        errors: 0,
        chars: FINAL_EXAM_TEXT.length,
        passed: true
      };
      switchView("exam");
      showExamResult(lastPass);
    };

    document.getElementById("view-existing-cert-btn").addEventListener("click", viewExistingHandler);
    document.getElementById("profile-view-cert-btn").addEventListener("click", viewExistingHandler);

    // Admin Dashboard controls
    document.getElementById("open-admin-modal-btn").addEventListener("click", openAdminPasscodeModal);
    document.getElementById("admin-passcode-cancel-btn").addEventListener("click", closeAdminPasscodeModal);
    document.getElementById("admin-passcode-form").addEventListener("submit", handleAdminPasscodeSubmit);
    document.getElementById("admin-exit-btn").addEventListener("click", exitAdminDashboard);
    document.getElementById("admin-refresh-btn").addEventListener("click", loadAdminDashboard);
    document.getElementById("admin-export-csv-btn").addEventListener("click", exportAdminCSV);
    document.getElementById("admin-toggle-cloud-btn").addEventListener("click", () => {
      document.getElementById("admin-cloud-panel").classList.toggle("hidden");
    });
    document.getElementById("admin-save-cloud-btn").addEventListener("click", handleSaveCloudConfig);
    document.getElementById("admin-clear-cloud-btn").addEventListener("click", handleClearCloudConfig);
    document.getElementById("admin-copy-sql-btn").addEventListener("click", handleCopySupabaseSQL);
    document.getElementById("adm-search-input").addEventListener("input", renderAdminUsersTable);
    document.getElementById("adm-filter-select").addEventListener("change", renderAdminUsersTable);
  }

  // ========================================================================
  // 16. Admin Analytics Dashboard & Cloud Sync
  // ========================================================================
  function openAdminPasscodeModal() {
    const errEl = document.getElementById("admin-passcode-error");
    errEl.classList.add("hidden");
    document.getElementById("admin-passcode-input").value = "";
    document.getElementById("admin-passcode-modal").classList.remove("hidden");
    document.getElementById("admin-passcode-input").focus();
  }

  function closeAdminPasscodeModal() {
    document.getElementById("admin-passcode-modal").classList.add("hidden");
  }

  function handleAdminPasscodeSubmit(e) {
    e.preventDefault();
    const entered = document.getElementById("admin-passcode-input").value;
    const errEl = document.getElementById("admin-passcode-error");
    if (entered !== ADMIN_PASSCODE) {
      errEl.textContent = "Invalid admin passcode.";
      errEl.classList.remove("hidden");
      return;
    }
    closeAdminPasscodeModal();
    enterAdminDashboard();
  }

  function enterAdminDashboard() {
    Login3D.unmount();
    AppState.isAdminMode = true;
    const navbarEl = document.querySelector(".navbar");
    if (navbarEl) navbarEl.classList.add("hidden");
    document.getElementById("auth-screen").classList.add("hidden");
    document.getElementById("app-shell").classList.remove("hidden");

    const cfg = getEffectiveCloudConfig();
    if (cfg) {
      document.getElementById("cloud-supabase-url").value = cfg.supabaseUrl;
      document.getElementById("cloud-supabase-key").value = cfg.supabaseAnonKey;
    }

    switchView("admin");
  }

  function exitAdminDashboard() {
    AppState.isAdminMode = false;
    const navbarEl = document.querySelector(".navbar");
    if (navbarEl) navbarEl.classList.remove("hidden");
    if (AppState.currentUser) {
      enterAppShell();
    } else {
      showAuthScreen("login", false);
    }
  }

  function normalizeLocalUsersForAdmin() {
    return getUsers().map((u) => ({
      id: u.id,
      name: u.name,
      username: u.username,
      completedCount: u.completedLevels ? u.completedLevels.length : 0,
      unlockedDay: ensureUnlockedDay(u),
      practiceSessions: u.practiceStats ? u.practiceStats.sessions || 0 : 0,
      certPassed: Boolean(u.exam && u.exam.passed),
      certId: u.exam ? u.exam.certificateId : null,
      bestWpm: u.exam ? u.exam.bestNetWpm || 0 : 0,
      bestAcc: u.exam ? u.exam.bestAccuracy || 0 : 0,
      skillTier: u.exam && u.exam.skillTier ? u.exam.skillTier.title : "",
      lastActiveAt: u.lastActiveAt || ""
    }));
  }

  async function loadAdminDashboard() {
    const badge = document.getElementById("admin-source-badge");
    let users = normalizeLocalUsersForAdmin();
    let events = getLocalActivityLog();
    let source = "local";

    const cfg = getEffectiveCloudConfig();
    if (cfg && typeof fetch === "function") {
      badge.textContent = "Syncing Cloud...";
      try {
        const headers = {
          apikey: cfg.supabaseAnonKey,
          Authorization: `Bearer ${cfg.supabaseAnonKey}`
        };
        const [usersRes, eventsRes] = await Promise.all([
          fetch(`${cfg.supabaseUrl}/rest/v1/typemaster_users_sync?select=*&order=last_active_at.desc`, { headers }),
          fetch(`${cfg.supabaseUrl}/rest/v1/typemaster_events?select=*&order=created_at.desc&limit=200`, { headers })
        ]);
        if (!usersRes.ok || !eventsRes.ok) {
          throw new Error(`HTTP ${usersRes.status}/${eventsRes.status}`);
        }
        const cloudUsers = await usersRes.json();
        const cloudEvents = await eventsRes.json();

        users = (Array.isArray(cloudUsers) ? cloudUsers : []).map((u) => ({
          id: u.id,
          name: u.name,
          username: u.username,
          completedCount: u.completed_count || 0,
          unlockedDay: u.unlocked_day || 1,
          practiceSessions: u.practice_sessions || 0,
          certPassed: Boolean(u.cert_passed),
          certId: u.cert_id || null,
          bestWpm: u.best_wpm || 0,
          bestAcc: u.best_acc || 0,
          skillTier: u.skill_tier || "",
          lastActiveAt: u.last_active_at || ""
        }));

        events = (Array.isArray(cloudEvents) ? cloudEvents : []).map((e) => ({
          id: e.id,
          eventType: e.event_type,
          name: e.name,
          username: e.username,
          details: e.details || "",
          createdAt: e.created_at
        }));
        source = "cloud";
        badge.textContent = "Supabase Cloud Live";
      } catch (err) {
        badge.textContent = "Local Fallback (Cloud Error)";
        showToast("Could not reach Supabase tables. Showing local browser data.", "warning");
      }
    } else {
      badge.textContent = "Local Browser Storage";
    }

    AppState.adminSnapshot = { users, events, source };
    renderAdminKPIs();
    renderAdminUsersTable();
    renderAdminActivityList();
  }

  function renderAdminKPIs() {
    const { users, events } = AppState.adminSnapshot;
    const totalLogins = events.filter((e) => e.eventType === "login").length;
    const guestSessions = events.filter((e) => e.eventType === "guest_start").length;
    const certifiedUsers = users.filter((u) => u.certPassed);
    const certEventsCount = events.filter((e) => e.eventType === "certificate_issued").length;
    const totalCerts = Math.max(certifiedUsers.length, certEventsCount);

    let avgCertWpm = 0;
    if (certifiedUsers.length > 0) {
      const sum = certifiedUsers.reduce((acc, u) => acc + (u.bestWpm || 0), 0);
      avgCertWpm = Math.round(sum / certifiedUsers.length);
    }

    document.getElementById("adm-total-users").textContent = String(users.length);
    document.getElementById("adm-total-logins").textContent = String(totalLogins);
    document.getElementById("adm-guest-sessions").textContent = String(guestSessions);
    document.getElementById("adm-total-certs").textContent = String(totalCerts);
    document.getElementById("adm-avg-wpm").textContent = String(avgCertWpm);
  }

  function renderAdminUsersTable() {
    const tbody = document.getElementById("adm-users-tbody");
    const query = (document.getElementById("adm-search-input").value || "").trim().toLowerCase();
    const filter = document.getElementById("adm-filter-select").value;
    const users = AppState.adminSnapshot.users || [];

    const filtered = users.filter((u) => {
      if (filter === "certified" && !u.certPassed) return false;
      if (filter === "active" && u.unlockedDay < 2 && u.completedCount === 0) return false;
      if (!query) return true;
      return (
        (u.name || "").toLowerCase().includes(query) ||
        (u.username || "").toLowerCase().includes(query) ||
        (u.certId || "").toLowerCase().includes(query)
      );
    });

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="9" class="muted" style="text-align:center; padding: 24px;">No matching users found yet.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((u) => {
        const lastActive = u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString() : "—";
        const certBadge = u.certPassed
          ? `<span class="stage-pill badge-gold">Certified</span>`
          : `<span class="muted">Not Earned</span>`;
        const score = u.certPassed ? `${u.bestWpm} WPM / ${u.bestAcc}%` : "—";
        return `
          <tr>
            <td><strong>${escapeHtml(u.name)}</strong></td>
            <td>${escapeHtml(u.username)}</td>
            <td>${u.completedCount} / 50</td>
            <td>Day ${u.unlockedDay}</td>
            <td>${u.practiceSessions}</td>
            <td>${certBadge}</td>
            <td><code>${escapeHtml(u.certId || "—")}</code></td>
            <td>${escapeHtml(score)}</td>
            <td>${escapeHtml(lastActive)}</td>
          </tr>
        `;
      })
      .join("");
  }

  function renderAdminActivityList() {
    const listEl = document.getElementById("adm-activity-list");
    const events = AppState.adminSnapshot.events || [];
    if (events.length === 0) {
      listEl.innerHTML = `<li class="muted">No login or certificate activity recorded yet.</li>`;
      return;
    }

    const labels = {
      signup: "🆕 Sign Up",
      login: "🔑 Login",
      guest_start: "👤 Guest Session",
      certificate_issued: "🏆 Certificate Issued"
    };

    listEl.innerHTML = events
      .slice(0, 60)
      .map((e) => {
        const ts = e.createdAt ? new Date(e.createdAt).toLocaleString() : "";
        const badge = labels[e.eventType] || escapeHtml(e.eventType);
        return `
          <li class="admin-activity-item">
            <div>
              <strong>${badge}</strong> — ${escapeHtml(e.name)} (<code>${escapeHtml(e.username)}</code>)
              ${e.details ? `<span class="muted">• ${escapeHtml(e.details)}</span>` : ""}
            </div>
            <span class="muted">${escapeHtml(ts)}</span>
          </li>
        `;
      })
      .join("");
  }

  function handleSaveCloudConfig() {
    const url = document.getElementById("cloud-supabase-url").value.trim().replace(/\/+$/, "");
    const key = document.getElementById("cloud-supabase-key").value.trim();
    if (!url || !key) {
      showToast("Enter both Supabase Project URL and Anon Key.", "error");
      return;
    }
    safeStorageSet(localStorage, STORAGE_KEYS.CLOUD_CONFIG, {
      supabaseUrl: url,
      supabaseAnonKey: key
    });
    // Push any existing local users to cloud on initial connect
    getUsers().forEach((u) => syncProfileToCloud(u));
    showToast("Cloud sync saved! Fetching live records...");
    loadAdminDashboard();
  }

  function handleClearCloudConfig() {
    try {
      localStorage.removeItem(STORAGE_KEYS.CLOUD_CONFIG);
    } catch (e) {
      // Ignore
    }
    document.getElementById("cloud-supabase-url").value = "";
    document.getElementById("cloud-supabase-key").value = "";
    showToast("Disconnected cloud sync. Using local browser storage.");
    loadAdminDashboard();
  }

  function handleCopySupabaseSQL() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SUPABASE_SETUP_SQL)
        .then(() => showToast("Supabase SQL copied to clipboard!"))
        .catch(() => showToast("Clipboard blocked — check README.md for the SQL snippet.", "warning"));
    } else {
      showToast("Clipboard unavailable — check README.md for the SQL snippet.", "warning");
    }
  }

  function exportAdminCSV() {
    const users = AppState.adminSnapshot.users || [];
    const header = ["Name", "Username", "CompletedLevels", "UnlockedDay", "PracticeSessions", "Certified", "CertificateID", "BestWPM", "BestAccuracy", "SkillTier", "LastActive"];
    const rows = users.map((u) => [
      u.name,
      u.username,
      `${u.completedCount}/50`,
      u.unlockedDay,
      u.practiceSessions,
      u.certPassed ? "Yes" : "No",
      u.certId || "",
      u.bestWpm,
      u.bestAcc,
      u.skillTier || "",
      u.lastActiveAt || ""
    ]);

    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell == null ? "" : cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `TypeMaster-Users-Certificates-${getTodayISO()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Exported Users & Certificates CSV.");
  }

  function bootstrap() {
    applyTheme(getSavedTheme());
    bindGlobalEvents();

    // Restore active session from sessionStorage if present
    const session = safeStorageGet(sessionStorage, STORAGE_KEYS.SESSION, null);
    if (session && session.mode === "user" && session.userId) {
      const users = getUsers();
      const matched = users.find((u) => u.id === session.userId);
      if (matched) {
        AppState.currentUser = matched;
        AppState.isGuest = false;
        enterAppShell();
        return;
      }
    } else if (session && session.mode === "guest" && session.guestProfile) {
      AppState.currentUser = session.guestProfile;
      AppState.isGuest = true;
      enterAppShell();
      return;
    }

    showAuthScreen("login", false);
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})(window);
