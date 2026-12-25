/* ==========================================================================
   Ejderha Telefon Standı — arayüz (ortak akış: ../../_adjy/yontu-arac.js)
   Telefon ve kablo yalnız önizlemedir: "model" grubunun dışında, basılmaz.
   ========================================================================== */
import { yontuArac, RENK, GOZ_RENK, sec, sayi, clamp, f1 } from "../../_adjy/yontu-arac.js";

/** Kütle ve süre: Anycubic Slicer Next, 0,2 mm, 2 çevre, %8 dolgu dilimlerinden (alan ve hacim payı) */
function olcumHesap(son) {
  const A = (k) => (son.parca[k] ? son.parca[k].alan / 100 : 0), V = (k) => (son.hacim[k] || 0) / 1000, bas = son.parca.bas ? 1 : 0;
  const kutleG = 0.0747 * A("kaya") + 0.125 * V("kaya") + 0.0935 * A("ejder") + 0.1155 * V("ejder") + 2 * (0.098 * A("kanat") + 0.0135 * V("kanat")) + 3.5 + bas * 7.8 + (V("levha") + V("yazi")) * 1.2;
  const sureSaat = 0.00365 * A("kaya") + 0.0067 * A("ejder") + 2 * (0.0017 * A("kanat") + 0.017 * V("kanat")) + 0.4 + bas * 0.46 + (son.parca.levha ? 0.07 : 0);
  return { kutleG, sureSaat };
}

/** Telefonun ekranı: sade saat; yatayda yan çevrilir */
function ekranDokusu(THREE, yatay) {
  const t = document.createElement("canvas"), W = yatay ? 1024 : 480, H = yatay ? 480 : 1024;
  t.width = W; t.height = H;
  const c = t.getContext("2d"), g = c.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, "#1b2340"); g.addColorStop(0.55, "#47386a"); g.addColorStop(1, "#c4694f");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,.94)"; c.textAlign = "center";
  c.font = `300 ${yatay ? 190 : 150}px Geist, sans-serif`; c.fillText("20:45", W / 2, yatay ? H * 0.56 : H * 0.27);
  c.font = `500 ${yatay ? 38 : 34}px Geist, sans-serif`; c.fillText("25 Aralık Cuma", W / 2, yatay ? H * 0.72 : H * 0.33);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  return d;
}

function sahne(S_, { THREE, mat, malzeme }) {
  const ek = new THREE.Group();
  ek.name = "telefon-onizleme";
  ek.userData.adjyOlcuHaric = true;
  S_.sahne.add(ek);
  const govdeMat = malzeme(0x1b1d22, { roughness: 0.3, metalness: 0.4 });
  let imza = "";
  function kurulunca(son) {
    const o = son.olcu, yeni = `${o.yatay}-${o.kalin}`;
    if (yeni === imza) return;
    imza = yeni;
    for (const m of [...ek.children]) { ek.remove(m); m.geometry.dispose(); }
    const w = o.yatay ? 158 : 75, h = o.yatay ? 75 : 158, t = o.kalin, r = 10, s = new THREE.Shape();
    s.moveTo(-w / 2 + r, 0).lineTo(w / 2 - r, 0).absarc(w / 2 - r, r, r, -Math.PI / 2, 0).lineTo(w / 2, h - r).absarc(w / 2 - r, h - r, r, 0, Math.PI / 2).lineTo(-w / 2 + r, h).absarc(-w / 2 + r, h - r, r, Math.PI / 2, Math.PI).lineTo(-w / 2, r).absarc(-w / 2 + r, r, r, Math.PI, 1.5 * Math.PI);
    const ge = new THREE.ExtrudeGeometry(s, { depth: t - 2, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelOffset: -1, bevelSegments: 4, curveSegments: 12 });
    ge.translate(0, 0, 1);
    const govde = new THREE.Mesh(ge, govdeMat), eg = new THREE.PlaneGeometry(w - 5, h - 5), ekran = new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ map: ekranDokusu(THREE, o.yatay) }));
    ekran.position.set(0, h / 2, t + 0.05);
    govde.castShadow = true;
    // X sağ, Y ekran boyunca yukarı, Z ekrandan dışa
    const a = (o.egim * Math.PI) / 180, M = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, Math.sin(a), Math.cos(a)), new THREE.Vector3(0, -Math.cos(a), Math.sin(a)));
    M.setPosition(0, 0, o.raf + 0.1);
    ek.matrixAutoUpdate = false;
    ek.matrix.copy(M);
    ek.add(govde, ekran);
  }
  return {
    kurulunca,
    gorunum(ad) { ek.visible = ad === "telefon"; const g = mat("goz"); g.emissive.copy(g.color); g.emissiveIntensity = 0.15; },
    renk() { const g = mat("goz"); g.emissive.copy(g.color); },
  };
}

yontuArac({
  ek: "et", dosya: "EJDERHA_TELEFON_STANDI",
  isci: new URL("./isci.js", import.meta.url),
  modul: async () => { const m = await import("./geometri.js"); return { kur: m.standKur, copSil: m.copSil, VARSAYILAN: m.VARSAYILAN }; },
  varsayilan: { pay: 0.2 },
  bakis: [-0.42, -0.95, 0.34],
  oku(id) {
    const r = (k, l) => l[id(k).value] || Object.values(l)[0], yon = sec("et-yon", ["dik", "yatay"]);
    const S = {
      yon, kalin: clamp(sayi("et-kalin", 11), 8, 14), poz: yon === "yatay" ? "uyuyan" : sec("et-poz", ["uyuyan", "bekci"]),
      kanat: sec("et-kanat", ["yarasa", "tuylu", "kristal"]), boynuz: sec("et-boynuz", ["uzun", "koc", "tac", "dal"]), pul: sec("et-pul", ["pul", "zirh", "tas"]), sirt: sec("et-sirt", ["diken", "yelken", "yok"]),
    };
    const boynuz = r("renk-boynuz", RENK), kaya = r("renk-kaya", RENK), ejder = r("renk-ejder", RENK);
    return { S, yazi: { metin: id("yazi").value, tip: id("tip").value }, renk: { ejder, kanat: r("renk-kanat", RENK), boynuz, goz: r("renk-goz", GOZ_RENK), kaya, levha: kaya, yazi: boynuz } };
  },
  alan(P, id) {
    id("tip-satir").hidden = !P.S.harf;
    id("poz-satir").hidden = P.S.yon === "yatay"; // yatay telefon nöbetçinin başına çarpar: ejderha uyur
    id("renk-goz-satir").hidden = P.S.poz === "uyuyan";
    id("stl-bas").hidden = id("stl-goz").hidden = P.S.poz === "uyuyan";
    id("stl-levha").hidden = !P.S.harf;
  },
  atolye: (id) => ({ pay: clamp(parseFloat(id("pay").value) || 0.2, 0.1, 0.35) }),
  malzeme: () => ({ goz: { roughness: 0.18 }, kaya: { roughness: 0.85 }, boynuz: { roughness: 0.42 } }),
  olcumHesap,
  olcuYazi: (s) => `${f1(s.olcu.en / 10)} × ${f1(s.olcu.derin / 10)} cm · telefon ${s.olcu.yatay ? "yatay" : "dik"}, ${f1(s.olcu.kalin, s.olcu.kalin % 1 ? 1 : 0)} mm`,
  tablo: (s) => [["Taban", `${f1(s.olcu.en, 0)} × ${f1(s.olcu.derin, 0)} mm`], ["Raf yüksekliği", `${s.olcu.raf} mm`], ["Telefonun yatıklığı", `${s.olcu.egim}°`], ["Yaslandığı yer", `raftan ${f1(s.olcu.temas, 0)} mm`], ["Devrilme açısı (230 g telefonla)", `${f1(s.olcu.denge.aci, 0)}°`]],
  csv: (s) => [["Telefon_durusu", s.P.S.yon], ["Kalinlik_mm", s.P.S.kalin], ["Durus", s.P.S.poz], ["Kanat", s.P.S.kanat], ["Boynuz", s.P.S.boynuz], ["Deri", s.P.S.pul], ["Sirt", s.P.S.sirt], ["Isim", s.P.yazi.metin], ["Devrilme_acisi", s.olcu.denge.aci.toFixed(1)]],
  renkAdlari: [["ejder", "Ejderha_rengi"], ["kanat", "Kanat_rengi"], ["boynuz", "Boynuz_rengi"], ["goz", "Goz_rengi"], ["kaya", "Kaya_rengi"]],
  stl: [
    { id: "kaya", ad: "Kaya", renk: "kaya", parcalar: [["kaya"]] },
    { id: "ejder", ad: "Ejderha", renk: "ejder", parcalar: [["ejder"]] },
    { id: "bas", ad: "Baş", renk: "ejder", parcalar: [["bas"]] },
    { id: "kanat", ad: "Kanatlar", renk: "kanat", parcalar: [["kanat"], ["kanat", true]] },
    { id: "boynuz", ad: "Boynuzlar", renk: "boynuz", parcalar: [["boynuz"], ["boynuz", true]] },
    { id: "goz", ad: "Gözler", renk: "goz", parcalar: [["goz"], ["goz", true]] },
    { id: "levha", ad: "İsim levhası", renk: "levha", parcalar: [["levha+yazi"]] },
  ],
  gorunumler: ["telefon", "bos", "parca"],
  kay(son, o, n) {
    const y = n === 0 ? -1 : 1;
    return { ejder: [0, 0, 42], bas: [0, -6, 66], kanat: [y * 14, 8, 82], boynuz: [0, 0, 84], goz: [y * 2, -14, 68], levha: [0, -26, 0], yazi: [0, -38, 5] }[o.kat] || [0, 0, 0];
  },
  sahne,
  ilk: "kor",
  hazir: {
    kor: { yon: "dik", poz: "uyuyan", pul: "pul", sirt: "diken", kanat: "yarasa", boynuz: "uzun", "renk-ejder": "bordo", "renk-kanat": "altin", "renk-boynuz": "kemik", "renk-goz": "kehribar", "renk-kaya": "antrasit" },
    orman: { yon: "dik", poz: "bekci", pul: "pul", sirt: "yelken", kanat: "yarasa", boynuz: "dal", "renk-ejder": "zumrut", "renk-kanat": "yesil", "renk-boynuz": "kemik", "renk-goz": "kehribar", "renk-kaya": "kahve" },
    gece: { yon: "dik", poz: "bekci", pul: "zirh", sirt: "diken", kanat: "kristal", boynuz: "tac", "renk-ejder": "siyah", "renk-kanat": "bordo", "renk-boynuz": "acikgri", "renk-goz": "kizil", "renk-kaya": "antrasit" },
    buz: { yon: "dik", poz: "uyuyan", pul: "tas", sirt: "yelken", kanat: "kristal", boynuz: "tac", "renk-ejder": "mavi", "renk-kanat": "beyaz", "renk-boynuz": "beyaz", "renk-goz": "buz", "renk-kaya": "lacivert" },
    film: { yon: "yatay", poz: "uyuyan", pul: "pul", sirt: "diken", kanat: "yarasa", boynuz: "koc", "renk-ejder": "turkuaz", "renk-kanat": "bakir", "renk-boynuz": "kemik", "renk-goz": "kehribar", "renk-kaya": "antrasit" },
    altin: { yon: "dik", poz: "bekci", pul: "pul", sirt: "diken", kanat: "tuylu", boynuz: "uzun", "renk-ejder": "altin", "renk-kanat": "beyaz", "renk-boynuz": "beyaz", "renk-goz": "yesil", "renk-kaya": "kahve" },
    mor: { yon: "dik", poz: "uyuyan", pul: "zirh", sirt: "yelken", kanat: "yarasa", boynuz: "koc", "renk-ejder": "mor", "renk-kanat": "lacivert", "renk-boynuz": "acikgri", "renk-goz": "mor", "renk-kaya": "siyah" },
    tas: { yon: "dik", poz: "bekci", pul: "tas", sirt: "yok", kanat: "tuylu", boynuz: "koc", "renk-ejder": "acikgri", "renk-kanat": "acikgri", "renk-boynuz": "beyaz", "renk-goz": "kehribar", "renk-kaya": "antrasit" },
  },
});
