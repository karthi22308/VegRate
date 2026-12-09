export function getISTNowIso(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const map = new Map(parts.map((p) => [p.type, p.value]));
  const hour = map.get("hour") === "24" ? "00" : map.get("hour");
  return `${map.get("year")}-${map.get("month")}-${map.get("day")}T${hour}:${map.get("minute")}:${map.get("second")}+05:30`;
}

export function getISTDateCompact(date: Date = new Date()): string {
  return getISTNowIso(date).slice(0, 10).replace(/-/g, "");
}

export function getISTTodayDateString(date: Date = new Date()): string {
  return getISTNowIso(date).slice(0, 10);
}

export function getISTYearMonth(date: Date = new Date()): { year: string; month: string } {
  const iso = getISTNowIso(date);
  return {
    year: iso.slice(0, 4),
    month: iso.slice(5, 7),
  };
}
