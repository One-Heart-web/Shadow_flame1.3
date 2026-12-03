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

export async function GET() {
  if (!isAdmin()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = getSupabase();
    const giveawayId = await getActiveGiveawayId();
    if (!giveawayId) return NextResponse.json({ participants: [] });

    const { data, error } = await db
      .from("participants")
      .select("id,username:nickname,created_at")
      .eq("giveaway_id", giveawayId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return NextResponse.json({ participants: data || [] });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Database error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isAdmin()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const participantId = typeof body.id === "string" ? body.id : "";
    if (!participantId) {
      return NextResponse.json({ error: "Не указан участник" }, { status: 400 });
    }

    const giveawayId = await getActiveGiveawayId();
    if (!giveawayId) {
      return NextResponse.json({ error: "Нет активного розыгрыша" }, { status: 404 });
    }

    const { data, error } = await getSupabase()
      .from("participants")
      .delete()
      .eq("id", participantId)
      .eq("giveaway_id", giveawayId)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: "Участник не найден" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Не удалось удалить участника" },
      { status: 500 }
    );
  }
}
