/* วิริยะ ID Plan 4.2 — คลื่นน้ำเมื่อกดปุ่ม: กระจายจากจุดที่กด และถูกตัดพอดีขอบปุ่ม ไม่ล้นออกนอกปุ่ม
   วางเป็นแผ่นใสทับพอดีปุ่ม จึงเล่นต่อจนจบแม้หน้าจะเปลี่ยน · ปิดเองเมื่อผู้ใช้ตั้งค่า "ลดการเคลื่อนไหว" */
(function () {
  'use strict';
  var HIT = 'a[href],button,summary,label.btn,label.drop,[role=button],[role=tab]';
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var css = document.createElement('style');
  css.textContent =
    '.rip{position:fixed;z-index:9999;pointer-events:none;overflow:hidden;contain:strict}' +
    '.rip i{position:absolute;left:calc(var(--x) - var(--s)/2);top:calc(var(--y) - var(--s)/2);width:var(--s);height:var(--s);border-radius:50%;opacity:0;box-sizing:border-box;' +
    'border:2px solid var(--rc);background:radial-gradient(circle,transparent 55%,color-mix(in srgb,var(--rc) 26%,transparent));animation:rip .9s cubic-bezier(.2,.65,.35,1) forwards}' +
    '.rip i:nth-child(2){animation-delay:.12s}.rip i:nth-child(3){animation-delay:.25s;border-width:1px}' +
    '@keyframes rip{0%{opacity:.75;transform:scale(.03)}60%{opacity:.4}100%{opacity:0;transform:scale(1)}}' +
    '@media print{.rip{display:none}}';
  document.head.appendChild(css);
  function clear() { document.querySelectorAll('.rip').forEach(function (r) { r.remove(); }); }
  function wave(x, y, el) {
    if (calm.matches) return;
    var b = el.getBoundingClientRect(), c = getComputedStyle(el), l = b.left, t = b.top, rt = b.right, bt = b.bottom, box = el.closest('.nav,.sheet,.gtabs3');
    if (!b.width || !b.height) return;
    if (box) { var q = box.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); rt = Math.min(rt, q.right); bt = Math.min(bt, q.bottom); }
    var r = document.createElement('div'), far = Math.max(Math.hypot(x - l, y - t), Math.hypot(rt - x, y - t), Math.hypot(x - l, bt - y), Math.hypot(rt - x, bt - y));
    r.className = 'rip'; r.setAttribute('aria-hidden', 'true');
    r.style.cssText = 'left:' + l + 'px;top:' + t + 'px;width:' + (rt - l) + 'px;height:' + (bt - t) + 'px;border-radius:' + c.borderRadius;
    r.style.setProperty('--x', x - l + 'px'); r.style.setProperty('--y', y - t + 'px'); r.style.setProperty('--s', far * 2.1 + 'px'); r.style.setProperty('--rc', c.color);
    r.innerHTML = '<i></i><i></i><i></i>';
    document.body.appendChild(r);
    setTimeout(function () { r.remove(); }, 1250);
  }
  addEventListener('scroll', clear, { passive: true, capture: true });
  document.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    var el = e.target.closest && e.target.closest(HIT);
    if (el && !el.disabled) wave(e.clientX, e.clientY, el);
  }, { passive: true });
  /* กดด้วยแป้นพิมพ์: ให้คลื่นออกจากกลางปุ่ม */
  document.addEventListener('keydown', function (e) {
    if ((e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
    var el = document.activeElement;
    if (!el || !el.matches || !el.matches(HIT)) return;
    var b = el.getBoundingClientRect(); wave(b.left + b.width / 2, b.top + b.height / 2, el);
  });
})();
