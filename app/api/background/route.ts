import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { isAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await getSupabase()
      .from("site_settings")
      .select("background_url")
      .eq("id", "main")
      .maybeSingle();

    if (error) throw error;
    return NextResponse.json({ backgroundUrl: data?.background_url || "" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось загрузить настройки" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Выбери изображение" }, { status: 400 });
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      return NextResponse.json({ error: "Поддерживаются JPG, PNG и WEBP" }, { status: 400 });
    }
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: "Размер изображения не должен превышать 10 МБ" }, { status: 400 });
    }

    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `background-${Date.now()}.${extension}`;
    const db = getSupabase();
    const { error: uploadError } = await db.storage
      .from("site-backgrounds")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (uploadError) throw uploadError;

    const { data } = db.storage.from("site-backgrounds").getPublicUrl(path);
    const { error: saveError } = await db.from("site_settings").upsert({
      id: "main",
      background_url: data.publicUrl
    });
    if (saveError) throw saveError;

    return NextResponse.json({ ok: true, backgroundUrl: data.publicUrl });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось сохранить фон" }, { status: 500 });
  }
}

export async function DELETE() {
  if (!isAdmin()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { error } = await getSupabase().from("site_settings")
      .upsert({ id: "main", background_url: null });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Не удалось сбросить фон" }, { status: 500 });
  }
}
