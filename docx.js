/* สร้างไฟล์ Word (.docx) แท้จากหน้ากระดาษบนจอ: วัดตำแหน่ง ขนาด เส้น และระยะจริง แล้วเขียนเป็นย่อหน้า/ตารางของ Word ที่แก้ไขต่อได้
   ฝังฟอนต์ TH Sarabun New ในไฟล์ เปิดเครื่องไหนก็ไม่เพี้ยน · ใช้ร่วมกันทั้งเอกสารในแอปและรูปเล่ม */
window.VDocx = (function () {
  'use strict';
  const MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const tw = px => Math.round(px * 15), emu = px => Math.max(1, Math.round(px * 9525)), cs = e => getComputedStyle(e), num = v => parseFloat(v) || 0;
  const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const hex = c => { const m = String(c).match(/[\d.]+/g); if (!m || (m.length > 3 && +m[3] < .05)) return null; return m.slice(0, 3).map(x => Math.round(+x).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  let D; /* สถานะของไฟล์ที่กำลังสร้าง */

  /* ---------- ตัวอักษร ---------- */
  const SYM = /([\u2190-\u21ff\u2300-\u27bf\u2b00-\u2bff]+)/;
  function rpr(el, x) {
    const s = cs(el), sz = Math.max(2, Math.round(num(s.fontSize) * 1.5 * D.scale)), col = hex(s.color), F = x.sym ? 'Segoe UI Symbol' : D.font;
    return `<w:rPr><w:rFonts w:ascii="${F}" w:hAnsi="${F}" w:eastAsia="${F}" w:cs="${F}"/>${num(s.fontWeight) >= 600 ? '<w:b/><w:bCs/>' : ''}${s.fontStyle === 'italic' ? '<w:i/><w:iCs/>' : ''}${col && col !== '000000' ? `<w:color w:val="${col}"/>` : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>${x.u ? `<w:u w:val="${x.u}"/>` : ''}${x.bdr ? `<w:bdr w:val="single" w:sz="4" w:space="0" w:color="${x.bdr}"/>` : ''}${x.bg ? `<w:shd w:val="clear" w:color="auto" w:fill="${x.bg}"/>` : ''}${x.va ? `<w:vertAlign w:val="${x.va}"/>` : ''}${x.th ? '<w:cs/><w:lang w:bidi="th-TH"/>' : ''}</w:rPr>`;
  }
  const run = (el, t, x) => x.sym === undefined && SYM.test(t) ? t.split(SYM).filter(Boolean).map(p => run(el, p, Object.assign({}, x, { sym: SYM.test(p) }))).join('') : `<w:r>${rpr(el, /[\u0e00-\u0e7f]/.test(t) ? Object.assign({}, x, { th: 1 }) : x)}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
  function inline(n, st, x) { /* st.sp = มีช่องว่างค้างอยู่แล้ว */
    if (n.nodeType === 3) {
      let t = n.textContent.replace(/[ \t\r\n]+/g, ' '); if (st.sp) t = t.replace(/^ /, ''); if (!t) return '';
      st.sp = / $/.test(t); return run(n.parentElement, t, x);
    }
    if (n.nodeType !== 1) return '';
    const s = cs(n); if (s.display === 'none' || s.visibility === 'hidden') return '';
    if (n.tagName === 'BR') { st.sp = true; return '<w:r><w:br/></w:r>'; }
    if (n.tagName === 'IMG' || n.tagName.toLowerCase() === 'svg') { st.sp = false; if (s.position !== 'absolute') st.img = true; return picture(n, s.position === 'absolute' ? st.org : null); }
    if (/^inline-(block|flex)$/.test(s.display) && !n.textContent.trim() && num(s.borderBottomWidth)) { /* เส้นประให้กรอก */
      const c = document.createElement('canvas').getContext('2d'); c.font = `${s.fontSize} ${s.fontFamily}`; st.sp = false;
      return run(n, '\u00a0'.repeat(Math.max(1, Math.round(n.getBoundingClientRect().width / (c.measureText('\u00a0').width || 4)))), { u: 'dotted' });
    }
    const y = Object.assign({}, x); if (/underline/.test(s.textDecorationLine)) y.u = 'single';
    const bg = hex(s.backgroundColor); if (bg && bg !== 'FFFFFF') y.bg = bg; if (num(s.borderTopWidth) && num(s.borderBottomWidth)) y.bdr = hex(s.borderTopColor) || '777777';
    if (n.tagName === 'SUP') y.va = 'superscript'; if (n.tagName === 'SUB') y.va = 'subscript';
    return [...n.childNodes].map(c => inline(c, st, y)).join('');
  }

  /* ---------- ภาพ ---------- */
  function encode(el, w, h, fit) {
    const src = el.currentSrc || el.src || '', nw = el.naturalWidth || el.width, nh = el.naturalHeight || el.height; if (!nw || !nh) return null;
    const png = el.tagName === 'CANVAS' || /\.png(\?|$)|^data:image\/(png|svg)/i.test(src), key = [src || D.media.length, fit, Math.round(w), Math.round(h)].join('|'); if (D.cache.has(key)) return D.cache.get(key);
    let sx = 0, sy = 0, sw = nw, sh = nh; if (fit === 'cover') { const k = Math.max(w / nw, h / nh); sw = w / k; sh = h / k; sx = (nw - sw) / 2; sy = (nh - sh) / 2; }
    const k = Math.min(1, 3 * w / sw), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k)); const g = c.getContext('2d');
    if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.imageSmoothingQuality = 'high'; g.drawImage(el, sx, sy, sw, sh, 0, 0, c.width, c.height);
    let u; try { u = c.toDataURL(png ? 'image/png' : 'image/jpeg', .9); } catch (e) { return null; }
    const id = D.media.length + 1, b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    D.media.push({ name: `image${id}.${png ? 'png' : 'jpeg'}`, data: a }); D.cache.set(key, id); return id;
  }
  function picture(el, org, page) {
    const pic = D.svg.get(el) || el, r = el.getBoundingClientRect(), s = cs(el); let w = r.width, h = r.height, bx = 0; const fit = s.objectFit;
    if (page) { w = page.w; h = page.h; } else { bx = num(s.borderTopWidth); w -= 2 * bx; h -= 2 * bx; }
    if (w < 1 || h < 1) return '';
    if (fit === 'contain' && pic.naturalWidth) { const k = Math.min(w / pic.naturalWidth, h / pic.naturalHeight); w = pic.naturalWidth * k; h = pic.naturalHeight * k; }
    const m = encode(pic, w, h, page || fit === 'cover' ? 'cover' : ''); if (!m) return el.tagName === 'IMG' ? run(el.parentElement, '[ภาพ: ' + (el.alt || 'หลักฐาน') + ']', {}) : '';
    const id = ++D.pid, alt = esc(el.alt || el.getAttribute('aria-label') || 'ภาพ');
    const g = `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="pic${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIm${m}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${bx ? `<a:ln w="6350"><a:solidFill><a:srgbClr val="${hex(s.borderTopColor) || '000000'}"/></a:solidFill></a:ln>` : ''}</pic:spPr></pic:pic></a:graphicData></a:graphic>`;
    const ext = `<wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>`, tail = `<wp:docPr id="${id}" name="ภาพ ${id}" descr="${alt}"/><wp:cNvGraphicFramePr/>${g}`;
    if (page || org) return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${id}" behindDoc="${page ? 1 : 0}" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="${page ? 'page' : 'column'}"><wp:posOffset>${page ? 0 : Math.round((r.left - org.L) * 9525)}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="${page ? 'page' : 'paragraph'}"><wp:posOffset>${page ? 0 : Math.round((r.top - org.T) * 9525)}</wp:posOffset></wp:positionV>${ext}<wp:wrapNone/>${tail}</wp:anchor></w:drawing></w:r>`;
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">${ext}${tail}</wp:inline></w:drawing></w:r>`;
  }

  /* ---------- ย่อหน้า ---------- */
  const isInl = n => n.nodeType === 3 || (n.nodeType === 1 && (n.tagName === 'BR' || (/^inline/.test(cs(n).display) && ![...n.querySelectorAll('*')].some(c => /^(block|table|flex|grid|list-item)$/.test(cs(c).display) && c.tagName !== 'IMG')) || cs(n).position === 'absolute' && n.tagName === 'IMG'));
  const live = n => n.nodeType === 3 ? !!n.textContent.trim() : n.nodeType === 1 && cs(n).display !== 'none';
  const line = (e, side) => { const s = cs(e), w = num(s[`border${side}Width`]), t = s[`border${side}Style`]; return w && t !== 'none' && t !== 'hidden' ? { sz: Math.max(4, Math.round(w * 6)), t: { dotted: 'dotted', dashed: 'dashed', double: 'double' }[t] || 'single', c: hex(s[`border${side}Color`]) || '000000' } : null; };
  const lx = (tag, b, sp) => b ? `<w:${tag} w:val="${b.t}" w:sz="${b.sz}" w:space="${sp || 0}" w:color="${b.c}"/>` : '';
  function lines(nodes, lh) { /* นับบรรทัดจริงบนจอ */
    const r = document.createRange(), y = []; r.setStartBefore(nodes[0]); r.setEndAfter(nodes[nodes.length - 1]);
    for (const q of r.getClientRects()) { if (!q.height) continue; const c = q.top + q.height / 2; if (!y.some(v => Math.abs(v - c) < lh * .55)) y.push(c); }
    y.sort((a, b) => a - b); return y;
  }
  function para(el, nodes, cx, out) {
    const s = cs(el), own = !nodes, r = el.getBoundingClientRect(), lh = num(s.lineHeight) || num(s.fontSize) * 1.3; nodes = nodes || [...el.childNodes];
    const p = own ? { l: num(s.paddingLeft) + num(s.borderLeftWidth), r: num(s.paddingRight) + num(s.borderRightWidth), t: num(s.paddingTop) + num(s.borderTopWidth), b: num(s.paddingBottom) + num(s.borderBottomWidth) } : null;
    let L = own ? r.left + p.l : cx.L, R = own ? r.right - p.r : cx.R, T, B, n = 1;
    const vis = nodes.filter(live), ys = vis.length ? lines(vis, lh) : [];
    if (own) { T = r.top + p.t; B = r.bottom - p.b; n = Math.max(1, ys.length); if (vis.length && vis[0].tagName === 'BR') n = Math.max(n, Math.round((B - T) / lh)); }
    else { if (!ys.length) return; n = ys.length; T = ys[0] - lh / 2; B = ys[ys.length - 1] + lh / 2; }
    const st = { sp: true, org: { L: cx.L, T } }, al = s.textAlign, ti = own || el === cx.el ? num(s.textIndent) : 0; let body = '', tabs = '';
    if (own && el.matches('.toc li')) { /* สารบัญ: จุดไข่ปลาชิดเลขหน้า */
      const k = [...el.children], hd = el.classList.contains('hd'); body = inline(k[0], st, {}) + '<w:r><w:tab/></w:r>' + inline(k[k.length - 1], { sp: true }, {});
      tabs = `<w:tabs><w:tab w:val="right"${hd ? '' : ' w:leader="dot"'} w:pos="${tw(R - cx.L)}"/></w:tabs>`; n = Math.max(1, Math.round((B - T) / lh)); R = cx.R;
    } else body = nodes.map(c => inline(c, st, {})).join('');
    if (cx.abs) { body = cx.abs.map(a => picture(a, { L: cx.L, T })).join('') + body; cx.abs = null; }
    let il = L - cx.L, ir = cx.R - R, fi = ti; const mid = al === 'center' || al === '-webkit-center';
    if (mid && (Math.abs(il - ir) < 4 || cx.fc)) il = ir = -2;
    if (cx.mark) { const m = cx.mark; cx.mark = null; body = run(el, m, {}) + '<w:r><w:tab/></w:r>' + body; fi = -21; tabs = `<w:tabs><w:tab w:val="left" w:pos="${tw(il)}"/></w:tabs>`; }
    if (!mid && !/right|end/.test(al) && ir > -1) ir -= 2;
    let lh1 = (B - T) / n, ex = 0; const fs = Math.max(num(s.fontSize), 1); if (n === 1 && !st.img && lh1 > fs * 1.5) { ex = (lh1 - fs * 1.3) / 2; lh1 = fs * 1.3; }
    const bb = own ? line(el, 'Bottom') : null, h = /^H([1-4])$/.exec(el.tagName);
    out.push({ k: 'p', ex, before: cx.y == null ? 0 : (own ? T - p.t : T) - cx.y + (own && !bb ? p.t : 0), after: 0, head: h && h[1], tabs, bdr: bb ? `<w:pBdr>${lx('bottom', bb)}${lx('between', bb)}</w:pBdr>` : '', il, ir, fi, jc: mid ? 'center' : /right|end/.test(al) ? 'right' : al === 'justify' ? 'both' : 'left', line: st.img ? 0 : lh1, body, el });
    cx.y = own ? r.bottom : B;
  }
  const pxml = (p, sect) => `<w:p><w:pPr>${p.head ? `<w:pStyle w:val="Heading${p.head}"/>` : ''}${p.brk ? '<w:pageBreakBefore/>' : ''}<w:widowControl w:val="0"/>${p.bdr || ''}${p.tabs || ''}<w:spacing w:before="${Math.max(0, tw((p.before || 0) + (p.ex || 0)))}" w:after="${Math.max(0, tw((p.after || 0) + (p.ex || 0)))}" ${p.line ? `w:line="${Math.max(20, tw(p.line))}" w:lineRule="exact"` : 'w:line="240" w:lineRule="auto"'}/><w:ind w:left="${tw(p.il || 0)}" w:right="${tw(p.ir || 0)}"${p.fi > 0 ? ` w:firstLine="${tw(p.fi)}"` : p.fi < 0 ? ` w:hanging="${tw(-p.fi)}"` : ''}/><w:jc w:val="${p.jc || 'left'}"/><w:rPr><w:sz w:val="${p.tiny ? 2 : 32}"/><w:szCs w:val="${p.tiny ? 2 : 32}"/></w:rPr>${sect || ''}</w:pPr>${p.body || ''}</w:p>`;
  const spacer = h => ({ k: 'p', tiny: true, line: Math.max(1.34, h), body: '' });

  /* ---------- ตาราง ---------- */
  function cell(w, o) { /* o: span, vm, b{t,l,b,r}, bg, pad{}, va, items */
    return `<w:tc><w:tcPr><w:tcW w:w="${tw(w)}" w:type="dxa"/>${o.span > 1 ? `<w:gridSpan w:val="${o.span}"/>` : ''}${o.vm ? `<w:vMerge${o.vm === 'r' ? ' w:val="restart"' : ''}/>` : ''}<w:tcBorders>${['top', 'left', 'bottom', 'right'].map(k => o.b && o.b[k] ? lx(k, o.b[k]) : `<w:${k} w:val="nil"/>`).join('')}</w:tcBorders>${o.bg ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.bg}"/>` : ''}<w:tcMar><w:top w:w="${tw(o.pad.t)}" w:type="dxa"/><w:left w:w="${tw(Math.max(0, o.pad.l - 1.2))}" w:type="dxa"/><w:bottom w:w="${tw(o.pad.b)}" w:type="dxa"/><w:right w:w="${tw(Math.max(0, o.pad.r - 1.2))}" w:type="dxa"/></w:tcMar>${o.nw ? '<w:noWrap/>' : ''}<w:vAlign w:val="${o.va || 'top'}"/></w:tcPr>${flow(o.items && o.items.length ? o.items : [spacer(1.34)], true)}</w:tc>`;
  }
  const tbl = (left, cols, rows) => `<w:tbl><w:tblPr><w:tblW w:w="${cols.reduce((a, c) => a + tw(c), 0)}" w:type="dxa"/><w:tblInd w:w="${tw(left)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map(c => `<w:gridCol w:w="${tw(c)}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
  const row = (h, x, head) => `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${Math.max(15, tw(h) - 8)}" w:hRule="atLeast"/>${head ? '<w:tblHeader/>' : ''}</w:trPr>${x}</w:tr>`;
  const pads = s => ({ t: num(s.paddingTop), l: num(s.paddingLeft), b: num(s.paddingBottom), r: num(s.paddingRight) });
  const edges = e => ({ top: line(e, 'Top'), left: line(e, 'Left'), bottom: line(e, 'Bottom'), right: line(e, 'Right') });
  const fill = (e, up) => { let n = e; while (n) { const c = hex(cs(n).backgroundColor); if (c) return c === 'FFFFFF' ? null : c; if (n === up) return null; n = n.parentElement; } return null; };
  function inside(el, va, noFill) {
    const r = el.getBoundingClientRect(), s = cs(el), p = pads(s), it = [], b = { l: num(s.borderLeftWidth), r: num(s.borderRightWidth), t: num(s.borderTopWidth) };
    walk(el, { el, L: r.left + p.l + (el.tagName === 'TD' || el.tagName === 'TH' ? b.l / 2 : b.l), R: r.right - p.r - (el.tagName === 'TD' || el.tagName === 'TH' ? b.r / 2 : b.r), y: va === 'top' && !noFill ? r.top + p.t + b.t : null }, it);
    if (it[0] && va !== 'top') it[0].before = 0;
    if (!it.length) it.push({ k: 'p', line: Math.min(num(s.lineHeight) || 20, Math.max(2, r.height - p.t - p.b)), body: '' });
    return it;
  }
  function table(el, cx, out) {
    const rs = [...el.rows].filter(r => cs(r).display !== 'none' && r.cells.length); if (!rs.length) return;
    const box = el.getBoundingClientRect(), xs = []; rs.forEach(r => [...r.cells].forEach(c => { const q = c.getBoundingClientRect(); [q.left, q.right].forEach(v => { if (!xs.some(w => Math.abs(w - v) < 1.6)) xs.push(v); }); })); xs.sort((a, b) => a - b);
    const ix = v => { let k = 0; xs.forEach((w, i) => { if (Math.abs(w - v) < Math.abs(xs[k] - v)) k = i; }); return k; }, cols = xs.slice(1).map((v, i) => v - xs[i]), hold = []; let heads = true;
    const X = rs.map((r, ri) => {
      let x = '', c = 0; const cells = [...r.cells].map(e => { const q = e.getBoundingClientRect(); return { e, a: ix(q.left), z: ix(q.right) }; }); heads = heads && ri < 3 && cells.every(q => q.e.tagName === 'TH');
      while (c < cols.length) {
        const h = hold[c]; if (h && h.n > 0) { x += cell(xs[h.z] - xs[h.a], { span: h.z - h.a, vm: 'c', b: h.b, bg: h.bg, pad: h.pad }); h.n--; c = h.z; continue; }
        const q = cells.find(k => k.a === c); if (!q) { x += cell(cols[c], { pad: { t: 0, l: 0, b: 0, r: 0 } }); c++; continue; }
        const s = cs(q.e), va = { middle: 'center', bottom: 'bottom' }[s.verticalAlign] || 'top', o = { span: q.z - q.a, b: edges(q.e), bg: fill(q.e, el), pad: pads(s), nw: s.whiteSpace === 'nowrap', va, items: inside(q.e, va, s.verticalAlign === 'baseline') };
        if (q.e.rowSpan > 1) { o.vm = 'r'; hold[c] = { n: q.e.rowSpan - 1, a: q.a, z: q.z, b: o.b, bg: o.bg, pad: o.pad }; } x += cell(xs[q.z] - xs[q.a], o); c = q.z;
      }
      return row(r.getBoundingClientRect().height - Math.max(0, ...cells.map(q => num(cs(q.e).paddingTop) + num(cs(q.e).paddingBottom))), x, heads && rs.length > 2);
    });
    out.push({ k: 't', before: cx.y == null ? 0 : box.top - cx.y, xml: tbl(xs[0] - cx.L, cols, X) }); cx.y = box.bottom;
  }
  function boxed(el, cx, out) {
    const r = el.getBoundingClientRect(), p = pads(cs(el)); out.push({ k: 't', before: cx.y == null ? 0 : r.top - cx.y, xml: tbl(r.left - cx.L, [r.width], [row(r.height - p.t - p.b, cell(r.width, { b: edges(el), bg: fill(el, el), pad: p, items: inside(el, 'top') }))]) }); cx.y = r.bottom;
  }
  function sideBySide(el, kids, cx, out) { /* flex/grid แนวนอน → ตารางไม่มีเส้น */
    const q = kids.map(k => k.getBoundingClientRect()), top = Math.min(...q.map(a => a.top)), bot = Math.max(...q.map(a => a.bottom)), cols = []; let x = '';
    q.forEach((a, i) => { if (i && a.left - q[i - 1].right > .5) { cols.push(a.left - q[i - 1].right); x += cell(a.left - q[i - 1].right, { pad: { t: 0, l: 0, b: 0, r: 0 } }); } cols.push(a.width); x += cell(a.width, { b: edges(kids[i]), bg: fill(kids[i], kids[i]), pad: pads(cs(kids[i])), items: inside(kids[i], 'top') }); });
    out.push({ k: 't', before: cx.y == null ? 0 : top - cx.y, xml: tbl(q[0].left - cx.L, cols, [row(bot - top, x)]) }); cx.y = bot;
  }

  /* ---------- เดินตามโครงหน้า ---------- */
  function walk(el, cx, out) {
    let g = []; const end = () => { if (g.some(live)) { if (g.length === el.childNodes.length && cx.el !== el) para(el, null, cx, out); else para(el, g, cx, out); } g = []; };
    for (const n of [...el.childNodes]) { if (n.nodeType !== 1 && n.nodeType !== 3) continue; if (n.nodeType === 1 && cs(n).display === 'none') continue; if (n.tagName === 'IMG' && cs(n).position === 'absolute') { (cx.abs = cx.abs || []).push(n); continue; } if (isInl(n)) g.push(n); else { end(); block(n, cx, out); } }
    end();
  }
  function block(el, cx, out) {
    const s = cs(el), kids = [...el.children].filter(live);
    if (el.tagName === 'IMG' || el.tagName.toLowerCase() === 'svg') { const r = el.getBoundingClientRect(), par = cs(el.parentElement), mid = Math.abs((r.left - cx.L) - (cx.R - r.right)) < 4 || par.textAlign === 'center'; out.push({ k: 'p', before: cx.y == null ? 0 : r.top - cx.y, il: mid ? 0 : r.left - cx.L, jc: mid ? 'center' : 'left', line: 0, body: picture(el) }); cx.y = r.bottom; return; }
    if (el.tagName === 'TABLE') return table(el, cx, out);
    if (el.matches('.toc li')) return para(el, null, cx, out);
    if (/flex|grid/.test(s.display) && !/column/.test(s.flexDirection) && kids.length > 1) return sideBySide(el, kids, cx, out);
    if (/flex/.test(s.display) && kids.length === 1) { cx.fc = /center/.test(s.justifyContent + s.alignItems); block(kids[0], cx, out); cx.fc = false; cx.y = el.getBoundingClientRect().bottom; return; }
    if ((num(s.borderTopWidth) || num(s.borderLeftWidth)) || (hex(s.backgroundColor) && hex(s.backgroundColor) !== 'FFFFFF')) return boxed(el, cx, out);
    if (el.tagName === 'LI') { const par = cs(el.parentElement), o = el.parentElement; if (par.listStyleType !== 'none' && s.listStyleType !== 'none') cx.mark = o.tagName === 'OL' ? ((o.start || 1) + [...o.children].indexOf(el)) + '.' : '•'; }
    const nodes = [...el.childNodes].filter(n => n.nodeType === 1 || n.nodeType === 3);
    if (!nodes.some(live)) { const r = el.getBoundingClientRect(); if (line(el, 'Bottom')) { out.push({ k: 'p', tiny: true, before: cx.y == null ? 0 : r.top - cx.y, line: Math.max(1.34, r.height), il: r.left - cx.L, ir: cx.R - r.right, bdr: `<w:pBdr>${lx('bottom', line(el, 'Bottom'))}${lx('between', line(el, 'Bottom'))}</w:pBdr>`, body: '' }); cx.y = r.bottom; } return; }
    if (nodes.every(n => isInl(n) || !live(n))) return para(el, null, cx, out);
    walk(el, cx, out); cx.y = Math.max(cx.y || 0, el.getBoundingClientRect().bottom);
  }
  /* ระยะก่อนตาราง = ระยะหลังย่อหน้าก่อนหน้า · ตารางติดกันต้องมีย่อหน้าคั่น */
  function tidy(list, inCell) {
    const o = []; list.forEach(i => { const p = o[o.length - 1]; if (i.k === 't') { const g = Math.max(0, i.before || 0); if (!p) { if (g > 2) o.push(spacer(g)); } else if (p.k === 't') o.push(spacer(g)); else p.after = g; } o.push(i); });
    if (inCell && o[o.length - 1].k === 't') o.push(spacer(0)); return o;
  }
  const flow = (list, inCell) => tidy(list, inCell).map(i => i.k === 't' ? i.xml : pxml(i)).join('');

  /* ---------- ZIP ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
  const crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  async function zip(files) {
    const parts = [], cen = []; let off = 0; const te = new TextEncoder();
    for (const [name, d] of files) {
      const raw = typeof d === 'string' ? te.encode(d) : d, nm = te.encode(name); let data = raw, m = 0;
      if (window.CompressionStream && !/\.(png|jpeg)$/.test(name)) { try { data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); m = 8; } catch (e) { data = raw; m = 0; } }
      const c = crc(raw), h = (sig, cd) => { const b = new DataView(new ArrayBuffer(cd ? 46 : 30)); let p = 0; const w2 = v => { b.setUint16(p, v, true); p += 2; }, w4 = v => { b.setUint32(p, v, true); p += 4; }; w4(sig); if (cd) w2(20); w2(20); w2(0x800); w2(m); w2(0); w2(0x5C21); w4(c); w4(data.length); w4(raw.length); w2(nm.length); w2(0); if (cd) { w2(0); w2(0); w2(0); w4(0); w4(off); } return new Uint8Array(b.buffer); };
      const lo = h(0x04034b50); cen.push(h(0x02014b50, 1), nm); parts.push(lo, nm, data); off += lo.length + nm.length + data.length;
    }
    const cl = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cl, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: MIME });
  }

  /* ---------- ฟอนต์ฝังในไฟล์ (ODTTF) ---------- */
  const FONTS = [['embedRegular', 'THSarabunNew.ttf'], ['embedBold', 'THSarabunNew-Bold.ttf'], ['embedItalic', 'THSarabunNew-Italic.ttf'], ['embedBoldItalic', 'THSarabunNew-BoldItalic.ttf']];
  async function fonts() {
    const o = []; await Promise.all(FONTS.map(async ([tag, f], i) => {
      try {
        const r = await fetch('assets/fonts/' + f); if (!r.ok) return; const b = new Uint8Array(await r.arrayBuffer()), h = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
        const key = h.match(/../g).map(x => parseInt(x, 16)).reverse(); for (let k = 0; k < 32; k++) b[k] ^= key[k % 16];
        o.push({ i: i + 1, tag, b, g: `{${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}}` });
      } catch (e) { }
    })); return o.sort((a, b) => a.i - b.i);
  }

  /* pages: [{ el, w, h, m:{t,r,b,l}, no, fmt, show, full }] (หน่วย px) */
  async function build(o) {
    D = { font: o.font || 'TH Sarabun New', scale: o.scale || 1, media: [], cache: new Map(), svg: new Map(), pid: 0 };
    const all = o.pages.flatMap(p => [...p.el.querySelectorAll('img')]);
    await Promise.all(all.map(i => { i.loading = 'eager'; return Promise.race([i.decode ? i.decode().catch(() => { }) : 0, new Promise(r => setTimeout(r, 8000))]); }));
    for (const v of o.pages.flatMap(p => [...p.el.querySelectorAll('svg')])) {
      try { const b = v.viewBox.baseVal, x = v.cloneNode(true), W = Math.round(b.width * 2), H = Math.round(b.height * 2); x.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); x.setAttribute('width', W); x.setAttribute('height', H); x.style.fontFamily = cs(v).fontFamily; const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x.outerHTML); await i.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(i, 0, 0); D.svg.set(v, c); } catch (e) { }
    }
    /* แต่ละหน้า → รายการย่อหน้า/ตาราง แล้วรวมเป็น section ตามขอบกระดาษและเลขหน้า */
    const secs = [];
    o.pages.forEach(p => {
      let it = [];
      if (p.full) { const im = p.el.querySelector('img'); it.push({ k: 'p', tiny: true, line: 1.34, body: im ? picture(im, null, p) : '' }); }
      else { const s = cs(p.box || p.el), r = (p.box || p.el).getBoundingClientRect(), pd = pads(s); walk(p.box || p.el, { el: p.box || p.el, L: r.left + pd.l, R: r.right - pd.r, y: r.top + pd.t }, it); it = tidy(it); if (!it.length) it.push(spacer(0)); }
      const key = [p.full ? 1 : 0, p.m.t, p.m.r, p.m.b, p.m.l, p.fmt || ''].join(), c = secs[secs.length - 1];
      if (c && c.key === key && p.show && !p.full && c.last + 1 === p.no) { if (it[0].k === 't') it.unshift(Object.assign(spacer(0), { brk: true })); else it[0].brk = true; c.items.push(...it); c.last = p.no; }
      else secs.push({ key, p, items: it, last: p.no });
    });
    const sect = c => { const p = c.p, on = p.no && !p.full; return `<w:sectPr><w:headerReference w:type="default" r:id="${on ? 'rH1' : 'rH0'}"/><w:headerReference w:type="first" r:id="${on && p.show ? 'rH1' : 'rH0'}"/><w:type w:val="nextPage"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${tw(p.m.t)}" w:right="${tw(p.m.r)}" w:bottom="${tw(Math.max(0, p.m.b - (p.full ? 0 : o.slack || 0)))}" w:left="${tw(p.m.l)}" w:header="${tw(o.header || 40)}" w:footer="0" w:gutter="0"/>${on ? `<w:pgNumType w:fmt="${{ th: 'thaiLetters', dash: 'thaiNumbers' }[p.fmt] || 'decimal'}"${p.fmt === 'dash' && p.no > 1 ? '' : ` w:start="${p.no}"`}/>` : ''}<w:titlePg/></w:sectPr>`; };
    let body = '';
    secs.forEach((c, i) => {
      const L = c.items, z = i === secs.length - 1; if (L[L.length - 1].k === 't' && !z) L.push(spacer(0)); if (z && L[L.length - 1].k === 't') L.push(spacer(0));
      L.forEach((x, k) => { body += x.k === 't' ? x.xml : pxml(x, !z && k === L.length - 1 ? sect(c) : ''); }); if (z) body += sect(c);
    });
    const dash = o.pages.some(p => p.fmt === 'dash');
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', W = 'application/vnd.openxmlformats-officedocument.wordprocessingml.', F = D.font, sz = Math.round(32 * D.scale), ft = o.embed === false ? [] : await fonts();
    const rp = `<w:rPr><w:rFonts w:ascii="${F}" w:hAnsi="${F}" w:eastAsia="${F}" w:cs="${F}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr>`, rel = l => `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${l.map(([i, t, u]) => `<Relationship Id="${i}" Type="${t}" Target="${u}"/>`).join('')}</Relationships>`;
    return zip([
      ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/><Override PartName="/word/document.xml" ContentType="${W}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${W}styles+xml"/><Override PartName="/word/settings.xml" ContentType="${W}settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="${W}fontTable+xml"/><Override PartName="/word/header0.xml" ContentType="${W}header+xml"/><Override PartName="/word/header1.xml" ContentType="${W}header+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
      ['_rels/.rels', rel([['rId1', R + 'officeDocument', 'word/document.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml']])],
      ['docProps/core.xml', `${X}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(o.title || '')}</dc:title></cp:coreProperties>`],
      ['word/document.xml', `${X}<w:document ${NS}><w:body>${body}</w:body></w:document>`],
      ['word/styles.xml', `${X}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${F}" w:hAnsi="${F}" w:eastAsia="${F}" w:cs="${F}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="th-TH"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${[1, 2, 3, 4].map(n => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="${n - 1}"/></w:pPr></w:style>`).join('')}</w:styles>`],
      ['word/settings.xml', `${X}<w:settings ${NS}>${ft.length ? '<w:embedTrueTypeFonts/>' : ''}<w:defaultTabStop w:val="720"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:doNotExpandShiftReturn/><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="en-US" w:bidi="th-TH"/></w:settings>`],
      ['word/fontTable.xml', `${X}<w:fonts ${NS}><w:font w:name="${F}"><w:charset w:val="DE"/><w:family w:val="swiss"/><w:pitch w:val="variable"/>${ft.map(f => `<w:${f.tag} r:id="rF${f.i}" w:fontKey="${f.g}"/>`).join('')}</w:font></w:fonts>`],
      ['word/_rels/fontTable.xml.rels', rel(ft.map(f => ['rF' + f.i, R + 'font', `fonts/font${f.i}.odttf`]))],
      ['word/header0.xml', `${X}<w:hdr ${NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p></w:hdr>`],
      ['word/header1.xml', `${X}<w:hdr ${NS}><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${tw(21.33)}" w:lineRule="exact"/><w:jc w:val="${dash ? 'center' : 'right'}"/></w:pPr>${dash ? `<w:r>${rp}<w:t xml:space="preserve">- </w:t></w:r>` : ''}<w:r>${rp}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rp}<w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r>${rp}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rp}<w:t>1</w:t></w:r><w:r>${rp}<w:fldChar w:fldCharType="end"/></w:r>${dash ? `<w:r>${rp}<w:t xml:space="preserve"> -</w:t></w:r>` : ''}</w:p></w:hdr>`],
      ['word/_rels/document.xml.rels', rel([['rS1', R + 'styles', 'styles.xml'], ['rS2', R + 'settings', 'settings.xml'], ['rS3', R + 'fontTable', 'fontTable.xml'], ['rH0', R + 'header', 'header0.xml'], ['rH1', R + 'header', 'header1.xml']].concat(D.media.map((m, i) => ['rIm' + (i + 1), R + 'image', 'media/' + m.name])))],
      ...D.media.map(m => ['word/media/' + m.name, m.data]), ...ft.map(f => [`word/fonts/font${f.i}.odttf`, f.b])
    ]);
  }
  function save(blob, name) { const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name.replace(/[\\/:*?"<>|]/g, '') + '.docx'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
  const b64 = blob => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.onerror = j; f.readAsDataURL(blob); });
  return { build, save, b64, MIME };
})();
