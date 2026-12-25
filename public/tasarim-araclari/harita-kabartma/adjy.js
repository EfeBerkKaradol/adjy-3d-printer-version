/* Adres kabartma harita — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_HK; }

  window.ADJY_ARAC = {
    id: "harita-kabartma",
    renkDar: true,
    renkEk: ["Yeşil"],
    ad: "Adres Kabartma Harita",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Yer", baslik: "Yeri seçin", ipucu: "Adresi yazın, Ara'ya basın, listeden seçin.", yer: "sol", sec: ["#grup-konum .param-row"], odak: [0.5, 0.56, 1] },
      { ad: "Harita", baslik: "Haritanın alanı", ipucu: "Alan küçüldükçe sokaklar büyür.", yer: "sag", sec: ["#grup-harita .param-row"], odak: [0.22, 0.8, 0.6] },
      { ad: "Yazı", baslik: "İşaret ve yazı", ipucu: "Yer adı ve bir tarih ya da söz.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [0.5, 0.1, 0.3], yazilar: ["hk-yazi1", "hk-yazi2"] },
      { ad: "Ölçü", baslik: "Biçim ve ölçü", ipucu: "Kare ya da yuvarlak, 10–20 cm.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [1, 0.02, 0.3] },
      { ad: "Renk", baslik: "Tarz ve renkler", ipucu: "Hazır bir tarz seçin ya da renkleri değiştirin.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.8, 0.33, 0.3] },
    ],

    // Aracın kendi hazır renk takımları
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye", "#hk-yer-satir"],

    // 2B yerleşim: yazı bloğunu alttaki bantta sürükleme ve büyütme
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Yazının yeri: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: [
        {
          id: "yazi", ad: "Yazı", x: "hk-yazi-x", y: "hk-yazi-y", s: "hk-yazi-s", yazi: "hk-yazi1",
          kutu: function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler.yazi ? y.ogeler.yazi.kutu : null;
          },
          metin: function () {
            var a = document.getElementById("hk-yazi1"), b = document.getElementById("hk-yazi2");
            return (a && a.value) || (b && b.value) || "";
          },
        },
      ],
    },
    // Bina yüksekliği katsayısı ince ayar
    gelismis: [".param-row:has(#hk-abartma)", ".adjy-adim .yb-not:not([id])"],
    kutularHep: true,
    // Arama kutusu bir seçim değil: seçilen yer enlem ve boylamda saklanır
    durumHaric: ["hk-ara"],
    etiketler: { "hk-yazi1": "Yer adı", "hk-yazi2": "Alt yazı", "hk-enlem": "Enlem", "hk-boylam": "Boylam",
      "hk-yazi-x": "Yazı yatay konum (mm)", "hk-yazi-y": "Yazı dikey konum (mm)", "hk-yazi-s": "Yazı boyutu (%)" },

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
