import assert from "node:assert/strict";
import { parseCommand, parseDateTime } from "../src/parser.js";

const base = new Date("2026-05-29T10:00:00+08:00");

const add = parseCommand("明天下午三点提醒我参加项目评审", base);
assert.equal(add.type, "add");
assert.equal(add.title, "参加项目评审");
assert.equal(new Date(add.startAt).getHours(), 15);
assert.equal(new Date(add.startAt).getDate(), 30);

const relative = parseCommand("半小时后提醒我喝水", base);
assert.equal(relative.type, "add");
assert.equal(relative.title, "喝水");
assert.equal(new Date(relative.startAt).getMinutes(), 30);

const halfHourPhrase = parseCommand("半个小时后提醒我喝水", base);
assert.equal(halfHourPhrase.type, "add");
assert.equal(halfHourPhrase.title, "喝水");
assert.equal(new Date(halfHourPhrase.startAt).getMinutes(), 30);

const halfClock = parseCommand("半个钟后提醒我开会", base);
assert.equal(halfClock.type, "add");
assert.equal(halfClock.title, "开会");
assert.equal(new Date(halfClock.startAt).getMinutes(), 30);

const oneHourColloquial = parseCommand("一个钟后提醒我提交日报", base);
assert.equal(oneHourColloquial.type, "add");
assert.equal(oneHourColloquial.title, "提交日报");
assert.equal(new Date(oneHourColloquial.startAt).getHours(), 11);

const soonPhrase = parseCommand("一会儿后提醒我站起来活动", base);
assert.equal(soonPhrase.type, "add");
assert.equal(soonPhrase.title, "站起来活动");
assert.equal(new Date(soonPhrase.startAt).getMinutes(), 10);

const list = parseCommand("查看今天日程", base);
assert.equal(list.type, "list");
assert.equal(list.scope, "today");

const deleteIntent = parseCommand("删除明天的项目评审", base);
assert.equal(deleteIntent.type, "delete");
assert.equal(deleteIntent.keyword, "项目评审");
assert.equal(deleteIntent.dateScope, "2026-05-30");

const dateTime = parseDateTime("6月1号上午九点开会", base);
assert.equal(new Date(dateTime.date).getMonth(), 5);
assert.equal(new Date(dateTime.date).getDate(), 1);
assert.equal(new Date(dateTime.date).getHours(), 9);

const halfPast = parseCommand("今天晚上八点半提醒我看路演彩排", base);
assert.equal(halfPast.type, "add");
assert.equal(halfPast.title, "看路演彩排");
assert.equal(new Date(halfPast.startAt).getHours(), 20);
assert.equal(new Date(halfPast.startAt).getMinutes(), 30);

const quarterPast = parseCommand("明天上午十点一刻提醒我同步进度", base);
assert.equal(quarterPast.type, "add");
assert.equal(quarterPast.title, "同步进度");
assert.equal(new Date(quarterPast.startAt).getHours(), 10);
assert.equal(new Date(quarterPast.startAt).getMinutes(), 15);

const numericMinute = parseCommand("今天晚上8:45提醒我提交日报", base);
assert.equal(numericMinute.type, "add");
assert.equal(numericMinute.title, "提交日报");
assert.equal(new Date(numericMinute.startAt).getHours(), 20);
assert.equal(new Date(numericMinute.startAt).getMinutes(), 45);

const spokenMinute = parseCommand("后天下午三点十五分提醒我复盘", base);
assert.equal(spokenMinute.type, "add");
assert.equal(spokenMinute.title, "复盘");
assert.equal(new Date(spokenMinute.startAt).getHours(), 15);
assert.equal(new Date(spokenMinute.startAt).getMinutes(), 15);

const editTime = parseCommand("把明天下午三点的项目评审改到四点", base);
assert.equal(editTime.type, "edit");
assert.equal(editTime.keyword, "项目评审");
assert.equal(editTime.dateScope, "2026-05-30");
assert.equal(new Date(editTime.startAt).getHours(), 16);
assert.equal(new Date(editTime.startAt).getDate(), 30);

const editPhrase = parseCommand("修改明天的项目评审为下午四点", base);
assert.equal(editPhrase.type, "edit");
assert.equal(editPhrase.keyword, "项目评审");
assert.equal(new Date(editPhrase.startAt).getHours(), 16);

const calendar = parseCommand("今天什么日子", base);
assert.equal(calendar.type, "calendar");
assert.equal(calendar.focus, "overview");
assert.equal(calendar.dateScope, "2026-05-29");

const solarTerm = parseCommand("今天是什么节气", base);
assert.equal(solarTerm.type, "calendar");
assert.equal(solarTerm.focus, "term");

const festivals = parseCommand("最近有什么节日", base);
assert.equal(festivals.type, "calendar");
assert.equal(festivals.focus, "festivals");

console.log("Parser tests passed.");
