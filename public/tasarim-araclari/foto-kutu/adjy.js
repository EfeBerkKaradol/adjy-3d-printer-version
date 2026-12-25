/* Fotoğraflı hediye kutusu — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_FK; }
  function kutu(ad) {
    return function () {
      var y = d() && d().yerlesim && d().yerlesim();
      return y && y.ogeler[ad] ? y.ogeler[ad].kutu : null;
    };
  }
  // Fotoğraf kutusu büyüdükçe yüz (tuval ölçeği) de büyür: sürüklerken sabit
  // kalsın, yoksa ölçek fareyle birlikte kayar.
  function donukYuz(hesap) {
    var basili = false, donuk = null;
    document.addEventListener("pointerdown", function (e) {
      if (e.target && e.target.closest && e.target.closest(".adjy-y2-tuval")) basili = true;
    }, true);
    ["pointerup", "pointercancel"].forEach(function (t) {
      document.addEventListener(t, function () { basili = false; donuk = null; }, true);
    });
    return function () {
      if (basili && donuk) return donuk;
      var y = hesap();
      if (basili) donuk = y;
      return y;
    };
  }

  window.ADJY_ARAC = {
    id: "foto-kutu",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Ten", "Kahverengi", "Yeşil"],
    // Dilimleme sınıfları (bkz. ../_adjy/renkli.js)
    baski: [{ ad: "^Kapak$", sinif: "arkaLevha" }],
    ad: "Fotoğraflı Hediye Kutusu",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir kutuyla başlayın", ipucu: "Ölçüyü seçin, fotoğrafı sonra yükleyin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Fotoğraf", baslik: "Fotoğrafınız", ipucu: "Fotoğraf kapağın üstüne basılır.", yer: "sol", sec: ["#grup-foto .param-row"], odak: [0.5, 0.5, 1] },
      { ad: "Kutu", baslik: "Ölçü ve bölme", ipucu: "İç ölçü modelin üstünde yazar.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.01, 0.5, 0.4] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Kutu, fotoğrafın bir rengiyle basılır.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.5, 0.01, 0.35] },
    ],

    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Duvar, kapak boşluğu, levha, renk katı ve kontur hassasiyeti atölyede (.yb-atolye) sabit
    gizle: [".yb-atolye"],
    gelismis: [
      ".param-row:has(#fk-kose)",
      ".param-row:has(#fk-kenarlik)",
      ".param-row:has(#fk-parlak)",
      ".param-row:has(#fk-kontrast)",
      // Kaydırma düzenleyicide sürüklenerek yapılır; kaydırıcılar yedek
      "#fk-kx-satir",
      "#fk-ky-satir",
    ],
    // 2B yerleşim: fotoğrafı kapakta sürükleyip kaydırma, köşeden yakınlaştırma
    yerlesim2b: {
      adim: "Fotoğraf",
      baslik: "Fotoğrafı sürükleyin, köşeden büyütün",
      yuz: donukYuz(function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      }),
      ogeler: [
        { id: "foto", ad: "Fotoğraf", x: "fk-foto-x", y: "fk-foto-y", s: "fk-zoom", kutu: kutu("foto"), metin: "Fotoğraf" },
      ],
    },
    kutularHep: false,
    etiketler: { "fk-foto": "Fotoğraf" },

    dosyaGirisi: "fk-foto",
    dosyaVarkenAtla: ["fk-ornek"],
    // Önizleme düğmesi bir seçim değil
    ozetHaric: ["fk-acik", "fk-ornek"],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Kutu", deger: h.olcu }, { ad: "Filamentler", deger: h.renkler }] : [];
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
