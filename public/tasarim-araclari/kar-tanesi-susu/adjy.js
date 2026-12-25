/* Kar tanesi süsü — mağaza köprüsü ayarı */
(function () {
  function kt() { return window.__ADJY_KT; }

  window.ADJY_ARAC = {
    id: "kar-tanesi-susu",
    renkDar: true,
    renkEk: ["Altın"],
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Desen", baslik: "Bir desen seçin", ipucu: "Hazır desen seçin ya da yenisini üretin.", yer: "sol", sec: ["#grup-desen .yb-hazirlar", "#grup-desen .param-row"], odak: [0.2, 0.605, 1] },
      { ad: "Dallar", baslik: "Dallar", ipucu: "Dallar kar tanesinin karakterini belirler.", yer: "sag", sec: ["#grup-dal .param-row"], odak: [0.8, 0.325, 1] },
      { ad: "Merkez", baslik: "Merkez", ipucu: "İç halka süsü daha sağlam yapar.", yer: "sag", sec: ["#grup-merkez .param-row"], odak: [0.5, 0.465, 1] },
      { ad: "Ölçü", baslik: "Ölçü ve askı", ipucu: "Ağaç süsü için 6–9 cm idealdir.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.5, 0.97, 1] },
      { ad: "Renk", baslik: "Renk", ipucu: "Tek parça, bu renkte basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.5, 0.19, 1] },
    ],

    // Aracın kendi hazır desen düğmeleri (renk ve ölçü dâhil)
    hazirSecici: "[data-hazir]",
    // Kol ve gövde kalınlığı baskı dayanımı için sabit (hazır desen kolu kendisi verir)
    gizle: [".yb-atolye", ".param-row:has(#kt-kol)", ".param-row:has(#kt-kalinlik)"],
    gelismis: ['label[for="kt-desen"]', ".param-row:has(#kt-desen) .yb-kaydir", ".adjy-adim .yb-not:not([id])"],
    kutularHep: true,

    ozetEk: function () {
      var h = kt();
      return h && h.olcu ? [{ ad: "Süs ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return kt() ? kt().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return kt() ? kt().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(kt() && kt().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
