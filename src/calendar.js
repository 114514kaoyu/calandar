const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
  0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
  0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
  0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
  0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
  0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
  0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
  0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
  0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
  0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
  0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
  0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
  0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
];

const SOLAR_TERM_INFO = [
  0, 21208, 42467, 63836, 85337, 107014, 128867, 150921, 173149, 195551, 218072, 240693, 263343,
  285989, 308563, 331033, 353350, 375494, 397447, 419210, 440795, 462224, 483532, 504758,
];

const SOLAR_TERM_NAMES = [
  "小寒", "大寒", "立春", "雨水", "惊蛰", "春分", "清明", "谷雨", "立夏", "小满", "芒种", "夏至",
  "小暑", "大暑", "立秋", "处暑", "白露", "秋分", "寒露", "霜降", "立冬", "小雪", "大雪", "冬至",
];

const LUNAR_MONTH_NAMES = [
  "正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月",
];

const LUNAR_DAY_NAMES = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];

const WEEKDAY_NAMES = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];

const SOLAR_HOLIDAYS = {
  "01-01": "元旦",
  "02-14": "情人节",
  "03-08": "妇女节",
  "03-12": "植树节",
  "05-01": "劳动节",
  "05-04": "青年节",
  "06-01": "儿童节",
  "07-01": "建党节",
  "08-01": "建军节",
  "09-10": "教师节",
  "10-01": "国庆节",
  "12-24": "平安夜",
  "12-25": "圣诞节",
};

const LUNAR_HOLIDAYS = {
  "1-1": "春节",
  "1-15": "元宵节",
  "2-2": "龙抬头",
  "5-5": "端午节",
  "7-7": "七夕节",
  "7-15": "中元节",
  "8-15": "中秋节",
  "9-9": "重阳节",
  "12-8": "腊八节",
  "12-23": "北方小年",
  "12-24": "南方小年",
};

export function getCalendarInfo(date = new Date()) {
  const solar = buildSolarInfo(date);
  const lunar = solarToLunar(date);
  const solarTerm = getSolarTermOnDate(date);
  const nextSolarTerm = getNextSolarTerm(date);
  const holidays = collectHolidays(date, lunar);
  const zodiac = getZodiac(lunar.year);
  const heavenlyStem = getHeavenlyStemBranch(lunar.year);

  return {
    solar,
    lunar,
    solarTerm,
    nextSolarTerm,
    holidays,
    zodiac,
    heavenlyStem,
    tags: buildTags(lunar, solarTerm, holidays),
  };
}

export function getUpcomingFestivals(fromDate = new Date(), days = 45) {
  const festivals = [];
  const cursor = startOfDay(fromDate);

  for (let offset = 0; offset <= days; offset += 1) {
    const date = new Date(cursor);
    date.setDate(cursor.getDate() + offset);
    const info = getCalendarInfo(date);
    if (!info.holidays.length) continue;

    festivals.push({
      name: info.holidays.join("、"),
      date,
      solarLabel: formatSolarShort(date),
      daysAway: offset,
    });
  }

  return festivals.slice(0, 6);
}

export function buildCalendarSpeech(info) {
  const holidayText = info.holidays.length ? `，今天是${info.holidays.join("、")}` : "";
  const termText = info.solarTerm ? `，节气${info.solarTerm}` : info.nextSolarTerm
    ? `，距离${info.nextSolarTerm.name}还有${info.nextSolarTerm.daysAway}天`
    : "";
  return `今天是${info.solar.formatted}，${info.solar.weekdayLabel}，${info.lunar.formatted}，${info.heavenlyStem}${info.zodiac}年${holidayText}${termText}。`;
}

export function formatSolarShort(date) {
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function buildSolarInfo(date) {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    weekday: date.getDay(),
    weekdayLabel: WEEKDAY_NAMES[date.getDay()],
    formatted: `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`,
  };
}

function buildTags(lunar, solarTerm, holidays) {
  const tags = [lunar.formattedShort];
  if (solarTerm) tags.push(solarTerm);
  tags.push(...holidays);
  return tags;
}

function collectHolidays(date, lunar) {
  const holidays = [];
  const solarKey = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  if (SOLAR_HOLIDAYS[solarKey]) holidays.push(SOLAR_HOLIDAYS[solarKey]);

  const lunarKey = `${lunar.month}-${lunar.day}`;
  if (LUNAR_HOLIDAYS[lunarKey]) holidays.push(LUNAR_HOLIDAYS[lunarKey]);

  const tomorrow = new Date(date);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowLunar = solarToLunar(tomorrow);
  if (tomorrowLunar.month === 1 && tomorrowLunar.day === 1 && !tomorrowLunar.isLeap) {
    holidays.push("除夕");
  }

  return [...new Set(holidays)];
}

function solarToLunar(date) {
  const baseDate = new Date(1900, 0, 31);
  let offset = Math.floor((startOfDay(date) - baseDate) / 86400000);
  let year = 1900;
  let daysOfYear = 0;

  for (year = 1900; year < 2101 && offset > 0; year += 1) {
    daysOfYear = lunarYearDays(year);
    offset -= daysOfYear;
  }

  if (offset < 0) {
    offset += daysOfYear;
    year -= 1;
  }

  const lunarYear = year;
  const leap = leapMonthOfYear(lunarYear);
  let month = 1;
  let isLeap = false;
  let daysOfMonth = 0;

  for (month = 1; month < 13 && offset > 0; month += 1) {
    if (leap > 0 && month === leap + 1 && !isLeap) {
      month -= 1;
      isLeap = true;
      daysOfMonth = leapMonthDays(lunarYear);
    } else {
      daysOfMonth = lunarDays(lunarYear, month);
    }

    if (isLeap && month === leap + 1) {
      isLeap = false;
    }

    offset -= daysOfMonth;
  }

  if (offset === 0 && leap > 0 && month === leap + 1) {
    if (isLeap) {
      isLeap = false;
    } else {
      isLeap = true;
      month -= 1;
    }
  }

  if (offset < 0) {
    offset += daysOfMonth;
    month -= 1;
  }

  const day = offset + 1;
  const monthLabel = `${isLeap ? "闰" : ""}${LUNAR_MONTH_NAMES[month - 1]}`;
  const dayLabel = LUNAR_DAY_NAMES[day - 1] || `${day}日`;

  return {
    year: lunarYear,
    month,
    day,
    isLeap,
    monthLabel,
    dayLabel,
    formatted: `农历${monthLabel}${dayLabel}`,
    formattedShort: `${monthLabel}${dayLabel}`,
  };
}

function lunarYearDays(year) {
  let sum = 348;
  const info = LUNAR_INFO[year - 1900];
  for (let i = 0x8000; i > 0x8; i >>= 1) {
    sum += info & i ? 1 : 0;
  }
  return sum + leapMonthDays(year);
}

function leapMonthDays(year) {
  if (leapMonthOfYear(year)) {
    return LUNAR_INFO[year - 1900] & 0x10000 ? 30 : 29;
  }
  return 0;
}

function leapMonthOfYear(year) {
  return LUNAR_INFO[year - 1900] & 0xf;
}

function lunarDays(year, month) {
  return LUNAR_INFO[year - 1900] & (0x10000 >> month) ? 30 : 29;
}

function getSolarTermOnDate(date) {
  const year = date.getFullYear();
  for (let index = 0; index < SOLAR_TERM_NAMES.length; index += 1) {
    const termDate = getSolarTermDate(year, index);
    if (isSameDay(termDate, date)) {
      return SOLAR_TERM_NAMES[index];
    }
  }
  return null;
}

function getNextSolarTerm(date) {
  const candidates = [];
  for (const year of [date.getFullYear(), date.getFullYear() + 1]) {
    for (let index = 0; index < SOLAR_TERM_NAMES.length; index += 1) {
      const termDate = startOfDay(getSolarTermDate(year, index));
      if (termDate <= startOfDay(date)) continue;
      const daysAway = Math.round((termDate - startOfDay(date)) / 86400000);
      candidates.push({ name: SOLAR_TERM_NAMES[index], date: termDate, daysAway });
    }
  }
  candidates.sort((a, b) => a.daysAway - b.daysAway);
  return candidates[0] || null;
}

function getSolarTermDate(year, index) {
  const ms = 31556925974.7 * (year - 1900) + SOLAR_TERM_INFO[index] * 60000 + Date.UTC(1900, 0, 6, 2, 5);
  return new Date(ms);
}

function getZodiac(lunarYear) {
  const animals = ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"];
  return animals[(lunarYear - 4) % 12];
}

function getHeavenlyStemBranch(lunarYear) {
  const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  return `${stems[(lunarYear - 4) % 10]}${branches[(lunarYear - 4) % 12]}`;
}

function startOfDay(date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

function isSameDay(left, right) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}
