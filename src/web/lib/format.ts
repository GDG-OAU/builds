/** Event times are shown in Lagos time, whatever the visitor's phone is set to. */
const TZ = "Africa/Lagos";

const dayFmt = new Intl.DateTimeFormat("en-NG", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-NG", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const shortFmt = new Intl.DateTimeFormat("en-NG", { timeZone: TZ, day: "numeric", month: "short" });

export const formatDay = (iso: string) => dayFmt.format(new Date(iso));
export const formatTime = (iso: string) => timeFmt.format(new Date(iso));

export function formatRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  if (!end) return shortFmt.format(new Date(start));
  return `${shortFmt.format(new Date(start))} to ${shortFmt.format(new Date(end))}`;
}
