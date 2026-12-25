/* İsimli yılbaşı sofra kartı — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_SK; }

  window.ADJY_ARAC = {
    id: "isimli-sofra-karti",
    renkDar: true,
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Çam yeşili", "Altın"],
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir kart seçin", ipucu: "Seçin, sonra ismi değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Yazı", baslik: "Misafirin adı", ipucu: "Yazın, sonra yerini sürükleyin.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [[0.65, 0, 0.69], [0.65, 0, 0.36]], yazilar: ["sk-isim", "sk-alt"] },
      { ad: "Motif", baslik: "Motifi seçin", ipucu: "Motif yazı renginde kabarır.", yer: "sag", sec: ["#grup-motif .param-row"], odak: [0.19, 0, 0.57] },
      { ad: "Ölçü", baslik: "Kartın ölçüsü", ipucu: "Kart ayağa dik oturur.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.5, 0.9] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Kart, yazı ve ayak ayrı renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [[0.1, 0, 0.85], [0.75, 0.5, 0.05]] },
    ],

    // Kendi hazır düğmeleri: küçük resimler bu sırayla eşleşir
    hazirSecici: "[data-hazir]",

    // Mühendislik değerleri atölyede; yerleşim alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#sk-yer-satir"],

    // 2B yerleşim: isim, alt satır ve motifi kartın yüzünde sürükleyerek yerleştirme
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
        function oge(id, ad, yazi, metin) {
          return { id: id, ad: ad, x: "sk-" + id + "-x", y: "sk-" + id + "-y", s: "sk-" + id + "-s", yazi: yazi, kutu: kutu(id), metin: metin };
        }
        return [
          oge("motif", "Motif", null, "Motif"),
          oge("isim", "İsim", "sk-isim", function () { return deger("sk-isim"); }),
          oge("alt", "Alt satır", "sk-alt", function () { return deger("sk-alt"); }),
        ];
      })(),
    },

    devreDisiAtla: true,
    kutularHep: true,
    etiketler: {
      "sk-alt": "Alt satır",
      "sk-isim": "İsim",
      "sk-isim-x": "İsim yatay konum (mm)", "sk-isim-y": "İsim dikey konum (mm)", "sk-isim-s": "İsim boyutu (%)",
      "sk-alt-x": "Alt satır yatay konum (mm)", "sk-alt-y": "Alt satır dikey konum (mm)", "sk-alt-s": "Alt satır boyutu (%)",
      "sk-motif-x": "Motif yatay konum (mm)", "sk-motif-y": "Motif dikey konum (mm)", "sk-motif-s": "Motif boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Kart ölçüsü", deger: h.olcu }] : [];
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
