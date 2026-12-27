/* รูปเล่ม 4.9: จัดหน้า A4 ใส่เลขหน้า เลขตาราง เลขภาพ และสารบัญให้เอง · แก้ข้อความก่อนพิมพ์ (แยกตามปี) · ส่งออก Word */
(function () {
  'use strict';
  const BK = window.BOOK, KEY = 'viriya-book-5-' + BK.y, $ = s => document.querySelector(s), src = $('#src'), out = $('#out');
  const pages = [...src.children], id = p => p.dataset.s;
  /* ต้นฉบับ = ไม่รวมส่วนที่ดึงจากข้อมูลจริง */
  const pure = p => { const c = p.cloneNode(true); c.querySelectorAll('[data-live]').forEach(e => { e.innerHTML = ''; e.removeAttribute('contenteditable'); }); c.querySelectorAll('.fill').forEach(e => { if (!e.textContent.trim()) e.innerHTML = ''; }); return c.innerHTML; };
  const sig = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  const orig = {}; pages.forEach(p => { orig[id(p)] = pure(p); });
  let saved = {}, cur = null, on = false, tm, dirty = new Set();
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { }
  /* ต้นฉบับหน้านั้นเปลี่ยนรุ่น: ย้ายฉบับแก้ไปเก็บใน viriya-book-old ไม่ทับและไม่ทิ้ง */
  { const old = Object.keys(saved).filter(k => orig[k] == null || saved[k].sig !== sig(orig[k])); if (old.length) { try { localStorage.setItem('viriya-book-old', JSON.stringify((JSON.parse(localStorage.getItem('viriya-book-old') || '[]')).concat(old.map(k => Object.assign({ k: BK.y + ':' + k }, saved[k]))))); old.forEach(k => delete saved[k]); localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { old.forEach(k => delete saved[k]); } } }
  pages.forEach(p => { const s = saved[id(p)]; if (s) p.innerHTML = s.html; });
  BK.fillLive();

  const hint = t => { $('#tbHint').textContent = t; };
  const msg = t => { document.querySelectorAll('.bk-msg').forEach(x => x.remove()); const d = document.createElement('div'); d.className = 'bk-msg'; d.setAttribute('role', 'status'); d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };
  const count = () => Object.keys(saved).length;

  /* ---------- เตรียมเล่ม: ตัดส่วนที่ไม่ใช้ของปีนี้ ใส่เลขตารางและภาพ ---------- */
  function prepare() {
    const T = [], F = [];
    const secs = pages.map(p => p.cloneNode(true)).filter(p => p.dataset.when !== (BK.ended ? 'before' : 'end'));
    secs.forEach(p => {
      p.removeAttribute('contenteditable');
      p.querySelectorAll(`.offy,[data-when="${BK.ended ? 'before' : 'end'}"]`).forEach(e => e.remove());
      p.querySelectorAll('.fill').forEach(e => { if (!e.textContent.trim()) e.remove(); else { e.classList.remove('fill'); e.removeAttribute('data-h'); } });
      p.querySelectorAll('[contenteditable]').forEach(e => e.removeAttribute('contenteditable'));
      p.querySelectorAll('[data-live],[data-when],[data-goal]').forEach(e => e.replaceWith(...e.childNodes));
      const ch = p.dataset.ch; let t = 0, f = 0;
      if (ch) p.querySelectorAll('.tc,.fc').forEach(e => { const tb = e.classList.contains('tc'), no = `${tb ? 'ตารางที่' : 'ภาพที่'} ${ch}.${tb ? ++t : ++f}`, text = e.textContent.trim(); e.dataset.no = no; e.innerHTML = `<b>${no}</b> ${e.innerHTML}`; (tb ? T : F).push({ el: e, no, text }); });
    });
    return { secs, T, F };
  }

  /* ---------- ตัวจัดหน้า ---------- */
  const isHead = e => e && e.nodeType === 1 && (/^H[2-4]$/.test(e.tagName) || /\b(tc|cap|ch-no|ch-title)\b/.test(e.className));
  function paginate(sec, host) {
    const kind = sec.dataset.k, made = [];
    let sh, box;
    const fresh = () => { sh = document.createElement('div'); sh.className = 'sheet ' + (sec.className || ''); box = document.createElement('div'); box.className = 'in'; sh.appendChild(box); host.appendChild(sh); made.push(sh); };
    const over = () => box.scrollHeight > box.clientHeight + 1;
    const next = () => { const mv = []; while (box.lastChild && isHead(box.lastChild) && box.childNodes.length > 1) { mv.unshift(box.lastChild); box.lastChild.remove(); } fresh(); mv.forEach(e => box.appendChild(e)); };
    const onlyHeads = () => [...box.children].every(isHead);
    if (kind === 'cover' || kind === 'back') { sh = document.createElement('div'); sh.className = 'sheet cover'; sh.append(...sec.childNodes); host.appendChild(sh); return [sh]; }
    fresh();
    if (kind === 'title' || kind === 'divider' || kind === 'memo') { if (kind === 'divider') sh.classList.add('divider'); box.append(...sec.childNodes); return made; }

    function rowsOf(tb) { /* กลุ่มแถวที่ผูกกันด้วย rowspan แยกจากกันไม่ได้ */
      const g = []; let until = 0; [...tb.rows].forEach((r, i) => { if (i >= until) g.push([]); g[g.length - 1].push(r); [...r.cells].forEach(c => { until = Math.max(until, i + (c.rowSpan || 1)); }); }); return g;
    }
    const allTH = r => [...r.cells].every(c => c.tagName === 'TH'), sub = g => g.length === 1 && (g[0].classList.contains('grp') || allTH(g[0])), newHead = r => r.cells.length > 1 && allTH(r);
    function table(tb) {
      const gs = rowsOf(tb); if (gs.length < 3) { next(); box.appendChild(tb); return; }
      const cap = box.lastElementChild && box.lastElementChild.classList.contains('tc') ? box.lastElementChild : null, shell = tb.cloneNode(false); shell.removeAttribute('id');
      const start = () => { const t = shell.cloneNode(false), b = document.createElement('tbody'); head.forEach(r => b.appendChild(r.cloneNode(true))); t.appendChild(b); box.appendChild(t); return t; };
      let head = gs.shift(), t = start(), n = 0, moved = false;
      while (gs.length) {
        const g = gs[0]; g.forEach(r => t.tBodies[0].appendChild(r));
        if (!over()) { gs.shift(); n++; if (g.length === 1 && newHead(g[0])) head = g; continue; }
        g.forEach(r => r.remove());
        if (!n) { if (moved || onlyHeads()) { g.forEach(r => t.tBodies[0].appendChild(r)); gs.shift(); n++; moved = true; continue; } t.remove(); next(); t = start(); moved = true; continue; }
        const last = t.rows[t.rows.length - 1]; if (n > 1 && sub([last])) { last.remove(); if (newHead(last)) head = [last]; else gs.unshift([last]); }
        else if (newHead(g[0]) && g.length === 1) { head = g; gs.shift(); }
        next(); if (cap) { const c = document.createElement('div'); c.className = 'tc ct'; c.innerHTML = `<b>${cap.dataset.no || ''}</b> (ต่อ)`; if (cap.dataset.no) box.appendChild(c); }
        t = start(); n = 0; moved = true;
      }
    }
    function para(p) { /* ตัดย่อหน้าที่ขอบบรรทัด อย่างน้อยข้างละ 2 บรรทัด */
      const lim = box.getBoundingClientRect().bottom, w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), r = document.createRange(), nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
      const lh = parseFloat(getComputedStyle(p).lineHeight), top = p.getBoundingClientRect(), fit = Math.floor((lim - top.top) / lh), all = Math.round(top.height / lh);
      if (fit < 2 || all < 4) return false; const yb = top.top + Math.min(fit, all - 2) * lh; if (Math.min(fit, all - 2) < 2) return false;
      let hit = null;
      for (const nd of nodes) { r.selectNodeContents(nd); if (r.getBoundingClientRect().bottom <= yb + 2) continue; let a = 0, b = nd.length; while (a < b) { const m = (a + b) >> 1; r.setStart(nd, m); r.setEnd(nd, m + 1); const q = r.getBoundingClientRect(); if (q.top + q.height / 2 > yb) b = m; else a = m + 1; } hit = [nd, a]; break; }
      if (!hit) return false;
      const rest = p.cloneNode(false); rest.classList.add('cont'); r.setStart(hit[0], hit[1]); r.setEndAfter(p.lastChild); rest.appendChild(r.extractContents()); p.classList.add('split'); next(); flow(rest); return true;
    }
    function kids(el) { /* รายการและกล่อง: ย้ายทีละชิ้น */
      const ch = [...el.childNodes].filter(n => n.nodeType === 1 || n.textContent.trim()); let shell = el.cloneNode(false), n = (el.start || 1); box.appendChild(shell); let put = 0, moved = onlyHeads();
      for (const c of ch) {
        shell.appendChild(c); if (!over()) { put++; if (el.tagName === 'OL') n++; continue; }
        c.remove();
        if (!put) { if (moved) { shell.appendChild(c); put++; if (el.tagName === 'OL') n++; continue; } shell.remove(); }
        next(); moved = true; shell = el.cloneNode(false); if (el.tagName === 'OL') shell.start = n; box.appendChild(shell); shell.appendChild(c); put = 1; if (el.tagName === 'OL') n++;
      }
    }
    function flow(el) {
      if (el.nodeType !== 1) { if (!el.textContent.trim()) return; const p = document.createElement('p'); p.textContent = el.textContent; el = p; }
      if (el.style.breakBefore === 'page' && box.childNodes.length) fresh();
      box.appendChild(el); if (!over()) return;
      if (el.tagName === 'TABLE') { el.remove(); table(el); return; }
      if (/^(P|LI)$/.test(el.tagName) && para(el)) return;
      const tall = el.getBoundingClientRect().height > box.clientHeight;
      if (el.classList.contains('keep') && !tall) { el.remove(); next(); box.appendChild(el); if (over() && !onlyHeads()) return; return; }
      if (el.classList.contains('keep')) { el.remove(); [...el.childNodes].forEach(flow); return; }
      if (/^(UL|OL)$/.test(el.tagName) || el.classList.contains('box')) { el.remove(); kids(el); return; }
      if (box.childNodes.length === 1) return;
      el.remove(); next(); box.appendChild(el);
      if (over() && el.tagName === 'P') para(el);
    }
    [...sec.childNodes].forEach(flow);
    if (made.length > 1 && !box.textContent.trim() && !box.querySelector('img')) { sh.remove(); made.pop(); }
    return made;
  }

  /* ---------- สร้างเล่ม ---------- */
  const LET = 'กขคงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ';
  let last = null;
  function build() {
    document.body.classList.add('busy'); out.style.zoom = 1; out.innerHTML = '';
    if (BK.emptyYear) { /* ปีที่ยังไม่มีแผน: แสดงปกรอไว้ */
      ['cover', 'x', 'back'].forEach(k => { const d = document.createElement('div'); d.className = 'sheet ' + (k === 'x' ? '' : 'cover'); d.innerHTML = k === 'x' ? `<div class="in"><p class="msgp"><b>ปีการศึกษา ${BK.y} ยังไม่มีแผน</b><br>เล่มนี้จะเริ่มมีเนื้อหาเมื่อสร้างแผนใหม่ในแอป<br>เมนู “จัดการแผน”</p></div>` : pages.find(p => id(p) === k).innerHTML; out.appendChild(d); });
      $('#bkEdit').hidden = $('#bkWord').hidden = true; document.body.classList.remove('busy'); zoom(); hint('ปกพร้อมแล้ว รอแผนของปีนี้'); return;
    }
    const { secs, T, F } = prepare(), sheets = new Map(), toc = [];
    /* เนื้อหาก่อน เพื่อให้รู้เลขหน้า แล้วจึงทำสารบัญ */
    let no = 0; const pageOf = new Map();
    secs.filter(s => s.dataset.k === 'body' || s.dataset.k === 'divider').forEach(s => {
      const tt = s.dataset.toc, made = paginate(s, out); sheets.set(s, made);
      made.forEach((m, i) => { m.dataset.n = ++no; pageOf.set(m, no); if (i || !tt) { const e = document.createElement('span'); e.className = 'pn'; e.textContent = no; m.appendChild(e); } });
      if (tt) toc.push({ t: tt, n: made[0].dataset.n, l: 1 });
      if (/^ch/.test(s.dataset.s)) made.forEach(m => m.querySelectorAll('h3').forEach(h => toc.push({ t: h.textContent.trim(), n: m.dataset.n, l: 2 })));
    });
    const at = e => { const s = e.closest('.sheet'); return s ? s.dataset.n : ''; };
    const li = (t, n, c) => `<li class="${c || ''}"><span>${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span><i></i><em>${n}</em></li>`, hd = a => `<li class="hd"><span>${a}</span><em>หน้า</em></li>`;
    const lists = fr => ({ toc: hd('เรื่อง') + fr.map(x => li(x.t, x.n, 'l1')).join('') + toc.map(x => li(x.t, x.n, 'l' + x.l)).join(''), lot: hd('ตารางที่') + T.map(x => li(x.no.replace('ตารางที่ ', '') + '  ' + x.text, at(x.el))).join(''), lof: hd('ภาพที่') + F.map(x => li(x.no.replace('ภาพที่ ', '') + '  ' + x.text, at(x.el))).join('') });
    const fronts = secs.filter(s => !sheets.has(s) && s.dataset.k !== 'back').filter(s => !(s.dataset.auto === 'lof' && !F.length) && !(s.dataset.auto === 'lot' && !T.length));
    const heads = fronts.map(s => s.innerHTML); let fr = [], L;
    for (let pass = 0; pass < 2; pass++) { /* รอบ 2 ใช้เลขหน้าส่วนต้นที่รู้แล้ว */
      fronts.forEach(s => (sheets.get(s) || []).forEach(m => m.remove())); L = lists(fr); let k = 0; const nf = [];
      fronts.forEach((s, i) => { const c = s.cloneNode(false); c.innerHTML = heads[i]; if (s.dataset.auto) c.insertAdjacentHTML('beforeend', `<ul class="toc">${L[s.dataset.auto]}</ul>`); const made = paginate(c, out); sheets.set(s, made); if (s.dataset.k !== 'front') return; if (s.dataset.toc) nf.push({ t: s.dataset.toc, n: LET[k] }); made.forEach((m, j) => { m.dataset.fn = k + 1; const a = LET[k++]; if (j || s.dataset.auto) { const e = document.createElement('span'); e.className = 'pn'; e.textContent = a; m.appendChild(e); } }); });
      fr = nf;
    }
    const bk = secs.find(s => s.dataset.k === 'back'); sheets.set(bk, paginate(bk, out));
    secs.forEach(s => (sheets.get(s) || []).forEach(m => out.appendChild(m)));
    last = { L }; window.BOOK_INFO = { pages: out.children.length, body: no, T: T.length, F: F.length };
    document.body.classList.remove('busy'); zoom();
    hint(`${BK.at ? 'ข้อมูล ณ ' + BK.at + ' · ' : ''}${out.children.length} หน้า${count() ? ' · แก้ไขไว้ ' + count() + ' ส่วน' : ''}`);
  }
  function zoom() { const w = 21 * 96 / 2.54 + 20, v = document.documentElement.clientWidth; out.style.zoom = v < w ? v / w : 1; }
  addEventListener('resize', zoom);
  const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => { }), new Promise(r => setTimeout(r, ms))]);
  const imgs = () => Promise.all([...src.querySelectorAll('[data-k=title] img,[data-k=memo] img')].map(i => i.decode ? i.decode().catch(() => { }) : 0));
  (async () => { await wait(Promise.all(['400', '700', 'italic 400', 'italic 700'].map(w => document.fonts.load(w + ' 16px "TH Sarabun New"', 'กขค'))), 8000); await wait(window.BOOK_FONT, 6000); await wait(document.fonts.ready, 2000); await wait(imgs(), 3000); build(); window.BOOK_READY = true; })();

  /* ---------- แก้ไข ---------- */
  function flush() {
    clearTimeout(tm); if (!dirty.size) return;
    dirty.forEach(p => { const h = pure(p), k = id(p); if (h === orig[k]) delete saved[k]; else saved[k] = { sig: sig(orig[k]), html: h }; }); dirty.clear();
    try { localStorage.setItem(KEY, JSON.stringify(saved)); hint('บันทึกแล้ว ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }) + ' น.'); }
    catch (e) { hint('บันทึกไม่ได้ พื้นที่ในเบราว์เซอร์เต็ม'); msg('บันทึกไม่ได้ พื้นที่เต็ม กรุณาดาวน์โหลด Word เก็บไว้ก่อน'); }
  }
  const secOf = e => e && e.closest && e.closest('#src > section');
  const touch = p => { if (!p) return; dirty.add(p); clearTimeout(tm); tm = setTimeout(flush, 500); };
  const bar = document.createElement('div');
  bar.className = 'fmt no-print'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'จัดรูปแบบ');
  bar.innerHTML = [['undo', '↶', 'ย้อนกลับ'], ['redo', '↷', 'ทำซ้ำ'], 0, ['bold', '<b>B</b>', 'ตัวหนา'], ['italic', '<em>I</em>', 'ตัวเอียง'], ['underline', '<u>U</u>', 'ขีดเส้นใต้'], ['small', 'ก−', 'ตัวเล็กลง'], ['big', 'ก+', 'ตัวใหญ่ขึ้น'], 0, ['justifyLeft', 'ชิดซ้าย', 'ชิดซ้าย'], ['justifyCenter', 'กลาง', 'กึ่งกลาง'], ['justifyFull', 'เต็มแนว', 'กระจายเต็มแนว'], 0, ['rowadd', 'เพิ่มแถว', 'เพิ่มแถวตารางใต้แถวนี้'], ['rowdel', 'ลบแถว', 'ลบแถวตารางนี้'], ['brk', 'ขึ้นหน้าใหม่', 'ให้ย่อหน้านี้ขึ้นหน้าใหม่'], 0, ['page0', 'คืนค่าส่วนนี้', 'คืนค่าส่วนนี้'], ['all0', 'คืนค่าทั้งเล่ม', 'คืนค่าทั้งเล่ม']]
    .map(b => b ? `<button type="button" data-c="${b[0]}" title="${b[2]}" aria-label="${b[2]}" class="${/0$/.test(b[0]) ? 'dz' : ''}">${b[1]}</button>` : '<i></i>').join('');
  $('#tb').after(bar);
  const node = () => { const s = getSelection(); let n = s.rangeCount ? s.anchorNode : null; if (n && n.nodeType === 3) n = n.parentElement; return n && n.closest('#src') ? n : null; };
  function resize(d) {
    const s = getSelection(); if (!s.rangeCount || s.isCollapsed) { msg('ลากคลุมข้อความที่จะปรับขนาดก่อน'); return; }
    const r = s.getRangeAt(0); let el = r.commonAncestorContainer; if (el.nodeType === 3) el = el.parentElement;
    if (el.closest('[data-live]')) { msg('ส่วนนี้มาจากข้อมูลในแอป'); return; }
    const sp = document.createElement('span'), px = parseFloat(getComputedStyle(node()).fontSize);
    if (el.tagName === 'SPAN' && el.style.fontSize && el.textContent === s.toString()) { el.style.fontSize = Math.max(10, parseFloat(el.style.fontSize) + d) + 'pt'; return; }
    if (/^(P|TD|TH|LI|DIV|H\d)$/.test(el.tagName) === false && el.closest('p,td,th,li,h1,h2,h3,h4') === null) { msg('เลือกข้อความทีละย่อหน้า'); return; }
    sp.style.fontSize = Math.max(10, Math.round(px * .75) + d) + 'pt'; sp.appendChild(r.extractContents()); r.insertNode(sp); s.selectAllChildren(sp);
  }
  bar.addEventListener('mousedown', e => e.preventDefault());
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-c]'); if (!b) return; const c = b.dataset.c, n = node();
    if (c === 'all0') { if (confirm('คืนค่าทั้งเล่มเป็นต้นฉบับ? ข้อความที่แก้ไว้จะหายทั้งหมด')) { pages.forEach(p => { p.innerHTML = orig[id(p)]; }); BK.fillLive(); saved = {}; dirty.clear(); clearTimeout(tm); localStorage.removeItem(KEY); hint('คืนค่าทั้งเล่มแล้ว'); } return; }
    const pg = secOf(n) || cur; if (!pg) { msg('แตะข้อความในส่วนที่ต้องการก่อน'); return; }
    if (c === 'page0') { if (confirm('คืนค่าส่วนนี้เป็นต้นฉบับ?')) { pg.innerHTML = orig[id(pg)]; BK.fillLive(); touch(pg); } return; }
    if (n && n.closest('[data-live]')) { msg('ส่วนนี้มาจากข้อมูลในแอป'); return; }
    if (c === 'small' || c === 'big') resize(c === 'big' ? 1 : -1);
    else if (c === 'rowadd' || c === 'rowdel') {
      const tr = n && n.closest('tr'); if (!tr) { msg('แตะช่องในตารางก่อน'); return; }
      if (c === 'rowadd') { const t = tr.cloneNode(true); t.querySelectorAll('td,th').forEach(x => { x.innerHTML = '<br>'; }); tr.after(t); } else if (tr.parentElement.rows.length > 1) tr.remove(); else msg('ตารางต้องมีอย่างน้อย 1 แถว');
    } else if (c === 'brk') { const s = secOf(n); let x = n; while (x && x.parentElement !== s) x = x.parentElement; if (!x) { msg('แตะย่อหน้าที่ต้องการก่อน'); return; } const v = x.style.breakBefore === 'page'; x.style.breakBefore = v ? '' : 'page'; msg(v ? 'ยกเลิกการขึ้นหน้าใหม่แล้ว' : 'ย่อหน้านี้จะขึ้นหน้าใหม่'); }
    else document.execCommand(c);
    touch(pg);
  });
  function setEdit(v) {
    on = v; const at = v ? topSec() : cur;
    document.body.classList.toggle('editing', v); window.scrollTo(0, 0);
    pages.forEach(p => { if (/^(cover|back|divider)$/.test(p.dataset.k) || p.dataset.auto) return; const hid = p.dataset.when && p.dataset.when !== (BK.ended ? 'end' : 'before'); p.style.display = hid ? 'none' : ''; p.querySelectorAll('[data-when]').forEach(e => { e.style.display = e.dataset.when === (BK.ended ? 'end' : 'before') ? '' : 'none'; }); v ? p.setAttribute('contenteditable', 'true') : p.removeAttribute('contenteditable'); });
    $('#bkEdit').setAttribute('aria-pressed', v); $('#bkEdit').textContent = v ? 'เสร็จสิ้น' : 'แก้ไขรูปเล่ม';
    if (v) { hint('แตะข้อความเพื่อแก้ · บันทึกอัตโนมัติ · กด “เสร็จสิ้น” เพื่อจัดหน้าใหม่'); if (at) at.scrollIntoView(); scrollBy(0, -130); }
    else { pages.forEach(p => p.querySelectorAll('[data-when]').forEach(e => { e.removeAttribute('style'); })); flush(); build(); }
  }
  function topSec() { const s = [...out.children].find(x => x.getBoundingClientRect().bottom > 200), h = s && s.querySelector('.ch-title,h2,h3'); return h ? pages.find(p => [...p.querySelectorAll('.ch-title,h2,h3')].some(x => x.textContent.trim() === h.textContent.trim())) : null; }
  $('#bkEdit').onclick = () => setEdit(!on);
  $('#bkPrint').onclick = () => { if (on) setEdit(false); setTimeout(() => window.print(), 80); };
  src.addEventListener('input', e => touch(secOf(e.target)));
  src.addEventListener('focusin', e => { cur = secOf(e.target); });
  src.addEventListener('paste', e => { if (!on) return; e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  src.addEventListener('click', e => {
    if (!on || e.target.tagName !== 'IMG' || e.target.closest('[data-live]')) return; const im = e.target, f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = async () => { if (!f.files[0]) return; try { const b = await createImageBitmap(f.files[0]), k = Math.min(1, 1500 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); im.src = c.toDataURL(f.files[0].type === 'image/png' && k === 1 && b.width < 700 ? 'image/png' : 'image/jpeg', .85); touch(secOf(im)); msg('เปลี่ยนภาพแล้ว'); } catch (x) { msg('เปิดภาพนี้ไม่ได้ ลองใช้ไฟล์ JPG หรือ PNG'); } };
    f.click();
  });
  addEventListener('beforeunload', flush);

  /* ---------- ส่งออก Word (.docx) จากหน้าที่จัดแล้ว หน้าต่อหน้า ---------- */
  $('#bkWord').onclick = async () => {
    if (on) setEdit(false); if (!last) return; const b = $('#bkWord'); b.disabled = true; msg('กำลังเตรียมไฟล์ Word อาจใช้เวลาสักครู่…');
    await new Promise(r => setTimeout(r, 60)); const z = out.style.zoom; out.style.zoom = 1;
    try {
      const IN = 96, CM = 96 / 2.54, pages = [...out.children].map(s => {
        const full = s.classList.contains('cover'), memo = s.classList.contains('memo'), no = +(s.dataset.fn || s.dataset.n || 0);
        return { el: s, box: s.querySelector('.in'), full, w: 21 * CM, h: 29.7 * CM, no, fmt: s.dataset.fn ? 'th' : '', show: !!s.querySelector('.pn'), m: full ? { t: 0, r: 0, b: 0, l: 0 } : memo ? { t: 1.5 * CM, r: 2 * CM, b: 2 * CM, l: 3 * CM } : { t: 1.5 * IN, r: IN, b: IN, l: 1.5 * IN } };
      });
      const blob = await VDocx.build({ pages, title: `รูปเล่ม ID Plan ${BK.y}`, header: .85 * IN, slack: .3 * IN });
      window.__bookDoc = blob; VDocx.save(blob, `รูปเล่ม ID Plan ${BK.y}`); msg('ดาวน์โหลดไฟล์ Word แล้ว');
    } catch (e) { console.error(e); msg('สร้างไฟล์ Word ไม่สำเร็จ ลองโหลดหน้าใหม่แล้วกดอีกครั้ง'); }
    out.style.zoom = z; b.disabled = false;
  };
})();
