import { parseCommand } from "./parser.js";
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

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;

const state = {
  events: loadEvents(),
  log: [],
  recognition: null,
  isListening: false,
  pendingDeletion: null,
  voiceStatus: "idle",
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
};

init();

function init() {
  updateClock();
  setInterval(updateClock, 1000);
  setupSpeechRecognition();
  bindEvents();
  setVoiceStatus("idle");
  registerServiceWorker();
  render();
  setInterval(checkReminders, 15000);
  checkReminders();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/service-worker.js").catch(() => {});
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
  recognition.continuous = false;

  recognition.onstart = () => {
    state.isListening = true;
    setVoiceStatus("listening");
    elements.voiceButton.classList.add("listening");
    elements.voiceButton.querySelector(".voice-button-label").textContent = "正在聆听";
    setReply("请说出你的日程命令，例如：明天下午三点提醒我参加项目评审。", false);
  };

  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join("");
    elements.commandInput.value = transcript;

    const lastResult = event.results[event.results.length - 1];
    if (lastResult.isFinal) {
      runCommand(transcript);
    }
  };

  recognition.onerror = (event) => {
    stopListeningUi();
    setVoiceStatus("error");
    setReply(`语音识别遇到问题：${event.error}。你也可以直接输入文字命令。`);
  };

  recognition.onend = stopListeningUi;
  state.recognition = recognition;
  elements.supportBadge.textContent = "支持语音识别与播报";
}

function bindEvents() {
  elements.voiceButton.addEventListener("click", async () => {
    await requestNotificationPermission();
    if (!state.recognition) return;
    state.recognition.start();
  });

  elements.stopVoiceButton.addEventListener("click", () => {
    if (state.recognition && state.isListening) state.recognition.stop();
  });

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
  setReply(`已添加：${event.title}，时间是 ${formatDateTime(event.startAt)}。`);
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
  const events = eventsForIntent(intent);
  if (events.length === 0) {
    setReply("这个范围内暂无日程。");
    return;
  }

  const summary = events
    .slice(0, 4)
    .map((event) => `${formatDateTime(event.startAt)}，${event.title}`)
    .join("；");
  setReply(`找到 ${events.length} 个日程：${summary}${events.length > 4 ? "。" : ""}`);
}

function eventsForIntent(intent) {
  if (intent.dateScope) {
    return state.events.filter((event) => toDateKey(new Date(event.startAt)) === intent.dateScope);
  }
  return filterEvents(state.events, intent.scope === "all" ? "all" : intent.scope);
}

async function requestNotificationPermission() {
  if (!("Notification" in window) || Notification.permission !== "default") return;
  await Notification.requestPermission();
}

function checkReminders() {
  const due = dueEvents(state.events);
  if (!due.length) return;

  for (const event of due) {
    const message = `提醒：${event.title}，时间到了。`;
    setReply(message);
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("声历提醒", { body: message });
    }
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
      return `
        <article class="event-card card-enter">
          <div class="event-main">
            <div class="event-badges">
              <span class="event-badge day-badge">${meta.dayLabel}</span>
              ${event.reminded ? '<span class="event-badge status-badge reminded">已提醒</span>' : `<span class="event-badge status-badge">${meta.untilLabel}</span>`}
            </div>
            <h3 class="event-title">${escapeHtml(event.title)}</h3>
            <p class="event-time">${formatDateTime(event.startAt)}</p>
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
  elements.deleteConfirmPanel.innerHTML = `
    <div>
      <p class="label">Delete Confirmation</p>
      <h2>确认删除这些日程？</h2>
      <p class="muted">你可以点击按钮，也可以说“确认删除”或“取消删除”。</p>
      <ul>${items}</ul>
    </div>
    <div class="confirm-actions">
      <button id="confirmDeleteButton" class="danger-button" type="button">确认删除</button>
      <button id="cancelDeleteButton" class="secondary-button" type="button">取消</button>
    </div>
  `;

  document.querySelector("#confirmDeleteButton").addEventListener("click", () => {
    confirmPendingDeletion();
    render();
  });

  document.querySelector("#cancelDeleteButton").addEventListener("click", () => {
    cancelPendingDeletion();
    render();
  });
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

function stopListeningUi() {
  state.isListening = false;
  elements.voiceButton.classList.remove("listening");
  elements.voiceButton.querySelector(".voice-button-label").textContent = "开始说话";
  if (state.voiceStatus === "listening") {
    setVoiceStatus("idle");
  }
}

function setVoiceStatus(status) {
  state.voiceStatus = status;
  elements.voiceWave.dataset.state = status;
  elements.voiceStatus.dataset.state = status;

  const labels = {
    idle: "点击开始，用中文管理日程",
    listening: "正在聆听，请直接说出命令",
    processing: "正在理解你的语音命令",
    success: "命令已执行，可以继续说话",
    error: "这次没有听清，请再试一次",
  };
  elements.voiceStatus.textContent = labels[status] || labels.idle;
}

function updateClock() {
  elements.clock.textContent = new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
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
