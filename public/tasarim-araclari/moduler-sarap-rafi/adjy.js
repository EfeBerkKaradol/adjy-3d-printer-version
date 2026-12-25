/* Modüler şarap rafı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SR; }
  function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }

  window.ADJY_ARAC = {
    id: "moduler-sarap-rafi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Kahverengi"],
    ad: "Modüler Şarap Rafı",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    // Model kutusu: x sağa, y arkaya, z yukarı; ön yüz y = 0, isimlik altta
    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir rafla başlayın", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Şişe", baslik: "Şişe ve dizilim", ipucu: "Şişe tipi, sayısı ve sıraların dizilişi.", yer: "sol", sec: ["#grup-sise .param-row", "#sr-dizilim-not"], odak: [0.5, 0, 0.62] },
      { ad: "Doku", baslik: "Doku ve derinlik", ipucu: "Dış yüzün dokusu, rafın derinliği ve kulp.", yer: "sag", sec: ["#grup-gorunum .param-row"], odak: [0.92, 0.5, 0.3] },
      { ad: "Yazı", baslik: "Ön yüze yazı", ipucu: "İsim ya da kısa bir yazı; sürükleyerek yerleştirin.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [0.5, 0, 0.05], yazilar: ["sr-yazi"], ag: "^yazi$" },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her modül ayrı renkte olabilir.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [[0.12, 0, 0.3], [0.5, 0, 0.9]] },
    ],
    hazirSecici: "[data-hazir]",

    // Atölye paneli (et, kilit payı, oluk derinliği, STL) ve ince yazı konumu müşteriye kapalı
    gizle: [".yb-atolye"],
    gelismis: ["#sr-yazi-ince"],
    ozetHaric: ["sr-yazi-boy", "sr-yazi-x", "sr-yazi-y"],
    kutularHep: true,
    etiketler: {
      "sr-yazi": "Ön yüz yazısı",
      "sr-derinlik": "Derinlik",
      "sr-kulp": "Taşıma kulpu",
      "sr-renk-1": "1. modül rengi",
      "sr-renk-2": "2. modül rengi",
      "sr-renk-3": "3. modül rengi",
      "sr-renk-4": "4. modül rengi",
      "sr-renk-5": "5. modül rengi",
      "sr-renk-yazi": "Yazı rengi",
    },
    birimler: { "sr-derinlik": "mm" },

    // Şişe yükü: 3 çevre, %15 dolgu
    baski: [{ ad: ".", sinif: "saglam", ayar: { sparse_infill_density: "15%" } }],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Raf", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // 2B yerleşim: isimliğin ön yüzü
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Sürükleyin, köşesinden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim();
        return y ? { w: y.w, h: y.h, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "yazi", ad: "Yazı", x: "sr-yazi-x", y: "sr-yazi-y", s: "sr-yazi-boy", yazi: "sr-yazi",
          kutu: function () { var y = d() && d().yerlesim(); return y && y.kutu; },
          metin: function () { return deger("sr-yazi"); },
        },
      ],
    },

    // Ölçü çizgileri ve renkli baskı paketi: yalnız "model" grubu
    // (şişeler ve ayrık görünüm bu grubun dışında: basılmaz, ölçülmez)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
