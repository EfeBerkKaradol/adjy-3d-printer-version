/* İsimli eklemli ejderha — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_EJ; }

  window.ADJY_ARAC = {
    id: "eklemli-ejderha",
    renkDar: true,
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Zümrüt", "Altın"],
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir hayvanla başlayın", ipucu: "Tek parça basılır, kutudan oynar çıkar.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Tür", baslik: "Hayvan", ipucu: "Ejderha, yılan ya da kertenkele.", yer: "sol", sec: ["#grup-tur .param-row"], odak: [0.12, 0.07, 0.5], ag: "goz" },
      { ad: "Boyut", baslik: "Boy", ipucu: "Boğum arttıkça hayvan uzar.", yer: "sol", sec: ["#grup-boyut .param-row"], odak: [0.9, 0.88, 0.5] },
      { ad: "Sırt", baslik: "Sırt ve yüz", ipucu: "Diken, pul ve göz biçimi.", yer: "sag", sec: ["#grup-sirt .param-row"], odak: [0.38, 0.25, 0.8], ag: "plaka" },
      { ad: "İsim", baslik: "İsim", ipucu: "Her plakaya bir harf.", yer: "sag", sec: ["#grup-isim .param-row"], odak: [0.65, 0.43, 0.64], yazilar: ["ej-isim"], ag: "yazi" },
      { ad: "Renk", baslik: "Renkler", ipucu: "Tek, iki ya da üç renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.75, 0.62, 0.4] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Üretim tablosu ve çıktılar atölyede
    gizle: [".yb-atolye"],
    gelismis: [".param-row:has(#ej-goz)", ".param-row:has(#ej-doku)"],
    devreDisiAtla: true,
    kutularHep: true,
    etiketler: {
      "ej-tur": "Hayvan",
      "ej-bogum": "Boğum sayısı",
      "ej-olcek": "Boy (%)",
      "ej-diken": "Sırt dikenleri",
      "ej-doku": "Gövde dokusu",
      "ej-goz": "Gözler",
      "ej-isim": "İsim",
      "ej-renk-duzen": "Renk düzeni",
      "ej-renk-govde": "Gövde rengi",
      "ej-renk-sirt": "Sırt rengi",
      "ej-renk-vurgu": "İsim ve göz rengi",
    },

    ozetEk: function () {
      var h = d();
      if (!h || !h.olcu) return [];
      var l = [{ ad: "Baskı ölçüsü", deger: h.olcu }];
      if (h.boy) l.push({ ad: "Açık boyu", deger: h.boy });
      return l;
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
