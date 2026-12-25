/* Burgulu yılbaşı ağacı — mağaza köprüsü ayarı */
(function () {
  function ag() { return window.__ADJY_AG; }

  window.ADJY_ARAC = {
    id: "burgulu-yilbasi-agaci",
    renkDar: true,
    renkEk: ["Çam yeşili", "Altın"],
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir ağaçla başlayın", ipucu: "Tek tıkla bitmiş ağaç.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Biçim", ipucu: "Kat kat, konik ya da kavisli.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.72, 0.5, 0.45] },
      { ad: "Ölçü", baslik: "Ölçü", ipucu: "Masaya 12–18 cm iyi durur.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.95, 0.5, 0.05] },
      { ad: "Kollar", baslik: "Kollar ve burgu", ipucu: "Kollar tepeye doğru döner.", yer: "sag", sec: ["#grup-kol .param-row"], odak: [0.82, 0.5, 0.25] },
      { ad: "Işık", baslik: "Işık ve yıldız", ipucu: "LED'li ağaç içten parlar.", yer: "sag", sec: ["#grup-isik .param-row"], odak: [0.49, 0.51, 0.92] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Ağaç, yıldız ve toplar ayrı renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.3, 0.5, 0.3] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Duvar ve halka aralığı atölyede (.yb-atolye) sabit
    gizle: [".yb-atolye"],
    gelismis: [".param-row:has(#ag-derinlik)", "#ag-yildiz-cap-satir", ".param-row:has(#ag-doku)"],
    devreDisiAtla: true,
    kutularHep: true,

    ozetEk: function () {
      var h = ag();
      return h && h.olcu ? [{ ad: "Ağaç ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return ag() ? ag().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return ag() ? ag().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(ag() && ag().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
