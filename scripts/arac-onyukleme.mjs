// Tasarım araçlarının modül ağacını okuyup her index.html'e modulepreload
// satırlarını yazar. Yazılmayınca tarayıcı ağacı zincirleme keşfediyor
// (main.js → geo.js → manifold.js → three…); telefonda her halka ayrı bir
// gidiş geliş bekletiyordu.
//
//   node scripts/arac-onyukleme.mjs          (hepsini yazar)
//   node scripts/arac-onyukleme.mjs --bak    (yazmaz, eskiyen varsa 1 ile çıkar)
//
// Bir araca modül ekleyince ya da import değişince yeniden çalıştırın.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const KOK = path.resolve("public/tasarim-araclari");
const BAS = "  <!-- onyukleme: scripts/arac-onyukleme.mjs -->";
const SON = "  <!-- /onyukleme -->";
const BLOK = /[ \t]*<!-- onyukleme:[\s\S]*?<!-- \/onyukleme -->\r?\n/;
const IMPORT = /(?:^|[\n;])\s*(?:import|export)\s*(?:[\w*${}\s,]+?\s*from\s*)?["']([^"']+)["']/g;
const bak = process.argv.includes("--bak");
/** İlk açılışta her zaman inen model dosyaları: adres, araçtaki fetch ile birebir aynı olmalı */
const MODEL = {
  "duktur-bocek": ["figur/duktur.bin", "figur/diva.bin"],
  "suslu-hayvan": ["figur/kurt.bin"],
  "suslu-kedi": ["figur/kedi.bin"],
  "tank-maketi": ["kaynak/parcalar.bin?s=1"],
};
let eski = 0;

for (const ad of readdirSync(KOK)) {
  const html = path.join(KOK, ad, "index.html");
  if (ad.startsWith("_") || !existsSync(html)) continue;
  const metin = readFileSync(html, "utf8");
  const nl = metin.includes("\r\n") ? "\r\n" : "\n";
  const harita = /<script type="importmap">([\s\S]*?)<\/script>[ \t]*\r?\n/.exec(metin);
  const girisler = [...metin.matchAll(/<script[^>]*type="module"[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  if (!harita || girisler.length === 0) continue;
  const es = JSON.parse(harita[1]).imports ?? {};
  const klasor = path.join(KOK, ad);

  const coz = (soz, dosya) => {
    if (soz.startsWith(".")) return path.resolve(path.dirname(dosya), soz);
    if (es[soz]) return path.resolve(klasor, es[soz]);
    const on = Object.keys(es).filter((k) => k.endsWith("/") && soz.startsWith(k)).sort((a, b) => b.length - a.length)[0];
    return on ? path.resolve(klasor, es[on] + soz.slice(on.length)) : null;
  };
  const gorulen = new Set();
  const gez = (dosya) => {
    if (!dosya || gorulen.has(dosya) || !existsSync(dosya)) return;
    gorulen.add(dosya);
    // Küçültülmüş üçüncü taraf dosyaları okumaya değmez: tek dosyadır
    if (/\.min\.js$/.test(dosya)) return;
    for (const m of readFileSync(dosya, "utf8").matchAll(IMPORT)) gez(coz(m[1], dosya));
  };
  for (const g of girisler) gez(path.resolve(klasor, g.split("?")[0]));

  const goreli = (d) => {
    const y = path.relative(klasor, d).split(path.sep).join("/");
    return y.startsWith(".") ? y : `./${y}`;
  };
  const satir = [...gorulen].map((d) => `  <link rel="modulepreload" href="${goreli(d)}" />`);
  const wasm = [...gorulen].find((d) => /manifold\.js$/.test(d));
  if (wasm) satir.push(`  <link rel="preload" as="fetch" crossorigin href="${goreli(wasm.replace(/\.js$/, ".wasm"))}" />`);

  for (const m of MODEL[ad] ?? []) satir.push(`  <link rel="preload" as="fetch" crossorigin href="./${m}" />`);

  const temiz = metin.replace(BLOK, "");
  const h2 = /<script type="importmap">[\s\S]*?<\/script>[ \t]*\r?\n/.exec(temiz);
  const yer = h2.index + h2[0].length;
  const yeni = temiz.slice(0, yer) + [BAS, ...satir, SON].join(nl) + nl + temiz.slice(yer);
  if (yeni === metin) continue;
  eski++;
  if (!bak) writeFileSync(html, yeni);
  console.log(`${bak ? "eski" : "yazıldı"}: ${ad} (${satir.length})`);
}
if (bak && eski) process.exit(1);
