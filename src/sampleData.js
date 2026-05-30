import { createEvent } from "./storage.js";

export function buildSampleEvents(now = new Date()) {
  const at = (dayOffset, hour, minute, title) => {
    const date = new Date(now);
    date.setDate(date.getDate() + dayOffset);
    date.setHours(hour, minute, 0, 0);
    return createEvent(title, date.toISOString());
  };

  return [
    at(0, 15, 0, "喝水休息"),
    at(1, 15, 0, "参加项目评审"),
    at(1, 20, 0, "路演彩排"),
    at(2, 9, 30, "提交日报"),
    at(4, 10, 0, "团队周会"),
  ].sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
}
