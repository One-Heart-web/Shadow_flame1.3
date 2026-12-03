import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "message" in error) {
    return String(error.message);
  }
  return error instanceof Error ? error.message : fallback;
}

export async function GET() {
  try {
    const db = getSupabase();
    const { data, error } = await db.from("participants").select("id,username:nickname,created_at").order("created_at", { ascending: true });
    if (error) throw error;
    return NextResponse.json({ participants: data || [], limit: Math.max(1, Number(process.env.MAX_PARTICIPANTS || 100)) });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error, "Database error") }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = typeof body.username === "string" ? body.username.trim() : "";
    if (!/^[A-Za-z0-9\u0400-\u04FF\u0500-\u052F_-]{2,24}$/.test(username)) return NextResponse.json({ error: "Ник: 2–24 символа, буквы, цифры, _ или -" }, { status: 400 });
    const db = getSupabase();
    const { count, error: countError } = await db.from("participants").select("*", { count: "exact", head: true });
    if (countError) throw countError;
    const limit = Math.max(1, Number(process.env.MAX_PARTICIPANTS || 100));
    if ((count || 0) >= limit) return NextResponse.json({ error: "Все места уже заняты" }, { status: 409 });
    const { error } = await db.from("participants").insert({ nickname: username });
    if (error?.code === "23505") return NextResponse.json({ error: "Этот ник уже участвует" }, { status: 409 });
    if (error) throw error;
    return NextResponse.json({ message: "Ты успешно добавлен в список участников!" });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error, "Не удалось зарегистрироваться") }, { status: 500 });
  }
}
