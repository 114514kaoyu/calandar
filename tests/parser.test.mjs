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

console.log("Parser tests passed.");
