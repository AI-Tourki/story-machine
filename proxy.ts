import { NextResponse, type NextRequest } from "next/server";

// Sends "/" to /ar or /en. shortcut: only the browser's first preferred language is checked; upgrade to full Accept-Language matching if we add more locales.
export function proxy(request: NextRequest) {
  const preferred = request.headers.get("accept-language") ?? "";
  const lang = preferred.trim().toLowerCase().startsWith("ar") ? "ar" : "en";
  return NextResponse.redirect(new URL(`/${lang}`, request.url));
}

export const config = { matcher: "/" };
