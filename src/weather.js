const DEFAULT_LOCATION = { latitude: 39.9042, longitude: 116.4074, name: "北京市" };

const TRADITIONAL_TO_SIMPLIFIED = {
  區: "区",
  縣: "县",
  東: "东",
  黃: "黄",
  雲: "云",
  廣: "广",
  萬: "万",
  臺: "台",
  灣: "湾",
  島: "岛",
  陽: "阳",
  陰: "阴",
  長: "长",
  門: "门",
  馬: "马",
  龍: "龙",
  無: "无",
  興: "兴",
  順: "顺",
  寧: "宁",
  遠: "远",
  連: "连",
  遼: "辽",
  陝: "陕",
  蘭: "兰",
  貴: "贵",
  陳: "陈",
  華: "华",
  國: "国",
  鄉: "乡",
  鎮: "镇",
  裡: "里",
  後: "后",
  濱: "滨",
  潤: "润",
  灘: "滩",
  樓: "楼",
  壩: "坝",
  溝: "沟",
  滙: "汇",
  經: "经",
  開: "开",
  關: "关",
  頭: "头",
  風: "风",
  飛: "飞",
  鳥: "鸟",
  齊: "齐",
  點: "点",
  廠: "厂",
  廈: "厦",
  樹: "树",
  橋: "桥",
  聖: "圣",
  舊: "旧",
  葉: "叶",
  號: "号",
  術: "术",
  衛: "卫",
  見: "见",
  觀: "观",
  說: "说",
  調: "调",
  豐: "丰",
  貝: "贝",
  賀: "贺",
  趙: "赵",
  車: "车",
  軍: "军",
  輝: "辉",
  遊: "游",
  邊: "边",
  鄭: "郑",
  醫: "医",
  銀: "银",
  錢: "钱",
  鐵: "铁",
  閩: "闽",
  陸: "陆",
  隴: "陇",
  雙: "双",
  雞: "鸡",
  離: "离",
  電: "电",
  靈: "灵",
  韓: "韩",
  須: "须",
  顏: "颜",
  飯: "饭",
  餘: "余",
  魚: "鱼",
  鳳: "凤",
  鶴: "鹤",
  麗: "丽",
  龜: "龟",
};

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

const RAIN_WEATHER_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]);

export function weatherLabel(code) {
  return WEATHER_LABELS[code] ?? "未知";
}

export function isRainyWeather(code) {
  return RAIN_WEATHER_CODES.has(code);
}

export async function loadWeatherModule() {
  const location = await resolveLocation();
  const [payload, placeName] = await Promise.all([
    fetch(buildWeatherUrl(location)).then(async (response) => {
      if (!response.ok) throw new Error("weather request failed");
      return response.json();
    }),
    resolvePlaceName(location.latitude, location.longitude).catch(() => location.name),
  ]);

  return {
    ...buildWeatherView(payload, placeName),
    locationSource: location.source,
  };
}

export async function resolvePlaceName(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: "zh",
  });
  const response = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?${params}`,
  );
  if (!response.ok) throw new Error("reverse geocode failed");

  return formatCityDistrict(await response.json());
}

export function formatCityDistrict(payload) {
  const city = toSimplifiedChinese(payload.city || payload.principalSubdivision || "");
  const district = toSimplifiedChinese(extractDistrictName(payload));

  if (city && district && district !== city) {
    return `${city} ${district}`;
  }

  return city || district || "当前位置";
}

export function toSimplifiedChinese(text) {
  return [...text].map((char) => TRADITIONAL_TO_SIMPLIFIED[char] ?? char).join("");
}

function extractDistrictName(payload) {
  const admin = payload.localityInfo?.administrative ?? [];
  const district = admin.find((item) => item.adminLevel === 6 && item.chinaAdminCode);
  if (district?.name) return district.name;
  return payload.locality || "";
}

export async function resolveLocation() {
  if (!navigator.geolocation) {
    return { ...DEFAULT_LOCATION, source: "fallback" };
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          name: DEFAULT_LOCATION.name,
          source: "geolocation",
        }),
      () => resolve({ ...DEFAULT_LOCATION, source: "fallback" }),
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
    code: payload.daily.weather_code[1],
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
