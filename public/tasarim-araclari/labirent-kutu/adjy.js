/* Labirentli hediye kutusu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_LK; }

  window.ADJY_ARAC = {
    id: "labirent-kutu",
    ad: "Labirentli Hediye Kutusu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Başla", baslik: "Hazır bir kutuyla başlayın", ipucu: "Kapak, gövdedeki gizli labirentte yürüyen bir pimle açılır. İçine koyacağınız şeye göre bir kutu seçin; sonra her şeyi değiştirebilirsiniz.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Labirent", baslik: "Ne kadar zor olsun?", ipucu: "Labirent kapağın altında saklı kalır, el yordamıyla çözülür. Yeni labirent düğmesi her basışta başka bir yol çizer; kutunuz bu numarayla basılır.", yer: "sol", sec: ["#grup-labirent .param-row"] },
      { ad: "Ölçü", baslik: "İçine ne koyacaksınız?", ipucu: "Hazır ölçülerden birini seçin ya da hediyenizin çapını ve boyunu girin. Kutu bu boşluğun etrafına kurulur.", yer: "sol", sec: ["#grup-olcu .yb-hazirlar", "#grup-olcu .param-row"] },
      { ad: "Yazı", baslik: "Kapağa ne yazalım?", ipucu: "Bir isim ve isterseniz kısa bir not. Yazı kapağın üstüne kabarık basılır.", yer: "sag", sec: ["#grup-yazi .param-row"] },
      { ad: "Renk", baslik: "Doku ve renkler", ipucu: "Kapağın yüzünü ve üç rengi seçin. Alttaki düğmeyle kutuyu kapalı da görebilirsiniz.", yer: "alt", sec: ["#grup-doku .param-row", "#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
    kutularHep: true,
    etiketler: {
      "lk-zorluk": "Zorluk",
      "lk-katman": "Kat",
      "lk-tohum": "Labirent numarası",
      "lk-cap": "İç çap",
      "lk-yuk": "İç yükseklik",
      "lk-isim": "İsim",
      "lk-not": "Küçük not",
      "lk-yazi-tipi": "Yazı tipi",
      "lk-doku": "Kapak dokusu",
      "lk-renk-govde": "Gövde rengi",
      "lk-renk-kapak": "Kapak rengi",
      "lk-renk-yazi": "Yazı rengi",
      "lk-gorunum": "Önizleme",
    },

    ozetEk: function () {
      var h = d();
      if (!h) return [];
      var s = [];
      if (h.olcu) s.push({ ad: "Kutu ölçüsü", deger: h.olcu });
      if (h.labirent) s.push({ ad: "Labirent", deger: h.labirent });
      return s;
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (çözüm yolu çizgisi "baglam-" adıyla bu grubun dışında)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
