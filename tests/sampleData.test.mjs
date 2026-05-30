import assert from "node:assert/strict";
import { buildSampleEvents } from "../src/sampleData.js";

const base = new Date("2026-05-29T10:00:00+08:00");
const samples = buildSampleEvents(base);

assert.equal(samples.length, 5);
assert.ok(samples.some((event) => event.title.includes("项目评审")));
assert.equal(new Date(samples[1].startAt).getDate(), 30);

console.log("Sample data tests passed.");
