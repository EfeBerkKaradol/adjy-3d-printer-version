/* Üretici damgası (sabun / seramik / mum) — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_DAMGA; }
  function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
  function kutular() { var h = d(); var y = h && h.yerlesim(); return y ? y.kutular : null; }

  // Model kutusu: baş solda (x ≈ 0–0,5), sap sağda (x ≈ 0,6–1); baş alçak (z ≈ 0–0,25)
  var YUZ = [0.25, 0.5, 0.24];

  window.ADJY_ARAC = {
    id: "uretici-damgasi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Başla aynı"],
    ad: "Üretici Damgası",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Malzeme", baslik: "Ne damgalayacaksınız?", ipucu: "Sabun, kil ya da mum: kabartmanın derinliği ve kenar açısı seçtiğinize göre ayarlanır.", yer: "sol", sec: ["#grup-malzeme .param-row"], odak: YUZ },
      { ad: "Biçim", baslik: "Biçim ve ölçü", ipucu: "Damga başının biçimi, ölçüsü ve kenar çizgisi.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.04, 0.5, 0.2] },
      { ad: "Yazı", baslik: "Marka ya da adınız", ipucu: "Bir ya da iki satır. Damgada aynalı kabarır, basınca düz okunur.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [0.25, 0.33, 0.24], yazilar: ["ud-satir1", "ud-satir2"] },
      { ad: "Logo", baslik: "Simge ya da logonuz", ipucu: "Hazır bir simge seçin ya da logonuzu yükleyin: koyu yerler kabarır.", yer: "sag", sec: ["#grup-logo .param-row"], odak: [0.25, 0.62, 0.24] },
      { ad: "Yerleşim", baslik: "Yüzde nasıl dursun?", ipucu: "Logo ve yazıyı sürükleyin, köşesinden büyütün.", yer: "sol", sec: ["#grup-yerlesim .param-row"], odak: [[0.25, 0.5, 0.24], [0.12, 0.5, 0.24]] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Baş ve sap ayrı basılır; sap kanala kayarak oturur.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [[0.82, 0.5, 0.6], [0.25, 0.5, 0.1]] },
    ],

    hazirlar: [
      {
        ad: "Sabun atölyesi", alt: "Dikdörtgen, iki renk",
        alanlar: { "ud-malzeme": "sabun", "ud-bicim": "dikdortgen", "ud-olcu": 58, "ud-kenar": "cift", "ud-duzen": "logo-alt", "ud-logo": "lotus", "ud-satir1": "Zeytin Atölye", "ud-satir2": "El yapımı", "ud-yazi-tipi": "modern", "ud-buyuk": true, "ud-kalin": true, "ud-renk-bas": "krem", "ud-renk-kabartma": "toprak", "ud-renk-sap": "toprak", "ud-logo-x": 0, "ud-logo-y": 0, "ud-logo-s": 100, "ud-yazi-x": 0, "ud-yazi-y": 0, "ud-yazi-s": 100 },
      },
      {
        ad: "Toprak seramik", alt: "Altın yazılı",
        alanlar: { "ud-malzeme": "seramik", "ud-bicim": "daire", "ud-olcu": 50, "ud-kenar": "kalin", "ud-duzen": "logo-alt", "ud-logo": "vazo", "ud-satir1": "Toprak Seramik", "ud-satir2": "El yapımı", "ud-yazi-tipi": "modern", "ud-buyuk": true, "ud-kalin": true, "ud-renk-bas": "siyah", "ud-renk-kabartma": "altin", "ud-renk-sap": "kahve", "ud-logo-x": 0, "ud-logo-y": 0, "ud-logo-s": 100, "ud-yazi-x": 0, "ud-yazi-y": 0, "ud-yazi-s": 100 },
      },
      {
        ad: "Bal mumu", alt: "Sekizgen, adaçayı",
        alanlar: { "ud-malzeme": "mum", "ud-bicim": "sekizgen", "ud-olcu": 44, "ud-kenar": "cift", "ud-duzen": "logo-alt", "ud-logo": "filiz", "ud-satir1": "Bal Mumu", "ud-satir2": "El yapımı", "ud-yazi-tipi": "modern", "ud-buyuk": true, "ud-kalin": true, "ud-renk-bas": "krem", "ud-renk-kabartma": "adacayi", "ud-renk-sap": "adacayi", "ud-logo-x": 0, "ud-logo-y": 0, "ud-logo-s": 100, "ud-yazi-x": 0, "ud-yazi-y": 0, "ud-yazi-s": 100 },
      },
      {
        ad: "Bakır mühür", alt: "Sekizgen, beyaz yazı",
        alanlar: { "ud-malzeme": "mum", "ud-bicim": "sekizgen", "ud-olcu": 44, "ud-kenar": "cift", "ud-duzen": "logo-alt", "ud-logo": "filiz", "ud-satir1": "Kovan", "ud-satir2": "Doğal mum", "ud-yazi-tipi": "modern", "ud-buyuk": true, "ud-kalin": true, "ud-renk-bas": "bakir", "ud-renk-kabartma": "beyaz", "ud-renk-sap": "beyaz", "ud-logo-x": 0, "ud-logo-y": 0, "ud-logo-s": 100, "ud-yazi-x": 0, "ud-yazi-y": 0, "ud-yazi-s": 100 },
      },
      {
        ad: "Zeytin sabunu", alt: "Çevre yazılı, 40 mm",
        alanlar: { "ud-malzeme": "sabun", "ud-bicim": "daire", "ud-olcu": 40, "ud-kenar": "tek", "ud-duzen": "logo-cevre", "ud-logo": "zeytin", "ud-satir1": "Zeytin Evi", "ud-satir2": "El yapımı", "ud-yazi-tipi": "modern", "ud-buyuk": true, "ud-kalin": false, "ud-renk-bas": "yesil", "ud-renk-kabartma": "ayni", "ud-renk-sap": "beyaz", "ud-logo-x": 0, "ud-logo-y": 0, "ud-logo-s": 100, "ud-yazi-x": 0, "ud-yazi-y": 0, "ud-yazi-s": 100 },
      },
      {
        ad: "Seramik imzası", alt: "Baş harfler, 25 mm",
        alanlar: { "ud-malzeme": "seramik", "ud-bicim": "daire", "ud-olcu": 25, "ud-kenar": "tek", "ud-duzen": "yazi", "ud-logo": "yaprak", "ud-satir1": "Şk", "ud-satir2": "", "ud-yazi-tipi": "klasik", "ud-buyuk": true, "ud-kalin": false, "ud-renk-bas": "toprak", "ud-renk-kabartma": "ayni", "ud-renk-sap": "antrasit", "ud-logo-x": 0, "ud-logo-y": 0, "ud-logo-s": 100, "ud-yazi-x": 0, "ud-yazi-y": 0, "ud-yazi-s": 100 },
      },
    ],

    // Atölye paneli (geçme boşluğu, kontur çözünürlüğü, STL) müşteriye kapalı
    gizle: [".yb-atolye"],
    gelismis: ["#ud-ince-ayar"],
    kutularHep: true,
    etiketler: {
      "ud-satir1": "Marka ya da ad",
      "ud-satir2": "İkinci satır",
      "ud-logo-dosya": "Logo dosyası",
      "ud-logo-x": "Logo yatay konum",
      "ud-logo-y": "Logo dikey konum",
      "ud-logo-s": "Logo boyu",
      "ud-yazi-x": "Yazı yatay konum",
      "ud-yazi-y": "Yazı dikey konum",
      "ud-yazi-s": "Yazı boyu",
    },
    birimler: {
      "ud-olcu": "mm",
      "ud-logo-x": "mm", "ud-logo-y": "mm", "ud-logo-s": "%",
      "ud-yazi-x": "mm", "ud-yazi-y": "mm", "ud-yazi-s": "%",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Damga ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // 2B yerleşim: logoyu ve yazıyı damganın yüzünde (basılınca görünen yönde) sürükleme
    yerlesim2b: {
      adim: "Yerleşim",
      baslik: "Logoyu ve yazıyı sürükleyin",
      yuz: function () {
        var y = d() && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "logo", ad: "Logo", x: "ud-logo-x", y: "ud-logo-y", s: "ud-logo-s",
          kutu: function () { var k = kutular(); return k && k.logo; },
          gorunur: function () { var k = kutular(); return !!(k && k.logo); },
          metin: "Logo",
        },
        {
          id: "yazi", ad: "Yazı", x: "ud-yazi-x", y: "ud-yazi-y", s: "ud-yazi-s", yazi: "ud-satir1",
          kutu: function () { var k = kutular(); return k && k.yazi; },
          // çevre yazısı yayın üstünde sabit durur: sürüklenmez
          gorunur: function () { var k = kutular(); return !!(k && k.yazi) && deger("ud-duzen") !== "logo-cevre"; },
          metin: function () { return deger("ud-satir1") || "Yazı"; },
        },
      ],
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // ("basılınca" önizlemesi bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
