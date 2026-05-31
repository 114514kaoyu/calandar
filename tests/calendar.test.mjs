import assert from "node:assert/strict";
import {
  buildCalendarSpeech,
  getCalendarInfo,
  getUpcomingFestivals,
} from "../src/calendar.js";

const may30 = new Date(2026, 4, 30, 12, 0, 0);
const info = getCalendarInfo(may30);

assert.equal(info.solar.formatted, "2026年5月30日");
assert.equal(info.solar.weekdayLabel, "星期六");
assert.equal(info.lunar.formatted, "农历四月十四");
assert.equal(info.heavenlyStem, "丙午");
assert.equal(info.zodiac, "马");
assert.match(buildCalendarSpeech(info), /2026年5月30日/);
assert.match(buildCalendarSpeech(info), /农历/);

const festivals = getUpcomingFestivals(may30, 60);
assert.ok(Array.isArray(festivals));

console.log("Calendar tests passed.");
