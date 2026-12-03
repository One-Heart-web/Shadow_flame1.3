import { randomInt } from "crypto";
import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST() {
  if (!isAdmin()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const db = getSupabase();
    const { data: giveaway, error: giveawayError } = await db
      .from("giveaways")
      .select("id")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (giveawayError) throw giveawayError;
    if (!giveaway) {
      return NextResponse.json({ error: "Нет активного розыгрыша" }, { status: 404 });
    }

    const { data: participants, error } = await db
      .from("participants")
      .select("id,username:nickname")
      .eq("giveaway_id", giveaway.id);

    if (error) throw error;
    if (!participants?.length) {
      return NextResponse.json({ error: "Нет участников" }, { status: 400 });
    }

    const winner = participants[randomInt(0, participants.length)];

    const { data: draw, error: drawError } = await db
      .from("draws")
      .insert({
        winner_username: winner.username,
        participant_count: participants.length
      })
      .select()
      .single();

    if (drawError) throw drawError;

    const { error: updateError } = await db
      .from("giveaways")
      .update({ winner_id: winner.id })
      .eq("id", giveaway.id);

    if (updateError) throw updateError;

    return NextResponse.json({ winner, draw });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Draw failed" },
      { status: 500 }
    );
  }
}
