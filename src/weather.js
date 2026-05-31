const DEFAULT_LOCATION = { latitude: 39.9042, longitude: 116.4074, name: "北京" };

const WEATHER_LABELS = {
  0: "晴",
  1: "大部晴朗",
  2: "多云",
  3: "阴",
  45: "雾",
  48: "雾",
  51: "毛毛雨",
  53: "毛毛雨",
  55: "毛毛雨",
  56: "冻毛毛雨",
  57: "冻毛毛雨",
  61: "小雨",
  63: "中雨",
  65: "大雨",
  66: "冻雨",
  67: "冻雨",
  71: "小雪",
  73: "中雪",
  75: "大雪",
  77: "雪粒",
  80: "阵雨",
  81: "阵雨",
  82: "强阵雨",
  85: "阵雪",
  86: "阵雪",
  95: "雷雨",
  96: "雷雨",
  99: "强雷雨",
};

export function weatherLabel(code) {
  return WEATHER_LABELS[code] ?? "未知";
}

export async function loadWeatherModule() {
  const location = await resolveLocation();
  const response = await fetch(buildWeatherUrl(location));
  if (!response.ok) throw new Error("weather request failed");

  const payload = await response.json();
  return buildWeatherView(payload, location.name);
}

export async function resolveLocation() {
  if (!navigator.geolocation) return DEFAULT_LOCATION;

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          name: "当前位置",
        }),
      () => resolve(DEFAULT_LOCATION),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  });
}

function buildWeatherUrl({ latitude, longitude }) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: "temperature_2m,relative_humidity_2m,weather_code",
    hourly: "temperature_2m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "2",
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

export function buildWeatherView(payload, locationName) {
  const current = {
    temperature: Math.round(payload.current.temperature_2m),
    humidity: Math.round(payload.current.relative_humidity_2m),
    label: weatherLabel(payload.current.weather_code),
  };

  const periods = {
    morning: pickPeriod(payload.hourly, 9, "早上"),
    afternoon: pickPeriod(payload.hourly, 14, "中午"),
    evening: pickPeriod(payload.hourly, 20, "晚上"),
  };

  const tomorrow = {
    label: weatherLabel(payload.daily.weather_code[1]),
    high: Math.round(payload.daily.temperature_2m_max[1]),
    low: Math.round(payload.daily.temperature_2m_min[1]),
  };

  return {
    locationName,
    current,
    periods,
    tomorrow,
  };
}

function pickPeriod(hourly, targetHour, periodName) {
  const index = hourly.time.findIndex((time) => new Date(time).getHours() === targetHour);
  if (index === -1) {
    return { periodName, label: "--", temperature: "--" };
  }

  return {
    periodName,
    label: weatherLabel(hourly.weather_code[index]),
    temperature: Math.round(hourly.temperature_2m[index]),
  };
}
