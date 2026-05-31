import { parseCommand } from "./parser.js";
import { buildCalendarSpeech, formatSolarShort, getCalendarInfo, getUpcomingFestivals } from "./calendar.js";
import { buildSampleEvents } from "./sampleData.js";
import {
  addEvent,
  createEvent,
  deleteMatchingEvents,
  updateMatchingEvents,
  dueEvents,
  filterEvents,
  loadEvents,
  markReminded,
  replaceEvents,
  saveEvents,
  toDateKey,
} from "./storage.js";
import { isRainyWeather, loadWeatherModule } from "./weather.js";

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
const WEATHER_REFRESH_MS = 30 * 60 * 1000;
let lastCalendarDateKey = "";

const state = {
  events: loadEvents(),
  log: [],
  recognition: null,
  isListening: false,
  pendingDeletion: null,
  voiceStatus: "idle",
  processVoiceOnEnd: false,
  weather: null,
};

const elements = {
  supportBadge: document.querySelector("#supportBadge"),
  clock: document.querySelector("#clock"),
  voiceButton: document.querySelector("#voiceButton"),
  stopVoiceButton: document.querySelector("#stopVoiceButton"),
  commandInput: document.querySelector("#commandInput"),
  runTextButton: document.querySelector("#runTextButton"),
  assistantReply: document.querySelector("#assistantReply"),
  deleteConfirmPanel: document.querySelector("#deleteConfirmPanel"),
  voiceWave: document.querySelector("#voiceWave"),
  voiceStatus: document.querySelector("#voiceStatus"),
  eventList: document.querySelector("#eventList"),
  intentLog: document.querySelector("#intentLog"),
  rangeFilter: document.querySelector("#rangeFilter"),
  rangeSegments: document.querySelectorAll(".range-segment"),
  loadSampleButton: document.querySelector("#loadSampleButton"),
  clearEventsButton: document.querySelector("#clearEventsButton"),
  weatherPanel: document.querySelector("#weatherPanel"),
  weatherLocation: document.querySelector("#weatherLocation"),
  weatherCurrentDesc: document.querySelector("#weatherCurrentDesc"),
  weatherTemp: document.querySelector("#weatherTemp"),
  weatherHumidity: document.querySelector("#weatherHumidity"),
  weatherMorning: document.querySelector("#weatherMorning"),
  weatherAfternoon: document.querySelector("#weatherAfternoon"),
  weatherEvening: document.querySelector("#weatherEvening"),
  weatherTomorrow: document.querySelector("#weatherTomorrow"),
  weatherFootnote: document.querySelector("#weatherFootnote"),
  weatherRetryButton: document.querySelector("#weatherRetryButton"),
  weatherRefreshButton: document.querySelector("#weatherRefreshButton"),
  offlineBanner: document.querySelector("#offlineBanner"),
  notificationBanner: document.querySelector("#notificationBanner"),
  notificationBannerText: document.querySelector("#notificationBannerText"),
  enableNotificationButton: document.querySelector("#enableNotificationButton"),
  dismissNotificationBanner: document.querySelector("#dismissNotificationBanner"),
  eventsPanel: document.querySelector(".events-panel"),
  calendarPanel: document.querySelector("#calendarPanel"),
  calendarSolarDate: document.querySelector("#calendarSolarDate"),
  calendarWeekday: document.querySelector("#calendarWeekday"),
  calendarStemZodiac: document.querySelector("#calendarStemZodiac"),
  calendarTags: document.querySelector("#calendarTags"),
  calendarTermLine: document.querySelector("#calendarTermLine"),
  calendarUpcoming: document.querySelector("#calendarUpcoming"),
};

init();

function init() {
  updateClock();
  setInterval(updateClock, 1000);
  setupSpeechRecognition();
  bindEvents();
  setListeningUi(false);
  setVoiceStatus("idle");
  registerServiceWorker();
  setupOfflineBanner();
  initWeather();
  setInterval(initWeather, WEATHER_REFRESH_MS);
  updateNotificationBanner();
  renderCalendarPanel();
  render();
  setInterval(checkReminders, 15000);
  checkReminders();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/service-worker.js").catch(() => {});
}

async function initWeather() {
  if (!state.weather) {
    elements.weatherLocation.textContent = "正在获取天气";
    elements.weatherCurrentDesc.textContent = "请稍候…";
  }

  elements.weatherRetryButton.classList.add("hidden");
  elements.weatherRefreshButton.disabled = true;

  try {
    const weather = await loadWeatherModule();
    renderWeather(weather);
  } catch {
    renderWeatherError("请检查网络连接后重试");
  } finally {
    elements.weatherRefreshButton.disabled = false;
  }
}

function renderWeatherError(message) {
  elements.weatherPanel.classList.add("weather-error");
  elements.weatherLocation.textContent = "天气获取失败";
  elements.weatherCurrentDesc.textContent = message;
  elements.weatherTemp.textContent = "--°";
  elements.weatherHumidity.textContent = "湿度 --%";
  elements.weatherMorning.textContent = "--";
  elements.weatherAfternoon.textContent = "--";
  elements.weatherEvening.textContent = "--";
  elements.weatherTomorrow.textContent = "明天天气暂不可用";
  elements.weatherFootnote.classList.add("hidden");
  elements.weatherRetryButton.classList.remove("hidden");
  elements.weatherRefreshButton.classList.add("hidden");
}

function renderWeather(weather) {
  state.weather = weather;
  elements.weatherPanel.classList.remove("weather-error");
  elements.weatherLocation.textContent = weather.locationName;
  elements.weatherCurrentDesc.textContent = `现在 ${weather.current.label}`;
  elements.weatherTemp.textContent = `${weather.current.temperature}°`;
  elements.weatherHumidity.textContent = `湿度 ${weather.current.humidity}%`;
  elements.weatherMorning.textContent = formatPeriodLine(weather.periods.morning);
  elements.weatherAfternoon.textContent = formatPeriodLine(weather.periods.afternoon);
  elements.weatherEvening.textContent = formatPeriodLine(weather.periods.evening);
  elements.weatherTomorrow.textContent = `明天 ${weather.tomorrow.label} · ${weather.tomorrow.low}° / ${weather.tomorrow.high}°`;
  elements.weatherRetryButton.classList.add("hidden");
  elements.weatherRefreshButton.classList.remove("hidden");

  if (weather.locationSource === "fallback") {
    elements.weatherFootnote.textContent = "未获取定位，当前显示北京市天气";
    elements.weatherFootnote.classList.remove("hidden");
  } else {
    elements.weatherFootnote.classList.add("hidden");
  }
}

function setupOfflineBanner() {
  window.addEventListener("online", updateOfflineBanner);
  window.addEventListener("offline", updateOfflineBanner);
  updateOfflineBanner();
}

function updateOfflineBanner() {
  elements.offlineBanner.classList.toggle("hidden", navigator.onLine !== false);
}

function formatPeriodLine(period) {
  if (period.temperature === "--") return "--";
  return `${period.label} · ${period.temperature}°`;
}

function setupSpeechRecognition() {
  if (!SpeechRecognition) {
    elements.supportBadge.textContent = "当前浏览器不支持语音识别";
    elements.supportBadge.classList.add("warning");
    elements.voiceButton.disabled = true;
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "zh-CN";
  recognition.interimResults = true;
  recognition.continuous = true;

  recognition.onstart = () => {
    setListeningUi(true);
    setReply("麦克风已开启，请直接说出你的日程命令。", false);
  };

  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join("");
    elements.commandInput.value = transcript;
  };

  recognition.onerror = (event) => {
    if (event.error === "aborted") return;
    setListeningUi(false);
    state.processVoiceOnEnd = false;
    setVoiceStatus("error");
    setReply(describeRecognitionError(event.error));
  };

  recognition.onend = () => {
    const text = elements.commandInput.value.trim();
    const shouldRun = state.processVoiceOnEnd;
    state.processVoiceOnEnd = false;
    setListeningUi(false);

    if (shouldRun && text) {
      runCommand(text);
      return;
    }

    if (shouldRun && !text) {
      setVoiceStatus("error");
      setReply("没有听到有效语音，请靠近麦克风后再试一次。");
    }
  };
  state.recognition = recognition;
  elements.supportBadge.textContent = "支持语音识别与播报";
}

function bindEvents() {
  elements.voiceButton.addEventListener("click", () => {
    if (state.isListening) {
      stopListening();
      return;
    }
    startListening();
  });

  elements.stopVoiceButton.addEventListener("click", stopListening);

  elements.runTextButton.addEventListener("click", () => {
    runCommand(elements.commandInput.value);
  });

  elements.commandInput.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      runCommand(elements.commandInput.value);
    }
  });

  elements.rangeFilter.addEventListener("change", () => {
    syncRangeSegments(elements.rangeFilter.value);
    renderEvents();
  });

  elements.rangeSegments.forEach((button) => {
    button.addEventListener("click", () => {
      setRangeFilter(button.dataset.range);
    });
  });

  document.querySelectorAll(".quick-action").forEach((button) => {
    button.addEventListener("click", () => {
      elements.commandInput.value = button.dataset.command;
      runCommand(button.dataset.command);
    });
  });

  document.querySelectorAll(".example-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      elements.commandInput.value = chip.dataset.command;
      runCommand(chip.dataset.command);
    });
  });

  elements.loadSampleButton.addEventListener("click", loadSampleEvents);
  elements.clearEventsButton.addEventListener("click", clearAllEvents);
  elements.weatherRetryButton.addEventListener("click", initWeather);
  elements.weatherRefreshButton.addEventListener("click", initWeather);
  elements.enableNotificationButton.addEventListener("click", enableNotifications);
  elements.dismissNotificationBanner.addEventListener("click", dismissNotificationBanner);
}

function runCommand(text) {
  if (handlePendingDeletionCommand(text)) {
    render();
    return;
  }

  setVoiceStatus("processing");
  const intent = parseCommand(text);
  addLog(intent);

  if (intent.type === "add") {
    handleAdd(intent);
  } else if (intent.type === "delete") {
    handleDelete(intent);
  } else if (intent.type === "edit") {
    handleEdit(intent);
  } else if (intent.type === "list") {
    handleList(intent);
  } else if (intent.type === "calendar") {
    handleCalendar(intent);
  } else {
    setVoiceStatus("error");
    setReply(intent.reason || "抱歉，我没有理解这条命令。请尝试说：明天下午三点提醒我开会。");
  }

  if (intent.type !== "unknown") {
    setVoiceStatus("success");
  }

  render();
}

function handleAdd(intent) {
  if (intent.missing) {
    setReply(intent.reply || "这条添加命令还不完整。");
    return;
  }

  const event = createEvent(intent.title, intent.startAt);
  state.events = addEvent(state.events, event);
  persist();
  promptNotificationPermission();
  const tip = getUmbrellaTip(event.startAt);
  setReply(`已添加：${event.title}，时间是 ${formatDateTime(event.startAt)}。${tip}`);
}

function loadSampleEvents() {
  state.pendingDeletion = null;
  state.events = replaceEvents(buildSampleEvents());
  setRangeFilter("week");
  setVoiceStatus("success");
  setReply(`已加载 ${state.events.length} 条示例日程，适合直接录制 demo。`);
  render();
}

function clearAllEvents() {
  state.pendingDeletion = null;
  state.events = replaceEvents([]);
  setVoiceStatus("success");
  setReply("已清空全部日程，可以重新开始演示。");
  render();
}

function handleEdit(intent) {
  if (intent.missing) {
    setReply(intent.reply || "这条修改命令还不完整。");
    return;
  }

  const result = updateMatchingEvents(state.events, intent);
  if (result.updated.length === 0) {
    setReply("没有找到匹配的日程。");
    return;
  }

  state.events = result.events;
  persist();
  const event = result.updated[0];
  const suffix = result.updated.length > 1 ? `等 ${result.updated.length} 个日程` : "";
  setReply(`已修改${suffix}：${event.title}，新时间是 ${formatDateTime(event.startAt)}。`);
}

function handleDelete(intent) {
  if (!intent.keyword && !intent.dateScope) {
    setReply("请告诉我要删除哪一天或哪个关键词的日程，例如：删除明天的项目评审。");
    return;
  }

  const result = deleteMatchingEvents(state.events, intent);

  if (result.deleted.length === 0) {
    state.pendingDeletion = null;
    setReply("没有找到匹配的日程。");
    return;
  }

  requestDeleteConfirmation(result.deleted, "voice");
}

function handlePendingDeletionCommand(text) {
  if (!state.pendingDeletion) return false;
  const command = String(text || "").trim();

  if (/^(确认|确定|是的|确认删除|执行删除|删吧)$/.test(command)) {
    confirmPendingDeletion();
    return true;
  }

  if (/^(取消|不要|先不|算了|取消删除)/.test(command)) {
    cancelPendingDeletion();
    return true;
  }

  return false;
}

function requestDeleteConfirmation(events, source) {
  state.pendingDeletion = {
    ids: events.map((event) => event.id),
    events,
    source,
  };

  const titles = events.map((event) => event.title).join("、");
  setReply(`找到 ${events.length} 个匹配日程：${titles}。请确认删除，或说“取消删除”。`);
}

function confirmPendingDeletion() {
  if (!state.pendingDeletion) return;

  const ids = state.pendingDeletion.ids;
  const deleted = state.events.filter((event) => ids.includes(event.id));
  state.events = state.events.filter((event) => !ids.includes(event.id));
  state.pendingDeletion = null;
  persist();

  const titles = deleted.map((event) => event.title).join("、");
  setReply(`已删除 ${deleted.length} 个日程：${titles}。`);
}

function cancelPendingDeletion() {
  state.pendingDeletion = null;
  setReply("已取消删除，日程保持不变。");
}

function handleList(intent) {
  syncListRange(intent);
  const events = eventsForIntent(intent);
  if (events.length === 0) {
    setReply("这个范围内暂无日程。");
    scrollToEventsPanel();
    return;
  }

  const summary = events
    .slice(0, 4)
    .map((event) => `${formatDateTime(event.startAt)}，${event.title}`)
    .join("；");
  const tip = getUmbrellaTipForEvents(events);
  setReply(`找到 ${events.length} 个日程：${summary}${events.length > 4 ? "。" : ""}${tip}`);
  scrollToEventsPanel();
}

function handleCalendar(intent) {
  const targetDate = intent.dateScope ? parseDateScope(intent.dateScope) : new Date();
  const info = getCalendarInfo(targetDate);

  if (intent.focus === "term") {
    if (info.solarTerm) {
      setReply(`${info.solar.formatted}是${info.solarTerm}。`);
      return;
    }
    if (info.nextSolarTerm) {
      setReply(
        `${info.solar.formatted}还没有到节气，下一个节气是${info.nextSolarTerm.name}，还有 ${info.nextSolarTerm.daysAway} 天。`,
      );
      return;
    }
    setReply("暂时无法获取节气信息。");
    return;
  }

  if (intent.focus === "festivals") {
    const festivals = getUpcomingFestivals(new Date(), 60);
    if (!festivals.length) {
      setReply("未来两个月内没有收录的常见节日。");
      return;
    }
    const summary = festivals
      .slice(0, 5)
      .map((item) => `${item.name}（${item.solarLabel}${item.daysAway === 0 ? "，今天" : `，${item.daysAway} 天后`}）`)
      .join("；");
    setReply(`近期节日：${summary}。`);
    return;
  }

  setReply(buildCalendarSpeech(info));
  elements.calendarPanel?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function parseDateScope(dateScope) {
  const [year, month, day] = dateScope.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

function renderCalendarPanel(now = new Date()) {
  const info = getCalendarInfo(now);
  elements.calendarSolarDate.textContent = info.solar.formatted;
  elements.calendarWeekday.textContent = info.solar.weekdayLabel;
  elements.calendarStemZodiac.textContent = `${info.heavenlyStem}${info.zodiac}年`;

  elements.calendarTags.innerHTML = info.tags
    .map((tag) => `<span class="calendar-tag${info.holidays.includes(tag) ? " festival" : ""}">${escapeHtml(tag)}</span>`)
    .join("");

  if (info.solarTerm) {
    elements.calendarTermLine.textContent = `今日节气：${info.solarTerm}`;
  } else if (info.nextSolarTerm) {
    elements.calendarTermLine.textContent = `下一个节气：${info.nextSolarTerm.name}（${formatSolarShort(info.nextSolarTerm.date)}，还有 ${info.nextSolarTerm.daysAway} 天）`;
  } else {
    elements.calendarTermLine.textContent = "";
  }

  const festivals = getUpcomingFestivals(now, 45).filter((item) => item.daysAway > 0).slice(0, 3);
  if (!festivals.length) {
    elements.calendarUpcoming.textContent = "未来 45 天暂无收录的常见节日";
    return;
  }

  elements.calendarUpcoming.textContent = `近期节日：${festivals
    .map((item) => `${item.name} ${item.solarLabel}`)
    .join(" · ")}`;
}

function syncListRange(intent) {
  if (intent.dateScope) {
    const todayKey = toDateKey(new Date());
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowKey = toDateKey(tomorrow);

    if (intent.dateScope === todayKey) {
      setRangeFilter("today");
      return;
    }
    if (intent.dateScope === tomorrowKey) {
      setRangeFilter("tomorrow");
      return;
    }

    setRangeFilter("all");
    return;
  }

  const scopeMap = {
    today: "today",
    tomorrow: "tomorrow",
    week: "week",
    all: "all",
    dayAfterTomorrow: "week",
  };

  if (scopeMap[intent.scope]) {
    setRangeFilter(scopeMap[intent.scope]);
  }
}

function scrollToEventsPanel() {
  elements.eventsPanel?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function tomorrowDateKey(now = new Date()) {
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return toDateKey(tomorrow);
}

function getUmbrellaTip(startAt) {
  if (!state.weather?.tomorrow || !isRainyWeather(state.weather.tomorrow.code)) return "";
  if (toDateKey(new Date(startAt)) !== tomorrowDateKey()) return "";
  return " 明天有雨，记得带伞。";
}

function getUmbrellaTipForEvents(events) {
  if (!state.weather?.tomorrow || !isRainyWeather(state.weather.tomorrow.code)) return "";
  const tomorrowKey = tomorrowDateKey();
  const hasTomorrowEvent = events.some((event) => toDateKey(new Date(event.startAt)) === tomorrowKey);
  return hasTomorrowEvent ? " 明天有雨，外出记得带伞。" : "";
}

function eventsForIntent(intent) {
  if (intent.dateScope) {
    return state.events.filter((event) => toDateKey(new Date(event.startAt)) === intent.dateScope);
  }
  return filterEvents(state.events, intent.scope === "all" ? "all" : intent.scope);
}

async function startListening() {
  if (!state.recognition || state.isListening) return;

  try {
    await ensureMicrophoneAccess();
    elements.commandInput.value = "";
    state.processVoiceOnEnd = true;
    safeRecognitionStart();
  } catch (error) {
    state.processVoiceOnEnd = false;
    setVoiceStatus("error");
    setReply(describeMicrophoneError(error));
  }
}

function stopListening() {
  if (!state.recognition || !state.isListening) return;
  state.recognition.stop();
}

async function ensureMicrophoneAccess() {
  if (!navigator.mediaDevices?.getUserMedia) return;
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach((track) => track.stop());
}

function safeRecognitionStart() {
  try {
    state.recognition.start();
  } catch (error) {
    if (error.name === "InvalidStateError") {
      state.recognition.abort();
      window.setTimeout(() => {
        try {
          state.recognition.start();
        } catch {
          setVoiceStatus("error");
          setReply("无法启动语音识别，请刷新页面后重试。");
        }
      }, 200);
      return;
    }
    throw error;
  }
}

function describeMicrophoneError(error) {
  if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
    return "浏览器未允许麦克风权限。请在地址栏左侧打开站点权限，允许麦克风后重试。";
  }
  if (error?.name === "NotFoundError") {
    return "没有检测到可用麦克风，请检查设备连接。";
  }
  return "无法访问麦克风，你也可以直接输入文字命令。";
}

function describeRecognitionError(code) {
  return (
    {
      "not-allowed": "浏览器拒绝了麦克风权限，请在站点设置中允许麦克风。",
      "service-not-allowed": "当前页面无法使用语音识别，请通过 localhost 或 HTTPS 访问。",
      "no-speech": "没有听到声音，请再试一次。",
      network: "语音识别需要网络连接，请检查网络后重试。",
      "audio-capture": "麦克风被其他程序占用，请关闭后重试。",
    }[code] || `语音识别遇到问题：${code}。你也可以直接输入文字命令。`
  );
}

function setListeningUi(listening) {
  state.isListening = listening;
  elements.voiceButton.classList.toggle("listening", listening);
  elements.voiceButton.classList.toggle("idle", !listening);
  elements.voiceButton.setAttribute("aria-pressed", listening ? "true" : "false");
  elements.voiceButton.querySelector(".voice-button-label").textContent = listening ? "正在录音" : "开始说话";
  elements.stopVoiceButton.disabled = !listening;
  elements.stopVoiceButton.classList.toggle("active", listening);

  if (listening) {
    setVoiceStatus("listening");
  } else if (state.voiceStatus === "listening") {
    setVoiceStatus("idle");
  }
}

async function requestNotificationPermission() {
  if (!("Notification" in window) || Notification.permission !== "default") return;
  await Notification.requestPermission();
  updateNotificationBanner();
}

async function promptNotificationPermission() {
  if (!("Notification" in window)) return;
  if (Notification.permission !== "default") {
    updateNotificationBanner();
    return;
  }
  await Notification.requestPermission();
  updateNotificationBanner();
}

async function enableNotifications() {
  if (!("Notification" in window)) return;
  const permission = await Notification.requestPermission();
  updateNotificationBanner();
  if (permission === "granted") {
    setReply("通知已开启，到点会推送浏览器提醒。");
  }
}

function dismissNotificationBanner() {
  localStorage.setItem("notification-banner-dismissed", "1");
  updateNotificationBanner();
}

function updateNotificationBanner() {
  if (!("Notification" in window)) {
    elements.notificationBanner.classList.add("hidden");
    return;
  }

  if (Notification.permission === "granted") {
    elements.notificationBanner.classList.add("hidden");
    return;
  }

  if (Notification.permission === "denied") {
    elements.notificationBannerText.textContent =
      "通知权限已被关闭，到点提醒仅在本页播报。可在浏览器地址栏的站点设置中重新开启。";
    elements.enableNotificationButton.classList.add("hidden");
    elements.notificationBanner.classList.remove("hidden");
    return;
  }

  if (localStorage.getItem("notification-banner-dismissed") === "1") {
    elements.notificationBanner.classList.add("hidden");
    return;
  }

  elements.notificationBannerText.textContent =
    "开启通知后，即使切换标签页也能收到到点提醒。";
  elements.enableNotificationButton.classList.remove("hidden");
  elements.notificationBanner.classList.remove("hidden");
}

function checkReminders() {
  const due = dueEvents(state.events);
  if (!due.length) return;

  requestNotificationPermission();

  const message =
    due.length === 1
      ? `提醒：${due[0].title}，时间到了。`
      : `提醒：你有 ${due.length} 个日程到点，分别是 ${due.map((event) => event.title).join("、")}。`;

  setReply(message);
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("声历提醒", { body: message });
  }

  state.events = markReminded(
    state.events,
    due.map((event) => event.id),
  );
  persist();
  renderEvents();
}

function addLog(intent) {
  state.log = [
    {
      id: Date.now(),
      type: intent.type,
      text: intent.rawText || elements.commandInput.value,
      confidence: intent.confidence,
    },
    ...state.log,
  ].slice(0, 6);
}

function setRangeFilter(range) {
  elements.rangeFilter.value = range;
  syncRangeSegments(range);
  renderEvents();
}

function syncRangeSegments(range) {
  elements.rangeSegments.forEach((button) => {
    button.classList.toggle("active", button.dataset.range === range);
  });
}

function render() {
  syncRangeSegments(elements.rangeFilter.value);
  renderEvents();
  renderLog();
  renderDeleteConfirmation();
}

function renderEvents() {
  const events = filterEvents(state.events, elements.rangeFilter.value);
  if (!events.length) {
    elements.eventList.innerHTML = '<div class="empty">当前范围内暂无日程。试试说“明天下午三点提醒我参加项目评审”。</div>';
    return;
  }

  elements.eventList.innerHTML = events
    .map((event) => {
      const meta = buildEventMeta(event.startAt);
      const calendar = getCalendarInfo(new Date(event.startAt));
      const calendarBadge = calendar.holidays.length
        ? `<span class="event-badge calendar-badge festival">${escapeHtml(calendar.holidays[0])}</span>`
        : `<span class="event-badge calendar-badge">${escapeHtml(calendar.lunar.formattedShort)}</span>`;
      return `
        <article class="event-card card-enter">
          <div class="event-main">
            <div class="event-badges">
              <span class="event-badge day-badge">${meta.dayLabel}</span>
              ${calendarBadge}
              ${event.reminded ? '<span class="event-badge status-badge reminded">已提醒</span>' : `<span class="event-badge status-badge">${meta.untilLabel}</span>`}
            </div>
            <h3 class="event-title">${escapeHtml(event.title)}</h3>
            <p class="event-time">${formatDateTime(event.startAt)} · ${calendar.solar.weekdayLabel}</p>
          </div>
          <button class="delete-event" type="button" data-id="${event.id}">删除</button>
        </article>
      `;
    })
    .join("");

  elements.eventList.querySelectorAll(".delete-event").forEach((button) => {
    button.addEventListener("click", () => {
      const event = state.events.find((item) => item.id === button.dataset.id);
      if (event) requestDeleteConfirmation([event], "button");
      render();
    });
  });
}

function renderDeleteConfirmation() {
  if (!state.pendingDeletion) {
    elements.deleteConfirmPanel.classList.add("hidden");
    elements.deleteConfirmPanel.innerHTML = "";
    return;
  }

  const items = state.pendingDeletion.events
    .map(
      (event) => `
        <li>
          <strong>${escapeHtml(event.title)}</strong>
          <span>${formatDateTime(event.startAt)}</span>
        </li>
      `,
    )
    .join("");

  elements.deleteConfirmPanel.classList.remove("hidden");
  elements.deleteConfirmPanel.setAttribute("role", "alertdialog");
  elements.deleteConfirmPanel.setAttribute("aria-modal", "true");
  elements.deleteConfirmPanel.innerHTML = `
    <div>
      <p class="label">Delete Confirmation</p>
      <h2 id="deleteConfirmTitle">确认删除这些日程？</h2>
      <p class="muted">你可以点击按钮，也可以说“确认删除”或“取消删除”。</p>
      <ul>${items}</ul>
    </div>
    <div class="confirm-actions">
      <button id="confirmDeleteButton" class="danger-button" type="button">确认删除</button>
      <button id="cancelDeleteButton" class="secondary-button" type="button">取消</button>
    </div>
  `;
  elements.deleteConfirmPanel.setAttribute("aria-labelledby", "deleteConfirmTitle");

  const confirmButton = document.querySelector("#confirmDeleteButton");
  confirmButton.addEventListener("click", () => {
    confirmPendingDeletion();
    render();
  });

  document.querySelector("#cancelDeleteButton").addEventListener("click", () => {
    cancelPendingDeletion();
    render();
  });

  confirmButton.focus();
}

function renderLog() {
  if (!state.log.length) {
    elements.intentLog.innerHTML = "<li>还没有命令记录。</li>";
    return;
  }

  elements.intentLog.innerHTML = state.log
    .map(
      (item) => `
        <li>
          <strong>${intentLabel(item.type)} · 置信度 ${Math.round((item.confidence || 0) * 100)}%</strong>
          ${escapeHtml(item.text)}
        </li>
      `,
    )
    .join("");
}

function persist() {
  saveEvents(state.events);
}

function setReply(message, speak = true) {
  elements.assistantReply.textContent = message;
  elements.assistantReply.classList.remove("reply-enter");
  void elements.assistantReply.offsetWidth;
  elements.assistantReply.classList.add("reply-enter");
  if (speak && synth) {
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "zh-CN";
    utterance.rate = 1.04;
    synth.speak(utterance);
  }
}

function setVoiceStatus(status) {
  state.voiceStatus = status;
  elements.voiceWave.dataset.state = status;
  elements.voiceStatus.dataset.state = status;

  const labels = {
    idle: "蓝色按钮开始录音，红色表示正在录入",
    listening: "正在录音，请直接说出命令，说完点停止录音",
    processing: "正在理解你的语音命令",
    success: "命令已执行，可以继续说话",
    error: "这次没有听清，请再试一次",
  };
  elements.voiceStatus.textContent = labels[status] || labels.idle;
}

function updateClock() {
  const now = new Date();
  elements.clock.textContent = new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(now);

  const dateKey = toDateKey(now);
  if (dateKey !== lastCalendarDateKey) {
    lastCalendarDateKey = dateKey;
    renderCalendarPanel(now);
  }
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function buildEventMeta(startAt, now = new Date()) {
  const date = new Date(startAt);
  const dayStart = startOfDay(now);
  const eventDay = startOfDay(date);
  const diffDays = Math.round((eventDay - dayStart) / 86400000);

  let dayLabel = "未来";
  if (diffDays === 0) dayLabel = "今天";
  if (diffDays === 1) dayLabel = "明天";
  if (diffDays === 2) dayLabel = "后天";
  if (diffDays > 2 && diffDays <= 7) {
    dayLabel = new Intl.DateTimeFormat("zh-CN", { weekday: "short" }).format(date);
  }

  const diffMs = date - now;
  let untilLabel = "稍后";
  if (diffMs <= 0) untilLabel = "已到时间";
  else if (diffMs < 3600000) untilLabel = `${Math.max(1, Math.ceil(diffMs / 60000))} 分钟后`;
  else if (diffMs < 86400000) untilLabel = `${Math.ceil(diffMs / 3600000)} 小时后`;
  else untilLabel = `${Math.ceil(diffMs / 86400000)} 天后`;

  return { dayLabel, untilLabel };
}

function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function intentLabel(type) {
  return {
    add: "新增日程",
    delete: "删除日程",
    edit: "修改日程",
    list: "查看日程",
    calendar: "日历查询",
    unknown: "未识别",
  }[type] || "未知";
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
