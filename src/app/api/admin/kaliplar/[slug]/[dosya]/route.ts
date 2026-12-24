import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isUnauthorized, requireAdmin } from "@/lib/admin";
import { KALIP_ONIZLEME, kalipBul } from "@/lib/kaliplar";

/**
 * GET /api/admin/kaliplar/[slug]/[dosya]
 * Alçı ürünün kalıp STL'i ya da önizlemesi. Ad yalnızca dizindeki
 * adlardan biri olabilir; istekten gelen metin yola yazılmaz.
 */
export async function GET(
  _istek: Request,
  { params }: { params: Promise<{ slug: string; dosya: string }> }
) {
  const yetki = await requireAdmin();
  if (isUnauthorized(yetki)) return yetki;

  const { slug, dosya } = await params;
  const kalip = kalipBul(slug);
  const onizleme = dosya === KALIP_ONIZLEME;
  const kayit = kalip?.dosyalar.find((d) => d.dosya === dosya);
  if (!kalip || (!kayit && !onizleme)) {
    return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 404 });
  }

  const veri = await readFile(
    path.join(process.cwd(), "ozel", "kaliplar", slug, kayit ? `${kayit.dosya}.gz` : KALIP_ONIZLEME)
  );
  const basliklar: Record<string, string> = kayit
    ? {
        "Content-Type": "model/stl",
        "Content-Encoding": "gzip",
        "Content-Disposition": `attachment; filename="${slug}-${kayit.dosya}"`,
      }
    : { "Content-Type": "image/webp" };
  return new NextResponse(new Uint8Array(veri), {
    headers: { ...basliklar, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
