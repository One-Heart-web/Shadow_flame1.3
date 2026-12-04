import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await getSupabase()
      .from("draws")
      .select("winner_username")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const totals = new Map<string, { username: string; wins: number }>();
    for (const row of data || []) {
      const username = String(row.winner_username || "").trim();
      if (!username) continue;
      const key = username.toLowerCase();
      const current = totals.get(key);
      if (current) current.wins += 1;
      else totals.set(key, { username, wins: 1 });
    }

    const ranking = Array.from(totals.values())
      .sort((a, b) => b.wins - a.wins || a.username.localeCompare(b.username))
      .slice(0, 20);

    return NextResponse.json({ ranking });
  } catch {
    return NextResponse.json({ error: "Не удалось загрузить рейтинг" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { error } = await getSupabase()
      .from("draws")
      .delete()
      .not("id", "is", null);

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Не удалось очистить рейтинг" }, { status: 500 });
  }
}
