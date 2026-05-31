import assert from "node:assert/strict";
import { buildWeatherView, weatherLabel } from "../src/weather.js";

assert.equal(weatherLabel(0), "晴");
assert.equal(weatherLabel(61), "小雨");

const payload = {
  current: {
    temperature_2m: 26.4,
    relative_humidity_2m: 68.2,
    weather_code: 2,
  },
  hourly: {
    time: ["2026-05-31T09:00", "2026-05-31T14:00", "2026-05-31T20:00"],
    temperature_2m: [24, 29, 22],
    weather_code: [1, 2, 3],
  },
  daily: {
    weather_code: [2, 61],
    temperature_2m_max: [30, 27],
    temperature_2m_min: [21, 19],
  },
};

const view = buildWeatherView(payload, "北京");
assert.equal(view.current.temperature, 26);
assert.equal(view.current.humidity, 68);
assert.equal(view.periods.morning.temperature, 24);
assert.equal(view.periods.afternoon.label, "多云");
assert.equal(view.tomorrow.high, 27);
assert.equal(view.tomorrow.label, "小雨");

console.log("Weather tests passed.");
