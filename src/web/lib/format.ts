/** Event times are shown in Lagos time, whatever the visitor's phone is set to. */
const TZ = "Africa/Lagos";

const dayFmt = new Intl.DateTimeFormat("en-NG", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-NG", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const shortFmt = new Intl.DateTimeFormat("en-NG", { timeZone: TZ, day: "numeric", month: "short" });

export const formatDay = (iso: string) => dayFmt.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));

function dayMonth(iso: string) {
  const parts = shortFmt.formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return { day: get("day"), month: get("month") };
}

/** "7 Dec", "7–19 Dec" in one month, "30 Nov – 2 Dec" across two. Short enough for a phone. */
export function formatRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const from = dayMonth(start);
  if (!end) return `${from.day} ${from.month}`;
  const to = dayMonth(end);
  if (from.month === to.month) {
    return from.day === to.day ? `${from.day} ${from.month}` : `${from.day}–${to.day} ${to.month}`;
  }
  return `${from.day} ${from.month} – ${to.day} ${to.month}`;
}
