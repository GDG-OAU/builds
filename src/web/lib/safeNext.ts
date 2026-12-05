/**
 * Where to go after sign-in: only a path on this site. Browsers treat a backslash like a slash and drop
 * tabs and newlines, so a path starting with two slashes (in any of those spellings) would leave the site.
 * Anything with a backslash, whitespace or control character is refused.
 */
const hasControlCharacter = (text: string) => [...text].some((ch) => ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f);

export function safeNext(raw: string | null): string {
  if (!raw || !/^\/(?![\\/])[^\\\s]*$/.test(raw) || hasControlCharacter(raw) || raw.startsWith("/auth/done")) return "/register";
  return raw;
}
