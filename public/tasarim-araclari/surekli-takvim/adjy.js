/* Sürekli masa takvimi — mağaza köprüsü ayarı (bkz. ../_adjy/kopru.js) */
(function () {
  function d() { return window.__ADJY_TK; }
  function deger(id) { var e = document.getElementById(id); return e ? e.value : ""; }

  window.ADJY_ARAC = {
    id: "surekli-takvim",
    ad: "Sürekli Masa Takvimi",
    yerlesim: { kap: ".yb-izgara", panel: ".yb-panel", sahne: ".yb-sahne" },

    adimlar: [
      { ad: "Hazır", baslik: "Hazır bir takvim seçin", ipucu: "Beğendiğinizi seçin, sonra değiştirin.", yer: "sol", sec: ["#grup-hazir .yb-hazirlar"] },
      { ad: "Biçim", baslik: "Biçim ve boy", ipucu: "Eğik ayaklı ya da dik disk.", yer: "sol", sec: ["#grup-bicim .param-row"], odak: [0.64, 0.05, 0.03] },
      { ad: "Halkalar", baslik: "Halkalar", ipucu: "Gün, ay ve haftanın günü döner.", yer: "sol", sec: ["#grup-halka .param-row"], odak: [0.5, 0.2, 0.93] },
      { ad: "Yazı", baslik: "Ortadaki yazı", ipucu: "Firma adı, isim ya da yıl.", yer: "sag", sec: ["#grup-yazi .param-row"], odak: [[0.5, 0.2, 0.55], [0.5, 0.2, 0.12]], yazilar: ["tk-satir1", "tk-satir2", "tk-alt"] },
      { ad: "Rakamlar", baslik: "Rakamlar", ipucu: "Kabarık ya da yüzle bir.", yer: "sag", sec: ["#grup-ayrinti .param-row"], odak: [0.08, 0.2, 0.55] },
      { ad: "Renk", baslik: "Renkler", ipucu: "Takvim ve rakam ayrı renk.", yer: "alt", sec: ["#grup-renk .param-row"], odak: [0.85, 0.2, 0.25] },
    ],

    // Aracın kendi hazır takvimleri: köprü küçük resimleri bu sırayla bağlar
    hazirSecici: ".yb-hazirlar [data-hazir]",

    // Tırtık ve tık halkanın çalışması için; müşteri kapatmasın
    gizle: [".yb-atolye", ".param-row:has(#tk-tirtik)", ".param-row:has(#tk-tik)", "#tk-ort-yer-satir"],
    // Dil çoğu kişi için Türkçe kalır
    gelismis: [".param-row:has(#tk-dil)"],
    // 2B yerleşim: ortadaki yazıyı (ya da logoyu) madalyonda sürükleyip büyütme
    yerlesim2b: {
      adim: "Yazı",
      baslik: "Yerleşim: sürükleyin, köşeden büyütün",
      yuz: function () {
        var y = d() && d().yerlesim && d().yerlesim();
        return y ? { w: y.w, h: y.h, kontur: y.kontur } : null;
      },
      ogeler: [
        Object.defineProperty({
          id: "orta", ad: "Ortadaki yazı", x: "tk-ort-x", y: "tk-ort-y", s: "tk-ort-s",
          kutu: function () {
            var y = d() && d().yerlesim && d().yerlesim();
            return y && y.ogeler.orta ? y.ogeler.orta.kutu : null;
          },
          metin: function () {
            var m = deger("tk-madalyon");
            return m === "yil" ? deger("tk-yil") : m === "logo" ? "Logo" : deger("tk-satir1") || deger("tk-satir2");
          },
        }, "yazi", {
          // Yerinde düzenlenen alan: seçili orta yazı türüne göre
          get: function () { var m = deger("tk-madalyon"); return m === "yil" ? "tk-yil" : m === "logo" ? "tk-satir2" : "tk-satir1"; },
          enumerable: true,
        }),
      ],
    },
    kutularHep: true,
    etiketler: {
      "tk-satir1": "Ortadaki yazı, 1. satır",
      "tk-satir2": "Ortadaki yazı, 2. satır",
      "tk-yil": "Yıl",
      "tk-alt": "Alt kenar yazısı",
      "tk-tarih": "Önizlemede gösterilen tarih",
      "tk-ort-x": "Ortadaki yazı yatay konum (mm)",
      "tk-ort-y": "Ortadaki yazı dikey konum (mm)",
      "tk-ort-s": "Ortadaki yazı boyutu (%)",
    },

    ozetEk: function () {
      var h = d();
      return h && h.olcu ? [{ ad: "Takvim ölçüsü", deger: h.olcu }] : [];
    },

    olcum: {
      kutleG: { oku: function () { return d() ? d().olcum.kutleG : null; } },
      sureSaat: { oku: function () { return d() ? d().olcum.sureSaat : null; } },
    },

    hazirMi: function () {
      return !!(d() && d().hazir);
    },

    // Ölçü çizgileri ve renkli baskı paketi: sahnedeki "model" grubu
    // (takvim standa takılı hâliyle; baskı yönündeki parçalar STL çıktılarında)
    olcuCizgisi: {
      kok: function (sahne) { return sahne.getObjectByName("model") || null; },
    },
  };
})();
