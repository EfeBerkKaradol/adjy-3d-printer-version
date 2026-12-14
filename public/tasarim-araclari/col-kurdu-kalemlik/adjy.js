/* Çöl kurdu kalemlik — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_CK; }

  window.ADJY_ARAC = {
    id: "col-kurdu-kalemlik",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Bir kurtla başlayın", ipucu: "Tek tıkla bitmiş kalemlik.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Gövde", baslik: "Gövde", ipucu: "Boy, çap ve eğrilik.", yer: "sag", sec: ["#grup-govde .param-row"], odak: [0.95, 0.5, 0.4] },
      { ad: "Boğum", baslik: "Boğumlar", ipucu: "Derin boğum, yaşlı kurt.", yer: "sag", sec: ["#grup-bogum .param-row"], odak: [0.5, 0.05, 0.55] },
      { ad: "Ağız", baslik: "Ağız ve dişler", ipucu: "Dişler içe eğilir, kalemi tutar.", yer: "sol", sec: ["#grup-agiz .param-row"], odak: [0.7, 0.5, 0.98] },
      { ad: "Renk", baslik: "Renk", ipucu: "Tek parça, tek renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.3, 0.2, 0.3] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Duvar ve taban kalınlığı atölyede (.yb-atolye) sabit
    gizle: [".yb-atolye"],
    gelismis: [".param-row:has(#ck-dis-egim)", ".param-row:has(#ck-pul)"],
    devreDisiAtla: true,
    kutularHep: true,

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Kalemlik ölçüsü", deger: h.olcu }] : [];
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
