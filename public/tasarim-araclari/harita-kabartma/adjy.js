/* Adres kabartma harita — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_HK; }

  window.ADJY_ARAC = {
    id: "harita-kabartma",
    ad: "Adres Kabartma Harita",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Yer", baslik: "Yeri seçin", ipucu: "Evinizin, doğduğunuz sokağın ya da düğün yerinin adresini yazıp Ara'ya basın, listeden seçin.", yer: "sol", sec: ["#grup-konum .param-row"] },
      { ad: "Harita", baslik: "Haritanın alanı", ipucu: "Alan küçüldükçe sokaklar ve binalar büyür. Bina yüksekliği binaları daha belirgin yapar.", yer: "sag", sec: ["#grup-harita .param-row"] },
      { ad: "Yazı", baslik: "İşaret ve yazı", ipucu: "Seçtiğiniz yer bir kalp, yıldız ya da iğneyle işaretlenir; altta yer adı ve bir tarih ya da söz kabartma yazılır.", yer: "sag", sec: ["#grup-yazi .param-row"] },
      { ad: "Ölçü", baslik: "Biçim ve ölçü", ipucu: "Kare ya da yuvarlak levha; kenarı 10 ile 20 cm arasında.", yer: "sag", sec: ["#grup-olcu .param-row"] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Zemin, binalar, su ve işaret ayrı renklerde tek seferde basılır.", yer: "alt", sec: ["#grup-renk .param-row"] },
    ],

    gizle: [".yb-atolye"],
    kutularHep: true,
    // Arama kutusu bir seçim değil: seçilen yer enlem ve boylamda saklanır
    durumHaric: ["hk-ara"],
    etiketler: { "hk-yazi1": "Yer adı", "hk-yazi2": "Alt yazı", "hk-enlem": "Enlem", "hk-boylam": "Boylam" },

    ozetEk: function () {
      var h = d();
      if (!h) return [];
      var s = [];
      if (h.olcu) s.push({ ad: "Ölçü", deger: h.olcu });
      if (h.konum) s.push({ ad: "Konum", deger: h.konum });
      s.push({ ad: "Harita verisi", deger: "© OpenStreetMap katkıcıları (ODbL)", ayrinti: true });
      return s;
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    // Gerçek harita verisi gelmeden (ağ yokken örnek mahalle) sipariş verilemez
    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
