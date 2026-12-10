import { state } from "../state.js";
import { MAX_NOTE_LENGTH, sanitizeNoteText } from "../validators.js";

// Notepad configuration
const NOTE_KEY = "notepadText";
const VISIBILITY_KEY = "showTodo";
const SAVE_DELAY_MS = 400;
const PREVIEW_MAX_CHARS = 600;
const NEAR_CAP_RATIO = 0.9;

// Legacy to-do seed tasks, used only to recognise untouched defaults.
const LEGACY_SEED_TASKS = Object.freeze({
  "dt-1": "Checkout the Setting for Functions & Customization",
  "dt-2": "Click INFO button in the corner of Settings",
  "dt-3": "Double-Click the Greeting text to set your Name",
  "dt-4": "Click the Google icon in Search Box to change it",
  "dt-5": "Go to Settings > Appearance & select a Theme",
});

function isUntouchedSeedTask(task) {
  const seedText = LEGACY_SEED_TASKS[String(task?.id)];
  return seedText !== undefined && String(task?.text || "").trim() === seedText;
}

function legacyTodoToLine(task) {
  if (typeof task === "string") {
    const text = task.trim();
    return text ? `- [ ] ${text}` : "";
  }
  if (!task || typeof task !== "object") return "";
  const text = String(task.text ?? "").trim();
  if (!text || isUntouchedSeedTask(task)) return "";
  return `- [${task.completed ? "x" : " "}] ${text}`;
}

// One-time migration: saved to-dos become lines of the note.
export function migrateTodosToNote() {
  if (state.get("notepadMigrated") === true) return;

  const legacy = state.get("todos");
  const lines = Array.isArray(legacy)
    ? legacy.map(legacyTodoToLine).filter(Boolean)
    : [];

  if (lines.length > 0) {
    const existing = state.get(NOTE_KEY) || "";
    const migrated = lines.join("\n");
    const next = existing.trim() ? `${existing}\n\n${migrated}` : migrated;
    if (!state.set(NOTE_KEY, sanitizeNoteText(next))) return;
  }

  state.set("notepadMigrated", true);
}

// Keep the caret in place when text changes elsewhere in the note.
function mapCaret(before, after, position) {
  let prefix = 0;
  const limit = Math.min(before.length, after.length);
  while (prefix < limit && before[prefix] === after[prefix]) prefix += 1;
  if (position <= prefix) return position;
  const shifted = position + (after.length - before.length);
  return Math.min(after.length, Math.max(prefix, shifted));
}

// Notepad widget
export class NotepadManager {
  constructor() {
    this.els = {
      btn: document.getElementById("todo-toggle-button"),
      popup: document.getElementById("todo-popup"),
      text: document.getElementById("notepad-text"),
      status: document.getElementById("notepad-status"),
      card: document.getElementById("pinned-note-widget"),
      cardOpen: document.getElementById("pinned-note-open"),
      cardText: document.getElementById("pinned-note-text"),
    };
    this.saveTimer = null;
    this.dirty = false;
    this.saveFailed = false;

    if (!this.els.btn || !this.els.popup || !this.els.text) return;

    this.init();
    window.YD_Notepad = this;
  }

  init() {
    const { btn, popup, text } = this.els;
    text.maxLength = MAX_NOTE_LENGTH;
    text.value = this.readStored();

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.toggle();
    });

    this.els.cardOpen?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.open();
    });

    document.addEventListener("click", (e) => {
      if (this.isOpen() && !popup.contains(e.target)) this.close();
    });
    popup.addEventListener("click", (e) => e.stopPropagation());

    text.addEventListener("input", () => {
      this.dirty = true;
      this.saveFailed = false;
      this.scheduleSave();
      this.updateStatus();
    });
    text.addEventListener("blur", () => this.flush());
    text.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      this.close({ restoreFocus: true });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) this.flush();
      else this.syncFromStorage();
    });
    window.addEventListener("pagehide", () => this.flush());
    window.addEventListener("storage", (e) => {
      if (e.key === NOTE_KEY || e.key === null) this.syncFromStorage();
    });

    state.subscribe((key, value) => {
      if (key === NOTE_KEY) this.applyExternal(value ?? "");
      if (key === VISIBILITY_KEY) this.updateVisibility();
    });

    this.updateVisibility();
    this.updateStatus();
  }

  // Popup visibility
  isOpen() {
    return this.els.popup.classList.contains("visible");
  }

  isEnabled() {
    return state.get(VISIBILITY_KEY) !== false;
  }

  toggle() {
    if (this.isOpen()) this.close();
    else this.open();
  }

  open() {
    if (!this.isEnabled()) return;
    const { btn, popup, text } = this.els;
    popup.classList.add("visible");
    btn.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    popup.setAttribute("aria-hidden", "false");
    this.focusEditor();
  }

  // Focus the note with the caret at the end, ready to type.
  focusEditor() {
    const { text } = this.els;
    const place = () => {
      text.focus({ preventScroll: true });
      const end = text.value.length;
      text.setSelectionRange(end, end);
      text.scrollTop = text.scrollHeight;
    };
    place();
    // A popup that is still becoming visible cannot take focus yet.
    if (document.activeElement !== text) {
      requestAnimationFrame(() => {
        if (this.isOpen()) place();
      });
    }
  }

  close({ restoreFocus = false } = {}) {
    const { btn, popup, text } = this.els;
    this.flush();
    popup.classList.remove("visible");
    btn.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    popup.setAttribute("aria-hidden", "true");
    if (restoreFocus) btn.focus({ preventScroll: true });
    else if (document.activeElement === text) text.blur();
  }

  // Persistence
  readStored() {
    const value = state.get(NOTE_KEY);
    return typeof value === "string" ? value : "";
  }

  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), SAVE_DELAY_MS);
  }

  flush() {
    clearTimeout(this.saveTimer);
    this.saveTimer = null;
    if (!this.dirty || this.saveFailed) return;
    if (state.set(NOTE_KEY, this.els.text.value)) {
      this.dirty = false;
      this.renderPreview();
    } else {
      // Keep the text on screen; retry on the next keystroke.
      this.saveFailed = true;
    }
    this.updateStatus();
  }

  // Another tab wrote the note: drop the cached copy and re-read it.
  syncFromStorage() {
    state.clearCache(NOTE_KEY);
    this.applyExternal(this.readStored());
  }

  applyExternal(value) {
    const { text } = this.els;
    if (value === text.value) {
      this.dirty = false;
      this.renderPreview();
      return;
    }
    // Unsaved local typing wins; it is written on the next save.
    if (this.dirty) return;

    const before = text.value;
    const focused = document.activeElement === text;
    const { selectionStart, selectionEnd, scrollTop } = text;
    text.value = value;
    if (focused) {
      text.setSelectionRange(
        mapCaret(before, value, selectionStart),
        mapCaret(before, value, selectionEnd),
      );
    }
    text.scrollTop = scrollTop;
    this.renderPreview();
    this.updateStatus();
  }

  // Length and save status
  updateStatus() {
    const { status, text } = this.els;
    if (!status) return;
    const length = text.value.length;
    const cap = MAX_NOTE_LENGTH.toLocaleString();
    let message = "";
    if (this.saveFailed) {
      message = "Not saved: browser storage is full or unavailable.";
    } else if (length >= MAX_NOTE_LENGTH) {
      message =
        `Note is full (${cap} characters). Delete some text to keep writing.`;
    } else if (length >= MAX_NOTE_LENGTH * NEAR_CAP_RATIO) {
      message = `${length.toLocaleString()} / ${cap} characters`;
    }
    status.textContent = message;
    status.hidden = message === "";
    status.classList.toggle(
      "is-warning",
      this.saveFailed || length >= MAX_NOTE_LENGTH,
    );
  }

  // Dashboard preview card
  renderPreview() {
    const { card, cardText } = this.els;
    if (!card || !cardText) return;
    const preview = this.readStored().trim().slice(0, PREVIEW_MAX_CHARS);
    const show = this.isEnabled() && preview !== "";
    card.classList.toggle("hidden", !show);
    if (show && cardText.textContent !== preview) {
      cardText.textContent = preview;
    }
  }

  updateVisibility() {
    const enabled = this.isEnabled();
    this.els.btn.classList.toggle("hidden", !enabled);
    if (!enabled && this.isOpen()) this.close();
    this.renderPreview();
  }
}
// [src/modules/notepad.js] YourDynamicDashboard V3.0.0 (Ditom Baroi Antu - 2025-26)
