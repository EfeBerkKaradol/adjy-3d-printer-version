import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { BIRE_BIR } from "@/lib/kampanya";
import { YILBASI, YILBASI_KOLEKSIYON_ADRESI } from "@/lib/yilbasi";
import { aracAdresi, aracOzellestirmeAdresi } from "@/lib/tasarim/catalog";
import { YilbasiPaketleri } from "@/components/yilbasi/YilbasiPaketleri";
import { YilbasiFilm, type FilmBolumu } from "@/components/yilbasi/YilbasiFilm";
import { Isiltilar } from "@/components/yilbasi/Isiltilar";
import { PixelArrow } from "@/components/home/PixelMoreButton";

export const metadata: Metadata = pageMetadata({
  title: "Yılbaşı Atölyesi",
  description:
    "İsme özel yılbaşı süsleri, ışıklı fener ve bölmeli hediye kutuları. İsmi, yılı, motifi ve rengi siz seçin; siparişinize göre atölyede basılır.",
  path: "/yilbasi",
});

// ==========================================
// YILBAŞI ATÖLYESİ
//
// Kaynak: yeni/yilbasi-hediye tanıtım sayfası. Oradaki 3B stüdyo
// sitede zaten Kendin Tasarla araçları olarak var; buraya görsel
// ağırlıklı bölümler alındı: açılış renderı, hazır paketler,
// dört bölümlü atölye filmi ve render galerisi. Her görsel kendi
// aracına bağlanır.
// ==========================================

const FILM: FilmBolumu[] = [
  {
    bas: 0,
    son: 3.7,
    baslik: "İsim, yıl ve motif",
    metin: "İsim ve yıl süsün üstünde ayrı renkte kabartma basılır; motifi seçin ya da kendi logonuzu yükleyin.",
    ozellik: [["Biçim", "Madalyon"], ["Yazı", "ELİF & MERT · 2027"], ["Renk", "Yeşil gövde, altın yazı"], ["Motif", "Kar tanesi"]],
    adres: `${aracOzellestirmeAdresi("isimli-yilbasi-susu")}?hazir=1`,
  },
  {
    bas: 3.7,
    son: 7.5,
    baslik: "Biçim ve iki renk",
    metin: "Madalyon, yıldız, çan, kalp, top ya da çam; gövde ve yazı rengini ayrı seçin.",
    ozellik: [["Biçim", "Yıldız, çan, madalyon"], ["Yazı", "İsim ve alt satır"], ["Renk", "İki renk, kabartma"], ["Askı", "Halka, delik ya da ayak"]],
    adres: aracOzellestirmeAdresi("isimli-yilbasi-susu"),
  },
  {
    bas: 7.5,
    son: 11.2,
    baslik: "Işıklı fener",
    metin: "Pencerelerde geyik ve çam silüeti; içine konan pilli mum LED fener gövdesini içten aydınlatır.",
    ozellik: [["Biçim", "Nordik fener"], ["Yazı", "Alt plakada isim"], ["Işık", "Pilli mum LED"], ["Pencere", "Geyik, çam, kar"]],
    adres: `${aracOzellestirmeAdresi("isikli-yilbasi-feneri")}?hazir=1`,
  },
  {
    bas: 11.2,
    son: 15,
    baslik: "Hediye kutusu",
    metin: "Dört ayrı isimli süs, krem yastıklı bölmeli kutuda; önde iki satırlı isim plakası.",
    ozellik: [["Kutu", "2, 4 ya da 6 süs"], ["Yazı", "Her süse ayrı isim"], ["Kapak", "Menteşeli ya da geçme"], ["Plaka", "İki satır kabartma"]],
    adres: `${aracOzellestirmeAdresi("yilbasi-hediye-kutusu")}?hazir=1`,
  },
];

const GALERI = [
  { src: "/yilbasi/hero_tree_ornament_closeup.webp", baslik: "Ağaçta isimli madalyon", arac: "isimli-yilbasi-susu", alt: "Çam dalında asılı, yeşil gövdeli, altın kabartma isimli yılbaşı madalyonu" },
  { src: "/yilbasi/scene_lit_holiday_lantern.webp", baslik: "Mum ışıklı nordik fener", arac: "isikli-yilbasi-feneri", alt: "Gece masasında içten aydınlanan, geyik silüetli yılbaşı feneri ve burgulu ağaç" },
  { src: "/yilbasi/hediye-kutusu.webp", baslik: "4'lü aile hediye kutusu", arac: "yilbasi-hediye-kutusu", alt: "Kapağı açık yeşil kutuda dört isimli yılbaşı süsü ve önde isim plakası" },
  { src: "/yilbasi/parcalar.webp", baslik: "Kutudan çıkanlar", arac: "yilbasi-hediye-kutusu", alt: "Kutudan çıkarılmış dört isimli süs, isim plakası ve süslerin yuvaları görünen boş kutu" },
];

export default function YilbasiSayfasi() {
  return (
    <div className="adjy-yilbasi bg-[var(--yilbasi)] text-[var(--yilbasi-on)]">
      {/* Açılış */}
      <section aria-labelledby="yb-baslik" className="relative overflow-hidden">
        <Isiltilar yogun />
        <div className="adjy-container relative z-10 grid gap-10 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:py-20">
          <div>
            <p className="adjy-eyebrow !text-current">Yılbaşı atölyesi · 2027</p>
            <h1 id="yb-baslik" className="adjy-display mt-4 text-[clamp(2.4rem,5.6vw,4.6rem)] leading-[0.98]">
              İsimli süs, ışıklı fener, hediye kutusu.
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed">
              İsmi, yılı, motifi ve rengi siz seçin; siparişinize göre atölyede basılır.
              Yılbaşına kadar tüm ürünlerde 1 alana 1 bedava ({BIRE_BIR.istisna}). Yılbaşına yetişmesi
              için son sipariş günü: {YILBASI.sonSiparisYazi}.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#paketler"
                className="group inline-flex items-center gap-3 bg-[var(--yilbasi-on)] px-6 py-3.5 text-sm font-semibold text-[var(--yilbasi)] transition-transform duration-150 hover:-translate-y-0.5"
              >
                Hazır paketler
                <PixelArrow className="h-3.5 w-3.5" />
              </a>
              <Link
                href={YILBASI_KOLEKSIYON_ADRESI}
                className="inline-flex items-center border border-current px-6 py-3.5 text-sm font-semibold transition-transform duration-150 hover:-translate-y-0.5"
              >
                Tüm yılbaşı ürünleri
              </Link>
            </div>
          </div>
          <Image
            src="/yilbasi/hero_tree_ornament_closeup.webp"
            alt="Çam dalında asılı, ELİF & MERT 2027 yazılı yeşil ve altın isimli yılbaşı madalyonu"
            width={1600}
            height={1200}
            priority
            sizes="(min-width: 1024px) 55vw, 100vw"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      </section>

      {/* Hazır paketler */}
      <div id="paketler" className="adjy-container scroll-mt-24 pb-14">
        <YilbasiPaketleri />
      </div>

      {/* Film */}
      <section aria-labelledby="yb-film" className="border-t border-white/15">
        <div className="adjy-container py-14 lg:py-20">
          <h2 id="yb-film" className="adjy-display text-[clamp(1.8rem,3.6vw,2.8rem)] leading-tight">
            Neler değişiyor? 15 saniyede.
          </h2>
          <div className="mt-8">
            <YilbasiFilm bolumler={FILM} kaynak="/yilbasi/yilbasi-film.mp4" kapak="/yilbasi/yilbasi-film-poster.webp" />
          </div>
        </div>
      </section>

      {/* Galeri */}
      <section aria-labelledby="yb-galeri" className="border-t border-white/15">
        <div className="adjy-container py-14 lg:py-20">
          <h2 id="yb-galeri" className="adjy-display text-[clamp(1.8rem,3.6vw,2.8rem)] leading-tight">
            Atölyeden kareler
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {GALERI.map((g) => (
              <li key={g.src}>
                <Link href={aracAdresi(g.arac)} className="group block">
                  <Image
                    src={g.src}
                    alt={g.alt}
                    width={1100}
                    height={825}
                    sizes="(min-width: 640px) 50vw, 100vw"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <span className="mt-2 flex items-center gap-2 text-sm font-semibold">
                    {g.baslik}
                    <PixelArrow className="h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
