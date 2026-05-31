import assert from "node:assert/strict";
import {
  buildWeatherView,
  formatCityDistrict,
  isRainyWeather,
  toSimplifiedChinese,
  weatherLabel,
} from "../src/weather.js";

assert.equal(weatherLabel(0), "晴");
assert.equal(weatherLabel(61), "小雨");
assert.equal(isRainyWeather(61), true);
assert.equal(isRainyWeather(0), false);
assert.equal(toSimplifiedChinese("東城區"), "东城区");
assert.equal(
  formatCityDistrict({
    city: "北京市",
    principalSubdivision: "北京市",
    locality: "東城區",
    localityInfo: {
      administrative: [{ name: "東城區", adminLevel: 6, chinaAdminCode: "11 01 01" }],
    },
  }),
  "北京市 东城区",
);
assert.equal(
  formatCityDistrict({
    city: "广州市",
    principalSubdivision: "广东省",
    locality: "越秀區",
    localityInfo: {
      administrative: [{ name: "越秀區", adminLevel: 6, chinaAdminCode: "44 01 04" }],
    },
  }),
  "广州市 越秀区",
);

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
assert.equal(view.tomorrow.code, 61);

console.log("Weather tests passed.");
