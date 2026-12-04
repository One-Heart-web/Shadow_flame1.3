import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

async function getActiveGiveawayId() {
  const { data, error } = await getSupabase()
    .from("giveaways")
    .select("id")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data?.id as string | undefined;
}

function validNickname(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9\u0400-\u04FF\u0500-\u052F_-]{2,24}$/.test(value.trim());
}

export async function GET() {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = getSupabase();
    const giveawayId = await getActiveGiveawayId();
    const [participantsResult, blockedResult] = await Promise.all([
      giveawayId
        ? db.from("participants").select("id,username:nickname,created_at").eq("giveaway_id", giveawayId).order("created_at", { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      db.from("blocked_users").select("id,nickname,created_at").order("created_at", { ascending: false })
    ]);

    if (participantsResult.error) throw participantsResult.error;
    if (blockedResult.error) throw blockedResult.error;

    return NextResponse.json({
      participants: participantsResult.data || [],
      blockedUsers: blockedResult.data || []
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Database error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const participantId = typeof body.id === "string" ? body.id : "";
    if (!participantId) return NextResponse.json({ error: "Не указан участник" }, { status: 400 });

    const giveawayId = await getActiveGiveawayId();
    if (!giveawayId) return NextResponse.json({ error: "Нет активного розыгрыша" }, { status: 404 });

    const { data, error } = await getSupabase().from("participants")
      .delete().eq("id", participantId).eq("giveaway_id", giveawayId).select("id").maybeSingle();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Участник не найден" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось удалить участника" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
    if (!validNickname(nickname)) {
      return NextResponse.json({ error: "Ник: 2–24 символа, буквы, цифры, _ или -" }, { status: 400 });
    }

    const { error } = await getSupabase().from("blocked_users").insert({
      nickname,
      nickname_key: nickname.toLowerCase()
    });

    if (error?.code === "23505") {
      return NextResponse.json({ error: "Этот ник уже заблокирован" }, { status: 409 });
    }
    if (error) throw error;

    // If the nickname is already registered in any giveaway, remove those entries too.
    const { error: removeError } = await getSupabase()
      .from("participants")
      .delete()
      .eq("nickname_key", nickname.toLowerCase());

    if (removeError) throw removeError;

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось заблокировать ник" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "Не указан пользователь" }, { status: 400 });

    const { data, error } = await getSupabase().from("blocked_users")
      .delete().eq("id", id).select("id").maybeSingle();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Заблокированный ник не найден" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось снять блокировку" }, { status: 500 });
  }
}
