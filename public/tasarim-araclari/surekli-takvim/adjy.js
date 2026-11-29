/* Sürekli masa takvimi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_TK; }

  window.ADJY_ARAC = {
    id: "surekli-takvim",
    ad: "Sürekli Masa Takvimi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Biçim", baslik: "Takviminizi seçin", ipucu: "Hazır bir takvimle başlayın. Eğik takvim iki ayağı ve arkadaki standla masaya yaslanır; dik disk kaidesinin üstünde durur.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar", "#grup-bicim .param-row"] },
      { ad: "Halkalar", baslik: "Halkalar", ipucu: "Halkalar yerinde döner, çıkmaz. Gün, ay ve isterseniz haftanın günü tepedeki işaretin altında okunur.", yer: "sol", sec: ["#grup-halka .param-row"] },
      { ad: "Yazı", baslik: "Ortadaki yazı", ipucu: "Firma adı, isim ya da yalnız yıl. Türkçe harfler olduğu gibi basılır; yazı ortaya kendiliğinden sığar.", yer: "sag", sec: ["#grup-yazi .param-row"] },
      { ad: "Ayrıntı", baslik: "Dokunuş", ipucu: "Kabarık rakamlar parmakla hissedilir; yüzle bir yazı pürüzsüzdür. Tık, her günde halkanın yerine oturmasıdır.", yer: "sag", sec: ["#grup-ayrinti .param-row"] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Takvim ve rakamlar ayrı renkte basılır. Alttaki tarihle halkaların nasıl okunacağına bakın.", yer: "alt", sec: ["#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
    kutularHep: true,
    etiketler: {
      "tk-satir1": "Ortadaki yazı, 1. satır",
      "tk-satir2": "Ortadaki yazı, 2. satır",
      "tk-yil": "Yıl",
      "tk-alt": "Alt kenar yazısı",
      "tk-tarih": "Önizlemede gösterilen tarih",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Takvim ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (takvim standa takılı hâliyle; baskı yönündeki parçalar STL çıktılarında)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
