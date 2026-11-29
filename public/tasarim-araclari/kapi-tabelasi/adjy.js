/* Kapı numarası ve isimlik tabelası — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_KT; }

  window.ADJY_ARAC = {
    id: "kapi-tabelasi",
    ad: "Kapı Tabelası",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Biçim", baslik: "Tabelanın biçimi", ipucu: "Hazır bir tabelayla başlayın ya da biçimi seçin. Yalnız numarada tabela numaranın kendi hattında kesilir.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar", "#grup-bicim .param-row"] },
      { ad: "Yazı", baslik: "Numara ve isim", ipucu: "Türkçe harfler olduğu gibi basılır. Yazı tabelaya sığacak şekilde kendiliğinden büyür ya da küçülür.", yer: "sol", sec: ["#grup-yazi .param-row"] },
      { ad: "Simge", baslik: "Bir simge ekleyin", ipucu: "Simge numaranın soluna, yazıyla aynı renkte kabarır.", yer: "sag", sec: ["#grup-simge .param-row"] },
      { ad: "Ölçü", baslik: "Ölçü ve çerçeve", ipucu: "Numara ne kadar büyükse o kadar uzaktan okunur: 5 cm'lik numara yaklaşık 20 metreden seçilir.", yer: "sag", sec: ["#grup-olcu .param-row"] },
      { ad: "Takma", baslik: "Nasıl takılacak?", ipucu: "Vidayla en sağlamı; bant delik açmadan; gizli askıda önden hiçbir şey görünmez.", yer: "sag", sec: ["#grup-montaj .param-row"] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Plaka ve yazı ayrı renkte basılır. Koyu zeminde açık yazı uzaktan en iyi okunur. Alttaki düğmeyle kapınızda nasıl duracağına bakın.", yer: "alt", sec: ["#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
    kutularHep: true,
    etiketler: {
      "kt-numara": "Kapı numarası",
      "kt-satir1": "Birinci satır",
      "kt-satir2": "İkinci satır",
      "kt-kapi": "Önizleme arka planı",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Tabela ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (kapı önizlemesi bu grubun dışında, basılmaz)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
