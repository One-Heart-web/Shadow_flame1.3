import { NextRequest, NextResponse } from "next/server";
import { createToken, sessionCookieName } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    const expectedUser = process.env.ADMIN_USERNAME || "";
    const expectedPassword = process.env.ADMIN_PASSWORD || "";
    if (!expectedUser || !expectedPassword || !process.env.SESSION_SECRET) return NextResponse.json({ error: "Вход не настроен. Добавьте переменные ADMIN_USERNAME, ADMIN_PASSWORD и SESSION_SECRET." }, { status: 500 });
    if (typeof username !== "string" || typeof password !== "string" || username.trim() !== expectedUser || password !== expectedPassword) return NextResponse.json({ error: "Неверный логин или пароль" }, { status: 401 });
    const response = NextResponse.json({ ok: true });
    response.cookies.set(sessionCookieName, createToken(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
    return response;
  } catch { return NextResponse.json({ error: "Не удалось выполнить вход" }, { status: 400 }); }
}
