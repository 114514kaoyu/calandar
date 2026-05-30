const STORAGE_KEY = "voice-calendar-events-v1";

export function loadEvents() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(data)) return [];
    return data
      .filter((event) => event && event.id && event.title && event.startAt)
      .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
  } catch {
    return [];
  }
}

export function saveEvents(events) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

export function replaceEvents(events) {
  const next = [...events].sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
  saveEvents(next);
  return next;
}

export function createEvent(title, startAt) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    title,
    startAt,
    createdAt: new Date().toISOString(),
    reminded: false,
  };
}

export function addEvent(events, event) {
  return [...events, event].sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
}

export function updateMatchingEvents(events, { keyword, dateScope, startAt }) {
  const updated = [];
  const next = events
    .map((event) => {
      const matchesKeyword = keyword ? event.title.includes(keyword) : true;
      const matchesDate = dateScope ? toDateKey(new Date(event.startAt)) === dateScope : true;
      if (!matchesKeyword || !matchesDate) return event;

      const patched = {
        ...event,
        startAt,
        reminded: false,
      };
      updated.push(patched);
      return patched;
    })
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));

  return { events: next, updated };
}

export function deleteMatchingEvents(events, { keyword, dateScope }) {
  const deleted = [];
  const kept = events.filter((event) => {
    const matchesKeyword = keyword ? event.title.includes(keyword) : true;
    const matchesDate = dateScope ? toDateKey(new Date(event.startAt)) === dateScope : true;
    const shouldDelete = matchesKeyword && matchesDate;
    if (shouldDelete) deleted.push(event);
    return !shouldDelete;
  });

  return { kept, deleted };
}

export function filterEvents(events, range) {
  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const afterTomorrow = addDays(today, 2);
  const nextWeek = addDays(today, 7);

  return events.filter((event) => {
    const date = new Date(event.startAt);
    if (range === "today") return date >= today && date < tomorrow;
    if (range === "tomorrow") return date >= tomorrow && date < afterTomorrow;
    if (range === "week") return date >= today && date < nextWeek;
    return true;
  });
}

export function dueEvents(events, now = new Date()) {
  return events.filter((event) => !event.reminded && new Date(event.startAt) <= now);
}

export function markReminded(events, ids) {
  return events.map((event) => (ids.includes(event.id) ? { ...event, reminded: true } : event));
}

export function toDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
