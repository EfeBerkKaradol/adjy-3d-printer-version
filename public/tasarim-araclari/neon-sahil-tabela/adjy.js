/* Neon sahil isimlik — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_NS; }

  window.ADJY_ARAC = {
    id: "neon-sahil-tabela",
    ad: "Neon Sahil İsimlik",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir tabela seçin", ipucu: "Seçin, sonra adı değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Yazı", baslik: "Adınızı yazın", ipucu: "Yazın, sonra yerini sürükleyin.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [[0.5, 0.71, 0.36], [0.5, 0.43, 0.36]], yazilar: ["ns-isim", "ns-alt"] },
      { ad: "Sahne", baslik: "Güneş ve palmiyeler", ipucu: "Güneş yazının arkasında doğar.", yer: "sag", sec: ["#grup-sahne .param-row"], odak: [[0.5, 0.6, 0.3], [0.88, 0.75, 0.33]] },
      { ad: "Ölçü", baslik: "Ölçü ve duruş", ipucu: "Masada ayakla durur ya da asılır.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.65, 0.15] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her renk ayrı filamentle basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.1, 0.92, 0.3] },
    ],

    // Kendi hazır düğmeleri: küçük resimler bu sırayla eşleşir
    hazirSecici: "[data-hazir]",

    // Baskı ayarları atölyede; yerleşim alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#ns-yer-satir"],

    // 2B yerleşim: yazıyı, alt satırı ve güneşi tabelanın yüzünde sürükleme
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Yerleşim: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: (function () {
        function kutu(ad) {
          return function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler[ad] ? y.ogeler[ad].kutu : null;
          };
        }
        function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
        return [
          { id: "gunes", ad: "Güneş", x: "ns-gunes-x", y: "ns-gunes-y", s: "ns-gunes-s", kutu: kutu("gunes"), metin: "Güneş" },
          { id: "isim", ad: "Yazı", x: "ns-isim-x", y: "ns-isim-y", s: "ns-isim-s", yazi: "ns-isim", kutu: kutu("isim"), metin: function () { return deger("ns-isim"); } },
          { id: "alt", ad: "Alt satır", x: "ns-alt-x", y: "ns-alt-y", s: "ns-alt-s", yazi: "ns-alt", kutu: kutu("alt"), metin: function () { return deger("ns-alt"); } },
        ];
      })(),
    },

    kutularHep: true,
    etiketler: {
      "ns-isim": "Yazı",
      "ns-alt": "Alt satır",
      "ns-isim-x": "Yazı yatay konum (mm)",
      "ns-isim-y": "Yazı dikey konum (mm)",
      "ns-isim-s": "Yazı boyutu (%)",
      "ns-alt-x": "Alt satır yatay konum (mm)",
      "ns-alt-y": "Alt satır dikey konum (mm)",
      "ns-alt-s": "Alt satır boyutu (%)",
      "ns-gunes-x": "Güneş yatay konum (mm)",
      "ns-gunes-y": "Güneş dikey konum (mm)",
      "ns-gunes-s": "Güneş boyutu (%)",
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

    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
