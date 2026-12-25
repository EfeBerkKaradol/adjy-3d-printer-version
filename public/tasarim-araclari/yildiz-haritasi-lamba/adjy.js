/* Yıldız haritası gece lambası — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_YH; }

  window.ADJY_ARAC = {
    id: "yildiz-haritasi-lamba",
    renkDar: true,
    ad: "Yıldız Haritası Gece Lambası",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir lamba seçin", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Gökyüzü", baslik: "Hangi gece, nerede?", ipucu: "O gecenin gökyüzü kubbeye işlenir.", yer: "sol", sec: ["#grup-gok .param-row"], odak: [0.5, 0.3, 0.7] },
      { ad: "Yıldızlar", baslik: "Yıldızlar", ipucu: "Yıldız sayısı ve takımyıldız çizgileri.", yer: "sag", sec: ["#grup-yildiz .param-row"], odak: [0.25, 0.35, 0.55] },
      { ad: "Yazı", baslik: "Kaide yazısı", ipucu: "İsimler ve tarih kaideye yazılır.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [0.5, 0.02, 0.12], yazilar: ["yh-satir1", "yh-satir2"] },
      { ad: "Boy", baslik: "Lambanın boyu", ipucu: "Kubbenin çapı.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.88, 0.45, 0.5] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Kubbe, kaide ve yazı ayrı renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.15, 0.2, 0.1] },
    ],

    // Aracın kendi hazır lambaları: köprü küçük resimleri bu sırayla bağlar
    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Enlem ve boylam yalnız "Başka bir yer" seçilince gerekir
    gizle: [".yb-atolye", 'body:not(:has(#yh-yer option[value="ozel"]:checked)) #yh-konum-satir'],
    kutularHep: true,
    etiketler: {
      "yh-satir1": "Kaide yazısı (1. satır)",
      "yh-satir2": "Kaide yazısı (2. satır)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Lamba ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (karanlık oda, ışık lekeleri ve komodin bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
