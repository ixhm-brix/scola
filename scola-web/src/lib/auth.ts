// Token storage in cookies so middleware can read them.
// Cookies are set with secure attributes; in production swap for httpOnly cookies set by the API.

const ACCESS = "scola_access";
const REFRESH = "scola_refresh";
const ONE_DAY = 60 * 60 * 24;

function setCookie(name: string, value: string, maxAge: number) {
  if (typeof document === "undefined") return;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[2]) : null;
}

function deleteCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; Path=/; Max-Age=0`;
}

export function setTokens(access: string, refresh: string) {
  setCookie(ACCESS, access, ONE_DAY * 1);
  setCookie(REFRESH, refresh, ONE_DAY * 30);
}

export function getAccessToken(): string | null {
  return getCookie(ACCESS);
}

export function getRefreshToken(): string | null {
  return getCookie(REFRESH);
}

export function clearTokens() {
  deleteCookie(ACCESS);
  deleteCookie(REFRESH);
}

export function roleHome(role: string): string {
  switch (role) {
    case "DIRECTOR":
      return "/dashboard/director";
    case "DOS":
      return "/dashboard/dos";
    case "BURSAR":
      return "/dashboard/bursar";
    case "TEACHER":
      return "/dashboard/teacher";
    case "SECRETARY":
      return "/dashboard/secretary";
    case "PARENT":
      return "/dashboard/parent";
    case "ADMIN":
      return "/dashboard/director";
    default:
      return "/login";
  }
}
