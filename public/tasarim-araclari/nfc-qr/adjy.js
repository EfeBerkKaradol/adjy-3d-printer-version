/* NFC / QR stand ve anahtarlık — mağaza köprüsü ayarı */
(function () {
  // Adım iğneleri: yüzdeki öğenin (QR, logo, yazı) gerçek yeri, modelin kutusunda kesir.
  // Biçim, düzen ve ürün tipi değişince iğne öğeyle birlikte kayar.
  var onbellek = {};
  function kutuMerkezi(k, ad) {
    if (!k) return null;
    if (ad === "qr") return k.qrYok ? null : [(k.xQrMin + k.xQrMax) / 2, (k.yQrMin + k.yQrMax) / 2];
    if (ad === "qrkose") return k.qrYok ? null : [k.xQrMin + 1, k.yQrMax - 1];
    var b = { logo: k.logoBox, baslik: k.hdrBox, alt: k.ftrBox }[ad];
    return b ? [(b.xMin + b.xMax) / 2, (b.yMin + b.yMax) / 2] : null;
  }
  function yuzOdak(adlar, yedek) {
    var anahtar = adlar.join("|");
    var simdi = Date.now();
    var o = onbellek[anahtar];
    if (o && simdi - o.t < 300) return o.v;
    var v = yedek;
    try {
      var N = window.__ADJY_NFC;
      var m = window.ADJY_OLCU && window.ADJY_OLCU.model();
      if (N && N.dunyaNoktasi && m && m.aglar && m.aglar.length) {
        var b = new m.T.Box3();
        m.aglar.forEach(function (g) {
          if (!g.geometry) return;
          if (!g.geometry.boundingBox) g.geometry.computeBoundingBox();
          b.union(g.geometry.boundingBox.clone().applyMatrix4(g.matrixWorld));
        });
        var y = N.yerlesim();
        var liste = [];
        adlar.forEach(function (ad) {
          var c = ad === "kenar" ? [y.w * 0.47, y.h * 0.12] : ad === "orta" ? [0, 0] : kutuMerkezi(y.kutular, ad);
          var p = c && N.dunyaNoktasi(c[0], c[1]);
          if (!p) return;
          var f = [0, 1, 2].map(function (i) {
            var a = ["x", "y", "z"][i];
            var s = b.max[a] - b.min[a];
            return s > 1e-6 ? Math.max(0, Math.min(1, (p[i] - b.min[a]) / s)) : 0.5;
          });
          liste.push(f);
        });
        if (liste.length) v = liste.length === 1 ? liste[0] : liste;
      }
    } catch (e) {
      v = yedek;
    }
    onbellek[anahtar] = { t: simdi, v: v };
    return v;
  }

  window.ADJY_ARAC = {
    id: "nfc-qr",

    // Geniş ekranda model ortada, ayarlar iki yanda (bkz. kopru.css)
    yerlesim: { kap: ".workspace-grid", panel: ".panel-left", sahne: ".stage-center" },

    // Aracın kendi hazır tasarım düğmeleri (küçük resimler bu sırayla: _gorsel/hazir/nfc-qr-<sıra>.webp)
    hazirSecici: ".preset-grid .preset-btn",

    // Ayarlar numaralı adımlara ayrılır. yer: adımın modelin neresinde duracağı
    // (sol | sag | alt). sec: o adıma taşınan öğeler. ad: rehber çubuğundaki kısa ad.
    // odak: modelin kutusunda (x, y, z kesirleri) adımın iğnesi; yüzdeki öğeden hesaplanır.
    adimlar: [
      { ad: "Tasarım", baslik: "Hazır bir tasarımla başlayın", ipucu: "Size yakın olanı seçin; her şeyi sonra değiştirebilirsiniz.", yer: "sol", sec: ["#tab-uretim .preset-grid"] },
      {
        ad: "Bağlantı", baslik: "Bağlantı ve başlık", ipucu: "Telefon dokununca ya da QR okutunca açılacak adres.", yer: "sol",
        sec: ["#tab-uretim .param-group"], yazilar: ["inp-qr-url"],
        get odak() { return yuzOdak(["qr"], null) || yuzOdak(["orta"], [0.5, 0.56, 0.5]); },
      },
      { ad: "Şekil", baslik: "Gövde şekli", ipucu: "Plakanın ya da anahtarlığın biçimini seçin.", yer: "sag", sec: [".panel-section:has(#shape-selector-grid)"], get odak() { return yuzOdak(["kenar"], [0.98, 0.72, 0.69]); } },
      {
        ad: "Düzen", baslik: "QR, logo ve yazı", ipucu: "Düzeni seçin, logonuzu yükleyin; aşağıda sürükleyip yerleştirin.", yer: "sag",
        sec: ["#sec-duzen"],
        get odak() { return yuzOdak(["logo"], null) || yuzOdak(["qrkose"], [0.4, 0.62, 0.6]); },
      },
      {
        ad: "Yazı", baslik: "Alt yazı ve simge", ipucu: "İkinci satırı, yazı tipini ve simgeyi seçin.", yer: "sag",
        sec: [".panel-section:has(#sel-layout)"], yazilar: ["inp-ust-baslik", "inp-alt-metin"],
        get odak() { return yuzOdak(["baslik", "alt"], [[0.5, 0.8, 0.79], [0.5, 0.33, 0.22]]); },
      },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "İki renk: taban ve kabartma.", yer: "alt", sec: [".panel-section:has(#color-pair-swatches)"], odak: [0.21, 0.45, 0.1] },
      { ad: "İnce ayar", baslik: "İnce ayar", ipucu: "QR'ın, logonun ve yazının boyunu, yerini kaydırın.", yer: "alt", sec: [".panel-section:has(#rng-qr-scale)"] },
    ],

    // Düğmelerdeki değişken adları — iki kipte de okunur adla gösterilir
    ceviri: {
      "Urun_Tipi": "Ürün tipi",
      "Angled_Stand / Keychain": "Stand ya da anahtarlık",
      "Angled_Stand (68° Stand)": "Masa standı",
      "Keychain (Anahtarlık)": "Anahtarlık",
      "Stand_Tipi": "Stand tabanı",
      "Taban_Blok / Iki_Ayak": "Blok ya da ayak",
      "En_Boy_Orani": "En-boy oranı",
      "[ 01 / HAZIR ÖZEL TASARIM ŞABLONLARI ]": "Hazır tasarımlar",
      "[ 02 / TEMEL PARAMETRİK GİRDİLER ]": "Bağlantı ve yazı",
      "[ DIŞ GÖVDE SİLÜETİ / ŞEKİL SEÇİMİ ]": "Gövde şekli",
      "[ M600 ÇİFT RENK & MALZEME ]": "Renk",
      "[ YERLEŞİM DÜZENİ & METİN İÇERİĞİ ]": "Alt yazı ve simge",
      "[ DÜZEN & LOGO ]": "Düzen ve logo",
      "[ HASSAS KONUM & ÖLÇEK AYARI ]": "İnce ayar",
    },

    tema: { oznitelik: "data-theme", acik: "light", koyu: "dark", ilk: "dark", dugme: "#btn-theme-toggle" },

    // Mühendislik değerleri (kalınlık, kabartma, katman, NFC yuvası, adet, tabla) sabit
    gizle: [
      ".topbar",
      // Serbest renk seçici: yalnız stoktaki renk çiftleri sunulur
      ".custom-color-pickers",
      // Ok düğmeli QR/yazı konum kutusu: yerini 2B yerleşim düzenleyicisi aldı
      ".vp-quick-nudge",
      ".param-group:has(#num-taban-kalinlik)",
      ".param-group:has(#num-qr-kabartma)",
      ".param-group:has(#num-katman-yukseklik)",
      ".param-group:has(#num-nfc-cap)",
      ".param-group:has(#sel-nfc-tip)",
      ".param-group:has(#num-siparis-adedi)",
      ".param-group:has(#num-tabla-boyutu)",
      ".cad-toolbar .toolbar-group:first-child",
      '[data-display="xray"]',
      '[data-display="blueprint"]',
      '[data-display="wireframe"]',
      "#vp-plate",
      "#btn-pose-flat",
      "#vp-part-vol",
      "#btn-jump-nfc",
      "#btn-jump-m600",
      ".panel-right",
      "#antet-modal",
      '#sel-material option[value="ALU"]',
      '#sel-material option[value="SS304"]',
      // Sadeleştirme: kamera, kesit ve gösterim araçları müşteriye kapalı
      ".studio-tabs",
      ".cad-toolbar",
      ".clipping-bar",
      "#btn-pose-assembled",
      "#btn-pose-exploded",
      ".param-group:has(#inp-ust-baslik-2)",
      ".param-unit",
      ".vp-index",
    ],

    // Sade görünümde kapalı duran ayrıntı ayarları. Müşteri "Tüm ayarlar"
    // derse açılır; atölye kipinde hep açıktır ve sipariş metnine her
    // durumda girer.
    gelismis: [
      ".param-group:has(#seg-aspect)",
      ".param-group:has(#rng-kose-radyus)",
      ".param-group:has(#sel-border-style)",
      ".param-group:has(#sel-lug-pos)",
      ".param-group:has(#sel-material)",
      ".custom-color-pickers",
      ".param-group:has(#sel-layout)",
      ".two-col-row:has(#sel-font)",
      ".param-group:has(#rng-logo-esik)",
      ".panel-section:has(#rng-qr-scale)",
      ".vp-quick-nudge",
    ],

    gruplar: [
      { kap: ".preset-grid", oz: "data-preset", yazma: true },
      { kap: "#seg-urun-tipi", oz: "data-val", etiket: "Ürün tipi" },
      { kap: "#seg-stand-tipi", oz: "data-stand", etiket: "Stand tabanı" },
      { kap: "#shape-selector-grid", oz: "data-shape", etiket: "Gövde şekli" },
      { kap: "#seg-duzen", oz: "data-duzen", etiket: "Düzen" },
      { kap: "#seg-aspect", oz: "data-aspect", etiket: "Oran" },
    ],

    etiketler: {
      "qr-url": "QR bağlantısı",
      "ust-baslik": "Üst başlık",
      "ust-baslik-2": "Üst başlık",
      "alt-metin": "Alt metin",
      "taban-en-boy": "Plaka ölçüsü",
      "kose-radyus": "Köşe yuvarlaklığı",
      "qr-scale": "QR boyutu",
      "qr-off-x": "QR yatay konum",
      "qr-off-y": "QR dikey konum",
      "txt-scale": "Yazı boyutu",
      "txt-off-x": "Yazı yatay konum",
      "txt-off-y": "Yazı dikey konum",
      "logo-scale": "Logo boyutu",
      "logo-off-x": "Logo yatay konum",
      "logo-off-y": "Logo dikey konum",
      "logo-esik": "Logo eşiği",
      "logo-ters": "Logo ters",
      "inp-logo": "Logo",
      "border-style": "Çerçeve",
      "lug-pos": "Askı halkası",
      layout: "Yerleşim",
      font: "Yazı tipi",
      align: "Hizalama",
      icon: "Simge",
      "icon-pos": "Simge konumu",
      material: "Malzeme",
      "custom-base": "Gövde rengi",
      "custom-emboss": "Kabartma rengi",
    },
    birimler: {
      "taban-en-boy": "mm",
      "kose-radyus": "mm",
      "qr-scale": "%",
      "qr-off-x": "mm",
      "qr-off-y": "mm",
      "txt-scale": "%",
      "txt-off-x": "mm",
      "txt-off-y": "mm",
      "logo-scale": "%",
      "logo-off-x": "mm",
      "logo-off-y": "mm",
      "logo-esik": "%",
    },

    ozetHaric: ["clip-axis", "clip-offset"],

    olcum: {
      kutleG: { sec: "#vp-part-vol", desen: "Kütle:\\s*([\\d.]+)" },
      // Araç birim süreyi yazmıyor; kendi hesabındaki debiyle türetilir
      // (hacim × 0,84 doluluk ÷ 9,5 mm³/sn).
      sureSaat: {
        oku: function () {
          var el = document.getElementById("vp-part-vol");
          var m = el && /Hacim:\s*([\d.]+)/.exec(el.textContent);
          if (!m) return null;
          return (parseFloat(m[1]) * 0.84 * 1000) / 9.5 / 3600;
        },
      },
    },

    // 2B yerleşim: QR, logo ve yazıları plakanın yüzünde sürükleyerek yerleştirme.
    // Düzende olmayan öğenin kutusu boş döner, düzenleyicide görünmez.
    yerlesim2b: {
      adim: "Düzen",
      baslik: "Yerleşim: sürükleyip yerleştirin",
      yuz: function () {
        var y = window.__ADJY_NFC && window.__ADJY_NFC.yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: (function () {
        function k() { return window.__ADJY_NFC ? window.__ADJY_NFC.yerlesim().kutular : null; }
        function kutudan(b) {
          return b ? { cx: (b.xMin + b.xMax) / 2, cy: (b.yMin + b.yMax) / 2, w: b.xMax - b.xMin, h: b.yMax - b.yMin } : null;
        }
        function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
        return [
          {
            id: "qr", ad: "QR kod", x: "num-qr-off-x", y: "num-qr-off-y", s: "num-qr-scale",
            kutu: function () { var b = k(); return b && !b.qrYok ? kutudan({ xMin: b.xQrMin, xMax: b.xQrMax, yMin: b.yQrMin, yMax: b.yQrMax }) : null; },
            metin: "QR",
          },
          {
            id: "logo", ad: "Logo", x: "num-logo-off-x", y: "num-logo-off-y", s: "num-logo-scale",
            kutu: function () { var b = k(); return b && kutudan(b.logoBox); },
            metin: "LOGO",
          },
          {
            id: "baslik", ad: "Başlık", x: "num-txt-off-x", y: "num-txt-off-y", s: "num-txt-scale", yazi: "inp-ust-baslik",
            kutu: function () { var b = k(); return b && kutudan(b.hdrBox); },
            metin: function () { return deger("inp-ust-baslik"); },
          },
          {
            id: "alt", ad: "Alt yazı (başlıkla birlikte kayar)", x: "num-txt-off-x", y: "num-txt-off-y", s: "num-txt-scale", yazi: "inp-alt-metin",
            kutu: function () { var b = k(); return b && kutudan(b.ftrBox); },
            metin: function () { return deger("inp-alt-metin"); },
          },
        ];
      })(),
    },

    hazirMi: function () {
      var el = document.getElementById("vp-part-vol");
      return !!el && /Kütle:\s*\d/.test(el.textContent);
    },

    // Tabla dizilimi atölyenin işi; müşteri yalnızca tek parçayı görür
    hazir: function (o) {
      if (o.uretim) return;
      var tek = document.querySelector('[data-layout="part"]');
      if (tek) tek.click();
    },
  };
})();
