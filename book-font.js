/* ใช้ฟอนต์ TH Sarabun New/PSK ที่ติดตั้งในเครื่อง ถ้าไม่มี ให้ใช้ Sarabun (Google Fonts) ย่อขนาดให้เท่า TH Sarabun */
(function () {
  function has(name) {
    var c = document.createElement('canvas').getContext('2d'), t = 'กขคงจฉ abcdef 0123';
    c.font = '40px monospace'; var a = c.measureText(t).width;
    c.font = '40px "' + name + '", monospace'; return c.measureText(t).width !== a;
  }
  if (['TH Sarabun New', 'TH SarabunPSK', 'THSarabunNew'].some(has)) return;
  if (!window.FontFace || !window.fetch) return;
  window.BOOK_FONT = fetch('https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,400;0,700;1,400&display=swap')
    .then(function (r) { return r.text(); })
    .then(function (css) {
      var ps = [], re = /@font-face\s*{([^}]*)}/g, m;
      while ((m = re.exec(css))) {
        var b = m[1], url = (b.match(/url\(([^)]+)\)/) || [])[1];
        if (!url) continue;
        var f = new FontFace('BookFont', 'url(' + url + ')', {
          weight: (b.match(/font-weight:\s*(\d+)/) || [, '400'])[1],
          style: (b.match(/font-style:\s*(\w+)/) || [, 'normal'])[1],
          unicodeRange: ((b.match(/unicode-range:\s*([^;]+)/) || [])[1] || 'U+0-10FFFF').trim(),
          sizeAdjust: '76%'
        });
        document.fonts.add(f); ps.push(f.load());
      }
      return Promise.all(ps);
    }).catch(function () {});
})();
