const ADD_WORDS = ["提醒", "添加", "新增", "安排", "创建", "记录"];
const DELETE_WORDS = ["删除", "取消", "移除", "删掉"];
const LIST_WORDS = ["查看", "查询", "看看", "读一下", "有什么", "日程", "安排"];
const EDIT_MARKERS = ["改到", "改成", "改为"];

const NUMBER_WORDS = {
  零: 0,
  一: 1,
  二: 2,
  两: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
};

export function parseCommand(rawText, now = new Date()) {
  const text = normalizeText(rawText);
  if (!text) {
    return { type: "unknown", confidence: 0, reason: "没有识别到有效内容" };
  }

  if (hasAny(text, DELETE_WORDS)) {
    return parseDeleteCommand(text, now);
  }

  if (looksLikeCalendarCommand(text)) {
    return parseCalendarCommand(text, now);
  }

  if (looksLikeEditCommand(text)) {
    return parseEditCommand(text, now);
  }

  if (looksLikeListCommand(text)) {
    return parseListCommand(text, now);
  }

  if (hasAny(text, ADD_WORDS) || parseDateTime(text, now).date) {
    return parseAddCommand(text, now);
  }

  return {
    type: "unknown",
    confidence: 0.2,
    rawText,
    reason: "暂时只支持添加、删除、修改、查看日程、日历查询和提醒",
  };
}

function looksLikeCalendarCommand(text) {
  if (/农历|什么日子|什么节气|二十四节气|今日黄历|查看日历|下个节气|下一个节气/.test(text)) {
    return true;
  }
  if (/最近.*节日|本月.*节日|近期.*节日/.test(text)) return true;
  return /查看|查询|看看/.test(text) && /黄历|日历/.test(text);
}

function parseCalendarCommand(text, now) {
  let focus = "overview";
  if (/节气/.test(text)) focus = "term";
  if (/节日/.test(text)) focus = "festivals";

  const parsedTime = parseDateTime(text, now);
  const targetDate = parsedTime.date || now;

  return {
    type: "calendar",
    confidence: 0.9,
    rawText: text,
    focus,
    dateScope: dateKey(targetDate),
  };
}

export function normalizeText(text) {
  return String(text || "")
    .trim()
    .replace(/[，。！？、,.!?]/g, " ")
    .replace(/\s+/g, " ");
}

function parseAddCommand(text, now) {
  const parsedTime = parseDateTime(text, now);
  if (!parsedTime.date) {
    return {
      type: "add",
      confidence: 0.45,
      rawText: text,
      missing: "time",
      reply: "我听到了要添加提醒，但还缺少具体时间。",
    };
  }

  const title = extractTitle(text, parsedTime.matchedText);
  if (!title) {
    return {
      type: "add",
      confidence: 0.5,
      rawText: text,
      missing: "title",
      reply: "我听到了时间，但还缺少提醒内容。",
    };
  }

  return {
    type: "add",
    confidence: 0.86,
    rawText: text,
    title,
    startAt: parsedTime.date.toISOString(),
    matchedTime: parsedTime.matchedText,
  };
}

function looksLikeEditCommand(text) {
  if (hasAny(text, EDIT_MARKERS)) return true;
  return /(?:修改|更改|调整).+(?:为|到|成)/.test(text);
}

function parseEditCommand(text, now) {
  let sourceText = "";
  let targetText = "";

  const markerMatch = text.match(/(?:把)?(.+?)(改到|改成|改为)(.+)/);
  if (markerMatch) {
    sourceText = markerMatch[1].trim();
    targetText = markerMatch[3].trim();
  } else {
    const modifyMatch = text.match(/(?:修改|更改|调整)(?:一下)?(.+?)(?:时间)?(?:为|到|成)(.+)/);
    if (modifyMatch) {
      sourceText = modifyMatch[1].trim();
      targetText = modifyMatch[2].trim();
    }
  }

  if (!sourceText || !targetText) {
    return {
      type: "edit",
      confidence: 0.35,
      rawText: text,
      missing: "pattern",
      reply: "我没有理解这条修改命令。可以说：把明天下午三点的项目评审改到四点。",
    };
  }

  const sourceTime = parseDateTime(sourceText, now);
  const targetTime = parseEditTargetTime(sourceText, targetText, now);
  let keyword = stripTimeWords(sourceText, sourceTime.matchedText)
    .trim()
    .replace(/^的/, "")
    .replace(/提醒|日程|安排|事件/g, " ")
    .trim();

  if (!keyword && !sourceTime.date) {
    return {
      type: "edit",
      confidence: 0.45,
      rawText: text,
      missing: "source",
      reply: "请告诉我要修改哪一条日程，例如：把明天下午三点的项目评审改到四点。",
    };
  }

  if (!targetTime.date) {
    return {
      type: "edit",
      confidence: 0.5,
      rawText: text,
      missing: "time",
      reply: "我找到了要修改的日程，但还缺少新的时间。",
    };
  }

  return {
    type: "edit",
    confidence: 0.84,
    rawText: text,
    keyword,
    dateScope: sourceTime.date ? dateKey(sourceTime.date) : null,
    startAt: targetTime.date.toISOString(),
  };
}

function parseEditTargetTime(sourceText, targetText, now) {
  const sourceParsed = parseDateTime(sourceText, now);
  const clockOnly = parseClockTime(targetText);
  const hasTargetDate = /今天|明天|后天|月|周|星期|\d{1,2}[号日]/.test(targetText);

  if (clockOnly && sourceParsed.date && !hasTargetDate) {
    const date = new Date(sourceParsed.date);
    let hour = clockOnly.hour;
    const minute = clockOnly.minute;

    if (!/(上午|早上|中午|下午|晚上|今晚|凌晨)/.test(targetText) && /(下午|晚上|今晚)/.test(sourceText) && hour < 12) {
      hour += 12;
    }

    date.setHours(hour, minute, 0, 0);
    return { date, matchedText: targetText };
  }

  const targetParsed = parseDateTime(targetText, now);
  if (targetParsed.date) return targetParsed;
  return { date: null, matchedText: "" };
}

function parseDeleteCommand(text, now) {
  const parsedTime = parseDateTime(text, now);
  let keyword = text;
  for (const word of DELETE_WORDS) {
    keyword = keyword.replace(word, " ");
  }
  keyword = stripTimeWords(keyword, parsedTime.matchedText)
    .trim()
    .replace(/^的/, "")
    .replace(/提醒|日程|安排|事件/g, " ")
    .trim();

  return {
    type: "delete",
    confidence: keyword || parsedTime.date ? 0.78 : 0.45,
    rawText: text,
    keyword,
    dateScope: parsedTime.date ? dateKey(parsedTime.date) : null,
    matchedTime: parsedTime.matchedText,
  };
}

function parseListCommand(text, now) {
  let scope = "all";
  if (/今天|今日/.test(text)) scope = "today";
  if (/明天|明日/.test(text)) scope = "tomorrow";
  if (/后天/.test(text)) scope = "dayAfterTomorrow";
  if (/本周|这周|未来一周|七天|7天/.test(text)) scope = "week";

  const parsedTime = parseDateTime(text, now);
  return {
    type: "list",
    confidence: 0.82,
    rawText: text,
    scope,
    dateScope: parsedTime.date ? dateKey(parsedTime.date) : null,
  };
}

function looksLikeListCommand(text) {
  if (hasAny(text, ["查看", "查询", "看看", "读一下"])) return true;
  return /今天|明天|本周|未来.*(日程|安排|提醒)/.test(text) && hasAny(text, LIST_WORDS);
}

export function parseDateTime(text, now = new Date()) {
  const relative = parseRelativeTime(text, now);
  if (relative.date) return relative;

  const date = new Date(now);
  date.setSeconds(0, 0);
  let matchedText = "";

  if (/后天/.test(text)) {
    date.setDate(date.getDate() + 2);
    matchedText += "后天";
  } else if (/明天|明日/.test(text)) {
    date.setDate(date.getDate() + 1);
    matchedText += text.match(/明天|明日/)?.[0] || "";
  } else if (/今天|今日/.test(text)) {
    matchedText += text.match(/今天|今日/)?.[0] || "";
  }

  const monthDay = text.match(/(?:(\d{1,2})|([一二两三四五六七八九十]{1,3}))月(?:(\d{1,2})|([一二两三四五六七八九十]{1,3}))[号日]?/);
  if (monthDay) {
    const month = numberFromMixed(monthDay[1] || monthDay[2]);
    const day = numberFromMixed(monthDay[3] || monthDay[4]);
    if (month && day) {
      date.setMonth(month - 1, day);
      matchedText += monthDay[0];
    }
  }

  const weekday = parseWeekday(text, now);
  if (weekday) {
    date.setFullYear(weekday.getFullYear(), weekday.getMonth(), weekday.getDate());
    matchedText += weekday.matchedText;
  }

  const time = parseClockTime(text);
  if (time) {
    date.setHours(time.hour, time.minute, 0, 0);
    matchedText += time.matchedText;
  } else if (matchedText) {
    date.setHours(9, 0, 0, 0);
  }

  if (!matchedText) {
    return { date: null, matchedText: "" };
  }

  if (date <= now && !monthDay && !weekday && !/今天|今日/.test(text)) {
    date.setDate(date.getDate() + 1);
  }

  return { date, matchedText };
}

function parseRelativeTime(text, now) {
  const date = new Date(now);
  date.setSeconds(0, 0);

  const halfHour = text.match(/半(?:个)?(?:小时|钟)(?:钟)?后/);
  if (halfHour) {
    date.setMinutes(date.getMinutes() + 30);
    return { date, matchedText: halfHour[0] };
  }

  const fuzzySoon = text.match(/(?:一会儿|一会|过会儿|过一会|待会儿|待会)后/);
  if (fuzzySoon) {
    date.setMinutes(date.getMinutes() + 10);
    return { date, matchedText: fuzzySoon[0] };
  }

  const match = text.match(/(?:(\d+)|([一二两三四五六七八九十]{1,3}))个?(分钟|分|小时|钟头|钟|天|日|周|星期)后/);
  if (!match) return { date: null, matchedText: "" };

  const amount = numberFromMixed(match[1] || match[2]);
  if (!amount) return { date: null, matchedText: "" };

  const unit = match[3];
  if (unit === "分钟" || unit === "分") date.setMinutes(date.getMinutes() + amount);
  if (unit === "小时" || unit === "钟头" || unit === "钟") date.setHours(date.getHours() + amount);
  if (unit === "天" || unit === "日") date.setDate(date.getDate() + amount);
  if (unit === "周" || unit === "星期") date.setDate(date.getDate() + amount * 7);

  return { date, matchedText: match[0] };
}

function parseClockTime(text) {
  const match = text.match(/(上午|早上|中午|下午|晚上|今晚|凌晨)?\s*(?:(\d{1,2})|([一二两三四五六七八九十]{1,3}))(?:点|:|：)(?:(半|一刻|三刻)|(?:(\d{1,2})|([一二两三四五六七八九十]{1,3}))(?:分|分钟)?)?/);
  if (!match) return null;

  const period = match[1] || "";
  let hour = numberFromMixed(match[2] || match[3]);
  let minute = parseMinute(match[4] || match[5] || match[6]);

  if (period.includes("下午") || period.includes("晚上") || period.includes("今晚")) {
    if (hour < 12) hour += 12;
  }
  if (period.includes("凌晨") && hour === 12) {
    hour = 0;
  }
  if (period.includes("中午") && hour < 11) {
    hour += 12;
  }

  if (hour > 23 || minute > 59) return null;
  return { hour, minute, matchedText: match[0] };
}

function parseMinute(value) {
  if (!value) return 0;
  if (value === "半") return 30;
  if (value === "一刻") return 15;
  if (value === "三刻") return 45;
  return numberFromMixed(value);
}

function parseWeekday(text, now) {
  const match = text.match(/(下周|这周|本周|周|星期)([一二三四五六日天])/);
  if (!match) return null;

  const target = "日天".includes(match[2]) ? 0 : NUMBER_WORDS[match[2]];
  const current = now.getDay();
  let diff = target - current;
  if (match[1] === "下周") diff += 7;
  if ((match[1] === "周" || match[1] === "星期") && diff <= 0) diff += 7;

  const date = new Date(now);
  date.setDate(date.getDate() + diff);
  return Object.assign(date, { matchedText: match[0] });
}

function extractTitle(text, matchedTime) {
  let title = stripTimeWords(text, matchedTime);
  for (const word of ADD_WORDS) {
    title = title.replace(word, " ");
  }
  title = title
    .trim()
    .replace(/^(我|帮我|请|请帮我|记得|要|需要)/g, " ")
    .replace(/^(参加|去|进行|处理|完成)(?=.)/, "$1")
    .replace(/日程|事件|安排/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return title;
}

function stripTimeWords(text, matchedTime = "") {
  return text
    .replace(matchedTime, " ")
    .replace(/今天|今日|明天|明日|后天/g, " ")
    .replace(/(上午|早上|中午|下午|晚上|今晚|凌晨)?\s*[一二两三四五六七八九十\d]{1,3}(点|:|：)(半|一刻|三刻|[一二两三四五六七八九十\d]{0,3}(分|分钟)?)?/g, " ")
    .replace(/半(?:个)?(?:小时|钟)(?:钟)?后/g, " ")
    .replace(/(?:一会儿|一会|过会儿|过一会|待会儿|待会)后/g, " ")
    .replace(/[一二两三四五六七八九十\d]+个?(分钟|分|小时|钟头|钟|天|日|周|星期)后/g, " ")
    .replace(/[一二两三四五六七八九十\d]{1,3}月[一二两三四五六七八九十\d]{1,3}[号日]?/g, " ")
    .replace(/(下周|这周|本周|周|星期)[一二三四五六日天]/g, " ")
    .replace(/\s+/g, " ");
}

function hasAny(text, words) {
  return words.some((word) => text.includes(word));
}

function numberFromMixed(value) {
  if (!value) return 0;
  if (value === "半") return 30;
  if (/^\d+$/.test(value)) return Number(value);
  if (value.length === 1) return NUMBER_WORDS[value] ?? 0;
  if (value === "十") return 10;
  if (value.startsWith("十")) return 10 + (NUMBER_WORDS[value[1]] || 0);
  if (value.includes("十")) {
    const [tens, ones] = value.split("十");
    return (NUMBER_WORDS[tens] || 1) * 10 + (NUMBER_WORDS[ones] || 0);
  }
  return 0;
}

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
