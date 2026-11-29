/* Yıldız haritası gece lambası — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_YH; }

  window.ADJY_ARAC = {
    id: "yildiz-haritasi-lamba",
    ad: "Yıldız Haritası Gece Lambası",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Gökyüzü", baslik: "Hangi gece, nerede?", ipucu: "Hazır bir lambayla başlayın ya da tarihi, saati ve yeri girin. Kubbeye o anda o yerden görünen gökyüzü işlenir.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar", "#grup-gok .param-row"] },
      { ad: "Yıldızlar", baslik: "Yıldızlar ve çizgiler", ipucu: "Parlak yıldızlar büyük, sönükler küçük delik olur. Işık yanınca tavanda ve duvarlarda belirirler.", yer: "sag", sec: ["#grup-yildiz .param-row"] },
      { ad: "Yazı", baslik: "Kaideye ne yazılsın?", ipucu: "İsimler ve tarih kaidenin önündeki yazı dilinde, kubbenin önünde yay boyunca ayrı renkte kabarık basılır. Türkçe harfler olduğu gibi çıkar.", yer: "sag", sec: ["#grup-yazi .param-row"] },
      { ad: "Ölçü", baslik: "Lambanın boyu", ipucu: "Büyük kubbede yıldızlar daha keskin düşer; küçük kubbe komodine daha rahat sığar.", yer: "sag", sec: ["#grup-olcu .param-row"] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Kubbe, kaide ve yazı ayrı renkte basılır. Alttaki düğmeyle ışığı yakıp odada nasıl görüneceğine bakın.", yer: "alt", sec: ["#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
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
