/* İsimli anahtarlık — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_AN; }

  window.ADJY_ARAC = {
    id: "isimli-anahtarlik",
    renkDar: true,
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir anahtarlık seçin", ipucu: "Seçin, sonra ismi değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Biçimi seçin", ipucu: "Yalnız yazıda harfler anahtarlık olur.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.5, 0.03, 0.5] },
      { ad: "Yazı", baslik: "İsmi yazın", ipucu: "Yazın, sonra yerini sürükleyin.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [0.56, 0.55, 1], yazilar: ["an-satir1", "an-satir2"] },
      { ad: "Ölçü", baslik: "Ölçüyü seçin", ipucu: "Uzadıkça harfler büyür.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.5, 0.5] },
      { ad: "NFC", baslik: "Telefonla okutulsun mu?", ipucu: "Arkaya NFC etiketi yuvası açılır.", yer: "sag", sec: ["#grup-nfc .param-row"], odak: [0.6, 0.5, 0] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Gövde ve yazı ayrı renkte.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.85, 0.2, 0.9] },
    ],

    // Kendi hazır düğmeleri: küçük resimler bu sırayla eşleşir
    hazirSecici: "[data-hazir]",

    // Mühendislik değerleri sabit; yerleşim alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#an-yer-satir", ".param-row:has(#an-kalinlik)", ".param-row:has(#an-delik)"],

    // 2B yerleşim: ismi ve alt satırı anahtarlığın yüzünde sürükleyerek yerleştirme.
    // Yalnız yazı biçiminde gövde harflerden çıkar: kaydırılacak öğe yok.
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
          { id: "isim", ad: "İsim", x: "an-isim-x", y: "an-isim-y", s: "an-isim-s", yazi: "an-satir1", kutu: kutu("isim"), metin: function () { return deger("an-satir1"); } },
          { id: "alt", ad: "Alt satır", x: "an-alt-x", y: "an-alt-y", s: "an-alt-s", yazi: "an-satir2", kutu: kutu("alt"), metin: function () { return deger("an-satir2"); } },
        ];
      })(),
    },

    kutularHep: true,
    etiketler: {
      "an-satir1": "İsim",
      "an-satir2": "Alt satır",
      "an-isim-x": "İsim yatay konum (mm)",
      "an-isim-y": "İsim dikey konum (mm)",
      "an-isim-s": "İsim boyutu (%)",
      "an-alt-x": "Alt satır yatay konum (mm)",
      "an-alt-y": "Alt satır dikey konum (mm)",
      "an-alt-s": "Alt satır boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Anahtarlık ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
