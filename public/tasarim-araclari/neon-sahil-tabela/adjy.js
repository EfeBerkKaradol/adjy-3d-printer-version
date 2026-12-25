/* Neon sahil isimlik — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_NS; }

  window.ADJY_ARAC = {
    id: "neon-sahil-tabela",
    renkDar: true,
    ad: "Neon Sahil İsimlik",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir tabela seçin", ipucu: "Seçin, sonra adı değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Yazı", baslik: "Adınızı yazın", ipucu: "Yazın, sonra yerini sürükleyin.", yer: "sol", sec: ["#grup-yazi .param-row"], odak: [[0.5, 0.71, 0.36], [0.5, 0.43, 0.36]], yazilar: ["ns-isim", "ns-alt"] },
      { ad: "Logo", baslik: "Logonuzu ekleyin", ipucu: "İsteğe bağlı. Koyu yerler kabarır.", yer: "sol", sec: ["#grup-logo .param-row"], odak: [0.5, 0.9, 0.36] },
      { ad: "Sahne", baslik: "Güneş ve palmiyeler", ipucu: "Güneş yazının arkasında doğar.", yer: "sag", sec: ["#grup-sahne .param-row"], odak: [[0.5, 0.6, 0.3], [0.88, 0.75, 0.33]] },
      { ad: "Ölçü", baslik: "Ölçü ve duruş", ipucu: "Masada ayakla durur ya da asılır.", yer: "sag", sec: ["#grup-olcu .param-row"], odak: [0.99, 0.65, 0.15] },
      { ad: "Renk", baslik: "Renkleri seçin", ipucu: "Her renk ayrı filamentle basılır.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.1, 0.92, 0.3] },
    ],

    // Kendi hazır düğmeleri: küçük resimler bu sırayla eşleşir
    hazirSecici: "[data-hazir]",

    // Baskı ayarları atölyede; yerleşim alanlarını 2B düzenleyici yazar
    gizle: [".yb-atolye", "#ns-yer-satir"],

    // Logo isteğe bağlı (catalog'da dosyaGerekli yok: logosuz sepete eklenir).
    // Sayfaya bırakılan görsel de bu girişe düşer. Dosyanın üstüne örnek
    // yükleyen bir alan yok: kayıttaki bütün alanlar (logo yeri, eşik) yazılır.
    dosyaGirisi: "ns-logo",
    dosyaVarkenAtla: [],
    // Logo yokken logo rengi/eşiği devre dışı: siparişin özetine girmez
    devreDisiAtla: true,

    // 2B yerleşim: yazıyı, alt satırı ve güneşi tabelanın yüzünde sürükleme
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Yerleşim: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur, guvenli: y.guvenli } : null;
      },
      ogeler: (function () {
        function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }
        // yazi: kutuya metin de eklenir; düzenleyici kutu değişmeden yazı
        // değişse de (aynı genişlikte yeni ad) yeniden çizsin
        function kutu(ad, yazi) {
          return function () {
            var y = d() && d().yerlesim && d().yerlesim();
            var k = y && y.ogeler[ad] ? y.ogeler[ad].kutu : null;
            return k && yazi ? { cx: k.cx, cy: k.cy, w: k.w, h: k.h, m: deger(yazi) } : k;
          };
        }
        // Güneş yazının arkasında: "Güneş" etiketi ortasındaki yazı kutusunun
        // altından okunup eski yazı sanılmasın; ortası boşsa yazılır
        function gunesEtiketi() {
          var y = d() && d().yerlesim && d().yerlesim();
          var g = y && y.ogeler.gunes && y.ogeler.gunes.kutu;
          if (!g) return "";
          var ortu = ["isim", "alt", "logo"].some(function (ad) {
            var k = y.ogeler[ad] && y.ogeler[ad].kutu;
            return k && Math.abs(g.cx - k.cx) <= k.w / 2 + 6 && Math.abs(g.cy - k.cy) <= k.h / 2 + 4;
          });
          return ortu ? "" : "Güneş";
        }
        return [
          { id: "gunes", ad: "Güneş", x: "ns-gunes-x", y: "ns-gunes-y", s: "ns-gunes-s", kutu: kutu("gunes"), metin: gunesEtiketi },
          { id: "isim", ad: "Yazı", x: "ns-isim-x", y: "ns-isim-y", s: "ns-isim-s", yazi: "ns-isim", kutu: kutu("isim", "ns-isim"), metin: function () { return deger("ns-isim"); } },
          { id: "alt", ad: "Alt satır", x: "ns-alt-x", y: "ns-alt-y", s: "ns-alt-s", yazi: "ns-alt", kutu: kutu("alt", "ns-alt"), metin: function () { return deger("ns-alt"); } },
          { id: "logo", ad: "Logo", x: "ns-logo-x", y: "ns-logo-y", s: "ns-logo-s", kutu: kutu("logo"), metin: "Logo" },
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
      "ns-logo": "Logo",
      "ns-logo-x": "Logo yatay konum (mm)",
      "ns-logo-y": "Logo dikey konum (mm)",
      "ns-logo-s": "Logo boyutu (%)",
      "ns-logo-ters": "Logoda açık yerler kabarsın",
      "ns-logo-esik": "Logo ayrıntısı",
      "ns-renk-logo": "Logo rengi",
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
