import { state } from "../state.js";
import { formatTime, showCustomPrompt } from "../utils.js";

// Clock content
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const DAILY_GREETING_STORAGE_KEY = "ydd_daily_greeting";
const MAX_USER_NAME_LENGTH = 12;

const GREETING_VARIANTS = Object.freeze({
  earlyMorning: [
    "Do you get up early?",
    "Up before the sun?",
    "Early start today?",
    "Morning, early bird!",
    "Quiet start, huh?",
    "Ready for a fresh start?",
    "Coffee and Claude time?",
    "Any new model drops overnight?",
    "Fresh context window!",
    "Overnight runs finished?",
    "Up before the models?",
    "Who topped the arena overnight?",
  ],
  morning: [
    "Good morning",
    "G' morning!",
    "Happy {day}!",
    "How's your day?",
    "Ready for today?",
    "Morning going okay?",
    "Coffee and Claude time!",
    "Any new model drops?",
    "Checked the arena today?",
    "What are we shipping today?",
    "Prompt of the day?",
    "New release notes to read?",
    "Happy {day}, let's ship!",
    "Read the arXiv feed yet?",
    "Claude, ego!",
    "Ego get 'em!",
    "Zero-shot morning.",
  ],
  afternoon: [
    "Good afternoon",
    "How's your day going?",
    "Happy {day}!",
    "Midday check-in?",
    "Still going strong?",
    "Need a quick reset?",
    "Checked the leaderboard?",
    "Who's #1 on the arena now?",
    "Tokens well spent?",
    "Any PRs to review?",
    "Agents behaving today?",
    "Any new SOTA claims?",
    "Time to delegate something?",
    "New model worth a try?",
  ],
  evening: [
    "Good evening",
    "How was your day?",
    "Evening check-in?",
    "Made it through okay?",
    "What feels good tonight?",
    "Take it easy tonight.",
    "What did we ship today?",
    "Merged anything good?",
    "Any surprise releases today?",
    "Did the rankings shift?",
    "Let the agents take over?",
    "Good diffs today?",
    "Where'd the day ego?",
  ],
  night: [
    "Good night",
    "Sleep well",
    "Rest easy tonight.",
    "Time to unwind?",
    "Tomorrow can wait.",
    "Ready for some rest?",
    "Kick off one last run?",
    "Queue it for tomorrow.",
    "Let Claude cook overnight?",
    "Commit, push, unwind.",
    "Ready to /compact the day?",
    "Drops usually land tomorrow.",
    "Time to let ego.",
  ],
  lateNight: [
    "Are you still awake?",
    "Didn't you go to bed?",
    "Still up?",
    "One last thought?",
    "Night owl again?",
    "Time for sleep?",
    "One more prompt?",
    "Still debugging?",
    "Refreshing the arena again?",
    "Waiting for a launch?",
    "Night shift with Claude?",
    "Hallucinating yet?",
  ],
});

// Time-agnostic quips: can appear in any period and are shown as-is,
// without the user's name appended.
const GREETING_QUIPS = Object.freeze([
  "Hallucination-free. Probably.",
  "Powered by Gemini & vibes.",
  "Temperature: 0.7.",
  "1M tokens, zero focus.",
  "Counting R's in strawberry...",
  "Gemini approves this UI.",
  "Prompted to perfection.",
  "Descending the gradient.",
  "Overfitting to coffee.",
  "No NaNs today.",
  "Seed: 42.",
  "Escaping local minima.",
  "Low loss, high vibes.",
  "99% confident.",
  "Weights initialized.",
  "Blurring yesterday's bugs.",
  "Crystal clear KPIs.",
  "Frosted & focused.",
  "60 FPS, O(n²) backend.",
]);
// Time-specific quips: same no-name rule, but only shown in their period.
const PERIOD_QUIPS = Object.freeze({
  earlyMorning: [
    "Cold start. Brain still loading weights.",
    "Reward signal: negative. Coffee required.",
    "Awake? Must be an off-by-one error.",
    "Even GPT refuses to be cheerful at 5 AM.",
    "Cron job called. Unfortunately, you answered.",
    "Discount factor γ = 0. Surviving the next 5 minutes.",
  ],
  morning: [
    "Time to Claude your way through standup.",
    "Today's policy: epsilon-greedy for caffeine.",
    "Gemini-ing a reason to attend this sync.",
    "Git blame says yesterday-you did this.",
    "RLHF trained me to say 'Good morning.'",
    "GPT'd the boilerplate, praying for prod.",
  ],
  afternoon: [
    "Claude-ing this legacy code until it confesses.",
    "Reward hacking my way to 5 PM.",
    "Works locally. Ship it and mute Slack.",
    "Gemini-d the regex. Nobody touch it.",
    "Sparse rewards, dense Jira tickets.",
    "LGTM. (Didn't read a single line.)",
  ],
  evening: [
    "KL divergence from work-life balance: critical.",
    "Just one small refactor. Famous last tokens.",
    "The sun set. Your build still failed.",
    "Reward shaping yourself into overtime.",
    "Gemini says stop. Jira says suffer.",
    "Deploying on evening vibes. Bold policy.",
  ],
  night: [
    "Vibe-coding straight into a segfault.",
    "GPT-ing into the void. Void returned undefined.",
    "Bellman equation says go to bed.",
    "Pushing straight to main. Feel something.",
    "Claude can't apologize its way out of this bug.",
    "Your biological context window is full.",
  ],
  lateNight: [
    "Terminal state reached. Why are you awake?",
    "Segfault in circadian rhythm (core dumped).",
    "Reward = -∞. Close the laptop.",
    "3 AM commits: tomorrow's postmortem.",
    "Claude is concerned for your wellbeing.",
    "Kill -9 yourself to bed.",
  ],
});
// Share of page loads that show a quip (period or any-time) instead of a
// time-of-day greeting.
const QUIP_CHANCE = 0.5;

// Greeting selection
// A fresh line is picked on each page load, then held for the rest of the
// period so the per-second update doesn't reshuffle it. The last line shown
// per period is remembered so a refresh doesn't repeat it.
const sessionGreeting = {};

function readLastGreetings() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(DAILY_GREETING_STORAGE_KEY) || "null",
    );
    return stored?.last && typeof stored.last === "object" &&
        !Array.isArray(stored.last)
      ? { ...stored.last }
      : {};
  } catch {
    return {};
  }
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function pickGreeting(period, variants) {
  const cached = sessionGreeting[period];
  if (cached) return cached;

  const last = readLastGreetings();
  const periodQuips = PERIOD_QUIPS[period] || [];
  let pick;
  for (let attempt = 0; attempt < 5; attempt++) {
    pick = Math.random() < QUIP_CHANCE
      ? {
        // Split quips evenly between this period's and the any-time pool.
        text: randomItem(
          periodQuips.length && Math.random() < 0.5
            ? periodQuips
            : GREETING_QUIPS,
        ),
        quip: true,
      }
      : { text: randomItem(variants), quip: false };
    if (pick.text !== last[period]) break;
  }

  sessionGreeting[period] = pick;
  last[period] = pick.text;
  try {
    localStorage.setItem(
      DAILY_GREETING_STORAGE_KEY,
      JSON.stringify({ last }),
    );
  } catch {
    // Storage unavailable: still random per load, just without repeat-avoidance.
  }
  return pick;
}

// Clock widget
export class Clock {
  constructor() {
    this.els = {
      master: document.querySelector(".master-clock-container"),
      digital: document.getElementById("digital-clock-container"),
      analog: document.getElementById("analog-clock-container"),
      hours: document.getElementById("clock-hours"),
      minutes: document.getElementById("clock-minutes"),
      seconds: document.getElementById("clock-seconds"),
      ampm: document.getElementById("clock-ampm"),

      dateRow: document.getElementById("clock-date-row"),
      day: document.getElementById("clock-day"),
      date: document.getElementById("clock-date"),

      greeting: document.getElementById("greeting-text"),
      hourHand: document.getElementById("hour-hand"),
      minuteHand: document.getElementById("minute-hand"),
      secondDot: document.getElementById("second-dot"),
    };

    this.currentGreeting = "";
    this._secondTimer = null;
    this._animationFrame = null;
    this._greetingDelayTimer = null;
    this._greetingTypingTimer = null;
    this._visibilityHandler = () => this.handleVisibilityChange();
    this.init();
  }

  init() {
    this.update();
    document.addEventListener("visibilitychange", this._visibilityHandler);
    this.startSecondTimer();
    this.updateGreeting();

    this.toggleDateRow(state.get("showDate") === true);
    this.toggleGreetings(state.get("hideGreetings") === true);

    if (this.els.greeting) {
      this.els.greeting.style.cursor = "pointer";
      this.els.greeting.title = "Double-click to set your name";
      this.els.greeting.addEventListener("dblclick", () => this.setUserName());
    }

    state.subscribe((key, value) => {
      if (key === "clockType" || key === "clockFormat") {
        this.update();
        this.syncAnalogLoop();
        if (key === "clockType" && this.els.master) {
          this.els.master.classList.remove("clock-switched");
          void this.els.master.offsetWidth;
          this.els.master.classList.add("clock-switched");
        }
      }
      if (key === "disableAnimations") this.syncAnalogLoop();
      if (key === "showDate") this.toggleDateRow(value);
      if (key === "hideGreetings") this.toggleGreetings(value);
      if (key === "userName") {
        this.currentGreeting = "";
        this.updateGreeting();
      }
    });

    this.syncAnalogLoop();
  }

  startSecondTimer() {
    clearInterval(this._secondTimer);
    this._secondTimer = null;
    if (document.hidden) return;
    this._secondTimer = window.setInterval(() => this.update(), 1000);
  }

  syncAnalogLoop() {
    const shouldAnimate = !document.hidden &&
      state.get("clockType") === "analog";
    if (!shouldAnimate) {
      if (this._animationFrame !== null) {
        cancelAnimationFrame(this._animationFrame);
        this._animationFrame = null;
      }
      return;
    }
    if (this._animationFrame !== null) return;
    const animate = () => {
      if (document.hidden || state.get("clockType") !== "analog") {
        this._animationFrame = null;
        return;
      }
      this.updateAnalog();
      this._animationFrame = requestAnimationFrame(animate);
    };
    this._animationFrame = requestAnimationFrame(animate);
  }

  handleVisibilityChange() {
    if (document.hidden) {
      this.startSecondTimer();
      this.syncAnalogLoop();
      this.cancelGreetingAnimation();
      return;
    }
    this.startSecondTimer();
    this.update();
    this.syncAnalogLoop();
    this.updateGreeting();
  }

  async setUserName() {
    const currentName = String(state.get("userName") || "")
      .trim()
      .slice(0, MAX_USER_NAME_LENGTH);
    const newName = await showCustomPrompt(
      "What should I call you?",
      currentName,
      {
        maxLength: MAX_USER_NAME_LENGTH,
        autoFocus: true,
        selectAll: currentName.length > 0,
      },
    );
    if (newName !== null) {
      state.set(
        "userName",
        String(newName).trim().slice(0, MAX_USER_NAME_LENGTH),
      );
    }
  }

  toggleDateRow(show) {
    if (this.els.dateRow) {
      this.els.dateRow.classList.toggle("hidden", !show);
    }
  }

  toggleGreetings(hide) {
    if (this.els.greeting) {
      this.els.greeting.style.display = hide ? "none" : "";
      if (hide) this.cancelGreetingAnimation();
      else this.updateGreeting();
    }
  }

  // Clock display
  update() {
    const now = new Date();
    const type = state.get("clockType");
    const format = state.get("clockFormat");

    if (type === "analog") {
      this.els.master.classList.add("analog-active");
      this.els.master.classList.remove("digital-active");
      this.els.master.style.height = "250px";
    } else {
      this.els.master.classList.remove("analog-active");
      this.els.master.classList.add("digital-active");
      this.els.master.style.height = "140px";
    }

    let hours = now.getHours();
    if (format === "12") {
      this.els.ampm.textContent = hours >= 12 ? "PM" : "AM";
      hours = hours % 12 || 12;
    } else {
      this.els.ampm.textContent = "";
    }

    this.els.hours.textContent = formatTime(hours);
    this.els.minutes.textContent = formatTime(now.getMinutes());
    this.els.seconds.textContent = formatTime(now.getSeconds());

    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const dayName = days[now.getDay()];
    const monthName = months[now.getMonth()];
    const dateNum = now.getDate();

    if (this.els.day) this.els.day.textContent = dayName;
    if (this.els.date) this.els.date.textContent = `${dateNum} ${monthName}`;

    if (now.getSeconds() === 0) this.updateGreeting();
  }

  updateAnalog() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const secondsWithMs = now.getSeconds() + now.getMilliseconds() / 1000;
    const motionDisabled = state.get("disableAnimations") === true;

    const hourDegrees = ((hours % 12) + (motionDisabled ? 0 : minutes / 60)) *
      30;
    const minuteDegrees =
      (minutes + (motionDisabled ? 0 : secondsWithMs / 60)) * 6;

    const secondAngle =
      (motionDisabled ? now.getSeconds() : secondsWithMs) * 6 - 90;
    const radius = 85;
    const radian = secondAngle * (Math.PI / 180);
    const cx = 100 + radius * Math.cos(radian);
    const cy = 100 + radius * Math.sin(radian);

    this.els.hourHand.style.transform = `rotate(${hourDegrees}deg)`;
    this.els.minuteHand.style.transform = `rotate(${minuteDegrees}deg)`;
    this.els.secondDot.setAttribute("cx", cx);
    this.els.secondDot.setAttribute("cy", cy);
  }

  // Greeting display
  updateGreeting() {
    if (!this.els.greeting) return;

    const greeting = this.getGreetingText();
    const displayedGreeting = this.els.greeting.textContent.trim();
    if (this.currentGreeting === greeting && displayedGreeting === greeting) {
      return;
    }

    this.cancelGreetingAnimation();
    this.currentGreeting = greeting;
    if (document.hidden || state.get("hideGreetings") === true) return;
    if (state.get("disableAnimations") === true) {
      this.els.greeting.textContent = greeting;
      return;
    }
    this._greetingDelayTimer = window.setTimeout(() => {
      this._greetingDelayTimer = null;
      if (this.els.greeting.textContent.trim() !== greeting) {
        this.typewriter(this.els.greeting, greeting, 45);
      }
    }, 400);
  }

  getGreetingText() {
    const now = new Date();
    const hour = now.getHours();
    let period;

    if (hour >= 5 && hour < 6) period = "earlyMorning";
    else if (hour >= 6 && hour < 12) period = "morning";
    else if (hour >= 12 && hour < 18) period = "afternoon";
    else if (hour >= 18 && hour < 20) period = "evening";
    else if (hour >= 20 && hour < 24) period = "night";
    else period = "lateNight";

    const selected = pickGreeting(period, GREETING_VARIANTS[period]);
    const dayName = WEEKDAYS[now.getDay()];
    let greeting = selected.text.replace("{day}", dayName);
    if (selected.quip) return greeting;

    const cleanName = String(state.get("userName") || "")
      .trim()
      .slice(0, MAX_USER_NAME_LENGTH);
    if (cleanName) {
      const formattedName = cleanName.charAt(0).toUpperCase() +
        cleanName.slice(1);
      const ending = greeting.match(/[.!?]$/)?.[0] || "";
      const body = ending ? greeting.slice(0, -1) : greeting;
      greeting = `${body}, ${formattedName}${ending}`;
    }
    return greeting;
  }

  cancelGreetingAnimation() {
    clearTimeout(this._greetingDelayTimer);
    clearInterval(this._greetingTypingTimer);
    this._greetingDelayTimer = null;
    this._greetingTypingTimer = null;
    this.els.greeting?.classList.remove("typing-effect");
  }

  typewriter(element, text, speed = 75) {
    this.cancelGreetingAnimation();
    element.classList.add("typing-effect");
    let i = 0;
    element.textContent = "";

    this._greetingTypingTimer = window.setInterval(() => {
      if (i < text.length) {
        element.textContent += text.charAt(i);
        i++;
      } else {
        clearInterval(this._greetingTypingTimer);
        this._greetingTypingTimer = null;
        element.classList.remove("typing-effect");
      }
    }, speed);
  }
}
// [src/modules/clock.js] YourDynamicDashboard V3.0.0 (Ditom Baroi Antu - 2025-26)
