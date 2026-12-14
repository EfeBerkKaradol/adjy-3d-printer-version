/* Çöl ufku katmanlı pano — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_CU; }

  window.ADJY_ARAC = {
    id: "col-ufku-pano",
    ad: "Çöl Ufku Katmanlı Pano",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Bir manzarayla başlayın", ipucu: "Tek tıkla bitmiş pano.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Biçim ve ölçü", ipucu: "Kemer, dikdörtgen ya da daire.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.02, 0.5, 1] },
      { ad: "Kum", baslik: "Kum tepeleri", ipucu: "Kat kat kabarık tepeler.", yer: "sag", sec: ["#grup-kum .param-row"], odak: [0.5, 0.2, 1] },
      { ad: "Gök", baslik: "Aylar ve gezgin", ipucu: "Bir ya da iki ay.", yer: "sag", sec: ["#grup-gok .param-row"], odak: [0.65, 0.7, 0.4] },
      { ad: "Renk", baslik: "Renk paleti", ipucu: "Dört renk, tek seferde basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.3, 0.85, 0.3] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Gök levhası, kat kalınlığı ve kontur hassasiyeti atölyede (.yb-atolye) sabit
    gizle: [".yb-atolye", "#cu-ay-yer-satir"],
    gelismis: [".param-row:has(#cu-tohum)", ".param-row:has(#cu-aski)"],
    kutularHep: true,

    // 2B yerleşim: ayları gökte sürükleyerek yerleştirme, köşeden büyütme
    yerlesim2b: {
      adim: "Gök",
      baslik: "Ayları sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur } : null;
      },
      ogeler: [
        {
          id: "ay", ad: "Ay", x: "cu-ay-x", y: "cu-ay-y", s: "cu-ay-s",
          kutu: function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler.ay ? y.ogeler.ay.kutu : null;
          },
          metin: "Ay",
        },
      ],
    },
    etiketler: {
      "cu-ay-x": "Ay yatay konum (mm)",
      "cu-ay-y": "Ay dikey konum (mm)",
      "cu-ay-s": "Ay boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Pano ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
