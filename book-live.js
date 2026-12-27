/* รูปเล่ม 4.9: เติมข้อมูลจริงจากแอปลงในต้นฉบับของแต่ละปีการศึกษา
 * แอปบันทึกสรุปไว้ที่ viriya-book (คำนวณใน app.js) หน้านี้อ่านอย่างเดียว ไม่มีข้อมูลก็บอกว่ายังไม่มี */
(function () {
  'use strict';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const store = get('viriya-book', { years: {} }), years = Object.keys(store.years || {}).sort();
  const list = years.length ? years : ['2569', '2570', '2571'];
  const want = new URLSearchParams(location.search).get('y'), y = list.includes(want) ? want : store.cur && list.includes(String(store.cur)) ? String(store.cur) : list[0];
  const D = (store.years || {})[y] || null, plan = D && D.plan;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const M = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'], MS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const full = s => { const a = String(s).slice(0, 10).split('-').map(Number); return `${a[2]} ${M[a[1] - 1]} ${a[0] + 543}`; };
  const sh = s => { if (!s) return ''; const a = String(s).slice(0, 10).split('-').map(Number); return `${a[2]} ${MS[a[1] - 1]} ${String(a[0] + 543).slice(2)}`; };
  const th = s => String(s).replace(/\d/g, d => '๐๑๒๓๔๕๖๗๘๙'[d]);
  const src = document.getElementById('src'), $$ = (s, e) => [...(e || src).querySelectorAll(s)];
  const from = D ? D.from : '2026-12-15', to = D ? D.to : '2027-05-15';
  const ended = !!(D && D.ended), hasPlan = !!plan || !years.length, legacy = !plan || plan.legacy;

  document.title = `รูปเล่ม ID Plan ปีการศึกษา ${y}`;
  document.getElementById('tbYears').innerHTML = list.map(v => `<a href="?y=${v}" class="${v === y ? 'on' : ''}" ${v === y ? 'aria-current="page"' : ''}>${v}</a>`).join('');

  /* แทนค่าปีและช่วงวันที่ */
  const tok = { y, yt: th(y), from: full(from), to: full(to), fromt: th(full(from)), tot: th(full(to)) };
  $$('section').forEach(s => { if (/\{\{/.test(s.innerHTML)) s.innerHTML = s.innerHTML.replace(/\{\{(\w+)\}\}/g, (m, k) => tok[k] || m); });
  $$('[data-only]').forEach(e => e.classList.toggle('offy', !e.dataset.only.split(' ').includes(y)));
  const sec = id => src.querySelector(`[data-s="${id}"]`);
  sec('cover').innerHTML = +y < 2569 || +y > 2571 ? `<div style="padding:9cm 2cm;text-align:center;font-size:30pt;font-weight:700">แผนพัฒนาตนเองรายบุคคล<br>(ID Plan)<br>ปีการศึกษา ${y}</div>` : `<img src="assets/img/cover-${y}.jpg" alt="ปกแผนพัฒนาตนเองรายบุคคล (ID Plan) ปีการศึกษา ${y}">`;
  sec('back').innerHTML = '<img src="assets/img/back-cover.jpg" alt="ปกหลังแผนพัฒนาตนเองรายบุคคล (ID Plan)">';

  const none = t => `<p class="nodata">${t || 'ยังไม่มีข้อมูล'}</p>`;
  const table = (cap, hd, rows, w, cls) => `<div class="tc">${cap}</div><table><tr>${hd.map((h, i) => `<th ${w && w[i] ? `style="width:${w[i]}%"` : ''}>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${(cls || '')[i] === 'c' ? 'c' : ''}">${c}</td>`).join('')}</tr>`).join('')}</table>`;
  const n0 = v => Number(v || 0).toLocaleString('th-TH', { maximumFractionDigits: 1 }), pc = v => Math.round(Math.max(0, Math.min(1, v || 0)) * 100);

  /* ---------- แผนที่สร้างใหม่ (ไม่ใช่แผนแรก): บทที่ 1–3 เขียนจากข้อมูลในแผน ---------- */
  function generic() {
    const p = plan, g = p.goals, set = (id, h) => { const s = sec(id); $$(':scope > *', s).forEach(e => { if (!/^(H2)$/.test(e.tagName) && !/ch-(no|title)/.test(e.className)) e.remove(); }); s.insertAdjacentHTML('beforeend', h); };
    const nm = esc(p.name), li = t => String(t || '').split(/\n|<br>/).filter(x => x.trim()).map(x => `<p>${esc(x)}</p>`).join('');
    set('pre', `<p>แผนพัฒนาตนเองรายบุคคล (ID Plan) เล่มนี้จัดทำขึ้นเพื่อวางแนวทางและรายงานผลการพัฒนาตนเองประจำปีการศึกษา ${y} ระหว่างวันที่ ${full(from)} ถึงวันที่ ${full(to)}</p><p>เนื้อหาแบ่งเป็น 5 บท เรื่องที่พัฒนา ได้แก่ ${g.map(x => esc(x.name)).join(' ')} โดยบทที่ 4 และบทที่ 5 รายงานเฉพาะผลที่เกิดขึ้นจริง</p><p>หากมีข้อบกพร่องประการใด ข้าพเจ้าขอน้อมรับคำแนะนำเพื่อนำไปปรับปรุงต่อไป</p><div class="sigline"><div>${nm}</div><div>ปีการศึกษา ${y}</div></div>`);
    set('ch1', `<h3>1.1 ความเป็นมาของแผน</h3>${g.map(x => li(x.why)).join('') || '<p class="fill" data-h="ความเป็นมาและเหตุผลของแผน"></p>'}<h3>1.2 วัตถุประสงค์ของแผน</h3><ol>${g.map(x => `<li>เพื่อพัฒนาตนเองด้าน${esc(x.full || x.name)}</li>`).join('')}</ol><h3>1.3 วิสัยทัศน์</h3><div class="box"><p>${esc(p.vision)}</p></div><h3>1.4 ขอบเขตของแผน</h3><p>แผนมีระยะเวลาตั้งแต่วันที่ ${full(p.start)} ถึงวันที่ ${full(p.end)} มีเป้าหมาย ${g.length} เรื่อง ตัวชี้วัด ${D.inds.length} ตัว และจุดส่งงานสำคัญ ${p.ms.length} จุด</p>`);
    const sw = p.swot || {}, cell = k => (sw[k] || []).map(x => esc(Array.isArray(x) ? x.join(' ') : x)).join('<br>') || '–';
    set('ch2', `<h3>2.1 แนวคิดที่ใช้</h3><p>ข้าพเจ้าวิเคราะห์ตนเองด้วย Personal SWOT ดำเนินงานตามวงจร PDCA และขอคำแนะนำจากคณะที่ปรึกษาส่วนตัว</p><h3>2.2 การวิเคราะห์ตนเอง</h3><div class="tc">การวิเคราะห์จุดแข็ง จุดอ่อน โอกาส และอุปสรรค</div><table><tr><th style="width:50%">จุดแข็ง (S)</th><th>จุดอ่อน (W)</th></tr><tr><td>${cell('S')}</td><td>${cell('W')}</td></tr><tr><th>โอกาส (O)</th><th>อุปสรรค (T)</th></tr><tr><td>${cell('O')}</td><td>${cell('T')}</td></tr></table>`);
    set('ch3', `<h3>3.1 เป้าหมายการพัฒนา</h3>${table('เป้าหมายการพัฒนาและขั้นต่ำที่ยอมรับได้', ['ที่', 'เรื่อง', 'เป้าหมาย', 'ขั้นต่ำ'], g.map((x, i) => [i + 1, esc(x.full || x.name), esc(x.target || '–'), esc(x.min || '–')]), [7, 26, 0, 24], 'c')}<h3>3.2 วิธีดำเนินงาน</h3>${g.map(x => `<h4>${esc(x.name)}</h4>${li(x.method) || none()}`).join('')}<h3>3.3 ตัวชี้วัดและค่าเป้าหมาย</h3>${table('ตัวชี้วัดและค่าเป้าหมาย', ['ที่', 'ตัวชี้วัด', 'ค่าเป้าหมาย'], D.inds.map((x, i) => [i + 1, esc(x.name), esc(x.target)]), [7, 0, 30], 'c')}<h3>3.4 จุดส่งงานสำคัญ</h3>${p.ms.length ? table('จุดส่งงานสำคัญ', ['กำหนดส่ง', 'งาน'], p.ms.map(x => [sh(x.date), esc(x.title)]), [22, 0]) : none()}`);
    ['apb', 'apc', 'apd'].forEach(i => sec(i).remove());
    set('bib', '<p class="fill" data-h="รายการอ้างอิงที่ใช้จริงในเล่มนี้"></p>');
    const w = (s, a, b) => { const e = sec(s); if (e) e.innerHTML = e.innerHTML.split(a).join(b); };
    ['title', 'memo', 'sign', 'au'].forEach(i => w(i, 'พระมหาพงศกร สุโพธิ์คำ', nm));
    w('memo', 'โดยมีเป้าหมายการพัฒนา ๔ ด้าน', `โดยมีเป้าหมายการพัฒนา ${th(g.length)} ด้าน`);
    const it = $$('.it', sec('memo')); it.forEach((e, i) => { if (g[i]) e.textContent = `${th(i + 1)}. ${g[i].name}`; else e.remove(); });
  }
  if (plan && !legacy) generic();
  else if (plan && plan.vision && sec('ch1').querySelector('#bkVision')) sec('ch1').querySelector('#bkVision').textContent = plan.vision;

  /* ---------- ชิ้นส่วนข้อมูลจริง ---------- */
  function bars() {
    const W = 640, g = D.goals, H = 46 * g.length + 34, X = 210, bw = W - X - 60; let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="ความก้าวหน้ารายเป้าหมาย" font-family="'TH Sarabun New','TH SarabunPSK',BookFont,sans-serif" font-size="20">`;
    [0, 25, 50, 75, 100].forEach(v => { const x = X + bw * v / 100; s += `<line x1="${x}" x2="${x}" y1="4" y2="${H - 26}" stroke="#ccc"/><text x="${x}" y="${H - 6}" text-anchor="middle" font-size="17">${v}</text>`; });
    g.forEach((x, i) => { const yy = 10 + i * 46, p = pc(x.p); s += `<text x="${X - 10}" y="${yy + 21}" text-anchor="end">${esc(x.id)} ${esc(x.name)}</text><rect x="${X}" y="${yy}" width="${Math.max(1, bw * p / 100)}" height="28" fill="#14336B"/><text x="${X + bw * p / 100 + 6}" y="${yy + 21}" font-weight="700">${p}%</text>`; });
    return s + '</svg>';
  }
  const LV = {
    overview() {
      if (!D.started) return none(`ยังไม่ถึงช่วงเวลาของปีการศึกษา ${y} จึงยังไม่มีผลการดำเนินงาน`);
      const w = D.works.length, e = D.works.filter(x => x.ev).length;
      return `<p>ข้อมูล ณ วันที่ ${full(D.asof)} ในช่วงเวลาของเล่มนี้มีงานที่ต้องแนบหลักฐานถึงกำหนด ${n0(D.due)} งาน ทำแล้ว ${n0(w)} งาน และมีหลักฐานยืนยัน ${n0(e)} งาน มีการนำประชุม ${n0(D.meetings.length)} ครั้ง และปรึกษาคณะที่ปรึกษา ${n0(D.consults.length)} ครั้ง ความก้าวหน้าสะสมของทั้งแผนอยู่ที่ร้อยละ ${pc(D.overall)}</p>
        ${table('สรุปความก้าวหน้ารายเป้าหมาย', ['เป้าหมาย', 'ถึงกำหนด', 'ทำแล้ว', 'มีหลักฐาน', 'ความก้าวหน้าสะสม'], D.goals.map(g => { const ws = D.works.filter(x => x.g === g.id); return [`${esc(g.id)} ${esc(g.name)}`, n0(g.due), n0(ws.length), n0(ws.filter(x => x.ev).length), 'ร้อยละ ' + pc(g.p)]; }), [0, 14, 14, 15, 24], ' cccc')}
        <figure class="keep">${bars()}<figcaption class="fc">ความก้าวหน้าสะสมรายเป้าหมาย ณ วันที่ ${full(D.asof)} (ร้อยละ)</figcaption></figure>`;
    },
    inds: () => D.started ? table('ผลตามตัวชี้วัด', ['ที่', 'ตัวชี้วัด', 'ค่าเป้าหมาย', 'ผลที่ได้', 'ผลการประเมิน'], D.inds.map((x, i) => [i + 1, `${esc(x.goal === 'ALL' ? 'รวม' : x.goal)} ${esc(x.name)}`, esc(x.target), esc(x.cur), x.res]), [7, 0, 24, 20, 16], 'c   c') + '<p class="note ni">ผลเป็นค่าสะสมตั้งแต่เริ่มแผนถึงวันที่ของข้อมูล ตัวชี้วัดที่ใช้เอกสารเป็นหลักฐาน นับว่าบรรลุเมื่อแนบหลักฐานแล้ว</p>' : none(),
    hbr() {
      const H = D && D.hbr; if (!H || !H.rows.length) return none('ยังไม่มีผลประเมิน จะแสดงเมื่อประเมินตนเองในแอปแล้ว');
      return `<table><tr><th style="width:36%">คุณลักษณะ</th>${H.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${H.rows.map(r => `<tr><td>${esc(r.n)}</td>${r.v.map(v => `<td class="c">${v == null ? '–' : esc(v)}</td>`).join('')}</tr>`).join('')}</table>`;
    },
    exec() {
      const H = D && D.exec; if (!H || !H.rows.length) return none('ยังไม่มีผลประเมิน จะแสดงเมื่อประเมินตนเองในแอปแล้ว');
      return `<table><tr><th style="width:44%">สมรรถนะ</th>${H.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${H.rows.map(r => `<tr><td>${esc(r.n)}</td>${r.v.map(v => `<td class="c">${v == null ? '–' : esc(v)}</td>`).join('')}</tr>`).join('')}</table>`;
    },
    compare: () => D.cmp.length ? table('ผลเปรียบเทียบก่อนและหลังการพัฒนา', ['ที่', 'รายการ', 'ก่อน', 'หลัง', 'การเปลี่ยนแปลง'], D.cmp.map((r, i) => [i + 1, esc(r.n), esc(r.b) + (r.bd ? `<br><small>${sh(r.bd)}</small>` : ''), esc(r.a) + (r.ad ? `<br><small>${sh(r.ad)}</small>` : ''), esc(r.c)]), [7, 0, 20, 20, 20], 'c   c') : none('ยังไม่มีรายการที่มีผลครบทั้งก่อนและหลัง'),
    review() {
      let h = D.quarter.length ? table('ผลการทบทวนรายไตรมาสตามวงจร PDCA', ['ไตรมาส', 'ทำได้จริง (D)', 'ผลเทียบเป้า (C)', 'สิ่งที่ปรับ (A)'], D.quarter.map(q => [esc(q.q), esc(q.d), esc(q.c), esc(q.a)]), [11, 0, 30, 28], 'c') : none('ยังไม่มีบันทึกการทบทวนรายไตรมาส');
      if (D.weekly.length) h += table('บทเรียนและสิ่งที่ปรับจากบันทึกรายสัปดาห์', ['สัปดาห์ที่', 'บทเรียนที่ได้', 'สิ่งที่ปรับ'], D.weekly.map(w => [esc(w.w), esc(w.l || '–'), esc(w.n || '–')]), [14, 0, 40], 'c');
      if (D.revs.length) h += table('การปรับแผนระหว่างปี', ['ฉบับ', 'วันที่', 'เหตุผลและรายการที่ปรับ'], D.revs.map(r => [esc(r.v), sh(r.d), esc(r.r) + (r.c.length ? '<br>• ' + r.c.map(esc).join('<br>• ') : '')]), [10, 18, 0], 'cc');
      return h;
    },
    abstract: () => ended ? `<p>การพัฒนาตนเองประจำปีการศึกษา ${y} ดำเนินการระหว่างวันที่ ${full(from)} ถึงวันที่ ${full(to)} ในเป้าหมาย ${D.goals.length} เรื่อง ได้แก่ ${D.goals.map(g => esc(g.name)).join(' ')} ผลการดำเนินงานพบว่า ทำงานที่ต้องมีหลักฐานแล้ว ${n0(D.works.length)} งาน มีหลักฐานยืนยัน ${n0(D.works.filter(x => x.ev).length)} งาน และความก้าวหน้าสะสมของทั้งแผนอยู่ที่ร้อยละ ${pc(D.overall)}</p>` : '',
    sum: () => `<p>เมื่อสิ้นปีการศึกษา ${y} ตัวชี้วัดบรรลุเป้าหมาย ${D.inds.filter(x => x.r === 'met').length} ตัว ถึงขั้นต่ำ ${D.inds.filter(x => x.r === 'min').length} ตัว จากทั้งหมด ${D.inds.length} ตัว ความก้าวหน้าสะสมของแผนอยู่ที่ร้อยละ ${pc(D.overall)}</p><ol>${D.goals.map(g => `<li><b>${esc(g.name)}</b> ความก้าวหน้าสะสมร้อยละ ${pc(g.p)} มีหลักฐานยืนยันในปีนี้ ${n0(D.works.filter(x => x.g === g.id && x.ev).length)} งาน</li>`).join('')}</ol>`,
    reflect: () => D.closure.reflect.length ? D.closure.reflect.map(x => `<p><b>${esc(x[0])}</b> ${esc(x[1])}</p>`).join('') : '',
    problems: () => D.weekly.filter(w => w.l).length ? `<ol>${D.weekly.filter(w => w.l).map(w => `<li>${esc(w.l)}${w.n ? ` แนวทางแก้ไข คือ ${esc(w.n)}` : ''}</li>`).join('')}</ol>` : '',
    next: () => D.closure.next ? `<p>${esc(D.closure.next)}</p>` : '',
    evidence() {
      if (!D.ev.length && !D.log.length) return none('ยังไม่มีหลักฐานในช่วงเวลาของเล่มนี้');
      const th0 = {}; ((get('viriya-db', {}).evidence) || []).forEach(e => { if (e.type === 'image' && e.thumb) th0[e.id] = e.thumb; });
      const im = D.ev.filter(e => th0[e.id]); let h = '';
      if (D.log.length) h += `<h4>จ.1 บันทึกการดำเนินการพัฒนา</h4>${table('บันทึกการดำเนินการพัฒนาตามลำดับวันที่', ['ที่', 'วันที่', 'กิจกรรม', 'ผลหรือข้อตกลง'], D.log.map((x, i) => [i + 1, sh(x.d), esc(x.t), esc(x.r || '–')]), [7, 17, 0, 34], 'cc')}`;
      if (D.days) h += `<p class="ni">นอกจากรายการในตาราง มีภาพหน้าจอการเรียน Duolingo รายวันในช่วงนี้ ${n0(D.days)} วัน เก็บไว้ในเว็บแอปพลิเคชัน</p>`;
      if (D.ev.length) h += `<h4>จ.2 รายการหลักฐาน</h4>${table('รายการหลักฐานการพัฒนา', ['ที่', 'วันที่', 'รายการ', 'เป้าหมาย'], D.ev.map((e, i) => [i + 1, sh(e.d), esc(e.t), esc(e.g === 'ALL' ? 'รวม' : e.g)]), [7, 17, 0, 15], 'cc c')}`;
      if (im.length) { h += '<h4>จ.3 ภาพหลักฐาน</h4>'; for (let i = 0; i < im.length; i += 2) h += `<div class="evr keep">${im.slice(i, i + 2).map(e => `<figure><img src="${esc(th0[e.id])}" alt="${esc(e.t)}" referrerpolicy="no-referrer"><figcaption class="fc">${esc(e.t)} (${sh(e.d)})</figcaption></figure>`).join('')}</div>`; }
      if (D.priv) h += `<p class="note ni">หลักฐานส่วนตัว ${n0(D.priv)} รายการ เก็บไว้กับเจ้าของแผนและไม่แสดงในเล่ม</p>`;
      return h;
    }
  };
  function goal(i) {
    const g = D && D.goals[i - 1]; if (!g) return '';
    const ws = D.works.filter(x => x.g === g.id), h = `<h4>4.3.${i} ${esc(g.full || g.name)}</h4>`; let b = '';
    if (g.id === 'G3' && legacy && D.duo.length) b += table('การเรียน Duolingo รายเดือน (นับเฉพาะวันที่มีภาพหน้าจอ)', ['เดือน', 'จำนวนวัน', 'จำนวนด่าน'], D.duo.map(x => { const a = x.m.split('-').map(Number); return [`${M[a[1] - 1]} ${a[0] + 543}`, n0(x.d), n0(x.l)]; }), [0, 25, 25], ' cc');
    if (ws.length) b += table(`งานที่ทำแล้ว: ${esc(g.name)}`, ['ที่', 'งาน', 'วันที่ทำแล้ว', 'หลักฐาน'], ws.map((x, k) => [k + 1, esc(x.t), sh(x.d), x.ev ? 'มี' : 'รอแนบ']), [7, 0, 18, 14], 'c cc');
    return h + (b || none(D.started ? 'ยังไม่มีข้อมูลในช่วงเวลาของเล่มนี้' : 'ยังไม่มีข้อมูล'));
  }
  function fillLive() {
    $$('[data-live]').forEach(e => { e.setAttribute('contenteditable', 'false'); const k = e.dataset.live, m = k.match(/^goal(\d)$/); e.innerHTML = !D || !plan ? (k === 'abstract' ? '' : none(k === 'hbr' || k === 'exec' ? 'ยังไม่มีผลประเมิน' : '')) : m ? goal(+m[1]) : LV[k](); });
    if (plan) { $$('[data-goal]').forEach(e => { if (+e.dataset.goal > D.goals.length) e.remove(); }); }
  }
  /* แผนที่มีมากกว่า 4 เรื่อง */
  if (plan && D.goals.length > 4) { const last = $$('[data-goal]').pop(); for (let i = D.goals.length; i > 4; i--) last.insertAdjacentHTML('afterend', `<div data-goal="${i}"><div data-live="goal${i}"></div><p class="fill" data-h="เขียนอธิบายผลของเรื่องนี้"></p></div>`); }

  window.BOOK = { y, D, ended, hasPlan, fillLive, at: D ? full(D.asof) : '', emptyYear: years.length && !plan };
})();
