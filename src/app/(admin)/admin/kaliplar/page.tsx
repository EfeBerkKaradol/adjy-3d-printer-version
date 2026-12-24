import { prisma } from "@/lib/db";
import { KalipKarti } from "@/components/admin/KalipKarti";
import { KALIPLAR } from "@/lib/kaliplar";

export const dynamic = "force-dynamic";

// ==========================================
// ALÇI KALIPLARI
//
// Alçı ürünlerin basılacak silikon kalıp kutuları ve döküm
// adımları. Müşteri bu sayfayı görmez.
// ==========================================

const ADIMLAR: [string, string][] = [
  ["Basın", "PLA, 0,16 mm katman, 3 duvar, %15 dolgu, desteksiz. Ürün yüzeyi silikona birebir geçer: katman izi istemiyorsanız ince zımpara ve astar atın, sonra kalıp ayırıcı sprey sıkın."],
  ["Silikonu dökün", "Shore A 15–25 dökme silikon. Kutunun en alçak köşesinden ince ip gibi akıtın, ağız hizasına kadar doldurun. Tütsü deliği olan üründe deliğe 3 mm çubuk takılıyken dökün. A ve B yarımlarını ayrı ayrı dökün; dolgu kapağı varsa hemen kapatın."],
  ["Kalıbı birleştirin", "Donan silikonu çıkarın. İki yarımda kilit topları birbirine oturur; birleşik kalıbı ağzı yukarı sıkma kasasına koyun."],
  ["Alçıyı dökün", "Tozu suya serpin, 1 dakika bekleyip karıştırın. Önce fırçayla ince bir kat sürün, üçte birini doldurup kalıbı dört yana yatırın ve hafifçe vurun: mantar şapkasının altındaki hava böyle çıkar. Sonra tamamlayın."],
  ["Delikler", "Tütsü deliğine 3 mm çubuğu alçı dökmeden takın. Peri bacasında duman kanalı çubuğunu yuvasına oturtun; alçı donmaya başlayınca (20–30 dakika) çevirerek çekin."],
  ["Çıkarın", "Yaklaşık 45 dakika sonra kalıbı esneterek ayırın. Tamamen kuruması 2–3 gün sürer; kurumadan tütsü yakmayın."],
];

export default async function KaliplarPage() {
  const urunler = await prisma.product.findMany({
    where: { slug: { in: Object.keys(KALIPLAR) } },
    select: { slug: true, name: true },
  });
  const ad = new Map(urunler.map((u) => [u.slug, u.name]));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Alçı Kalıpları</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Alçı ürünlerin silikon kalıbı için basılacak parçalar. Ölçüler standart
          boya göre; miktarlara %10 fire payı eklendi. İlk dökümü deneme sayın.
        </p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ADIMLAR.map(([baslik, metin], i) => (
          <li key={baslik} className="rounded-lg bg-muted/40 p-3.5 text-sm">
            <p className="font-medium">
              {i + 1}. {baslik}
            </p>
            <p className="mt-1 text-muted-foreground">{metin}</p>
          </li>
        ))}
      </ol>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {Object.keys(KALIPLAR).map((slug) => (
          <KalipKarti key={slug} slug={slug} ad={ad.get(slug) ?? slug} />
        ))}
      </div>
    </div>
  );
}
