/* Yılbaşı kurabiye kalıbı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KK; }

  window.ADJY_ARAC = {
    id: "kurabiye-kalibi",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Çam yeşili", "Altın"],
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Şekil", baslik: "Şekil", ipucu: "Kalıp kurabiyeyi tam bu şekilde keser.", yer: "sol", sec: ["#grup-sekil .param-row"], odak: [0.5, 0.97, 1] },
      { ad: "Ölçü", baslik: "Ölçü", ipucu: "Uzun kenar bu ölçüde kesilir.", yer: "sag", sec: ["#grup-olcu .param-row", "#grup-ayrinti .param-row"], odak: [0.98, 0.5, 0.5] },
      { ad: "Renk", baslik: "Renk", ipucu: "Tek parça, bu renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.25, 0.2, 0.15] },
    ],

    // Köprünün hazır kalıpları: şekil, ölçü ve renk birlikte
    hazirlar: [
      { ad: "Yıldız", alt: "Kırmızı · 7,5 cm", alanlar: { "kk-sekil": "yildiz", "kk-boy": 75, "kk-aski": false, "kk-renk": "kirmizi" } },
      { ad: "Çam ağacı", alt: "Yeşil · 9 cm", alanlar: { "kk-sekil": "agac", "kk-boy": 90, "kk-aski": false, "kk-renk": "yesil" } },
      { ad: "Kurabiye adam", alt: "Altın · 10 cm", alanlar: { "kk-sekil": "kurabiye", "kk-boy": 100, "kk-aski": false, "kk-renk": "altin" } },
      { ad: "Kardan adam", alt: "Beyaz · 9 cm", alanlar: { "kk-sekil": "kardan", "kk-boy": 90, "kk-aski": true, "kk-renk": "beyaz" } },
      { ad: "Kalp", alt: "Pembe · 7 cm", alanlar: { "kk-sekil": "kalp", "kk-boy": 70, "kk-aski": false, "kk-renk": "pembe" } },
      { ad: "Kar tanesi", alt: "Buz mavisi · 8 cm", alanlar: { "kk-sekil": "kar", "kk-boy": 80, "kk-aski": true, "kk-renk": "mavi" } },
    ],

    // Kesme derinliği ve tutma kenarı kalıbın dayanımı için sabit
    gizle: [".yb-atolye", ".param-row:has(#kk-derin)", ".param-row:has(#kk-kenar)"],
    gelismis: [".adjy-adim .yb-not:not([id])"],
    devreDisiAtla: true,
    kutularHep: true,

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Kalıp ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
