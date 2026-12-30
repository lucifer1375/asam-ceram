// Pure-JS Gregorian -> Jalali (Shamsi) conversion for Asia/Tehran display
// D1 timestamps & sitemaps always stay Gregorian ISO-8601!

const JALALI_MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

function gregorianToJalali(gy: number, gm: number, gd: number): [number, number, number] {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  gy -= gy <= 1600 ? 621 : 1600;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    g_d_m[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return [jy, jm, jd];
}

export function formatJalali(isoOrDate: string | Date = new Date()): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return "";
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    const y = Number(parts.find((p) => p.type === "year")?.value || d.getUTCFullYear());
    const m = Number(parts.find((p) => p.type === "month")?.value || d.getUTCMonth() + 1);
    const day = Number(parts.find((p) => p.type === "day")?.value || d.getUTCDate());
    const [jy, jm, jd] = gregorianToJalali(y, m, day);
    return `${jd} ${JALALI_MONTHS[jm - 1]} ${jy}`;
  } catch {
    const [jy, jm, jd] = gregorianToJalali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    return `${jd} ${JALALI_MONTHS[jm - 1]} ${jy}`;
  }
}

export function tehranOpenStatus(now: Date = new Date()): { isOpen: boolean; timeText: string } {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tehran",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const h = Number(parts.find((p) => p.type === "hour")?.value || 0);
    const m = Number(parts.find((p) => p.type === "minute")?.value || 0);
    const mins = h * 60 + m;
    const isOpen = (mins >= 8 * 60 && mins < 14 * 60) || (mins >= 16 * 60 + 30 && mins < 22 * 60 + 30);
    return {
      isOpen,
      timeText: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    };
  } catch {
    return { isOpen: false, timeText: "" };
  }
}
