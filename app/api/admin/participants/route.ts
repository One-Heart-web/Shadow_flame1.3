import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isAdmin()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getSupabase();
  const { data: giveaway, error: giveawayError } = await db
    .from("giveaways")
    .select("id")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (giveawayError) {
    return NextResponse.json({ error: giveawayError.message }, { status: 500 });
  }
  if (!giveaway) {
    return NextResponse.json({ participants: [] });
  }

  const { data, error } = await db
    .from("participants")
    .select("id,username:nickname,created_at")
    .eq("giveaway_id", giveaway.id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ participants: data || [] });
}
