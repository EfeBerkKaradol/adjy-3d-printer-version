/* Fotoğraflı yapboz — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_FY; }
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
    id: "foto-yapboz",
    // 7 temel rengin yanında bu ürüne özel kalanlar
    renkEk: ["Ten", "Kahverengi", "Yeşil"],
    // Dilimleme sınıfları (bkz. ../_adjy/renkli.js): fotoğraf yüzü tablada basılır
    baski: [{ ad: "^Yapboz$", sinif: "arkaLevha" }],
    ad: "Fotoğraflı Yapboz",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Fotoğraf", baslik: "Fotoğrafınız", ipucu: "Yükleyin, yakınlaştırıp kaydırarak yerleştirin.", yer: "sol", sec: ["#grup-foto .param-row"], odak: [0.5, 0.72, 1] },
      { ad: "Parça", baslik: "Ölçü ve parça", ipucu: "Parça arttıkça yapboz zorlaşır.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar", "#grup-olcu .param-row"], odak: [0.28, 0.88, 1] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Fotoğraf bu renklere ayrılarak basılır.", yer: "sag", sec: ["#grup-renk .param-row"], odak: [0.76, 0.58, 1] },
      { ad: "Çerçeve", baslik: "Çerçeve ve ayak", ipucu: "Alt banda isim ya da tarih yazın.", yer: "alt", sec: ["#grup-cerceve .param-row"], odak: [0.5, 0.3, 0.4], yazilar: ["fy-yazi"] },
    ],

    // Aracın kendi hazır yapbozları
    hazirSecici: "[data-hazir]",
    gizle: [".yb-atolye", "#fy-yazi-yer-satir"],
    // Kesim deseni, parlaklık/kontrast ve gövde rengi ince ayar: "Tüm ayarlar"da
    gelismis: [
      ".param-row:has(#fy-tohum)",
      ".param-row:has(#fy-parlak)",
      ".param-row:has(#fy-kontrast)",
      ".param-row:has(#fy-govde)",
      // Kaydırma düzenleyicide sürüklenerek yapılır; kaydırıcılar yedek
      "#fy-kx-satir",
      "#fy-ky-satir",
      ".adjy-adim .yb-not:not([id])",
    ],
    // 2B yerleşim: fotoğrafı sürükleyip kaydırma, köşeden yakınlaştırma; bant yazısını kaydırma
    yerlesim2b: {
      adim: "Fotoğraf",
      baslik: "Fotoğrafı sürükleyin, köşeden büyütün",
      yuz: donukYuz(function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      }),
      ogeler: [
        { id: "foto", ad: "Fotoğraf", x: "fy-foto-x", y: "fy-foto-y", s: "fy-zoom", kutu: kutu("foto"), metin: "Fotoğraf" },
        { id: "yazi", ad: "Çerçeve yazısı", x: "fy-yazi-x", s: "fy-yazi-s", yazi: "fy-yazi", kutu: kutu("yazi"),
          metin: function () { var e = document.getElementById("fy-yazi"); return e ? e.value : ""; } },
      ],
    },

    kutularHep: true,
    etiketler: { "fy-foto": "Fotoğraf", "fy-yazi": "Çerçeve yazısı", "fy-yazi-x": "Yazı yatay konum (mm)", "fy-yazi-s": "Yazı boyutu (%)" },

    // Müşterinin fotoğrafı: sipariş kaydına girer, atölyede geri yüklenir
    dosyaGirisi: "fy-foto",
    dosyaVarkenAtla: ["fy-ornek"],
    // Örnek seçimi bir sipariş bilgisi değil: müşteri kendi fotoğrafını yükler
    ozetHaric: ["fy-ornek"],

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Yapboz", deger: h.olcu }, { ad: "Filamentler", deger: h.renkler }] : [];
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
