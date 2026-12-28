/* วิริยะ ID Plan 4.14 — แอปติดตามแผนพัฒนาตนเองรายบุคคล แบบหลายแผนต่อเนื่องหลายปี
 * โหมดสาธิต (API_URL ว่าง) เก็บข้อมูลใน localStorage • โหมดจริง เรียก Google Apps Script */
(function () {
  'use strict';
  const LP = window.PLAN, LIB = window.VIRIYA_LIB, CFG = window.VIRIYA_CONFIG || {};
  const DEMO = !CFG.API_URL;
  const OPEN = !DEMO && CFG.NO_PIN === true; /* ใช้ข้อมูลจริงใน Google Sheets โดยไม่ต้องใส่ PIN (ต้องตั้ง NO_PIN ใน Code.gs ด้วย) */
  const LS = { db: 'viriya-db', out: 'viriya-outbox', tok: 'viriya-token', keys: 'viriya-keys', today: 'viriya-today', dirk: 'viriya-dirk', plans: 'viriya-plans', cur: 'viriya-cur', set: 'viriya-settings' };
  const TABLES = ['taskStatus', 'english', 'weekly', 'quarter', 'ratings', 'meetings', 'exams', 'indlog', 'evidence', 'reflections', 'notes'];
  const LEGACY_ID = 'p2569', ALL_COLOR = '#14336B';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const ic = (n, cls) => `<svg class="i ${cls || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const clone = o => JSON.parse(JSON.stringify(o));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast('พื้นที่เก็บข้อมูลในเครื่องเต็ม', 'err'); return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------- วันที่ ---------- */
  const DAY = 864e5;
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const a = String(s).slice(0, 10).split('-').map(Number); return new Date(a[0], (a[1] || 1) - 1, a[2] || 1); };
  const today = () => { const o = DEMO ? store.get(LS.today, null) : null; return o ? parse(o) : new Date(new Date().toDateString()); };
  const todayIso = () => iso(today());
  const thDate = (s, long) => parse(s).toLocaleDateString('th-TH', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: '2-digit' });
  const thFull = s => parse(s).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' });
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  function addMonths(s, n) { const d = parse(s), t = new Date(d.getFullYear(), d.getMonth() + n, 1); t.setDate(Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); return iso(t); }
  const monthsSpan = (s, e) => { const a = parse(s), b = parse(e); return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1; };
  const beYear = s => parse(s).getFullYear() + 543;
  const byDate = (a, b) => String(a.date).localeCompare(String(b.date));
  const num = v => Number(v) || 0;
  /* ลิงก์ของ ผอ. และแบบสะท้อน ไม่ใช้สิทธิ์เจ้าของแผน แม้เปิดแบบไม่ใส่ PIN */
  const viaLink = () => /^#\/(peer|director\?.*\bk=)/.test(location.hash);
  const realTok = () => store.get(LS.tok, '');
  const tok = () => realTok() || (OPEN && !viaLink() ? 'open' : '');
  let oldGs = false; /* Code.gs ที่ใช้งานอยู่ยังเป็นรุ่นที่ต้องใส่ PIN */
  const has = v => v !== '' && v != null && !isNaN(Number(v));
  const sum = (a, f) => a.reduce((s, x) => s + num(f(x)), 0);
  const fmt = (n, d) => Number(n).toLocaleString('th-TH', { maximumFractionDigits: d == null ? 1 : d });

  /* ---------- คลังแผน ---------- */
  let PLANS = store.get(LS.plans, []);
  const savePlans = () => store.set(LS.plans, PLANS);
  function legacyPlan() {
    const L = LIB.legacy;
    return {
      id: LEGACY_ID, legacy: true, title: 'ID Plan ปีการศึกษา 2569–2570', short: 'แผน 2569–70', status: 'proposed', version: '1.0',
      start: LP.start, end: LP.end, created: '2026-12-09', profile: clone(LP.profile), domains: ['d2', 'd3', 'd4', 'd5'],
      goals: LP.goals.map(g => { const d = (window.PLAN_DETAIL || { goals: {} }).goals[g.id] || {}; return Object.assign({ domain: L.goalDomain[g.id], why: d.why || '', swotRefs: (d.swot || []).join(' '), method: (d.design || []).map(x => x[0] + ': ' + x[1]).join('\n'), benefit: (d.benefit || []).join('\n') }, g); }),
      indicators: LP.indicators.map(i => Object.assign({ series_key: i.id, minPct: L.minPct[i.id], minText: L.minText[i.id] }, i)),
      swot: window.PLAN_DETAIL ? clone(window.PLAN_DETAIL.swot) : null, milestones: clone(LP.milestones), tasks: window.PLAN_TASKS || [], monthTitles: LP.monthTitles.slice(),
      modules: { english: 1, weekly: 1, quarter: 1, meetings: 1, exams: 0, ratings: 1, peer: 1 }, successPct: 80, approvals: [], revisions: [], v411: 1, v414: 1
    };
  }
  function allPlans() {
    const own = PLANS.find(p => p.id === LEGACY_ID), base = legacyPlan();
    return [own ? Object.assign(base, own, { legacy: true }) : base].concat(PLANS.filter(p => p.id !== LEGACY_ID));
  }
  /* แผนที่ 1 ที่เคยบันทึกไว้ในรุ่นก่อน: เติมตัวชี้วัดใหม่ เปลี่ยนงาน Anki เป็น Duolingo และใช้วิสัยทัศน์จากแหล่งเดียว (ค่าที่ผู้ใช้แก้เองไม่ถูกทับ) */
  function upgradeLegacy() {
    const own = PLANS.find(p => p.id === LEGACY_ID); if (!own || !own.indicators || ['closed', 'archived'].includes(own.status)) return;
    if (!own.indicators.some(i => i.id === 'i15')) upgrade44(own);
    if (!own.indicators.some(i => i.id === 'i18')) upgrade45(own);
    if (!own.indicators.some(i => i.id === 'i20')) upgrade47(own);
    if (!own.v411) upgrade411(own);
    if (!own.v414) upgrade414(own);
  }
  /* 4.14: เลื่อนวันเริ่มแผนจาก 15 ธ.ค. 2569 เป็น 1 ม.ค. 2570 งานเดือนธันวาคมรวมกับมกราคม (ข้อความที่ผู้ใช้แก้เองไม่ถูกทับ รหัสงานคงเดิม งานที่ติ๊กไว้จึงไม่หาย) */
  function upgrade414(own) {
    const nw = legacyPlan(), O = window.PLAN_V413 || {};
    if (own.start === '2026-12-15') {
      const at = {}; nw.tasks.forEach((t, i) => (at[t.id] = i));
      own.start = nw.start;
      own.tasks = (own.tasks || []).filter(t => !(t.id === 'm0-G3-11' && t.t === O[t.id])).map(t => { const n = nw.tasks.find(x => x.id === t.id); t.m = Math.max(0, num(t.m) - 1); if (n) { if (O[t.id] === t.t) t.t = n.t; if (n.t === t.t) t.w = n.w; } return t; })
        .sort((a, b) => a.m - b.m || (a.m ? 0 : (at[a.id] == null ? 999 : at[a.id]) - (at[b.id] == null ? 999 : at[b.id])));
      if ((own.monthTitles || []).length) { const m = own.monthTitles.slice(1); if (m[0] === 'เริ่มเก็บข้อมูล') m[0] = nw.monthTitles[0]; own.monthTitles = m; }
      if (['approved', 'active'].includes(own.status)) { const v = String(own.version || '1.0').split('.'); own.version = v[0] + '.' + (num(v[1]) + 1); own.revisions = (own.revisions || []).concat([{ ver: own.version, date: todayIso(), reason: 'เลื่อนวันเริ่มแผนให้ตรงกับวันที่เริ่มทำจริง', changes: ['วันเริ่มแผน: 15 ธ.ค. 2569 → 1 ม.ค. 2570', 'งานเดือนธันวาคม 2569 รวมกับเดือนมกราคม 2570'], ack: '' }]); }
    }
    own.v414 = 1; savePlans();
  }
  /* 4.11: ใช้เกมกับ ม.1 เท่านั้น ข้อสอบคู่ขนาน และทยอยเขียนรายงาน (แก้เฉพาะข้อความที่ยังตรงกับรุ่นก่อนทุกตัวอักษร) */
  function upgrade411(own) {
    const nw = legacyPlan(), OLD = {"m0-ALL-0": "ให้คะแนนตนเองครั้งแรก ได้แก่ คุณลักษณะการเรียนรู้ 4 ข้อ (ส่วนที่ 2 ตอนที่ 3) และความมั่นใจ 4 สถานการณ์ (G4)", "m0-G1-5": "ร่างแบบทดสอบ 30 ข้อ (เลือกจากแบบทดสอบท้ายหน่วยที่ 11–20 หน่วยละ 3 ข้อ)", "m0-G1-7": "ทาบทามผู้เชี่ยวชาญ 3 ท่าน (ครูบาลี 1 ท่าน ด้านวัดผล 1 ท่าน ด้านการสอน/เทคโนโลยี 1 ท่าน)", "m0-G1-d8": "เค้าโครงวิจัย • หนังสือขออนุญาต • ร่างเครื่องมือ 2 ชุด", "m1-G1-15": "ส่งเครื่องมือให้ผู้เชี่ยวชาญตรวจ", "m1-G1-16": "คำนวณ IOC ปรับข้อที่ได้ต่ำกว่า 0.50 แล้วทดลองใช้กับ ม.2 ที่เรียนเนื้อหานี้แล้ว เพื่อหาค่าความยาก อำนาจจำแนก และความเชื่อมั่น", "m2-G1-34": "ตรวจข้อมูลเกมทุกวันศุกร์", "m2-G1-35": "ปรับการสอนหน่วยถัดไปตามข้อที่นักเรียนผิดมาก", "m2-G1-d37": "บันทึกหลังสอน 4 หน่วย • รายการปรับปรุง", "m3-G1-51": "ตามเก็บรูปที่ขาดสอบภายใน 1 สัปดาห์", "m3-G1-52": "กรอกข้อมูลทั้งหมดลงไฟล์เดียว (ใช้รหัสแทนชื่อ) และตรวจข้อมูลหาย", "m3-G1-d53": "คะแนนหลังเรียน • ผลแบบสอบถามความพึงพอใจ • ไฟล์ข้อมูลครบ", "m4-G1-66": "วิเคราะห์ด้วย JASP หรือ Excel ได้แก่ ค่าเฉลี่ย ส่วนเบี่ยงเบนมาตรฐาน dependent t-test ร้อยละผู้เล่นเกม และสหสัมพันธ์ระหว่างจำนวนครั้งที่เล่นกับคะแนน", "m4-G1-d69": "ตารางผลการวิเคราะห์ (คะแนนก่อน–หลัง ค่าพัฒนาการ ความพึงพอใจ) • ร่างบทที่ 4", "m5-G1-77": "บทที่ 1 และบทที่ 3 (ปรับจากเค้าโครง)", "m5-G1-78": "บทที่ 2 (จากตารางสรุปเอกสาร 8 เรื่อง)", "m5-G1-79": "บทที่ 5 สรุป อภิปรายผล ข้อเสนอแนะ", "m12-ALL-164": "ให้คะแนนคุณลักษณะการเรียนรู้ 4 ข้อครั้งสุดท้าย"};
    (own.tasks || []).forEach(t => { const n = nw.tasks.find(x => x.id === t.id); if (n && OLD[t.id] === t.t) t.t = n.t; });
    const g = (own.goals || []).find(x => x.id === 'G1'), n = nw.goals.find(x => x.id === 'G1'), was = /[^\n]*และทดลองใช้เพื่อหาค่าความยาก[^\n]*/;
    if (g && n && was.test(g.method || '')) { const L = n.method.split('\n'), i = L.findIndex(x => /ตรวจความตรงด้วย IOC/.test(x)); if (i >= 0) g.method = g.method.replace(was, () => L.slice(i, i + 3).join('\n')); }
    own.v411 = 1; savePlans();
  }
  /* 4.7: คณะที่ปรึกษา 6 ที่นั่ง + แก้ข้อความที่ขัดกัน (แก้เฉพาะข้อความที่ยังตรงกับรุ่นก่อนทุกตัวอักษร) */
  function upgrade47(own) {
    const nw = legacyPlan(), ni = nw.indicators.find(i => i.id === 'i20'), at = own.indicators.findIndex(i => i.id === 'i14'), OLD = {"m0-G4-13": "เขียนรายชื่อผู้ที่จะเชิญเป็นคณะที่ปรึกษา 5 บทบาท และร่างข้อความขอความช่วยเหลือ 1 หน้า", "m3-G4-62": "ให้ผู้ร่วมประชุม 3 คนตอบแบบสะท้อน (ภาคผนวก ข)", "m12-ALL-163": "รวบรวมตัวชี้วัดทั้ง 15 ตัว (ข้อ 8) แล้วตัดสินผลตามเกณฑ์", "m0-G1-4": "ทำหนังสือขออนุญาต ผอ.", "m1-G1-16": "คำนวณ IOC ปรับข้อที่ได้ต่ำกว่า 0.50"};
    own.indicators.splice(at < 0 ? own.indicators.length : at, 0, ni);
    (own.tasks || []).forEach(t => { const n = nw.tasks.find(x => x.id === t.id); if (n && OLD[t.id] === t.t) t.t = n.t; });
    (own.goals || []).forEach(g => { const n = nw.goals.find(x => x.id === g.id); if (!n) return; if (g.id === 'G4' && g.target === 'นำประชุมกลุ่มวิชา ≥ 10 ครั้ง • นำเสนอ 2 ครั้ง • ความมั่นใจเพิ่ม ≥ 2 ระดับ') { g.target = n.target; if (g.min === 'นำประชุม 8 ครั้ง และนำเสนอ 1 ครั้ง') g.min = n.min; } if (g.id === 'G4' && /5 บทบาท:/.test(g.method || '') || g.id === 'G1' && /IOC ผู้เชี่ยวชาญ 3 ท่าน\)/.test(g.method || '')) g.method = n.method; });
    if (['approved', 'active'].includes(own.status)) { const v = String(own.version || '1.0').split('.'); own.version = v[0] + '.' + (num(v[1]) + 1); own.revisions = (own.revisions || []).concat([{ ver: own.version, date: todayIso(), reason: 'เพิ่มการติดตามคณะที่ปรึกษาส่วนตัวให้ครบ 6 ที่นั่ง', changes: [`เพิ่มตัวชี้วัด “${ni.name}”: ${ni.target}`], ack: '' }]); }
    savePlans();
  }
  /* 4.5: ภาษาอังกฤษเป็นแผนระยะยาว วัดจากวันเรียน ด่าน และ Score ที่มีภาพหน้าจอ (ข้อความที่ผู้ใช้เขียนเองไม่ถูกทับ) */
  function upgrade45(own) {
    const nw = legacyPlan(), out = [], g3 = nw.indicators.filter(i => i.goal === 'G3'), old = own.indicators.filter(i => i.goal === 'G3');
    own.indicators.forEach(i => { if (i.goal !== 'G3') out.push(i); else if (i === old[0]) out.push(...g3); });
    own.indicators = out.some(i => i.id === 'i18') ? out : out.concat(g3);
    const nt = {}; nw.tasks.forEach(t => (nt[t.id] = t.t));
    (own.tasks || []).forEach(t => { if (nt[t.id] && (/-G3-/.test(t.id) && /EF SET|ฝึกประจำวัน|คู่ฝึก|บทคัดย่อ|วันละ 1 ชม|ชั่วโมง|Duolingo|Anki|คำใหม่|ผลสอบครั้งที่|บันทึกการฝึกสนทนา|ยังไม่ถึง A1|ตารางบันทึกเวลา/.test(t.t) || /1[46] ตัว/.test(t.t))) t.t = nt[t.id]; });
    (own.milestones || []).forEach(m => { const n = nw.milestones.find(x => x.id === m.id); if (n && /EF SET/.test(m.title)) m.title = n.title; });
    (own.goals || []).forEach(g => { const n = nw.goals.find(x => x.id === g.id); if (n && g.id === 'G3' && /EF SET/.test(g.target)) Object.assign(g, { full: n.full, target: n.target, min: n.min, why: n.why, swotRefs: n.swotRefs, method: n.method, benefit: n.benefit }); });
    if ((own.monthTitles || [])[7] === 'ร่างบทที่ 2 เริ่มอ่านบทคัดย่อภาษาอังกฤษ') own.monthTitles[7] = nw.monthTitles[7];
    if (own.swot && /วันละ 1 ชั่วโมง/.test(JSON.stringify(own.swot))) own.swot = nw.swot;
    if (own.modules) own.modules.exams = 0;
    if (own.status === 'approved') { const v = String(own.version || '1.0').split('.'); own.version = v[0] + '.' + (num(v[1]) + 1); own.revisions = (own.revisions || []).concat([{ ver: own.version, date: todayIso(), reason: 'ปรับเป้าหมายภาษาอังกฤษให้ตรงกับเวลาเรียนจริงช่วงเย็น', changes: old.map(i => `ยกเลิกตัวชี้วัด “${i.name}”`).concat(g3.map(i => `ใช้ตัวชี้วัด “${i.name}”: ${i.target}`)), ack: '' }]); }
    savePlans();
  }
  function upgrade44(own) {
    const nw = legacyPlan(), ni = id => nw.indicators.find(i => i.id === id), out = [];
    own.indicators.forEach(i => { if (i.id === 'i9') { out.push(ni('i17')); return; } out.push(i); if (i.id === 'i3') out.push(ni('i15'), ni('i16')); });
    ['i15', 'i16', 'i17'].forEach(id => { if (!out.some(i => i.id === id)) out.push(ni(id)); });
    own.indicators = out;
    const nt = {}; nw.tasks.forEach(t => (nt[t.id] = t.t));
    (own.tasks || []).forEach(t => { if (nt[t.id] && /Anki|คำศัพท์|คำใหม่|14 ตัว|^ตารางบันทึกเวลา$|ตามตารางในข้อ|^ทุกวันอาทิตย์นับชั่วโมงสะสม$|^สอบ EF SET ครั้งที่ 2|^ผลสอบครั้งที่ 1|^คะแนนหลังเรียน •|^ตารางผลการวิเคราะห์ •/.test(t.t)) t.t = nt[t.id]; });
    (own.goals || []).forEach(g => { const n = nw.goals.find(x => x.id === g.id); if (!n) return; if (g.id === 'G3' && /คำ •/.test(g.target)) { g.target = n.target; if (/คำ/.test(g.min)) g.min = n.min; } if (g.id === 'G1' && /^รายงานวิจัย 5 บท/.test(g.target)) g.target = n.target; if (/Anki|ทบทวนคำศัพท์/.test(g.method || '')) g.method = n.method; });
    if (own.profile && (!own.profile.vision || /^เป็นครูนักวิจัยที่ใช้ข้อมูลพัฒนาผู้เรียน/.test(own.profile.vision))) own.profile.vision = LP.profile.vision;
    if (own.swot && /ทบทวนคำศัพท์/.test(JSON.stringify(own.swot))) own.swot = nw.swot;
    savePlans();
  }
  const planById = id => allPlans().find(p => p.id === id);
  function pst(p) { const s = (p && p.status) || 'draft'; return s === 'approved' && today() >= parse(p.start) ? 'active' : s; }
  const stBadge = p => { const s = LIB.status[pst(p)] || LIB.status.draft; return `<span class="sb ${s[1]}">${s[0]}${simApproved(p) ? ' (จำลอง)' : ''}</span>`; };
  const planName = p => esc(p.short || p.title);
  const hasPending = id => outbox.some(o => o.action === 'savePlan' && o.plan.id === id);
  function savePlan(p, opt) {
    opt = opt || {};
    p.updated = new Date().toISOString();
    if (p.status === 'active') p.status = 'approved';
    const c = clone(p); delete c.legacy;
    const i = PLANS.findIndex(x => x.id === p.id); if (i >= 0) PLANS[i] = c; else PLANS.push(c);
    savePlans();
    if (!DEMO && !opt.local) { outbox = outbox.filter(o => !(o.action === 'savePlan' && o.plan.id === p.id)); outbox.push({ action: 'savePlan', plan: c }); store.set(LS.out, outbox); flush(); }
    if (p.id === curId) bindPlan(p.id);
  }
  function removePlan(id) {
    PLANS = PLANS.filter(p => p.id !== id); savePlans();
    if (!DEMO) { outbox = outbox.filter(o => !(o.action === 'savePlan' && o.plan.id === id)); outbox.push({ action: 'deletePlan', id }); store.set(LS.out, outbox); flush(); }
    if (id === curId) bindPlan(defaultPlanId());
  }

  /* ---------- ฐานข้อมูลในเครื่อง (ทุกแผน) + มุมมองเฉพาะแผนที่เลือก ---------- */
  const emptyDb = () => { const o = {}; TABLES.forEach(t => (o[t] = [])); return o; };
  let FULL = Object.assign(emptyDb(), store.get(LS.db, {}));
  let db = emptyDb();
  let outbox = store.get(LS.out, []), flushing = false;
  const pidOf = r => r.plan_id || LEGACY_ID;
  const saveDb = () => store.set(LS.db, FULL);
  function bindData() { db = {}; TABLES.forEach(t => (db[t] = (FULL[t] || []).filter(r => pidOf(r) === curId))); }
  /* งาน “ผลงานเมื่อสิ้นเดือน” ที่เป็นเรื่องเดียวกับจุดส่งงาน ★: ส่งที่เดียว นับทั้งสองที่ */
  const TWINS = { 'm3-G2-d56': 'ms-topic', 'm5-G1-d81': 'ms-report', 'm6-G1-d95': 'ms-present1', 'm6-G2-d99': 'ms-lit30', 'm6-G3-d102': 'ms-efset2', 'm9-G2-d127': 'ms-ch13', 'm11-G4-d150': 'ms-present2', 'm12-G3-d158': 'ms-efset3' };
  Object.keys(TWINS).forEach(k => (TWINS[TWINS[k]] = k));
  const twinOf = id => TWINS[id] || null;
  const isDone = id => { const tw = twinOf(id); return db.taskStatus.some(r => (String(r.id) === String(id) || (tw && r.id === tw)) && (r.done === true || num(r.done) === 1)); };
  function setDone(id, on) { [id, twinOf(id)].filter(Boolean).forEach(x => put('taskStatus', { id: x, done: on ? 1 : 0, done_at: on ? todayIso() : '' }, true)); }

  let P, TASKS = [], GOAL_IDS = [], START, END, NM = 12, TOTAL_WEEKS = 1, curId = null;
  const M = k => !!(P.modules && num(P.modules[k]));
  function defaultPlanId() {
    const rank = { active: 0, approved: 1, proposed: 2, changes: 3, closed: 4, archived: 5, draft: 6 };
    return allPlans().filter(p => p.status !== 'template').sort((a, b) => (rank[pst(a)] - rank[pst(b)]) || String(b.start).localeCompare(String(a.start)))[0].id;
  }
  function bindPlan(id, temp) {
    if (!temp) upgradeLegacy();
    const ps = allPlans().filter(p => p.status !== 'template');
    const p = ps.find(x => x.id === id) || ps.find(x => x.id === defaultPlanId());
    P = p; curId = p.id; TASKS = p.tasks || []; GOAL_IDS = p.goals.map(g => g.id);
    START = parse(p.start); END = parse(p.end); NM = Math.max(1, monthsSpan(p.start, p.end)); TOTAL_WEEKS = Math.max(1, weekNo(END));
    bindData();
    if (!temp) { store.set(LS.cur, curId); const b = $('#psw'); if (b) b.innerHTML = `<span>${planName(p)}</span><em>${(LIB.status[pst(p)] || LIB.status.draft)[0]}</em><svg class="psw-v" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>`;
      const np = $('#navPlan'); if (np) np.textContent = `(${beYear(p.start)}–${beYear(p.end)})`;
      const nm = $('#navMemo'); if (nm) nm.href = '#/memo/' + p.id; }
  }
  function withPlan(id, fn) { const prev = curId; bindPlan(id, true); try { return fn(); } finally { bindPlan(prev, true); } }
  const monthIdx = d => Math.max(0, Math.min(NM - 1, (d.getFullYear() - START.getFullYear()) * 12 + d.getMonth() - START.getMonth()));
  const monthLabel = i => { const d = new Date(START.getFullYear(), START.getMonth() + i, 1); return d.toLocaleDateString('th-TH', { month: 'short' }) + ' ' + pad((d.getFullYear() + 543) % 100); };
  const monthTitle = i => (P.monthTitles || [])[i] || '';
  const weekNo = d => Math.floor((d - START) / (7 * DAY)) + 1;
  const NQ = () => P.legacy ? 4 : Math.max(1, Math.ceil(NM / 3));
  const quarterOf = m => P.legacy ? (m <= 2 ? 1 : m <= 5 ? 2 : m <= 8 ? 3 : 4) : Math.min(NQ(), Math.floor(m / 3) + 1);
  const elapsed = () => Math.max(0, Math.min(1, (today() - START) / (END - START)));

  /* ---------- เชื่อมต่อเซิร์ฟเวอร์ ---------- */
  async function api(action, payload) {
    const body = Object.assign({ action, token: tok() }, payload || {});
    let res;
    try {
      res = await fetch(CFG.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' });
    } catch (e) {
      if (action !== 'summary') throw new Error('NET');
      try { res = await fetch(CFG.API_URL + '?' + new URLSearchParams({ action, k: body.k })); } catch (e2) { throw new Error('NET'); }
    }
    let j; try { j = await res.json(); } catch (e) { throw new Error('เซิร์ฟเวอร์ตอบกลับไม่ถูกต้อง'); }
    if (!j.ok) { if (j.error === 'AUTH') { const had = realTok(); store.del(LS.tok); if (OPEN && had && body.token === had && !viaLink()) return api(action, Object.assign({}, payload, { token: 'open' })); if (OPEN && !viaLink()) oldGs = true; } throw new Error(j.error || 'เกิดข้อผิดพลาด'); }
    if (body.token === 'open' && action !== 'login') oldGs = false;
    return j.data;
  }
  const BUSY = /มากเกินไป|ตอบกลับไม่ถูกต้อง|lock|timed? ?out|หมดเวลา/i;
  const LOCAL = 'viriya-local', LINKED = 'viriya-linked';
  const rowCount = d => TABLES.reduce((n, t) => n + ((d && d[t]) || []).length, 0);
  async function apiTry(action, payload) {
    for (let i = 0; ; i++) { try { return await api(action, payload); } catch (e) { if (i >= 4 || !(e.message === 'NET' || BUSY.test(e.message))) throw e; await new Promise(r => setTimeout(r, e.message === 'NET' ? 3000 : 20000)); } }
  }
  /* ย้ายหรือนำเข้าข้อมูลทั้งชุดขึ้น Google Sheets: ส่งซ้ำได้ ไม่เกิดแถวซ้ำ */
  async function pushAll(rows, plans, say) {
    const total = rowCount(rows) + plans.length; let n = 0; const tick = k => { n += k; if (say) say(Math.min(n, total), total); };
    for (const t of TABLES) {
      let list = rows[t] || [];
      if (t === 'reflections') { tick(list.length); continue; } /* แบบสะท้อนรับจากผู้ตอบเท่านั้น */
      if (t === 'evidence') {
        const pics = list.filter(e => /^data:image/.test(e.thumb || '')); list = list.filter(e => !pics.includes(e));
        for (const e of pics) { await apiTry('uploadEvidence', { id: e.id, dataUrl: e.thumb, name: (e.title || 'หลักฐาน') + '.jpg', task: e.task || '', title: e.title, goal: e.goal, ind: e.ind || '', date: e.date, plan_id: pidOf(e), priv: isPriv(e) ? 1 : '' }); tick(1); }
      }
      for (let i = 0; i < list.length; i += 100) { const part = list.slice(i, i + 100); await apiTry('bulk', { table: t, rows: part }); tick(part.length); }
    }
    for (const p of plans) { const c = clone(p); delete c.legacy; await apiTry('savePlan', { plan: c }); tick(1); }
  }
  function moveSheet() {
    const L = store.get(LOCAL, null); if (!L) return;
    openSheet('พบข้อมูลเดิมในเครื่องนี้', `<p>ก่อนเชื่อมฐานข้อมูล เครื่องนี้มีข้อมูลโหมดสาธิต <b>${rowCount(L.db)} รายการ</b> แอปเก็บสำเนาไว้ให้แล้ว ต้องการย้ายขึ้น Google Sheets ไหม</p>
      <p class="meta">ถ้าเป็นข้อมูลตัวอย่างหรือข้อมูลที่ลองเล่น ไม่ต้องย้าย · ภาพหลักฐานที่ย้ายเป็นภาพย่อ · แบบสะท้อนจากผู้อื่นไม่ถูกย้าย</p>
      <p class="mv-p" id="mv-p" role="status" hidden></p>
      <div class="btns"><button class="btn saf" data-act="mvup">${ic('cloud')}ย้ายขึ้น Google Sheets</button><button class="btn sec" data-act="close-sheet">ไว้ก่อน</button></div>`);
  }
  async function flush() {
    if (DEMO || flushing || !outbox.length || !navigator.onLine) { if (!DEMO && outbox.length) setSync('off'); return; }
    flushing = true; setSync('busy');
    while (outbox.length) {
      const it = outbox[0], drop = () => { outbox = outbox.filter(o => o !== it); store.set(LS.out, outbox); }; /* ระหว่างรอ คิวอาจเปลี่ยน จึงลบเฉพาะรายการที่ส่งแล้ว */
      try { await api(it.action, it); drop(); }
      catch (e) {
        if (e.message === 'NET') { setSync('off'); break; }
        if (e.message === 'AUTH') { setSync('auth'); break; }
        if (BUSY.test(e.message)) { setSync('off'); setTimeout(flush, 20000); break; } /* เซิร์ฟเวอร์ไม่ว่าง: เก็บคิวไว้ส่งใหม่ */
        drop(); toast('บันทึกไม่สำเร็จ: ' + e.message, 'err');
      }
    }
    flushing = false; if (!outbox.length) setSync('ok');
  }
  function put(table, row, upsert) {
    row.id = row.id || uid(table.slice(0, 2));
    row.ts = new Date().toISOString();
    row.plan_id = row.plan_id || curId;
    const a = FULL[table], i = a.findIndex(r => String(r.id) === String(row.id));
    if (i >= 0) a[i] = Object.assign(a[i], row); else a.push(row);
    saveDb(); bindData();
    if (!DEMO) { outbox.push({ action: upsert || i >= 0 ? 'upsert' : 'add', table, row }); store.set(LS.out, outbox); flush(); }
    return row;
  }
  function del(table, id) {
    FULL[table] = FULL[table].filter(r => String(r.id) !== String(id)); saveDb(); bindData();
    if (!DEMO) { outbox.push({ action: 'remove', table, id }); store.set(LS.out, outbox); flush(); }
  }
  function mergeMeta(p, r) {
    p.status = r.status || p.status; p.approvals = r.approvals || []; p.dkey = r.dkey || ''; p.proposed_at = r.proposed_at || p.proposed_at;
    (p.revisions || []).forEach(v => { const a = (r.acks || []).find(x => x.ver === v.ver); if (a) v.ack = a.date; });
    return p;
  }
  function mergeServerPlans(rows) {
    const out = [];
    (rows || []).forEach(r => {
      const loc = PLANS.find(p => p.id === r.id);
      let p = loc && hasPending(r.id) ? loc : r.def ? r.def : loc || (r.id === LEGACY_ID ? { id: LEGACY_ID } : null);
      if (p) { const st = p.status; const m = mergeMeta(clone(p), r); if (loc && hasPending(r.id)) m.status = st; out.push(m); }
    });
    PLANS.forEach(p => { if (!out.some(x => x.id === p.id) && hasPending(p.id)) out.push(p); });
    PLANS = out; savePlans();
    if (!(rows || []).some(r => r.id === LEGACY_ID && r.def)) savePlan(planById(LEGACY_ID));
  }
  async function syncAll() {
    if (DEMO) { setSync('demo'); return; }
    const r = route();
    if (r.name === 'peer') return;
    try {
      if (r.name === 'director' && !tok()) {
        const k = r.q.get('k') || store.get(LS.dirk, '');
        if (!k) return;
        store.set(LS.dirk, k); setSync('busy');
        const d = await api('summary', { k });
        const base = d.plan && d.plan.def ? d.plan.def : d.plan_id === LEGACY_ID ? legacyPlan() : null;
        if (!base) throw new Error('ไม่พบแผน');
        PLANS = [mergeMeta(Object.assign(base.legacy ? legacyPlan() : {}, base), d.plan || {})];
        FULL = Object.assign(emptyDb(), d.data); window.DIR_CLOSED = !!d.closed; upgradeLegacy(); bindPlan(d.plan_id, true);
      } else {
        if (!tok()) return;
        setSync('busy'); await flush();
        const d = await api('getAll');
        /* เชื่อมครั้งแรก: เก็บข้อมูลโหมดสาธิตไว้ก่อน ไม่ให้ข้อมูลจากเซิร์ฟเวอร์ทับหาย */
        const first = !store.get(LINKED), had = first && rowCount(FULL) + PLANS.length > 0 && rowCount(FULL) > 0;
        if (had && !store.set(LOCAL, { db: FULL, plans: PLANS })) download('viriya-idplan-ก่อนเชื่อม-' + todayIso() + '.json', { kind: 'viriya-backup', version: 2, exported: new Date().toISOString(), plans: PLANS, db: FULL });
        if (first) { store.set(LINKED, 1); if (had) { PLANS = []; setTimeout(moveSheet, 400); } }
        const rows = d._plans; if (d._settings) store.set(LS.set, d._settings);
        delete d._plans; delete d._settings;
        FULL = Object.assign(emptyDb(), d); saveDb();
        mergeServerPlans(rows); bindPlan(store.get(LS.cur, curId));
        const lg = (rows || []).find(x => x.id === LEGACY_ID), my = PLANS.find(x => x.id === LEGACY_ID);
        if (lg && lg.def && my && my.v414 && !lg.def.v414 && !['closed', 'archived'].includes(my.status)) savePlan(planById(LEGACY_ID)); /* ส่งแผนที่เลื่อนวันเริ่มแล้วขึ้น Sheets */
      }
      setSync('ok'); render();
    } catch (e) {
      setSync(e.message === 'AUTH' ? 'auth' : 'off');
      if (e.message === 'AUTH') render(); else if (e.message !== 'NET') toast(e.message, 'err');
    }
  }
  function setSync(s) {
    const el = $('#sync'); if (!el) return;
    const t = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    const m = { demo: ['demo', 'โหมดสาธิต'], busy: ['', 'กำลังซิงก์…'], ok: ['ok', 'ซิงก์แล้ว ' + t], off: ['err', outbox.length ? `ออฟไลน์ · รอส่ง ${outbox.length}` : 'ออฟไลน์'], auth: ['err', OPEN ? 'ยังไม่บันทึกลง Sheets' : 'กรุณาเข้าสู่ระบบ'] }[s];
    el.className = 'sync ' + m[0]; el.innerHTML = ic('cloud') + '<span>' + m[1] + '</span>';
  }
  window.addEventListener('online', flush);

  /* ---------- การคำนวณ ---------- */
  const engHours = () => sum(db.english, r => r.minutes) / 60;
  const engWords = () => sum(db.english, r => r.words);
  /* ส่งด่าน Duolingo รายวัน: แถวใน english (lessons) + ภาพในหลักฐาน (task = duo:วันที่) นับเฉพาะวันที่มีภาพ; raw = นับทุกวัน */
  const isDD = () => P.indicators.some(i => i.kind === 'duoday' || i.kind === 'duoles' || i.source === 'duo_days' || i.source === 'duo_lessons');
  const isDay = e => /^duo:/.test(String(e.task || ''));
  const d10 = r => String(r.date).slice(0, 10);
  const duoEv = () => new Set(db.evidence.filter(isDay).map(e => String(e.task).slice(4)));
  const duoRow = d => db.english.find(r => d10(r) === d && num(r.lessons) > 0);
  function duoStat(raw) { const ev = duoEv(), rs = db.english.filter(r => num(r.lessons) > 0 && (raw || ev.has(d10(r)))); return { days: new Set(rs.map(d10)).size, les: sum(rs, r => r.lessons) }; }
  function streak() {
    const days = new Set(db.english.filter(r => num(r.minutes) > 0 || num(r.lessons) > 0).map(d10));
    let d = today(), n = 0;
    if (!days.has(iso(d))) d = new Date(d - DAY);
    while (days.has(iso(d))) { n++; d = new Date(d - DAY); }
    return n;
  }
  const indLog = id => db.indlog.filter(r => r.ind === id).sort(byDate);
  const latestInd = id => { const a = indLog(id); return a.length ? num(a[a.length - 1].value) : null; };
  const latestExam = () => db.exams.slice().sort(byDate).pop();
  const confItems = () => P.confidenceItems || LP.confidenceItems;
  const hbrItems = () => P.hbrItems || LP.hbrItems;
  const execItems = () => P.legacy && window.MODELS ? MODELS.comp.map(x => x[1]) : [];
  function ratingSeries(kind) {
    const g = {};
    db.ratings.filter(r => r.kind === kind).forEach(r => { const d = String(r.date).slice(0, 10); (g[d] = g[d] || {})[r.item] = num(r.score); });
    return Object.keys(g).sort().map(d => { const v = Object.values(g[d]); return { date: d, items: g[d], avg: v.reduce((a, b) => a + b, 0) / v.length }; });
  }
  function reflectionByQuarter() {
    const q = {};
    db.reflections.forEach(r => { const v = []; for (let i = 1; i <= 12; i++) if (num(r['i' + i])) v.push(num(r['i' + i])); if (v.length) (q[r.quarter] = q[r.quarter] || []).push(v.reduce((a, b) => a + b) / v.length); });
    return Object.keys(q).sort().map(k => ({ quarter: k, n: q[k].length, avg: q[k].reduce((a, b) => a + b) / q[k].length }));
  }
  /* ตัวชี้วัดแบบเดิมของแผนที่ 1 (kind) และแบบทั่วไป 4 ชนิด (type) */
  /* Score ครั้งนั้นมีภาพยืนยันไหม: ภาพวันเดียวกัน หรือผลงานสิ้นเดือนของเดือนเดียวกัน */
  const duoShot = (id, r) => db.evidence.some(e => (e.ind === id && d10(e) === d10(r)) || (IND_TASKS.i17.includes(String(e.task)) && d10(e).slice(0, 7) === d10(r).slice(0, 7)));
  function legacyInd(ind, raw) {
    if (ind.kind === 'duoday' || ind.kind === 'duoles') { const k = ind.kind === 'duoday' ? 'days' : 'les', all = duoStat(true)[k], v = raw ? all : duoStat()[k], w = all - v; return { cur: `${fmt(v, 0)} ${ind.unit}${w > 0 ? ` (รอภาพ ${fmt(w, 0)})` : ''}`, pct: v / (ind.goalVal || 1), v }; }
    if (ind.kind === 'duo' && ind.gain) { const al = indLog(ind.id), l = raw ? al : al.filter(r => duoShot(ind.id, r)), wt = al.length - l.length; if (!al.length) return { cur: 'ยังไม่บันทึก', pct: 0, v: null }; if (!l.length) return { cur: `${fmt(al[al.length - 1].value, 0)} (รอภาพ)`, pct: 0, v: null }; const b = num(l[0].value), v = num(l[l.length - 1].value); return { cur: (l.length < 2 ? `ตั้งต้น ${fmt(b, 0)}` : `${fmt(b, 0)} → ${fmt(v, 0)} (${v >= b ? '+' : ''}${fmt(v - b, 0)})`) + (wt ? ` · รอภาพ ${wt}` : ''), pct: Math.max(0, (v - b) / (ind.goalVal || 10)), v }; }
    if (ind.kind === 'ms') { const d = isDone(ind.ms); return { cur: d ? 'สำเร็จแล้ว' : 'ยังไม่ถึง', pct: d ? 1 : 0, v: d ? 1 : 0 }; }
    if (ind.kind === 'manual') { const v = latestInd(ind.id); if (v == null) return { cur: 'ยังไม่บันทึก', pct: 0, v: null }; return { cur: fmt(v) + ' ' + ind.unit, pct: v / ind.goalVal, v }; }
    if (ind.kind === 'duo') { const v = latestInd(ind.id); return v == null ? { cur: 'ยังไม่บันทึก', pct: 0, v: null } : { cur: `${fmt(v, 0)} (${duoStage(v)})`, pct: v / (ind.goalVal || 30), v }; }
    if (ind.kind === 'gain') { const n = gainOf(ind.id); if (!n) return { cur: 'ยังไม่บันทึก', pct: 0, v: null }; if (!has(n.post)) return { cur: `ก่อนเรียน ${fmt(n.pre)}/${fmt(n.full)} · รอหลังเรียน`, pct: 0, v: null }; return { cur: `${fmt(n.pre)} → ${fmt(n.post)} (พัฒนาการ ${fmt(n.g, 2)})`, pct: n.g > 0 ? n.g / (ind.goalVal || 0.3) : 0, v: n.g }; }
    if (ind.kind === 'board') { const n = consults().length; return { cur: n + ' ครั้ง', pct: n / (ind.goalVal || 8), v: n }; }
    switch (ind.id) {
      case 'i7': { const h = engHours(); return { cur: fmt(h) + ' ชม.', pct: h / (ind.goalVal || 200), v: h }; }
      case 'i9': { const w = engWords(); return { cur: fmt(w, 0) + ' คำ', pct: w / 1000, v: w }; }
      case 'i11': { const n = db.meetings.length; return { cur: n + ' ครั้ง', pct: n / (ind.goalVal || 10), v: n }; }
      case 'i8': { const e = latestExam(); if (!e) return { cur: 'ยังไม่สอบ', pct: 0, v: null }; const i = Math.max(0, LP.cefr.indexOf(e.level)); return { cur: e.level + (e.score ? ` (${e.score})` : ''), pct: i / 2, v: i }; }
      case 'i12': { const s = ratingSeries('conf'); if (!s.length) return { cur: 'ยังไม่ประเมิน', pct: 0, v: null }; const d = s[s.length - 1].avg - s[0].avg; return { cur: `${fmt(s[0].avg)} → ${fmt(s[s.length - 1].avg)} (${d >= 0 ? '+' : ''}${fmt(d)})`, pct: d / 2, v: s[s.length - 1].avg }; }
      case 'i13': { const q = reflectionByQuarter(); if (!q.length) return { cur: 'ยังไม่มีผล', pct: 0, v: null }; const f = q[0].avg, l = q[q.length - 1].avg; return { cur: q.length > 1 ? `${fmt(f, 2)} → ${fmt(l, 2)}` : `ตั้งต้น ${fmt(f, 2)} (ไตรมาส ${q[0].quarter})`, pct: q.length > 1 && l > f ? 1 : 0, v: l }; }
      case 'i14': { const s = ratingSeries('hbr'); if (!s.length) return { cur: 'ยังไม่ประเมิน', pct: 0, v: null }; const lo = x => Math.min.apply(null, Object.values(x.items)), b = lo(s[0]), mn = lo(s[s.length - 1]); return { cur: s.length > 1 ? `ต่ำสุด ${b} → ${mn}` : `ตั้งต้น ต่ำสุด ${mn}`, pct: mn >= 4 ? 1 : Math.max(0, (mn - b) / (4 - b)), v: mn }; }
    }
    return { cur: '–', pct: 0, v: null };
  }
  /* Duolingo Score (0–160) เทียบ CEFR ตามเอกสารของ Duolingo */
  const DUO = [[130, 'C1–C2'], [115, 'B2 ตอนปลาย'], [100, 'B2 ตอนต้น'], [80, 'B1 ตอนปลาย'], [60, 'B1 ตอนต้น'], [30, 'A2'], [20, 'A1 ตอนปลาย'], [10, 'A1 ตอนต้น'], [0, 'A1 แรกเริ่ม']];
  const duoStage = v => (DUO.find(x => v >= x[0]) || DUO[8])[1];
  const duoInd = () => P.indicators.find(i => i.kind === 'duo');
  /* คะแนนก่อน–หลังเรียน: เก็บ 1 แถวต่อแผน รายละเอียดเป็น JSON ใน note; g = (หลัง − ก่อน) ÷ (เต็ม − ก่อน) */
  function gainOf(id) {
    const x = indLog(id).pop(); if (!x) return null; let n; try { n = JSON.parse(x.note); } catch (e) { return null; }
    if (!n || !has(n.pre)) return null; n.row = x; n.full = num(n.full) || 30; n.pre = num(n.pre);
    if (has(n.post)) { n.post = num(n.post); n.g = n.full > n.pre ? (n.post - n.pre) / (n.full - n.pre) : 0; n.g = Math.round(n.g * 1000) / 1000; }
    return n;
  }
  const noteText = x => { if (String(x.note || '')[0] !== '{') return x.note || ''; try { const n = JSON.parse(x.note); return has(n.pre) ? `นักเรียน ${n.n || '–'} รูป · ก่อนเรียน ${fmt(n.pre)}${has(n.post) ? ` · หลังเรียน ${fmt(n.post)}` : ' · รอหลังเรียน'} จาก ${fmt(n.full)} คะแนน` : ''; } catch (e) { return ''; } };
  /* หลักฐานของตัวชี้วัด: null = ไม่ต้องแนบ (คำนวณจากบันทึกประจำวันหรือแบบประเมิน) */
  const IND_TASKS = { i17: ['m0-G3-d12', 'm1-G3-d27', 'm2-G3-d45', 'm3-G3-d59', 'm4-G3-d74', 'm5-G3-d87', 'm7-G3-d112', 'm8-G3-d121', 'm9-G3-d130', 'm10-G3-d145', 'm11-G3-d155', 'm12-G3-d158'], i5: ['ms-lit30'], i6: ['ms-ch13'], i8: ['m0-G3-d12', 'ms-efset2', 'ms-efset3'], i10: ['m7-G3-d112', 'm8-G3-d121', 'm9-G3-d130', 'm10-G3-d145', 'm11-G3-d155'], i15: ['m3-G1-d53', 'm4-G1-d69'], i16: ['m3-G1-d53', 'm4-G1-d69'], i2: ['m3-G1-d53'] };
  function indEv(ind) {
    if (ind.source || ind.kind === 'duoday' || ind.kind === 'duoles' || ['i7', 'i9', 'i11', 'i12', 'i13', 'i14', 'i20'].includes(ind.id) && ind.kind) return null;
    return db.evidence.some(e => e.ind === ind.id) || !!(ind.ms && hasEv(ind.ms)) || !!(ind.kind && (IND_TASKS[ind.id] || []).some(t => hasEv(t)));
  }
  const reached = ind => indicator(ind).pct >= 1;
  const isMet = ind => reached(ind) && indEv(ind) !== false;
  function indValue(ind) {
    if (ind.source === 'eng_hours') return engHours();
    if (ind.source === 'duo_days') return duoStat().days;
    if (ind.source === 'duo_lessons') return duoStat().les;
    if (ind.source === 'eng_words') return engWords();
    if (ind.source === 'meetings') return db.meetings.length;
    if (ind.type === 'done' && ind.ms && isDone(ind.ms)) return 1;
    const a = indLog(ind.id); if (!a.length) return null;
    return ind.type === 'count' ? sum(a, r => r.value) : num(a[a.length - 1].value);
  }
  function indicator(ind, raw) {
    if (ind.kind) return legacyInd(ind, raw);
    const v = indValue(ind), tg = num(ind.target), base = has(ind.baseline) ? num(ind.baseline) : null, u = ind.unit ? ' ' + ind.unit : '';
    if (v == null) return { cur: ind.type === 'count' ? '0' + u : 'ยังไม่บันทึก', pct: 0, v: ind.type === 'count' ? 0 : null };
    if (ind.type === 'done') return { cur: v >= 1 ? 'สำเร็จแล้ว' : 'ยังไม่สำเร็จ', pct: v >= 1 ? 1 : 0, v };
    const pct = base != null && tg > base && ind.type !== 'count' ? (v - base) / (tg - base) : tg ? v / tg : 0;
    return { cur: fmt(v) + u, pct, v };
  }
  function evalInd(ind) {
    const r = indicator(ind);
    if (indEv(ind) === false) return 'not'; /* ไม่มีหลักฐานยืนยัน ถือว่ายังไม่บรรลุ (ปรับผลเองได้ตอนปิดแผนพร้อมเหตุผล) */
    if (r.pct >= 1) return 'met';
    if (ind.kind) return ind.minPct && r.pct >= ind.minPct ? 'min' : 'not';
    if (ind.type !== 'done' && has(ind.min) && r.v != null && r.v >= num(ind.min)) return 'min';
    return 'not';
  }
  /* เรื่องใดยังไม่ถึง “ขั้นต่ำที่ยอมรับได้” (get = ฟังก์ชันคืนผลของตัวชี้วัด) */
  const MIN_OF = { G1: ['i1', 'i15'], G2: ['i4', 'i6'], G3: ['i18', 'i19', 'i17'], G4: ['i11', 'i3', 'i20'] };
  function minMiss(get) {
    return P.goals.filter(g => {
      const own = goalInds(g.id), ok = i => get(i) !== 'not' || (i.kind === 'gain' && has((gainOf(i.id) || {}).post));
      const set = P.legacy && MIN_OF[g.id] ? P.indicators.filter(i => MIN_OF[g.id].includes(i.id)) : own.filter(i => i.minPct || has(i.min));
      if (set.length) return !set.every(ok);
      return own.length > 0 && own.filter(ok).length < own.length / 2; /* แผนที่ไม่ได้กำหนดขั้นต่ำ: ต้องผ่านอย่างน้อยครึ่งหนึ่งของเรื่องนั้น */
    }).map(g => g.name);
  }
  function tgtText(ind) {
    if (ind.kind) return ind.target;
    const u = ind.unit ? ' ' + ind.unit : '';
    if (ind.type === 'done') return 'สำเร็จ' + (ind.ms ? ' (ผูกจุดส่งงาน)' : '');
    const t = (ind.type === 'level' ? 'ระดับ ' : '') + fmt(num(ind.target)) + u;
    return has(ind.baseline) && ind.type !== 'count' ? `${fmt(num(ind.baseline))} → ${t}` : (ind.type === 'count' ? 'สะสม ' : '') + t;
  }
  const minText = ind => ind.kind ? (ind.minText || '–') : ind.type === 'done' || !has(ind.min) ? '–' : fmt(num(ind.min)) + (ind.unit ? ' ' + ind.unit : '');
  const goalTasks = g => TASKS.filter(t => t.g === g);
  const goalInds = g => P.indicators.filter(i => i.goal === g);
  /* ความก้าวหน้า = ผลงานและจุดส่งงานที่ “ทำแล้ว และมีหลักฐาน” ÷ ทั้งหมด (raw = ไม่ดูหลักฐาน) */
  const needEv = t => !!t.d || !TASKS.some(x => x.g === t.g && x.d);
  function evItems(g) {
    const ms = P.milestones.filter(m => parse(m.date) >= START && (!g || m.goal === g)), ids = new Set(ms.map(m => m.id));
    return TASKS.filter(t => (!g || t.g === g) && needEv(t) && !ids.has(twinOf(t.id))).map(t => ({ id: t.id, title: t.t, due: taskDue(t) })).concat(ms.map(m => ({ id: m.id, title: m.title, due: m.date })));
  }
  const confirmed = x => isDone(x.id) && hasEv(x.id, x.title);
  const c01 = v => Math.max(0, Math.min(1, v || 0));
  const isG3 = g => P.legacy && g === 'G3' && goalInds(g).length > 0;
  function goalProgress(g, raw) {
    if (isG3(g)) { const is = goalInds(g); return is.reduce((s, i) => s + (raw || indEv(i) !== false ? c01(indicator(i, raw).pct) : 0), 0) / is.length; }
    const it = evItems(g); if (it.length) return it.filter(raw ? x => isDone(x.id) : confirmed).length / it.length;
    const is = goalInds(g); return is.length ? is.reduce((s, i) => s + (raw || indEv(i) !== false ? c01(indicator(i).pct) : 0), 0) / is.length : 0;
  }
  function goalExpected(g) {
    const t = today(), d = todayIso(); if (t < START) return 0;
    if (isG3(g)) { const is = goalInds(g), ab = c01((t - parse('2027-07-01')) / (parse('2027-11-30') - parse('2027-07-01')));
      return is.reduce((s, i) => s + (i.id === 'i8' ? (d >= P.end ? 1 : d > '2027-06-30' ? 0.5 : 0) : i.id === 'i10' ? ab : elapsed()), 0) / is.length; }
    const it = evItems(g); if (!it.length) return elapsed();
    return it.filter(x => x.due < d).length / it.length;
  }
  function goalStatus(g) {
    if (today() < START) return ['st-none', 'ยังไม่เริ่มแผน'];
    if (P.milestones.some(ms => (ms.goal === g || g === 'ALL') && !isDone(ms.id) && parse(ms.date) < today())) return ['st-late', '■ ล่าช้า'];
    const gs = g === 'ALL' ? GOAL_IDS : [g], tot = f => gs.reduce((s, x) => s + f(x), 0), exp = tot(goalExpected);
    if (exp < 0.005 || exp - tot(x => goalProgress(x)) <= 0.02 * gs.length) return ['st-ok', '● ตามแผน']; /* ผ่อนให้ 2 จุดร้อยละ ช่วงต้นแผนจะไม่ขึ้นล่าช้าเพราะห่างวันสองวัน */
    const r = tot(x => goalProgress(x)) / exp; if (r >= 0.9) return ['st-ok', '● ตามแผน'];
    if (tot(x => goalProgress(x, true)) / exp >= 0.9) return ['st-watch', '▲ รอหลักฐาน'];
    return r >= 0.7 ? ['st-watch', '▲ เฝ้าระวัง'] : ['st-late', '■ ล่าช้า'];
  }
  const overall = () => GOAL_IDS.length ? GOAL_IDS.reduce((s, g) => s + goalProgress(g), 0) / GOAL_IDS.length : 0;
  const chip = s => `<span class="chip ${s[0]}">${s[1]}</span>`;
  const domainOf = id => LIB.domains.find(d => d.id === id) || { id: '', name: 'อื่น ๆ', short: 'อื่น ๆ', color: '#525868' };
  const goalOf = id => P.goals.find(g => g.id === id) || { name: 'ภาพรวม', full: 'ภาพรวมทุกเป้าหมาย' };
  /* สีประจำเรื่อง: 1 เรื่อง = 1 ตระกูลสี (สีหลัก, เข้ม, อ่อน, จาง) ดึงจากแบนเนอร์ของแต่ละเรื่อง */
  const GOAL_PAL = [['#8E2340', '#5E1529', '#C9798D', '#F7E9ED'], ['#5B2C9F', '#3B1A6E', '#A487D3', '#F0EAF9'], ['#1E4FA8', '#123270', '#7C9CD8', '#E8EFFA'], ['#8A5510', '#5C3806', '#D3A04E', '#FBF1DE'], ['#1F6B5C', '#10443A', '#6FAE9F', '#E5F2EE'], ['#4A5068', '#2C3043', '#9399AE', '#EDEEF3']];
  const gpal = g => g === 'ALL' ? ['#14336B', '#0C2149', '#8AA3CF', '#E6EDF8'] : GOAL_PAL[Math.max(0, GOAL_IDS.indexOf(g)) % GOAL_PAL.length];
  const gcol = g => gpal(g)[0];
  const gvars = g => { const c = gpal(g); return `--c:${c[0]};--cd:${c[1]};--cl:${c[2]};--ct:${c[3]}`; };
  const BANNERS = { G1: 1, G2: 1, G3: 1, G4: 1, ALL: 1 };
  const gBanner = g => P.legacy && g !== 'ALL' && BANNERS[g] ? `assets/goals/${g}.webp` : '';
  const gIconImg = g => P.legacy && (BANNERS[g] || g === 'ALL') ? `<img class="gimg" src="assets/goals/${g}-icon.webp" alt="" loading="lazy">` : '';
  const tag = g => `<span class="tag" style="background:${gcol(g)}">${g === 'ALL' ? 'รวม' : esc(g)}</span>`;
  const nextMs = () => P.milestones.filter(m => !isDone(m.id)).sort(byDate)[0];
  /* การอนุมัติ: หลักฐานหลักคือบันทึกข้อความที่ผู้อำนวยการลงนาม (P.signed + ไฟล์แนบ) การกดผ่านลิงก์เป็นเพียงการแจ้งผลเบื้องต้น */
  const lastApproval = p => (p.approvals || []).filter(a => a.decision === 'approve').slice(-1)[0];
  function signedOf(p) { const s = p && p.signed; return s && s.date && FULL.evidence.some(e => String(e.id) === String(s.ev)) ? s : null; }
  function simApproved(p) { const la = p && lastApproval(p); return !!la && !signedOf(p) && (DEMO || !!la.demo); }
  function approvedInfo(p) { const s = signedOf(p); if (s) return { date: s.date, name: s.name, signed: true }; const la = lastApproval(p); return la && !DEMO && !la.demo ? { date: la.date } : null; }
  const needSigned = p => ['approved', 'active'].includes(pst(p)) && !signedOf(p);
  const lastChange = p => (p.approvals || []).filter(a => a.decision === 'changes').slice(-1)[0];

  /* ---------- กราฟ (SVG) ---------- */
  function weeklyBars() {
    const w = Math.max(1, Math.min(TOTAL_WEEKS, weekNo(today()))), from = Math.max(1, w - 7), data = [];
    for (let i = from; i <= w; i++) data.push({ w: i, h: 0 });
    db.english.forEach(r => { const k = weekNo(parse(r.date)); const it = data.find(x => x.w === k); if (it) it.h += num(r.minutes) / 60; });
    const max = Math.max(7, ...data.map(d => d.h)), W = 320, H = 140, bw = W / data.length;
    const y = v => H - 22 - (v / max) * (H - 40);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="ชั่วโมงฝึกภาษา 8 สัปดาห์ล่าสุด">`;
    data.forEach((d, i) => {
      const x = i * bw + 6, h = H - 22 - y(d.h);
      s += `<rect x="${x}" y="${y(d.h)}" width="${bw - 12}" height="${Math.max(0, h)}" rx="5" fill="${d.h >= 5 ? '#2B6C8F' : '#7DB4D6'}"><title>สัปดาห์ ${d.w}: ${fmt(d.h)} ชม.</title></rect>`;
      s += `<text x="${x + (bw - 12) / 2}" y="${H - 6}" font-size="11" text-anchor="middle" fill="#525868">ส${d.w}</text>`;
      if (d.h) s += `<text x="${x + (bw - 12) / 2}" y="${y(d.h) - 4}" font-size="10.5" text-anchor="middle" fill="#1C2135">${fmt(d.h)}</text>`;
    });
    s += `<line x1="0" x2="${W}" y1="${y(5)}" y2="${y(5)}" stroke="#8C5A1E" stroke-dasharray="5 4" stroke-width="2"/><text x="${W - 2}" y="${y(5) - 5}" font-size="11" text-anchor="end" fill="#8C5A1E" font-weight="700">เป้า 5 ชม.</text></svg>`;
    return s;
  }
  function cumulativeChart() {
    const W = 340, H = 170, L = 34, B = 24, wn = Math.max(0, Math.min(TOTAL_WEEKS, weekNo(today())));
    const x = w => L + (w / TOTAL_WEEKS) * (W - L - 8), y = v => H - B - (v / 200) * (H - B - 12);
    const per = {}; db.english.forEach(r => { const k = weekNo(parse(r.date)); per[k] = (per[k] || 0) + num(r.minutes) / 60; });
    let acc = 0; const pts = [`${x(0)},${y(0)}`];
    for (let w = 1; w <= wn; w++) { acc += per[w] || 0; pts.push(`${x(w)},${y(Math.min(acc, 200))}`); }
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="ชั่วโมงสะสมเทียบเส้นเป้าหมาย">`;
    [0, 50, 100, 150, 200].forEach(v => { s += `<line x1="${L}" x2="${W - 8}" y1="${y(v)}" y2="${y(v)}" stroke="#E9E2D4"/><text x="${L - 4}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="#525868">${v}</text>`; });
    s += `<line x1="${x(0)}" y1="${y(0)}" x2="${x(TOTAL_WEEKS)}" y2="${y(200)}" stroke="#8C5A1E" stroke-dasharray="5 4" stroke-width="2"/>`;
    s += `<polyline points="${pts.join(' ')}" fill="none" stroke="#2B6C8F" stroke-width="3" stroke-linejoin="round"/>`;
    const last = pts[pts.length - 1].split(',');
    s += `<circle cx="${last[0]}" cy="${last[1]}" r="5" fill="#2B6C8F"/><text x="${+last[0] + 8}" y="${+last[1] - 6}" font-size="11.5" font-weight="700" fill="#2B6C8F">${fmt(acc)} ชม.</text>`;
    s += `<text x="${W - 10}" y="${y(200) + 16}" font-size="11" text-anchor="end" fill="#8C5A1E">เส้นเป้า 200 ชม.</text>`;
    s += `<text x="${L}" y="${H - 6}" font-size="10" fill="#525868">สัปดาห์ 1</text><text x="${W - 8}" y="${H - 6}" font-size="10" text-anchor="end" fill="#525868">สัปดาห์ ${TOTAL_WEEKS}</text></svg>`;
    return s;
  }
  function lineChart(series, max, label) {
    if (!series.length) return '<p class="meta">ยังไม่มีข้อมูล</p>';
    const W = 340, H = 140, L = 26, B = 24, n = series.length;
    const x = i => n === 1 ? (W + L) / 2 : L + 10 + i * ((W - L - 30) / (n - 1)), y = v => H - B - (v / max) * (H - B - 14);
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">`;
    for (let v = 1; v <= max; v++) s += `<line x1="${L}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" stroke="#E9E2D4"/><text x="${L - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="#525868">${v}</text>`;
    s += `<polyline points="${series.map((p, i) => x(i) + ',' + y(p.v)).join(' ')}" fill="none" stroke="#8C5A1E" stroke-width="3"/>`;
    series.forEach((p, i) => { s += `<circle cx="${x(i)}" cy="${y(p.v)}" r="5" fill="#8C5A1E"/><text x="${x(i)}" y="${y(p.v) - 9}" font-size="11" text-anchor="middle" font-weight="700" fill="#1C2135">${fmt(p.v)}</text><text x="${x(i)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="#525868">${esc(p.l)}</text>`; });
    return s + '</svg>';
  }

  /* ---------- ส่วนแสดงผลร่วม ---------- */
  const empty = (icon, text) => `<div class="empty">${ic(icon)}<div>${text}</div></div>`;
  /* แถบในหน้า: เฉพาะเรื่องที่ต้องลงมือ (ผอ. ขอให้แก้ / ครบกำหนดปิดแผน) เรื่องแจ้งให้ทราบอยู่ในปุ่มกระดิ่ง */
  function planBanner() { const h = planNotice(); return h.includes('warnb') ? h : ''; }
  const gsBanner = () => oldGs ? `<div class="banner warnb">${ic('cloud')}<span><b>ข้อมูลยังไม่ลง Google Sheets</b> ต้องวาง Code.gs รุ่น 4.14 ใน Apps Script แล้วทำให้ใช้งานได้เป็น “เวอร์ชันใหม่” ก่อน${outbox.length ? ` ตอนนี้เก็บไว้ในเครื่องนี้ ${outbox.length} รายการ และจะส่งให้เอง` : ''}</span></div>` : '';
  function planNotice() {
    const s = pst(P), lc = lastChange(P), la = lastApproval(P);
    if (s === 'proposed') return `<div class="banner">${ic('doc')}<span>“${planName(P)}” รอผู้อำนวยการอนุมัติ · บันทึกความก้าวหน้าได้ตามปกติ — <a href="#/memo/${P.id}">พิมพ์บันทึกข้อความ</a></span></div>`;
    if (s === 'changes') return `<div class="banner warnb">${ic('msg')}<span>ผู้อำนวยการขอให้ปรับปรุงแผน${lc && lc.comment ? ': “' + esc(lc.comment) + '”' : ''} — <a href="#/builder/${P.id}">แก้ไขแผน</a></span></div>`;
    if (s === 'approved') return `<div class="banner">${ic('check')}<span>อนุมัติแล้ว${la ? ' เมื่อ ' + thDate(la.date) : ''} · แผนเริ่ม ${thDate(P.start)}</span></div>`;
    if (s === 'closed' || s === 'archived') return `<div class="banner">${ic('book')}<span>ปิดแผนแล้ว${P.closure ? ' เมื่อ ' + thDate(P.closure.date) : ''} — <a href="#/endreport/${P.id}">รายงานผลสิ้นแผน</a></span></div>`;
    if (s === 'active' && today() > END) return `<div class="banner warnb">${ic('cal')}<span>ครบระยะเวลาแผนแล้ว — <a href="#/close">สรุปผลและปิดแผน</a></span></div>`;
    return '';
  }
  function taskItem(t, showMonth) {
    const d = isDone(t.id);
    return `<li class="hi"><button type="button" class="ti-q" data-act="taskinfo" data-id="${esc(t.id)}" aria-label="คำอธิบาย: ${esc(t.t)}">?</button><label><input type="checkbox" data-task="${esc(t.id)}" ${d ? 'checked' : ''}><span>${tag(t.g)} ${t.d ? '<b>ผลงาน:</b> ' : ''}${esc(t.t)}${t.w && !t.d ? ` <em class="dl">${esc(t.w)}</em>` : ''}${showMonth ? ` <em class="dl">${monthLabel(t.m)}</em>` : ''}</span></label></li>`;
  }
  function msItem(m) {
    const d = isDone(m.id), late = !d && parse(m.date) < today();
    return `<li class="hi"><button type="button" class="ti-q" data-act="taskinfo" data-id="${esc(m.id)}" aria-label="คำอธิบาย: ${esc(m.title)}">?</button><label><input type="checkbox" data-task="${esc(m.id)}" data-ms="1" ${d ? 'checked' : ''}><span>${tag(m.goal)} ★ ${esc(m.title)} <em class="dl" style="${late ? 'color:var(--danger)' : ''}">${late ? 'เลยกำหนด ' : 'กำหนด '}${thDate(m.date)}</em></span></label></li>`;
  }
  function noteCard(n, owner) {
    return `<div class="list-item"><div style="flex:1">${n.kind === 'ack' ? '<span class="chip st-ok">✓ รับทราบ</span> ' : ''}${n.text ? '“' + esc(n.text) + '”' : ''}
      <div class="meta">ผู้อำนวยการ · ${thDate(n.date)}</div>${n.reply ? `<div style="margin-top:4px;padding-left:10px;border-left:3px solid var(--saffron-b)"><b>ตอบ:</b> ${esc(n.reply)}</div>` : ''}</div>
      ${owner && n.kind !== 'ack' ? `<button class="icon-btn" data-act="reply" data-id="${esc(n.id)}" title="ตอบกลับ">${ic('msg')}</button>` : ''}</div>`;
  }
  /* การเตือนในแอป: จุดส่งงานใกล้ถึง/เลยกำหนด แผนใกล้สิ้นสุด สถานะการอนุมัติ และถึงเวลาร่างแผนถัดไป */
  function alerts() {
    const out = [], t = today(), ps = allPlans();
    ps.forEach(p => {
      const s = pst(p), nm = planName(p);
      if (s === 'changes') out.push(['late', `ผู้อำนวยการขอให้ปรับปรุง “${nm}”`, `#/builder/${p.id}`]);
      if (s === 'proposed') out.push(['none', `“${nm}” รอผู้อำนวยการพิจารณา${p.proposed_at ? ' (เสนอเมื่อ ' + thDate(p.proposed_at) + ')' : ''}`, `#/plans`]);
      if (!['active', 'approved', 'proposed', 'changes'].includes(s)) return;
      const dl = Math.ceil((parse(p.end) - t) / DAY);
      if (s === 'active' && dl < 0) out.push(['late', `“${nm}” ครบกำหนดแล้ว — สรุปผลและปิดแผน`, `#/close?p=${p.id}`]);
      else if (s === 'active' && dl <= 30) out.push(['watch', `อีก ${dl} วันจะสิ้นสุด “${nm}” — เตรียมสรุปผล`, `#/close?p=${p.id}`]);
      if (needSigned(p) && s !== 'closed') out.push(['watch', `“${nm}” ยังไม่ได้แนบบันทึกอนุมัติที่ลงนาม${simApproved(p) ? ' (การอนุมัติตอนนี้เป็นการจำลอง)' : ''}`, `#/memo/${p.id}`]);
      const done = new Set(FULL.taskStatus.filter(r => pidOf(r) === p.id && num(r.done) === 1).map(r => String(r.id)));
      (p.milestones || []).forEach(m => {
        if (done.has(String(m.id)) || done.has(twinOf(m.id))) return;
        const d = Math.ceil((parse(m.date) - t) / DAY);
        if (d < 0 && s === 'active') out.push(['late', `★ เลยกำหนด ${-d} วัน: ${esc(m.title)} (${nm})`, `#/plan?p=${p.id}`]);
        else if (d >= 0 && d <= 7 && today() >= parse(p.start)) out.push(['watch', `★ อีก ${d} วัน: ${esc(m.title)} (${nm})`, `#/plan?p=${p.id}`]);
      });
    });
    const live = ps.filter(p => ['active', 'approved'].includes(pst(p)));
    const latestEnd = live.map(p => p.end).sort().pop();
    if (latestEnd && Math.ceil((parse(latestEnd) - t) / DAY) <= 90 && !ps.some(p => p.start > latestEnd && p.status !== 'template'))
      out.push(['none', 'ถึงเวลาร่างแผนถัดไป (แนะนำให้เสนอผู้อำนวยการก่อนสิ้นแผนปัจจุบันประมาณ 1 เดือน)', '#/plans']);
    if (DEMO && FULL.taskStatus.length + FULL.english.length + FULL.evidence.length >= 5) { const bk = store.get('viriya-lastbk', null), n = bk ? Math.floor((Date.now() - bk) / DAY) : null; if (n == null || n >= 14) out.push(['none', n == null ? 'ยังไม่เคยสำรองข้อมูล ข้อมูลอยู่ในเบราว์เซอร์นี้ที่เดียว' : `สำรองข้อมูลครั้งล่าสุด ${n} วันก่อน`, '#/profile/data']); }
    const order = { late: 0, watch: 1, none: 2 };
    return out.sort((a, b) => order[a[0]] - order[b[0]]);
  }
  function alertsHTML(max) {
    const a = alerts(); if (!a.length) return '';
    return `<section class="card alerts"><h2 class="h2">${ic('bell')}การเตือน <span class="r">${a.length} รายการ</span></h2>${a.slice(0, max || 5).map(x => `<a class="al al-${x[0]}" href="${x[2]}">${x[1]}</a>`).join('')}${a.length > (max || 5) ? `<div class="meta">และอีก ${a.length - (max || 5)} รายการ</div>` : ''}</section>`;
  }
  function noticeSheet() {
    const a = alerts(), sim = store.get(LS.today, null), row = (k, icon, t, s, href, go) => `<a class="nt nt-${k}" href="${href}"><span class="nt-i">${ic(icon)}</span><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><em>${go}</em></a>`;
    const s = pst(P), st = { proposed: ['รอผู้อำนวยการอนุมัติ', 'ระหว่างรอ บันทึกความก้าวหน้าได้ตามปกติ', `#/memo/${P.id}`, 'พิมพ์บันทึกข้อความ'], changes: ['ผู้อำนวยการขอให้ปรับปรุงแผน', 'แก้ไขแล้วเสนออีกครั้ง', `#/builder/${P.id}`, 'แก้ไขแผน'], approved: ['อนุมัติแล้ว', `แผนเริ่ม ${thDate(P.start)}`, '#/submit', 'ดูงาน'], active: today() > END ? ['ครบระยะเวลาแผนแล้ว', 'สรุปผลและปิดแผน', '#/close', 'ปิดแผน'] : ['กำลังดำเนินการ', `ถึง ${thDate(P.end)}`, '#/submit', 'ส่งงาน'], closed: ['ปิดแผนแล้ว', '', `#/endreport/${P.id}`, 'ดูรายงาน'], archived: ['ปิดแผนแล้ว', '', `#/endreport/${P.id}`, 'ดูรายงาน'] }[s] || ['ฉบับร่าง', 'เขียนแผนให้ครบแล้วเสนอผู้อำนวยการ', `#/builder/${P.id}`, 'เขียนต่อ'];
    const list = a.filter(x => !(s === 'proposed' && x[1].includes('รอผู้อำนวยการพิจารณา') && x[1].includes(planName(P))));
    const due = ['active', 'approved', 'proposed', 'changes'].includes(s) && today() >= START ? TASKS.filter(x => x.m <= monthIdx(today()) && !isDone(x.id)).length : 0, nA = list.length + (due ? 1 : 0);
    openSheet('สถานะและการแจ้งเตือน', `<div class="nts"><h3>สถานะแผน</h3>${row('plan', 'doc', `${planName(P)}: ${st[0]}`, st[1], st[2], st[3])}
      <h3>การเตือน${nA ? ` <span>${nA}</span>` : ''}</h3>${due ? row('watch', 'check', `งานถึงเดือนนี้ที่ยังไม่ส่ง ${due} รายการ`, '', '#/submit', 'ไปส่งงาน') : ''}${list.slice(0, 8).map(x => row(x[0], x[0] === 'late' ? 'bell' : 'cal', x[1], '', x[2], 'เปิด')).join('')}${nA ? '' : '<p class="meta">ไม่มีงานค้างและไม่มีจุดส่งงานที่ใกล้ถึง</p>'}
      <h3>การเก็บข้อมูล</h3>${DEMO ? row('demo', 'phone', 'โหมดสาธิต', `ข้อมูลเก็บในเครื่องนี้เท่านั้น ควรสำรองไฟล์เป็นระยะ${sim ? ` · จำลองวันที่ ${thDate(sim)}` : ''}`, '#/profile/data', 'ตั้งค่า') : row('demo', 'cloud', 'เชื่อมต่อ Google Sheets แล้ว', esc($('#sync').textContent), '#/profile/data', 'ตั้งค่า')}</div>`);
  }
  function helpSheet() {
    const has = window.VTour && window.VTour.has(route().name), row = (tag, attr, icon, t, s) => `<${tag} class="nt" ${attr}><span class="nt-i"><svg class="i"><use href="#${icon}"/></svg></span><span><b>${t}</b><small>${s}</small></span></${tag}>`;
    openSheet('ช่วยเหลือ', `<div class="nts">${has ? row('button', 'type="button" data-act="tour"', 'i-route', 'พาชมหน้านี้', 'ชี้ส่วนสำคัญของหน้านี้ทีละจุด') : ''}${row('a', 'href="#/guide"', 'n-guide', 'คู่มือการใช้งาน', 'อธิบายทีละบท มีภาพหน้าจอจริง')}</div>`);
  }
  function updateBell() {
    const n = alerts().length, el = $('#bellN'), b = $('#bell'); if (!el) return;
    el.hidden = !n; el.textContent = n > 9 ? '9+' : n; b.setAttribute('aria-label', 'สถานะและการแจ้งเตือน' + (n ? ` ${n} รายการ` : ''));
  }
  function planStrip() {
    const live = allPlans().filter(p => ['active', 'approved', 'proposed', 'changes'].includes(pst(p)));
    if (live.length < 2) return '';
    return `<section class="strip" aria-label="แผนที่ดำเนินอยู่">${live.map(p => {
      const ov = withPlan(p.id, overall);
      return `<button class="mini ${p.id === curId ? 'on' : ''}" data-act="useplan" data-id="${p.id}"><b>${planName(p)}</b>${stBadge(p)}<div class="bar"><i style="width:${Math.round(ov * 100)}%"></i></div><span class="meta">${Math.round(ov * 100)}% · ${thDate(p.start)} – ${thDate(p.end)}</span></button>`;
    }).join('')}</section>`;
  }

  /* ---------- หน้าหลัก: เล่าแผน + เส้นทาง + SWOT + 4 เรื่อง ---------- */
  const PD = window.PLAN_DETAIL || { goals: {} };
  const SWOT_META = { S: ['จุดแข็ง', 'Strengths', '#1F7A4D', '#E0F0E6', 'up'], W: ['จุดที่ควรพัฒนา', 'Weaknesses', '#A93226', '#F8E1DD', 'target'], O: ['โอกาส', 'Opportunities', '#2B6C8F', '#E0F2FE', 'star'], T: ['อุปสรรค', 'Threats', '#946200', '#FBF1D6', 'bell'] };
  function planSwot(p) {
    const s = p.swot; if (s && 'SWOT'.split('').some(k => (s[k] || []).length)) return s;
    return p.legacy ? PD.swot : null;
  }
  const swotText = (p, code) => { const s = planSwot(p); if (!s) return ''; const it = (s[code[0]] || []).find(x => x[0] === code); return it ? it[1] : ''; };
  function goalInfo(g) {
    if (P.legacy && PD.goals[g.id]) return PD.goals[g.id];
    const lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
    return { why: g.why || '', swot: lines(g.swotRefs).join(' ').split(/[\s,]+/).filter(Boolean), gap: null, design: g.method ? [['วิธีการพัฒนา', g.method]] : [], pdca: [], benefit: lines(g.benefit) };
  }
  const goalIcon = id => (P.legacy && PD.goals[id] && PD.goals[id].icon) || ['flask', 'book', 'globe', 'users', 'target', 'star'][Math.max(0, GOAL_IDS.indexOf(id)) % 6];
  const beRange = p => `${beYear(p.start)}–${beYear(p.end)}`;
  /* ขั้นตอนของแผน: ตอบคำถาม “ตอนนี้อยู่ตรงไหน ต้องทำอะไรต่อ” */
  function nextStep() {
    const s = pst(P), t = today(), id = P.id;
    const m = monthIdx(t), open = TASKS.filter(x => x.m <= m && !isDone(x.id)).length;
    const qEnd = [3, 6, 9, 12].includes(m) || (!P.legacy && (m + 1) % 3 === 0);
    let cur, next, sub = '';
    if (s === 'draft') { cur = 1; next = ['เขียนแผนให้ครบ 5 ขั้น', `#/builder/${id}`, 'ใช้ตัวสร้างแผน: ข้อมูลแผน → ด้านการพัฒนา → เป้าหมายและตัวชี้วัด → งานรายเดือน → ตรวจและเสนอ']; }
    else if (s === 'changes') { cur = 1; next = ['ปรับแผนตามความเห็นผู้อำนวยการ', `#/builder/${id}`, 'แก้ไขแล้วกด “เสนอผู้อำนวยการ” อีกครั้ง']; }
    else if (s === 'proposed') { cur = 2; next = ['พิมพ์บันทึกข้อความเสนอแผน', `#/memo/${id}`, 'ลงนามแล้วยื่นผู้อำนวยการ เมื่อได้รับอนุมัติ ให้แนบบันทึกที่ลงนามในหน้านั้น']; }
    else if (s === 'approved') { cur = 3; next = ['ดูงานเดือนแรกที่จะเริ่ม', '#/submit', `แผนเริ่ม ${thFull(P.start)}`]; }
    else if (s === 'active' && t > END) { cur = 5; next = ['สรุปผลและปิดแผน', '#/close', 'ยืนยันผลตัวชี้วัด สะท้อนตนเอง แล้วออกรายงานผลสิ้นแผน']; }
    else if (s === 'active') {
      cur = qEnd ? 4 : 3;
      next = open ? [`ส่งงานที่ค้าง ${open} รายการ`, '#/submit', `เดือน${monthLabel(m)}${monthTitle(m) ? ' — ' + monthTitle(m) : ''}`] : ['งานถึงเดือนนี้ส่งครบแล้ว — บันทึกกิจกรรมประจำวัน', '#/log', 'บันทึกการฝึกภาษา การนำประชุม และหลักฐานเพิ่มเติม'];
      if (qEnd) sub = `<a class="btn sec" href="#/report">${ic('print')}พิมพ์รายงานไตรมาสเสนอ ผอ.</a>`;
    } else { cur = 6; next = ['ต่อยอดเป็นแผนปีถัดไป', '#/plans', 'แผนนี้ปิดแล้ว เริ่มแผนใหม่จากแผนเดิมได้ในหน้า “จัดการแผน”']; }
    return { cur, next, sub };
  }
  function journey() {
    const { cur, next, sub } = nextStep();
    const steps = [['วางแผน', 'เขียนแผน + SWOT'], ['เสนอ ผอ.', 'บันทึกข้อความ'], ['ดำเนินการ', 'ส่งงานรายเดือน'], ['รายงาน', 'ทุกไตรมาส'], ['ปิดแผน', 'สรุปผลสิ้นปี']];
    return `<section class="card journey" aria-label="เส้นทางของแผน">
      <div class="j-head"><h2 class="h2">${ic('route')}เส้นทางของแผน <span class="r">ตอนนี้อยู่ขั้นที่ ${Math.min(cur, 5)} จาก 5</span></h2></div>
      <ol class="jsteps">${steps.map((x, i) => `<li class="${i + 1 < cur ? 'ok' : i + 1 === cur ? 'now' : ''}"><b>${i + 1 < cur ? '✓' : i + 1}</b><span>${x[0]}</span><small>${x[1]}</small></li>`).join('')}</ol>
      <div class="j-next"><div><div class="meta">สิ่งที่ต้องทำต่อไป</div><b>${esc(next[0])}</b><div class="meta">${esc(next[2])}</div></div>
        <div class="btns"><a class="btn sec" href="${next[1]}">ไปทำเลย →</a>${sub}</div></div>
    </section>`;
  }
  function swotGrid(p, small) {
    const s = planSwot(p);
    if (!s) return `<section class="card"><h2 class="h2">${ic('target')}การวิเคราะห์ตนเอง (SWOT)</h2>${empty('target', 'แผนนี้ยังไม่ได้กรอก SWOT — เพิ่มได้ในตัวสร้างแผน ขั้นที่ 1')}</section>`;
    return `<section class="card swot-card"><h2 class="h2">${ic('target')}การวิเคราะห์ตนเอง (Personal SWOT) <span class="r">ฐานของเป้าหมายทั้ง ${P.goals.length} เรื่อง</span></h2>
      <div class="swot">${'SWOT'.split('').map(k => { const mt = SWOT_META[k]; return `<div class="sq sq-${k}" style="--c:${mt[2]};--bg:${mt[3]}"><div class="sq-h"><span class="sq-l">${k}</span><div><b>${mt[0]}</b><small>${mt[1]}</small></div></div>
        <ul>${(s[k] || []).slice(0, small ? 3 : 9).map(x => `<li><em>${esc(x[0])}</em>${esc(x[1])}</li>`).join('') || '<li class="meta">–</li>'}</ul></div>`; }).join('')}</div>
      ${p.legacy && PD.tows ? (() => { const cell = (k, d) => `<td class="tw-${k}"><div class="tw-h"><b>${k}</b><span>${d}</span></div><ul>${PD.tows[k].map(y => `<li>${esc(y)}</li>`).join('')}</ul></td>`;
        const hd = (k, t, s) => { const mt = SWOT_META[k]; return `<span class="tw-l" style="--c:${mt[2]};--bg:${mt[3]}">${k}</span><div><b>${t}</b><small>${s}</small></div>`; };
        return `<details class="tows"><summary>${ic('layers')}กลยุทธ์จากผลวิเคราะห์ (TOWS Matrix)<span class="meta">แตะเพื่อเปิด/ปิด</span></summary>
        <div class="scroll-x"><table class="tows-t"><thead><tr><th class="tw-c">จับคู่ปัจจัย</th><th><div class="tw-ax">${hd('O', 'โอกาส', 'ปัจจัยภายนอกที่ช่วยได้')}</div></th><th><div class="tw-ax">${hd('T', 'อุปสรรค', 'ปัจจัยภายนอกที่ต้องระวัง')}</div></th></tr></thead><tbody>
          <tr><th><div class="tw-ax">${hd('S', 'จุดแข็ง', 'ปัจจัยภายใน')}</div></th>${cell('SO', 'ใช้จุดแข็งคว้าโอกาส · เชิงรุก')}${cell('ST', 'ใช้จุดแข็งรับมืออุปสรรค · เชิงป้องกัน')}</tr>
          <tr><th><div class="tw-ax">${hd('W', 'จุดที่ควรพัฒนา', 'ปัจจัยภายใน')}</div></th>${cell('WO', 'ใช้โอกาสแก้จุดอ่อน · เชิงแก้ไข')}${cell('WT', 'ลดจุดอ่อนและหลบอุปสรรค · เชิงรับ')}</tr>
        </tbody></table></div></details>`; })() : ''}
    </section>`;
  }
  /* ส่วนหัวหน้าหลัก: รูปกรอบเหลี่ยม + ชื่อแสงทอง + ไฟสถานะ + วงแหวน 4 ชั้น */
  function heroStatus(st) {
    const t = today(), left = n => Math.max(0, Math.ceil(n / DAY));
    if (t < START) return ['wait', 'ยังไม่เริ่มแผน', `แผนจะเริ่ม ${thFull(P.start)}`, `อีก ${left(START - t)} วัน`, left(START - t), 'วันก่อนเริ่มแผน'];
    if (t > END) return ['done', 'ครบระยะเวลาแผนแล้ว', 'สรุปผลการพัฒนาและปิดแผน', 'ครบแล้ว'];
    const ap = { proposed: 'รอผู้อำนวยการอนุมัติ', changes: 'ผู้อำนวยการขอให้ปรับปรุง', draft: 'ร่างแผน ยังไม่เสนอ' }[pst(P)];
    if (ap) return ['watch', ap, `สัปดาห์ที่ ${weekNo(t)} จาก ${TOTAL_WEEKS} · เดือนที่ ${monthIdx(t) + 1} จาก ${NM}`, `เหลือ ${left(END - t)} วัน`, left(END - t), 'วันที่เหลือ'];
    if (/รอหลักฐาน/.test(st[1])) return ['watch', 'รอหลักฐานยืนยัน', `สัปดาห์ที่ ${weekNo(t)} จาก ${TOTAL_WEEKS} · เดือนที่ ${monthIdx(t) + 1} จาก ${NM}`, `เหลือ ${left(END - t)} วัน`, left(END - t), 'วันที่เหลือ'];
    const k = { 'st-ok': ['ok', 'ดำเนินการตามแผน'], 'st-watch': ['watch', 'เฝ้าระวัง'], 'st-late': ['late', 'ล่าช้ากว่าแผน'] }[st[0]] || ['ok', 'ดำเนินการตามแผน'];
    return [k[0], k[1], `สัปดาห์ที่ ${weekNo(t)} จาก ${TOTAL_WEEKS} · เดือนที่ ${monthIdx(t) + 1} จาก ${NM}`, `เหลือ ${left(END - t)} วัน`, left(END - t), 'วันที่เหลือ'];
  }
  function ringChart(ov) {
    const gs = P.goals, n = gs.length, C = 100, rMax = 80, step = n > 1 ? Math.min(14, (rMax - 30) / (n - 1)) : 0, sw = n > 1 ? Math.max(5, Math.min(10, step - 3)) : 12;
    const inPlan = today() >= START;
    const rings = gs.map((g, i) => {
      const r = rMax - i * step, p = Math.round(goalProgress(g.id) * 100), e = inPlan ? Math.min(1, goalExpected(g.id)) : 0, a = (e * 360 - 90) * Math.PI / 180;
      return `<g class="rg" data-g="${esc(g.id)}" style="--c:${gpal(g.id)[2]}"><circle class="rg-t" cx="${C}" cy="${C}" r="${r}" stroke-width="${sw}"/>
        <circle class="rg-p" cx="${C}" cy="${C}" r="${r}" stroke-width="${sw}" pathLength="100" data-p="${p}" stroke-dasharray="0 100"/>
        ${e > 0.01 ? `<circle class="rg-e" cx="${(C + r * Math.cos(a)).toFixed(1)}" cy="${(C + r * Math.sin(a)).toFixed(1)}" r="${Math.max(2.5, sw / 2 - 1)}"/>` : ''}</g>`;
    }).join('');
    const leg = gs.map((g, i) => { const p = Math.round(goalProgress(g.id) * 100), e = Math.round(Math.min(1, goalExpected(g.id)) * 100);
      return `<li data-g="${esc(g.id)}" style="--c:${gpal(g.id)[2]}"><a href="#/goals/${esc(g.id)}"><i></i><span class="lg-n">${esc(g.name)}</span><b>${p}%</b>${inPlan ? `<small>ควรถึง ${e}%</small>` : ''}</a></li>`; }).join('');
    return `<div class="h3-chart">
      <div class="h3-ring"><svg viewBox="0 0 200 200" role="img" aria-label="ความก้าวหน้า ${Math.round(ov * 100)}% แยกตาม ${n} เรื่อง">${rings}</svg>
        <div class="h3-mid"><b><span data-count="${Math.round(ov * 100)}">0</span><em>%</em></b><small>ทั้งแผน</small></div></div>
      <div class="h3-side"><ul class="h3-leg">${leg}</ul>
        ${inPlan ? '<div class="h3-hint"><i></i> จุดบนวง = ควรถึงตรงนี้แล้ว</div>' : ''}</div>
    </div>`;
  }
  /* ลูกเล่นหลังแสดงผล: ตัวเลขวิ่ง + วงความก้าวหน้า */
  function animateIn() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const rp = $$('.rg-p[data-p]', main);
    if (rp.length) requestAnimationFrame(() => requestAnimationFrame(() => rp.forEach((el, i) => { el.style.transitionDelay = reduce ? '0s' : (i * 0.12) + 's'; el.style.strokeDasharray = `${Math.max(0.001, +el.dataset.p)} 100`; })));
    $$('[data-count]', main).forEach(el => {
      const to = +el.dataset.count; if (reduce || !to) { el.textContent = to; return; }
      const t0 = performance.now(), d = 900;
      const step = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    $$('.ring[data-p]', main).forEach(el => {
      const to = +el.dataset.p; if (reduce) { el.style.setProperty('--p', to); return; }
      const t0 = performance.now(), d = 1100;
      const step = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); el.style.setProperty('--p', (to * e).toFixed(1)); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }

  /* ---------- เป้าหมาย ---------- */
  function indAction(ind) {
    const b = l => `<button class="btn sec" style="min-height:38px;padding:0 12px" data-act="ind" data-id="${esc(ind.id)}">${l}</button>`;
    if (ind.kind) return ind.kind === 'manual' ? b('บันทึกค่า') : ind.kind === 'gain' ? b('บันทึกคะแนน') : ind.kind === 'duoday' || ind.kind === 'duoles' ? '<a class="btn sec" style="min-height:38px;padding:0 12px" href="#/log/quick">ส่งด่าน</a>' : ind.kind === 'duo' ? '<a class="btn sec" style="min-height:38px;padding:0 12px" href="#/log/quick">บันทึก Score</a>' : ind.kind === 'board' ? '<a class="btn sec" style="min-height:38px;padding:0 12px" href="#/model/board">บันทึก</a>' : ind.kind === 'ms' ? '<span class="meta">ติ๊กที่จุดส่งงาน</span>' : '<span class="meta">อัตโนมัติ</span>';
    if (/^duo_/.test(ind.source || '')) return '<a class="btn sec" style="min-height:38px;padding:0 12px" href="#/log/quick">ส่งด่าน</a>';
    if (ind.source) return '<span class="meta">อัตโนมัติ</span>';
    return b(ind.type === 'count' ? '+ เพิ่ม' : 'บันทึกค่า');
  }
  function indTable(list, owner) {
    return `<div class="scroll-x"><table class="t3 grid3 ind3 stack"><thead><tr><th class="c" style="width:44px">ที่</th><th>ตัวชี้วัด</th><th style="width:16%">ค่าปัจจุบัน</th><th style="width:24%">ค่าเป้าหมาย</th><th style="width:16%">ความก้าวหน้า</th>${owner ? '<th style="width:1%">บันทึก</th>' : ''}</tr></thead><tbody>
      ${list.map((ind, i) => { const v = indicator(ind), met = isMet(ind), wait = !met && v.pct >= 1, pc = Math.max(0, Math.round(Math.min(1, v.pct) * 100)); return `<tr style="${gvars(ind.goal)}"><td data-l="ที่" class="c no">${i + 1}</td><td data-l="ตัวชี้วัด">${tag(ind.goal)} ${esc(ind.name)}${ind.carried_from ? ' <span class="chip st-none" title="ยกมาจากแผนก่อน">ต่อเนื่อง</span>' : ''}</td><td data-l="ค่าปัจจุบัน" class="n"><b>${esc(v.cur)}</b></td><td data-l="ค่าเป้าหมาย">${esc(tgtText(ind))}${minText(ind) !== '–' ? `<div class="meta">ขั้นต่ำ ${esc(minText(ind))}</div>` : ''}</td>
        <td data-l="ความก้าวหน้า">${met ? '<span class="ok3">✓ ถึงเป้า</span>' : wait ? `<span class="wt3">ถึงเป้า · รอหลักฐาน</span>${owner ? `<a class="wt3-a" href="#/evidence?g=${esc(ind.goal)}&i=${esc(ind.id)}">แนบหลักฐาน</a>` : ''}` : `<div class="pb3"><i style="width:${pc}%"></i></div><small class="pb3-n">${pc}%</small>`}</td>
        ${owner ? `<td data-l="บันทึก" class="n">${indAction(ind)}</td>` : ''}</tr>`; }).join('')}
    </tbody></table></div>`;
  }

  /* ---------- ส่งงาน (ที่เดียวสำหรับติ๊กงานและจุดส่งงาน) ---------- */

  /* ---------- ปฏิทินดำเนินงาน ---------- */
  const CAL_KIND = { ms: ['จุดส่งงาน ★', '#8C5A1E'], plan: ['เริ่ม/สิ้นสุดแผน', '#14336B'], eng: ['ฝึกภาษา', '#2B6C8F'], meet: ['นำประชุม', '#4B3F8F'], exam: ['สอบ/วัดผล', '#2E7D6B'], ev: ['หลักฐาน', '#525868'], dir: ['ความเห็น ผอ.', '#A93226'] };
  function calEvents() {
    const E = {}, add = (d, k, label, extra) => { if (!d) return; d = String(d).slice(0, 10); (E[d] = E[d] || []).push(Object.assign({ k, label }, extra || {})); };
    P.milestones.forEach(m => add(m.date, 'ms', m.title, { goal: m.goal, done: isDone(m.id), id: m.id, s: '★ ' + m.title }));
    add(P.start, 'plan', 'เริ่มต้นแผน', { s: 'เริ่มแผน' }); add(P.end, 'plan', 'สิ้นสุดแผน', { s: 'สิ้นแผน' });
    db.english.forEach(r => add(r.date, 'eng', num(r.lessons) ? `Duolingo ${fmt(r.lessons, 0)} ด่าน${duoEv().has(d10(r)) ? ' · มีภาพ' : ' · รอภาพ'}` : `ฝึกภาษาอังกฤษ ${fmt(r.minutes || 0, 0)} นาที${num(r.words) ? ' · ศัพท์ ' + fmt(r.words, 0) + ' คำ' : ''}`, { s: num(r.lessons) ? (duoEv().has(d10(r)) ? '✓ ' : '') + fmt(r.lessons, 0) + ' ด่าน' : fmt(r.minutes || 0, 0) + ' นาที' }));
    db.meetings.forEach(r => add(r.date, 'meet', `นำประชุมครั้งที่ ${r.no || ''}${r.topic ? ' — ' + r.topic : ''}`, { s: 'นำประชุม' }));
    db.exams.forEach(r => add(r.date, 'exam', `สอบวัดระดับ ${r.level || ''}${has(r.score) ? ' (' + r.score + ')' : ''}`, { s: 'ผลสอบ' }));
    db.evidence.filter(r => !isDay(r)).forEach(r => add(r.date, 'ev', r.title || 'หลักฐาน', { s: 'หลักฐาน' }));
    db.notes.forEach(r => add(r.date, 'dir', r.kind === 'ack' ? 'ผู้อำนวยการรับทราบความก้าวหน้า' : 'ความเห็นผู้อำนวยการ', { s: 'ผอ. ตอบ' }));
    return E;
  }
  function calDayList(d, ev) {
    return (ev || []).map(e => `<li class="cal-li"><i style="background:${e.k === 'ms' ? gcol(e.goal) : CAL_KIND[e.k][1]}"></i><div><b>${esc(e.label)}</b><div class="meta">${CAL_KIND[e.k][0]}${e.k === 'ms' ? ' · ' + (e.done ? '✓ เสร็จแล้ว' : parse(d) < today() ? 'เลยกำหนด' : 'รอดำเนินการ') : ''}</div></div></li>`).join('') || '<li class="meta">ไม่มีกิจกรรมในวันนี้</li>';
  }
  /* ======================= รุ่น 3.0 ======================= */
  /* วิสัยทัศน์ตัวหนังสือวิ่ง: หยุดเมื่อชี้/แตะปุ่ม และเป็นข้อความนิ่งเมื่อผู้ใช้ตั้งค่าลดการเคลื่อนไหว */
  function visionBar(v) {
    if (!v) return '';
    const off = store.get('viriya-mqoff', false), wheel = '<svg class="mq-w" viewBox="0 0 100 100" aria-hidden="true"><use href="#logo-wheel"/></svg>';
    const one = `<span class="mq-t">${esc(v)}</span>${wheel}`, sec = Math.max(38, Math.round(v.length * 0.42));
    return `<section class="mq ${off ? 'off' : ''}" aria-label="วิสัยทัศน์การพัฒนาตนเอง"><span class="mq-k">วิสัยทัศน์</span>
      <p class="sr">${esc(v)}</p>
      <div class="mq-v" aria-hidden="true"><div class="mq-r" style="--mq:${sec}s"><div>${one}${one}</div><div>${one}${one}</div></div></div>
      <button type="button" class="mq-b" data-act="mqtoggle" aria-label="${off ? 'เล่นตัวหนังสือวิ่ง' : 'หยุดตัวหนังสือวิ่ง'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p1" d="M8 5.5v13M16 5.5v13"/><path class="p2" d="M8 5.5v13l10.5-6.5z"/></svg></button></section>`;
  }
  /* เม็ดประกายรอบภาพ: [ซ้าย %, บน %, ขนาด px, เริ่มช้า วินาที, รอบละ วินาที] เลี่ยงใบหน้า */
  const MOTES = [[14, 30, 9, 0, 7], [22, 62, 13, 1.2, 8], [30, 14, 8, 2.6, 7], [33, 44, 11, 4.1, 9], [27, 82, 9, 3.3, 8], [68, 8, 10, 1.7, 8], [82, 18, 8, 3.9, 7], [86, 42, 13, .6, 9], [74, 52, 9, 2.2, 7], [92, 66, 10, 4.8, 8], [70, 74, 12, 5.4, 9], [80, 88, 8, 1, 7], [18, 48, 7, 5.9, 8], [90, 30, 7, 6.3, 9], [64, 63, 7, 3, 8], [36, 70, 7, 6.8, 7]].map(m => `<i style="left:${m[0]}%;top:${m[1]}%;width:${m[2]}px;height:${m[2]}px;animation-delay:-${m[3]}s;animation-duration:${m[4]}s"></i>`).join('');
  function hero(pf, greet, ov, st, doneT, doneM) {
    const cell = (n, of, label, bar, href) => `<${href ? `a href="${href}"` : 'div'} class="hn"><b>${n}${of ? `<em>/${of}</em>` : ''}</b><span>${label}</span>${bar || ''}</${href ? 'a' : 'div'}>`, num = v => `<span data-count="${v}">0</span>`;
    const hs = heroStatus(st), name = String(pf.name || '').split(' (')[0], t = today(), inPlan = t >= START && t <= END;
    const pos = String(pf.position || '').split('•').map(s => s.trim()).filter(Boolean), nx = nextStep().next;
    const nT = TASKS.length, nM = P.milestones.length, w = Math.max(0, Math.min(TOTAL_WEEKS, weekNo(t)));
    const bar = (v, n) => `<span class="st-bar"><i style="width:${n ? Math.round(v / n * 100) : 0}%"></i></span>`;
    const dots = nM <= 14 ? `<span class="st-dots">${P.milestones.slice().sort(byDate).map(m => `<i class="${confirmed(m) ? 'on' : parse(m.date) < t ? 'late' : ''}"></i>`).join('')}</span>` : bar(doneM, nM), ei = evItems(), nE = ei.length, doneE = ei.filter(confirmed).length;
    return `<section class="hb" aria-label="ภาพรวม">
      <div class="hb-main">
        <svg class="hb-wheel" viewBox="0 0 100 100" aria-hidden="true"><use href="#logo-wheel"/></svg>
        <div class="hb-copy">
          <div class="hb-top"><b>${greet}</b><span>${thDate(todayIso(), true)}</span></div>
          <h1 class="hb-name${name.split(' ').some(x => x.length > 14) ? ' lg' : ''}">${esc(name).replace(/^(\S+) (.+)$/, '$1 <span>$2</span>')}</h1>
          <p class="hb-role"><b>${esc(pos.join(' · '))}</b><br>${esc(pf.school || '')}</p>
          <div class="btns"><a class="btn saf" href="${nx[1]}">${esc(nx[0])}${ic('right')}</a><a class="btn ghost" href="#/goals">ดู ${P.goals.length} เรื่องที่พัฒนา</a></div>
          <div class="hb-status s-${hs[0]}" role="status"><i class="led" aria-hidden="true"></i><span><b>${hs[1]}</b> ${hs[2].split(' · ').pop()}</span></div>
        </div>
        <figure class="hb-photo"><img src="assets/img/hero-monk.webp" alt="${esc(pf.name)}" width="900" height="1125"><span class="hb-sp" aria-hidden="true">${MOTES}</span></figure>
        <div class="hb-nums">
          ${cell(hs[4] != null ? num(hs[4]) : '✓', '', hs[4] != null ? hs[5] : hs[3], bar(w, TOTAL_WEEKS))}
          ${cell(num(doneT), nT, 'งานที่ทำแล้ว', bar(doneT, nT), '#/submit')}
          ${cell(num(doneE), nE, 'มีหลักฐานยืนยัน', bar(doneE, nE), '#/evidence')}
          ${cell(num(doneM), nM, 'จุดส่งงานสำคัญ', dots, '#/calendar')}
        </div>
      </div>
      <div class="hb-ring"><h2>ความก้าวหน้า <small>นับเฉพาะงานที่มีหลักฐาน</small></h2>${ringChart(ov)}</div>
      ${journey()}
    </section>`;
  }
  /* ปฏิทินส่งด่านทั้งแผน: 1 แถวต่อเดือน เขียว = มีภาพ ทอง = เรียนแล้วรอภาพ */
  function duoCal() {
    const ev = duoEv(), les = {}, td = todayIso(); db.english.forEach(r => { if (num(r.lessons)) les[d10(r)] = num(r.lessons); });
    let h = '';
    for (let y = START.getFullYear(), m = START.getMonth(); new Date(y, m, 1) <= END; m++) {
      if (m > 11) { m = 0; y++; }
      const n = new Date(y, m + 1, 0).getDate(); let c = '', k = 0;
      for (let d = 1; d <= n; d++) { const s = `${y}-${pad(m + 1)}-${pad(d)}`, on = les[s], cls = s < P.start || s > P.end ? 'o' : on ? (ev.has(s) ? 'g' : 'w') : s === td ? 't' : ''; if (on && ev.has(s)) k++; c += `<i class="${cls}"${on ? ` title="${thDate(s)} · ${on} ด่าน"` : ''}></i>`; }
      h += `<div class="dc-r"><span>${thDate(`${y}-${pad(m + 1)}-01`).replace(/^\d+ /, '')}</span><div aria-hidden="true">${c}</div><b>${k || '–'}</b></div>`;
    }
    return `<div class="dc" role="img" aria-label="ปฏิทินส่งด่าน มีภาพ ${duoStat().days} วัน">${h}</div><p class="dc-l"><i class="g"></i>มีภาพ <i class="w"></i>เรียนแล้ว รอภาพ <i></i>ไม่ได้เรียน</p>`;
  }
  /* แถบเตือนเย็นนี้ในหน้าหลัก */
  function duoStrip() {
    if (!isDD() || today() < START || today() > END) return '';
    const td = todayIso(), ev = duoEv(), r = duoRow(td), ok = r && ev.has(td), wk = [];
    for (let i = 6; i >= 0; i--) { const s = addDays(td, -i); wk.push([s, duoRow(s) ? (ev.has(s) ? 'g' : 'w') : '']); }
    const n = wk.filter(x => x[1]).length;
    const sg = ok ? ['g', 'ส่งแล้ว'] : r ? ['w', 'รอภาพ'] : ['r', 'ยังไม่ส่ง'];
    return `<section class="dst d-${sg[0]}" aria-label="ภาษาอังกฤษวันนี้"><span class="sig" role="img" aria-label="สัญญาณไฟวันนี้: ${sg[1]}"><span><i class="r"></i><i class="w"></i><i class="g"></i></span><small aria-hidden="true">${sg[1]}</small></span><div class="dst-t"><b>${ok ? `ส่งแล้ววันนี้ ${fmt(r.lessons, 0)} ด่าน` : r ? 'วันนี้เรียนแล้ว เหลือแนบภาพหน้าจอ' : 'เย็นนี้: Duolingo 2 ด่าน แล้วส่งภาพหน้าจอ'}</b><span>7 วันล่าสุดเรียน ${n} วัน · เป้าสัปดาห์ละ 4 วัน</span></div>
      <div class="dst-w" aria-hidden="true">${wk.map(x => `<i class="${x[1]}"></i>`).join('')}</div><a class="btn ${ok ? 'sec' : ''}" href="#/log/quick">${ok ? 'ดูบันทึก' : r ? 'แนบภาพ' : 'ส่งด่านวันนี้'}</a></section>`;
  }
  function goalCard(g, i) {
    const p = Math.round(goalProgress(g.id) * 100), e = Math.round(Math.min(1, goalExpected(g.id)) * 100);
    const nm = P.milestones.filter(m => m.goal === g.id && !isDone(m.id)).sort(byDate)[0], bn = gBanner(g.id);
    return `<a class="card dev" href="#/goals/${esc(g.id)}" style="${gvars(g.id)};--d:${i * 70}ms">
      ${bn ? `<img class="dev-ban" src="${bn}" alt="เรื่องที่ ${i + 1} ${esc(g.name)}" loading="lazy">` : `<div class="dev-h"><span class="dev-ic">${ic(goalIcon(g.id))}</span><h3>${esc(g.name)}</h3></div>`}
      <div class="dev-body">
        <div class="dev-row"><span class="dev-no">เรื่องที่ ${i + 1}</span>${chip(goalStatus(g.id))}</div>
        <p class="dev-t">${esc(g.target || '–')}</p>
        <div class="dev-p"><div class="bar"><i style="width:${p}%"></i>${today() >= START ? `<em style="left:${e}%" title="ควรถึง ${e}%"></em>` : ''}</div><b>${p}%</b></div>
        <div class="dev-f"><span class="meta">${nm ? `★ ${esc(nm.title)} · ${thDate(nm.date)}` : '★ ส่งครบแล้ว'}</span><span class="more">ดูรายละเอียด →</span></div>
      </div></a>`;
  }
  /* ประโยคปิดท้ายหน้าหลัก: แยก "N ด้าน คือ ..." ออกมาเล่นขนาดตัวหนังสือ ถ้ารูปประโยคไม่ตรงจะแสดงทั้งประโยค */
  function closing(txt, q) {
    if (!txt && !q) return '';
    const m = /^(\S+?)\s*(\d+) ด้าน คือ (.+)$/.exec(txt), ws = m ? m[3].split(/\s+/).map(x => x.replace(/^และ/, '')) : [];
    const body = m ? `<p class="sr">${esc(txt)}</p><p class="cl-h" aria-hidden="true">${esc(m[1])} <b>${m[2]} ด้าน</b></p>
        <ul class="cl-w" aria-hidden="true">${ws.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : txt ? `<p class="cl-p">${esc(txt)}</p>` : '';
    return `<section class="closing" aria-label="ประโยคปิดท้าย">${txt ? '<p class="cl-k">เป้าประสงค์ของแผน 1 ปี</p>' : ''}${body}${q ? `<p class="cl-q"><span lang="pi">${esc(q[0])}</span><small>${esc(q[1])}</small></p>` : ''}</section>`;
  }
  function vHome() {
    const t = today(), w = weekNo(t), ov = overall(), st = goalStatus('ALL'), pf = P.profile;
    const hr = new Date().getHours(), greet = hr < 12 ? 'อรุณสวัสดิ์' : hr < 17 ? 'สวัสดี' : 'สายัณห์สวัสดิ์';
    const q = LP.quotes[Math.max(0, w) % LP.quotes.length];
    const doneT = TASKS.filter(x => isDone(x.id)).length, doneM = P.milestones.filter(confirmed).length;
    const vision = pf.vision || '';
    return `${planBanner()}${planStrip()}
    <div class="grid home">
      ${visionBar(vision)}
      ${hero(pf, greet, ov, st, doneT, doneM)}
      ${duoStrip()}
      <section aria-labelledby="devs-t"><h2 class="sec-t" id="devs-t">${P.goals.length} เรื่องที่ต้องการพัฒนา <span class="meta">แตะการ์ดเพื่อดูรายละเอียด</span></h2>
        <div class="devs">${P.goals.map(goalCard).join('')}</div></section>
      ${swotGrid(P)}
      ${closing(P.legacy ? PD.purpose || '' : '', q)}
    </div>`;
  }

  /* ---------- หน้า 4 เรื่อง: แบนเนอร์ + ตาราง + เส้นทางหมุดหมาย (ติ๊กได้ในตัว) ---------- */
  const tlState = {};
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('tlm')) tlState[d.dataset.k] = d.open; }, true);
  function goalTimeline(gid) {
    const t = today(), cur = t >= START && t <= END ? monthIdx(t) : t > END ? NM : -1;
    const mss = P.milestones.filter(m => m.goal === gid);
    const rows = Array.from({ length: NM }, (_, i) => {
      const ts = TASKS.filter(x => x.m === i && x.g === gid), ms = mss.filter(m => monthIdx(parse(m.date)) === i && parse(m.date) >= START);
      const items = ts.length + ms.length; if (!items) return '';
      const dn = ts.filter(x => isDone(x.id)).length + ms.filter(x => isDone(x.id)).length;
      const state = dn === items ? 'ok' : i < cur ? 'late' : i === cur ? 'now' : 'next';
      const k = gid + ':' + i, open = k in tlState ? tlState[k] : i === cur;
      return `<li class="tl-${state}"><details class="tlm" data-k="${k}" ${open ? 'open' : ''}>
        <summary><span class="tl-dot" aria-hidden="true">${state === 'ok' ? '✓' : ms.length ? '★' : ''}</span><span class="tl-m">${monthLabel(i)}</span>
          <span class="tl-t">${ms.length ? '★ ' + esc(ms.map(m => m.title).join(' · ')) : esc((ts.find(x => x.d) || ts[0] || {}).t || 'งานประจำเดือน')}</span>
          <span class="tl-n" title="ทำแล้ว ${dn} จาก ${items}">${dn}/${items}</span></summary>
        <ul class="todo">${ms.map(msItem).join('')}${ts.map(x => taskItem(x)).join('')}</ul></details></li>`;
    }).join('');
    return rows ? `<ol class="tl3">${rows}</ol>` : empty('cal', 'เรื่องนี้ยังไม่มีงานรายเดือน');
  }
  function goalTabs(gid, v) {
    return `<div class="gtabs3" role="tablist">${P.goals.map((g, i) => `<a href="#/goals/${esc(g.id)}${v && v !== 'sum' ? '?v=' + v : ''}" role="tab" aria-selected="${g.id === gid}" class="${g.id === gid ? 'on' : ''}" style="${gvars(g.id)}">${gIconImg(g.id) || `<span class="gt-ic">${ic(goalIcon(g.id))}</span>`}<span><small>เรื่องที่ ${i + 1}</small>${esc(g.name)}</span></a>`).join('')}
      <a href="#/goals/all" role="tab" aria-selected="${gid === 'all'}" class="${gid === 'all' ? 'on' : ''}" style="${gvars('ALL')}">${gIconImg('ALL') || `<span class="gt-ic">${ic('check')}</span>`}<span><small>รวม</small>ตัวชี้วัด ${P.indicators.length} ตัว</span></a></div>`;
  }
  function vGoals(r) {
    const gid = r.arg || GOAL_IDS[0];
    const n = P.indicators.length, need = Math.ceil(n * (P.successPct || 80) / 100);
    if (gid === 'all') return `${planBanner()}${goalTabs(gid)}<div class="goalpage" style="${gvars('ALL')}"><h1 class="h1">ตัวชี้วัดทั้งหมด ${n} ตัว</h1><p class="lead">เกณฑ์ตัดสินเมื่อสิ้นแผน: บรรลุเป้าหมายของแผนเมื่อตัวชี้วัดผ่าน (บรรลุหรือบรรลุขั้นต่ำ) ≥ ร้อยละ ${P.successPct || 80} (${need} จาก ${n} ตัว) และทุกเรื่องถึงขั้นต่ำที่ยอมรับได้ · ถึงเป้าแล้ว ${P.indicators.filter(i => isMet(i)).length} ตัว</p>
      <section class="card">${indTable(P.indicators, true)}</section></div>`;
    const g = goalOf(gid), info = goalInfo(g), gi = GOAL_IDS.indexOf(gid), bn = gBanner(gid);
    const inds = P.indicators.filter(i => i.goal === gid || (P.legacy && gid === 'G4' && i.goal === 'ALL'));
    const evs = evList().filter(e => e.goal === gid && !isDay(e)).sort(byDate).reverse(), evReal = evs.filter(e => !e.sample).length;
    const p = goalProgress(gid), e = Math.min(1, goalExpected(gid));
    const GV = [['sum', 'ภาพรวม', 'target'], ['plan', 'แผนงาน', 'cal'], ['res', 'ผลและหลักฐาน', 'check']], gv = GV.some(x => x[0] === r.q.get('v')) ? r.q.get('v') : 'sum';
    let extra = '', long = '';
    if (P.legacy && gid === 'G3' && isDD()) {
      const di = duoInd(), dl = di ? indLog(di.id).filter(r => duoShot(di.id, r)) : [], b0 = dl.length ? num(dl[0].value) : null, now = dl.length ? num(dl[dl.length - 1].value) : null, up = now == null ? null : now - b0;
      const ck = [[3, 'มี.ค. 70'], [5, 'มิ.ย. 70'], [8, 'ก.ย. 70'], [10, 'ธ.ค. 70']], at = up == null ? -1 : ck.filter(x => up >= x[0]).length;
      const st = duoStat(), all = duoStat(true), row = (x, k) => `<tr>${x.map((c, i) => i ? `<td data-l="${k[i]}">${esc(c)}</td>` : `<th scope="row">${esc(c)}</th>`).join('')}</tr>`;
      const tb = (k, rows) => `<div class="scroll-x"><table class="t3 grid3 stack"><thead><tr>${k.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => row(r, k)).join('')}</tbody></table></div>`;
      extra = `<section class="card gsec duo"><h2 class="h2 gh">ปฏิทินส่งด่าน Duolingo <span class="r">ต่อเนื่อง ${streak()} วัน</span></h2>
          <div class="kpis"><div><b>${st.days}<small>/200</small></b><span>วันที่มีภาพ</span></div><div><b>${fmt(st.les, 0)}<small>/400</small></b><span>ด่านที่มีภาพ</span></div><div><b>${all.days - st.days}</b><span>วันที่รอภาพ</span></div></div>
          ${duoCal()}<div class="btns"><a class="btn" href="#/log/quick">${ic('up')}ส่งด่านวันนี้</a>${st.days ? '<a class="btn sec" href="#/evidence/duo">ดูภาพทั้งหมด</a>' : ''}</div></section>
        <section class="card gsec duo"><h2 class="h2 gh">Duolingo Score เทียบคะแนนตั้งต้น <span class="r">${now == null ? 'ยังไม่บันทึก' : `ตอนนี้ ${fmt(now, 0)} · ${duoStage(now)}`}</span></h2>
          <div class="steps"><div class="${b0 == null ? 'nx' : 'ok'}"><b>${b0 == null ? '1' : '✓'}</b>${b0 == null ? 'ตั้งต้น' : 'ตั้งต้น ' + fmt(b0, 0)}<br>ม.ค. 70</div>${ck.map((x, i) => `<div class="${i < at ? 'ok' : i === at && b0 != null ? 'nx' : ''}"><b>${i < at ? '✓' : i + 2}</b>${b0 == null ? 'เพิ่ม ' + x[0] : fmt(b0 + x[0], 0) + ` (+${x[0]})`}<br>${x[1]}</div>`).join('')}</div>
          <p class="meta">Score บอกความก้าวหน้าในบทเรียนของ Duolingo ไม่ใช่ใบรับรองระดับภาษา</p>
          <div class="btns"><a class="btn sec sm" href="#/log/quick">${ic('pen')}บันทึก Score</a></div></section>`;
      long = `<section class="card gsec"><h2 class="h2 gh">แผนระยะยาว 3 ปี</h2>${tb(['ปี', 'ช่วงเวลา', 'เน้นเรื่อง', 'วิธีเรียน', 'หลักฐาน'], info.years || [])}</section>
        <section class="card gsec"><h2 class="h2 gh">เกี่ยวข้องกับหลักการ ID Plan อย่างไร</h2>${tb(['หลักการ', 'ในแผนภาษาอังกฤษนี้', 'ดูได้จาก'], info.idp || [])}</section>`;
    } else if (P.legacy && gid === 'G3') {
      const ex = latestExam(), li = ex ? LP.cefr.indexOf(ex.level) : -1, di = duoInd(), dl = di ? indLog(di.id) : [], ds = dl.length ? num(dl[dl.length - 1].value) : null;
      const step = (lvl, i, d) => `<div class="${li >= i ? 'ok' : li === i - 1 ? 'nx' : ''}"><b>${li >= i ? '✓' : i + 1}</b>${d}<br>${lvl}</div>`;
      const dst = [[0, '0–9', 'แรกเริ่ม'], [10, '10–19', 'มี.ค. 70'], [20, '20–29', 'มิ.ย. 70'], [30, '30–59', 'ธ.ค. 70'], [60, '60+', 'ระดับ B1']], at = ds == null ? -1 : dst.filter(x => ds >= x[0]).length - 1;
      extra = `${di ? `<section class="card gsec duo"><h2 class="h2 gh">เส้นทาง Duolingo Score <span class="r">${ds == null ? 'ยังไม่บันทึก' : `ตอนนี้ ${fmt(ds, 0)} · ${duoStage(ds)}`}</span></h2>
        <div class="steps">${dst.map((x, i) => `<div class="${i < at ? 'ok' : i === at ? 'nx' : ''}"><b>${i < at ? '✓' : i + 1}</b>${x[1]}<br>${x[2]}</div>`).join('')}</div>
        <p class="meta">${dl.length ? `บันทึกล่าสุด ${thDate(dl[dl.length - 1].date)}${dl[dl.length - 1].note ? ' · ' + esc(dl[dl.length - 1].note) : ''} · ` : ''}จุดตรวจ: 10 ภายใน มี.ค. · 20 ภายใน มิ.ย. · 30 ภายใน ธ.ค. 70 · Score บอกความก้าวหน้าในบทเรียน จึงใช้ EF SET ยืนยันระดับจริง</p>
        <div class="btns"><a class="btn sec sm" href="#/log/quick">${ic('pen')}บันทึก Score</a></div></section>` : ''}
        <div class="cols"><section class="card gsec"><h2 class="h2 gh">เส้นทางระดับ CEFR (EF SET)</h2><div class="steps">${step('เริ่มต้น', 0, 'ม.ค. 70')}${step('เป้า A1', 1, 'มิ.ย. 70')}${step('เป้า A2', 2, 'ธ.ค. 70')}</div>
        <p class="meta">ผลล่าสุด: ${ex ? esc(ex.level) + ' · คะแนน ' + esc(ex.score) + ' · ' + thDate(ex.date) : 'ยังไม่บันทึกผลสอบ'}</p></section>
        <section class="card gsec"><h2 class="h2 gh">ชั่วโมงสะสมเทียบเส้นเป้าหมาย</h2>${cumulativeChart()}<p class="meta">ฝึกต่อเนื่อง <b>${streak()}</b> วัน</p></section></div>`;
    }
    if (P.legacy && gid === 'G4') {
      const cs = ratingSeries('conf').map(s => ({ v: s.avg, l: thDate(s.date) })), rq = reflectionByQuarter().map(q => ({ v: q.avg, l: 'Q' + q.quarter }));
      extra = `<div class="cols"><section class="card gsec"><h2 class="h2 gh">ความมั่นใจในการพูดต่อหน้ากลุ่ม</h2>${lineChart(cs, 5, 'ความมั่นใจ')}</section>
        <section class="card gsec"><h2 class="h2 gh">ผลสะท้อนการนำจากครู</h2>${lineChart(rq, 5, 'ผลสะท้อน')}</section></div>`;
    }
    const sw = (info.swot || []).map(c => { const tx = swotText(P, c); return tx ? `<li class="swl swl-${c[0]}"><em>${esc(c)}</em>${esc(tx)}</li>` : ''; }).join('');
    const sec = (no, title, body, right) => `<section class="card gsec" id="gd${no}"><h2 class="h2 gh">${title}${right ? `<span class="r">${right}</span>` : ''}</h2>${body}</section>`;
    const PH = { P: 'วางแผน', D: 'ลงมือทำ', C: 'ตรวจสอบ', A: 'ปรับปรุง' };
    const pdcaRows = info.pdca || [], span = i => { let n = 1; while (pdcaRows[i + n] && pdcaRows[i + n][0] === pdcaRows[i][0]) n++; return n; };
    const pdca = pdcaRows.length ? `<div class="scroll-x"><table class="t3 grid3 pdca3"><thead><tr><th class="c" style="width:44px">ที่</th><th style="width:118px">ขั้น</th><th>กิจกรรม</th><th style="width:70px" class="c">70:20:10</th><th style="width:150px">ช่วงเวลา</th><th style="width:26%">ผลผลิต / หลักฐาน</th></tr></thead><tbody>
      ${pdcaRows.map((x, i, a) => { const first = !i || a[i - 1][0] !== x[0]; return `<tr class="${first ? 'first' : 'same'}">
        <td data-l="ที่" class="c no">${i + 1}</td>${first ? `<td data-l="ขั้น" class="pdc pdc-${x[0]}" rowspan="${span(i)}"><span class="pd3 pd3-${x[0]}"><b>${x[0]}</b><span>${PH[x[0]] || ''}</span></span></td>` : ''}
        <td data-l="กิจกรรม">${esc(x[1])}</td><td data-l="70:20:10" class="c"><span class="t702">${esc(x[2])}</span></td><td data-l="ช่วงเวลา" class="n">${esc(x[3])}</td><td data-l="ผลผลิต">${esc(x[4])}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="meta">ยังไม่มีกิจกรรม PDCA</p>';
    const items = workItems().filter(x => x.g === gid), dn = items.filter(x => isDone(x.id)).length, met = inds.filter(i => isMet(i)).length;
    const nx = items.filter(x => !isDone(x.id)).sort((a, b) => a.due.localeCompare(b.due))[0], pc = Math.round(p * 100), ec = Math.round(e * 100);
    const tabs = `<div class="gv" role="tablist" aria-label="มุมมองของเรื่องนี้">${GV.map(x => `<a href="#/goals/${esc(gid)}${x[0] === 'sum' ? '' : '?v=' + x[0]}" role="tab" aria-selected="${x[0] === gv}" class="${x[0] === gv ? 'on' : ''}">${ic(x[2])}${x[1]}</a>`).join('')}</div>`;
    const next = nx ? (s => `<section class="gn ${s.lane === 'late' ? 'lt' : ''}"><div><small>งานถัดไปของเรื่องนี้ · ${whenText(s)}</small><b>${nx.k === 'ms' ? '★ ' : ''}${esc(nx.title)}</b></div><a class="btn saf" href="#/submit?g=${esc(gid)}">${ic('send')}ไปส่งงาน</a></section>`)(itemState(nx)) : '';
    const goalBox = `<div class="gt5"><p class="gt5-m">${esc(g.target || '–')}</p>${info.gap ? `<div class="gt5-r"><div><small>ต้นแผน</small>${esc(info.gap[0])}</div><i aria-hidden="true">${ic('right')}</i><div class="z"><small>สิ้นแผน</small>${esc(info.gap[1])}</div></div>` : ''}
      <dl><dt>ขั้นต่ำที่ยอมรับได้</dt><dd>${esc(g.min || '–')}</dd>${info.gap ? `<dt>หลักฐานยืนยัน</dt><dd>${esc(info.gap[2])}</dd>` : ''}</dl></div>`;
    const body = {
      sum: () => `${next}<div class="g2x">${sec(2, 'เป้าหมาย (SMART)', goalBox)}
          ${sec(1, 'ทำไมต้องพัฒนาเรื่องนี้', `${info.why ? `<p class="lead0">${esc(info.why)}</p>` : '<p class="meta">ยังไม่ได้ระบุเหตุผล</p>'}${sw ? `<div class="meta">ที่มาจากการวิเคราะห์ SWOT</div><ul class="swl-list">${sw}</ul>` : ''}`)}</div>
          ${long}${sec(8, 'ประโยชน์ที่คาดว่าจะได้รับ', info.benefit && info.benefit.length ? `<ul class="ben">${info.benefit.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : '<p class="meta">ยังไม่ได้ระบุ</p>')}`,
      plan: () => `${sec(5, 'เส้นทางหมุดหมายตลอดแผน', `<p class="meta tl-help">แตะเดือนเพื่อกางรายการงาน แล้วติ๊กได้ทันที (ข้อมูลตรงกับหน้า “ส่งงาน”)</p>${goalTimeline(gid)}`, `${NM} เดือน`)}
          ${sec(4, 'กิจกรรมตามวงจร PDCA', pdca, '70 งานจริง · 20 เรียนจากคน · 10 ตำรา')}
          ${info.design && info.design.length ? sec(3, 'วิธีการและรายละเอียดการดำเนินงาน', `<table class="t3 grid3 kv3"><tbody>${info.design.map(x => `<tr><th>${esc(x[0])}</th><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table>`) : ''}`,
      res: () => `${sec(6, 'ตัวชี้วัด', inds.length ? indTable(inds, true) : empty('target', 'ยังไม่มีตัวชี้วัด'), `${inds.length} ตัว`)}
          ${extra}
          ${sec(7, 'หลักฐาน', `${evs.length ? `<div class="gal">${evs.slice().sort((x, y) => (x.sample ? 1 : 0) - (y.sample ? 1 : 0)).slice(0, 8).map(x => evCard(x, false)).join('')}</div>` : '<p class="meta" style="margin-top:0">ยังไม่มีหลักฐานของเรื่องนี้</p>'}
            <div class="btns"><a class="btn saf" href="#/evidence?g=${esc(gid)}">${ic('up')}เพิ่มหลักฐาน</a>${evs.length > 8 ? `<a class="btn sec" href="#/evidence/${esc(gid)}">ดูทั้งหมด</a>` : ''}</div>`, evReal === evs.length ? `${evReal} รายการ` : `จริง ${evReal} · ตัวอย่าง ${evs.length - evReal}`)}`
    }[gv]();
    return `${planBanner()}${goalTabs(gid, gv)}
      <div class="goalpage" style="${gvars(gid)}">
      <section class="gx ${bn ? '' : 'nb'}">
        <div class="gx-t"><div class="gd-no">เรื่องที่ ${gi + 1} จาก ${P.goals.length} · ด้าน${esc(domainOf(g.domain).name)}</div><h1>${esc(g.full || g.name).replace(/ระยะยาว/g, 'ระยะ\u2060ยาว')}</h1>${info.competency ? `<div class="gd-c">${esc(info.competency)}</div>` : ''}</div>
        ${bn ? `<img class="gx-ban" src="${bn}" alt="เรื่องที่ ${gi + 1} ${esc(g.name)}">` : ''}
        <div class="gx-k"><div class="gx-p"><span class="gx-n"><b>${pc}%</b>ความก้าวหน้า ${chip(goalStatus(gid))}</span><div class="bar"><i style="width:${pc}%"></i>${today() >= START ? `<em style="left:${ec}%"></em>` : ''}</div><small>ควรถึง ${ec}% ณ วันนี้ · นับที่ทำแล้วทั้งหมด ${Math.round(goalProgress(gid, true) * 100)}%</small></div>
          <div><b>${dn}<em>/${items.length}</em></b><span>งานที่ทำแล้ว</span></div><div><b>${met}<em>/${inds.length}</em></b><span>ตัวชี้วัดถึงเป้า</span></div><div><b>${evReal}</b><span>หลักฐานจริง</span></div></div>
      </section>
      ${tabs}
      <div class="grid gd">${body}
        <div class="btns gd-nav">${gi > 0 ? `<a class="btn sec" href="#/goals/${esc(GOAL_IDS[gi - 1])}">← เรื่องที่ ${gi}</a>` : '<a class="btn sec" href="#/home">← หน้าหลัก</a>'}${gi < GOAL_IDS.length - 1 ? `<a class="btn sec" href="#/goals/${esc(GOAL_IDS[gi + 1])}">เรื่องที่ ${gi + 2} →</a>` : ''}</div>
      </div></div>`;
  }

  /* ---------- ส่งงาน: ภารกิจตอนนี้ + 3 แถวตามความเร่งด่วน ---------- */
  const taskDue = x => iso(new Date(START.getFullYear(), START.getMonth() + x.m + 1, 0));
  function hasEv(id, title) {
    const tw = twinOf(id); if (db.evidence.some(e => e.task && (String(e.task) === String(id) || e.task === tw))) return true;
    return !!title && db.evidence.some(e => !e.task && e.title === title) && TASKS.filter(t => t.t === title).length + P.milestones.filter(m => m.title === title).length === 1;
  }
  const workItems = () => TASKS.map(x => ({ k: 'task', x, id: x.id, g: x.g, title: x.t, due: taskDue(x), ev: needEv(x) }))
    .concat(P.milestones.filter(x => parse(x.date) >= START).map(x => ({ k: 'ms', x, id: x.id, g: x.goal, title: x.title, due: x.date, ev: true })));
  function itemState(it) {
    const dn = isDone(it.id), days = Math.ceil((parse(it.due) - today()) / DAY), ev = it.ev && hasEv(it.id, it.title);
    return { dn, days, ev, lane: dn ? 'done' : days < 0 ? 'late' : days <= 7 ? 'soon' : 'month' };
  }
  const whenText = s => s.dn ? 'ทำแล้ว' : s.days < 0 ? `เลยกำหนด ${-s.days} วัน` : s.days === 0 ? 'ครบกำหนดวันนี้' : `อีก ${s.days} วัน`;
  const steps3 = s => `<span class="st3" aria-label="สถานะ"><i class="${s.dn ? 'on' : ''}">ทำเสร็จ</i><i class="${s.ev ? 'on' : ''}">หลักฐาน</i><i class="${s.dn && s.ev ? 'on' : ''}">ยืนยันแล้ว</i></span>`;
  function subItem(it, o) {
    const s = itemState(it), isMs = it.k === 'ms', w = o || {}, info = [];
    if (!w.goal) info.push(`<span class="gname"><i></i>${esc(it.g === 'ALL' ? 'ทุกเรื่อง' : goalOf(it.g).name)}</span>`);
    if (it.due !== w.due) info.push(`<span class="when">${whenText(s)} · ${thDate(it.due)}</span>`);
    if (it.ev) info.push(s.dn && s.ev ? '<span class="evt ok">✓ มีหลักฐาน</span>' : s.dn ? '<span class="evt wt">รอหลักฐาน</span>' : '<span class="evt">ต้องแนบหลักฐาน</span>');
    return `<li class="si ${s.dn ? 'dn' : s.lane === 'late' ? 'lt' : ''}" style="${gvars(it.g)}" data-act="taskinfo" data-id="${esc(it.id)}">
      <label class="si-ck"><input type="checkbox" data-task="${esc(it.id)}" ${isMs ? 'data-ms="1"' : ''} ${s.dn ? 'checked' : ''}><span class="sr">ทำเสร็จ: ${esc(it.title)}</span></label>
      <button type="button" class="si-b"><span class="si-t">${isMs ? '<b class="star">★</b>' : ''}${esc(it.title)}</span><span class="si-m">${info.join('')}<span class="si-i">ดูคำอธิบาย</span></span></button>
      ${it.ev && !(s.dn && s.ev) ? `<button class="btn sm ${isMs ? 'saf' : 'sec'}" data-act="sendtask" data-id="${esc(it.id)}">${ic(s.dn ? 'up' : 'send')}${s.dn ? 'แนบหลักฐาน' : 'ส่งงาน'}</button>` : ''}
    </li>`;
  }
  function vSubmit(r) {
    const t = today(), inPlan = t >= START && t <= END, cur = inPlan ? monthIdx(t) : t > END ? NM - 1 : 0;
    const m = r.arg != null && r.arg !== '' && !isNaN(+r.arg) ? Math.max(0, Math.min(NM - 1, +r.arg)) : cur;
    const gf = r.q.get('g') || '', viewingCur = m === cur;
    const inM = (it, i) => it.k === 'ms' ? monthIdx(parse(it.due)) === i : it.x.m === i, inMonth = it => inM(it, m);
    const all = workItems().filter(it => !gf || it.g === gf || it.g === 'ALL');
    const scope = all.filter(it => inMonth(it) || (viewingCur && !isDone(it.id) && parse(it.due) < t));
    const L = { late: [], soon: [], month: [], done: [] };
    scope.forEach(it => L[itemState(it).lane].push(it));
    const ord = (a, b) => a.due.localeCompare(b.due) || (a.k === 'ms' ? -1 : 1);
    Object.values(L).forEach(a => a.sort(ord));
    const monthAll = all.filter(inMonth), monthDone = monthAll.filter(it => isDone(it.id)).length;
    const pct = monthAll.length ? Math.round(monthDone / monthAll.length * 100) : 0;
    const evM = monthAll.filter(it => it.ev), evN = evM.length, evD = evM.filter(confirmed).length;
    const top = L.late[0] || L.soon[0] || L.month[0];
    let mission;
    if (top) {
      const s = itemState(top), g = top.g === 'ALL' ? GOAL_IDS[0] : top.g, rest = L.late.length + L.soon.length + L.month.length - 1;
      mission = `<section class="mission ms-${s.lane}" style="${gvars(top.g)}" aria-label="ภารกิจตอนนี้">
        <div class="mi-main">${gIconImg(g) || `<span class="mi-ic">${ic(goalIcon(g))}</span>`}
          <div class="mi-t"><div class="mi-k"><span class="mi-tag">ภารกิจตอนนี้</span><span class="mi-lane">${whenText(s)}</span></div><h2>${top.k === 'ms' ? '★ ' : ''}${esc(top.title)}</h2><div class="mi-m">${esc(top.g === 'ALL' ? 'ทุกเรื่อง' : goalOf(top.g).name)} · กำหนด ${thFull(top.due)}</div></div></div>
        <div class="mi-act">${top.ev ? `<button class="btn saf" data-act="sendtask" data-id="${esc(top.id)}">${ic('send')}ส่งงานนี้</button>` : `<button class="btn saf" data-act="donetask" data-id="${esc(top.id)}">${ic('check')}ทำเสร็จแล้ว</button>`}<button class="btn mi-q" data-act="taskinfo" data-id="${esc(top.id)}">ดูคำอธิบาย</button>
          <span class="meta">${rest ? `ต่อจากนี้เหลืออีก ${rest} งาน` : 'งานสุดท้ายของเดือนนี้'}</span></div></section>`;
    } else mission = `<section class="mission ms-clear"><div class="mi-main"><span class="mi-ic">${ic('check')}</span><div class="mi-t"><h2>ไม่มีงานค้างในเดือนนี้</h2><div class="mi-m">${monthAll.length ? 'ส่งครบทุกงานแล้ว อนุโมทนา' : 'เดือนนี้ไม่มีงานตามแผน'}</div></div></div></section>`;
    /* งานที่ขึ้นเป็นภารกิจแล้ว ไม่แสดงซ้ำในรายการ */
    if (top) ['late', 'soon', 'month'].forEach(k => { L[k] = L[k].filter(x => x !== top); });
    const head = (k, title, sub, n) => `<h2 class="lane-h"><i aria-hidden="true"></i>${title}<span class="n">${n}</span><small>${sub}</small></h2>`;
    const lane = (k, title, sub, list) => list.length ? `<section class="lane lane-${k}">${head(k, title, sub, list.length)}<ul class="si-list">${list.map(x => subItem(x)).join('')}</ul></section>` : '';
    /* เดือนนี้: จัดกลุ่มตามเรื่อง วันกำหนดที่เหมือนกันบอกครั้งเดียวที่หัว */
    const mEnd = iso(new Date(START.getFullYear(), START.getMonth() + m + 1, 0)), eDay = Math.ceil((parse(mEnd) - t) / DAY);
    const monthLane = L.month.length ? `<section class="lane lane-month">${head('month', viewingCur ? 'ภายในเดือนนี้' : `งานของเดือน${monthLabel(m)}`, `ครบกำหนด ${thDate(mEnd)}${eDay >= 0 ? ` · อีก ${eDay} วัน` : ''}`, L.month.length)}
      ${GOAL_IDS.concat('ALL').map(g => { const ls = L.month.filter(x => x.g === g); return ls.length ? `<div class="sgp" style="${gvars(g)}"><h3>${gIconImg(g) || `<span class="gt-ic">${ic(goalIcon(g))}</span>`}${esc(g === 'ALL' ? 'ทุกเรื่อง' : goalOf(g).name)}<span>${ls.length} งาน</span></h3><ul class="si-list">${ls.map(x => subItem(x, { goal: 1, due: mEnd })).join('')}</ul></div>` : ''; }).join('')}</section>` : '';
    const every = workItems(), gq = g => g ? '?g=' + esc(g) : '';
    const strip = `<nav class="mst" aria-label="เลือกเดือน">${Array.from({ length: NM }, (_, i) => { const ls = every.filter(it => inM(it, i) && (!gf || it.g === gf || it.g === 'ALL')), d = ls.filter(x => isDone(x.id)).length, st = ls.length && d === ls.length ? 'ok' : inPlan && i < cur && d < ls.length ? 'late' : ''; return `<a href="#/submit/${i}${gq(gf)}" class="${st} ${i === m ? 'on' : ''} ${inPlan && i === cur ? 'cur' : ''}" ${i === m ? 'aria-current="true"' : ''} aria-label="${monthLabel(i)} ทำแล้ว ${d} จาก ${ls.length} งาน"><b>${monthLabel(i)}</b><small>${st === 'ok' ? '✓ ครบ' : ls.length ? d + '/' + ls.length : '–'}</small></a>`; }).join('')}</nav>`;
    const mAll = every.filter(inMonth), row = (g, name) => { const ls = g ? mAll.filter(x => x.g === g) : mAll, d = ls.filter(x => isDone(x.id)).length; return `<a href="#/submit/${m}${gq(g)}" class="${gf === g ? 'on' : ''}" ${gf === g ? 'aria-current="true"' : ''} style="${gvars(g || 'ALL')}"><i></i><span>${esc(name)}</span><b>${d}/${ls.length}</b><em><u style="width:${ls.length ? d / ls.length * 100 : 0}%"></u></em></a>`; };
    const rail = `<aside class="sx-r card"><div class="sub-prog"><div class="sx-ring" style="--p:${pct}"><span><b>${pct}%</b></span></div><div><b>${monthDone}/${monthAll.length}</b> งานที่ทำแล้ว<br><b>${evD}/${evN}</b> มีหลักฐาน</div></div>
      <div class="gfl5" aria-label="กรองตามเรื่อง">${row('', 'ทุกเรื่อง')}${P.goals.map(g => row(g.id, g.name)).join('')}</div>
      <p class="meta sx-tip">ทำเสร็จแล้วให้ติ๊กช่องด้านหน้า ไม่แน่ใจว่าต้องทำอะไร ให้แตะชื่องานเพื่ออ่านคำอธิบาย</p></aside>`;
    return `${planBanner()}
      <div class="page-head sx-h"><div><h1 class="h1">ส่งงาน</h1><p class="lead">เดือนที่ ${m + 1} · ${monthLabel(m)}${monthTitle(m) ? ' — ' + esc(monthTitle(m)) : ''}</p></div>${!viewingCur ? `<a class="btn sec sm" href="#/submit${gq(gf)}">กลับเดือนปัจจุบัน</a>` : ''}</div>
      ${strip}
      <div class="sx">${mission}${rail}<div class="sx-l">
      ${lane('late', 'เลยกำหนด', 'ทำก่อนเป็นอันดับแรก', L.late)}
      ${lane('soon', 'ภายใน 7 วัน', 'ใกล้ครบกำหนด', L.soon)}
      ${monthLane}
      ${L.done.length ? `<details class="lane lane-done"><summary class="lane-h"><i aria-hidden="true"></i>ทำแล้ว<span class="n">${L.done.length}</span><small>${L.done.some(x => x.ev && !confirmed(x)) ? `รอแนบหลักฐาน ${L.done.filter(x => x.ev && !confirmed(x)).length} งาน · แตะเพื่อดู` : 'แตะเพื่อดู'}</small></summary><ul class="si-list">${L.done.map(x => subItem(x)).join('')}</ul></details>` : ''}
      </div></div>`;
  }
  /* กล่องคำอธิบายงาน: เปิดเมื่อแตะกรอบงาน (ช่องติ๊กยังทำงานตามเดิม) */
  function infoSheet(id) {
    const it = workItems().find(x => String(x.id) === String(id)); if (!it) return;
    const g = it.g === 'ALL' ? GOAL_IDS[0] : it.g, s = itemState(it), h = window.VHelp && window.VHelp(P.legacy ? it.id : '', it.title);
    const sec = (t, b) => `<section><h3>${t}</h3>${b}</section>`;
    openSheet('คำอธิบายงาน', `<div class="send-h" style="${gvars(it.g)}">${gIconImg(g) || `<span class="mi-ic">${ic(goalIcon(g))}</span>`}<div><b>${it.k === 'ms' ? '★ ' : ''}${esc(it.title)}</b><div class="meta">${esc(it.g === 'ALL' ? 'ทุกเรื่อง' : goalOf(it.g).name)} · ${it.x.w && !it.x.d ? 'ช่วง ' + esc(it.x.w) : 'กำหนด ' + thDate(it.due)} · ${whenText(s)}</div></div></div>
      <div class="ti-b" tabindex="-1" style="${gvars(it.g)}">${h ? sec('งานนี้คืออะไร', `<p>${esc(h.what)}</p>`) + sec('ทำไปทำไม', `<p>${esc(h.why)}</p>`) + sec('ทำอย่างไร', `<ol>${h.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`) + sec('แบบไหนถือว่าเสร็จ', `<p>${esc(h.done)}</p>`) + (it.ev ? sec('หลักฐานที่ใช้ได้', `<p>${esc(h.ev || 'ภาพถ่ายหรือไฟล์ผลงานของงานนี้')}</p>`) : '') + (h.terms.length ? sec('ศัพท์ที่ควรรู้', `<dl>${h.terms.map(x => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>`) : '')
        : sec('งานนี้เพิ่มเองในแผน', `<p>ยังไม่มีคำอธิบายสำเร็จรูป ดูเป้าหมายและวิธีพัฒนาได้ที่หน้า “4 เรื่องที่พัฒนา”</p>`)}</div>
      <div class="btns ti-a">${s.dn && (!it.ev || s.ev) ? `<span class="ok3">✓ ${it.ev ? 'ส่งแล้ว มีหลักฐาน' : 'ทำเสร็จแล้ว'}</span><button class="btn sec" data-act="close-sheet">ปิด</button>` : it.ev ? `<button class="btn saf" data-act="sendtask" data-id="${esc(it.id)}">${ic('send')}${s.dn ? 'แนบหลักฐาน' : 'ส่งงานนี้'}</button><button class="btn sec" data-act="close-sheet">ปิด</button>` : `<button class="btn saf" data-act="donetask" data-id="${esc(it.id)}">${ic('check')}ทำเสร็จแล้ว</button><button class="btn sec" data-act="close-sheet">ปิด</button>`}</div>`);
  }
  /* เรื่องวิจัยในชั้นเรียนมักมีชื่อ ใบหน้า หรือคะแนนนักเรียน จึงตั้งหลักฐานเป็นส่วนตัวไว้ก่อน */
  const privG = g => !!P.legacy && g === 'G1';
  function sendSheet(id) {
    const it = workItems().find(x => String(x.id) === String(id)); if (!it) return;
    const g = it.g === 'ALL' ? GOAL_IDS[0] : it.g, s = itemState(it);
    openSheet('ส่งงาน', `<div class="send-h" style="${gvars(it.g)}">${gIconImg(g) || `<span class="mi-ic">${ic(goalIcon(g))}</span>`}<div><b>${it.k === 'ms' ? '★ ' : ''}${esc(it.title)}</b><div class="meta">${esc(goalOf(it.g).name || 'ทุกเรื่อง')} · ${whenText(s)}</div></div></div>
      <ol class="how3 sm"><li><b>1</b>ตรวจว่างานเสร็จ</li><li><b>2</b>เลือกรูปหรือไฟล์</li><li><b>3</b>กด “ส่งงาน”</li></ol>
      <form class="form" data-form="evidence"><input type="hidden" name="task" value="${esc(it.id)}"><input type="hidden" name="ms" value="${it.k === 'ms' ? 1 : ''}"><input type="hidden" name="goal" value="${esc(g)}"><input type="hidden" name="title" value="${esc(it.title)}"><input type="hidden" name="date" value="${todayIso()}">
        <label class="drop" for="ev-file">${ic('up')}<div><b>แตะเพื่อถ่ายภาพหรือเลือกไฟล์หลักฐาน</b></div><div class="meta" id="ev-name">ภาพ, PDF, Word, PowerPoint, Excel ≤ 10 MB</div><input id="ev-file" type="file" name="file" accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xlsx"></label>
        <label class="ckl"><input type="checkbox" name="priv" value="1" ${privG(g) ? 'checked' : ''}> เก็บเป็นส่วนตัว <span class="hint">${privG(g) ? 'เรื่องวิจัยตั้งไว้ให้ เพราะมักมีข้อมูลนักเรียน เอาออกได้' : 'มีใบหน้า ชื่อ หรือคะแนนของนักเรียน'}</span></label>
        <div class="btns"><button class="btn saf full" id="ev-btn">${ic('send')} ส่งงาน</button></div>
        <p class="meta">ยังไม่มีไฟล์ก็กดได้ ระบบจะบันทึกว่า “ทำแล้ว” แต่ยังไม่นับเป็น % ความก้าวหน้าจนกว่าจะแนบหลักฐาน</p></form>`);
  }

  /* ---------- ปฏิทินและบันทึก (หัวร่วม) ---------- */
  function calHead(active) {
    return `<div class="page-head"><div><h1 class="h1">ปฏิทินและบันทึก</h1><p class="lead">ดูกำหนดการ และจดสิ่งที่ทำจริงในแต่ละวัน · ${planName(P)}</p></div></div>
      <div class="seg" role="tablist"><a href="#/calendar" role="tab" aria-selected="${active === 'cal'}" class="${active === 'cal' ? 'on' : ''}">${ic('cal')}ปฏิทิน</a><a href="#/log" role="tab" aria-selected="${active === 'log'}" class="${active === 'log' ? 'on' : ''}">${ic('pen')}บันทึกกิจกรรม</a></div>`;
  }

  /* ---------- แดชบอร์ดผู้บริหาร (เห็นเฉพาะเจ้าของแผน) ---------- */
  const bullet = (p, e) => `<div class="bul" role="img" aria-label="ทำได้ ${p}%${e != null ? ' ควรถึง ' + e + '%' : ''}"><i class="bul-a" style="width:${p}%"></i>${e != null ? `<em class="bul-e" style="left:${e}%"></em>` : ''}</div>`;
  function monthBars(gid) {
    const W = 660, H = 180, B = 34, n = NM, bw = W / n, cur = today() >= START && today() <= END ? monthIdx(today()) : -1;
    const data = Array.from({ length: n }, (_, i) => { const ts = TASKS.filter(x => x.m === i && (!gid || x.g === gid)); return { n: ts.length, d: ts.filter(x => isDone(x.id)).length }; });
    const max = Math.max(1, ...data.map(d => d.n)), y = v => H - B - v / max * (H - B - 20);
    let s = `<svg class="chart mbars" viewBox="0 0 ${W} ${H}" role="img" aria-label="งานตามแผนเทียบงานที่ส่งแล้วรายเดือน">`;
    data.forEach((d, i) => { const x = i * bw + bw * .18, w = bw * .64;
      s += `<rect class="mb-n" x="${x}" y="${y(d.n)}" width="${w}" height="${H - B - y(d.n)}" rx="4"><title>${monthLabel(i)}: ตามแผน ${d.n} งาน</title></rect>`;
      s += `<rect class="mb-d" x="${x}" y="${y(d.d)}" width="${w}" height="${H - B - y(d.d)}" rx="4"><title>${monthLabel(i)}: ทำแล้ว ${d.d} งาน</title></rect>`;
      if (d.n) s += `<text x="${x + w / 2}" y="${y(d.n) - 5}" text-anchor="middle" class="mb-v">${d.d}/${d.n}</text>`;
      s += `<text x="${x + w / 2}" y="${H - 12}" text-anchor="middle" class="mb-l${i === cur ? ' now' : ''}">${monthLabel(i).split(' ')[0]}</text>`; });
    return s + `<line x1="0" x2="${W}" y1="${H - B}" y2="${H - B}" class="mb-ax"/></svg><div class="legend"><span><i class="lg mbn"></i>งานตามแผน</span><span><i class="lg mbd"></i>ทำแล้ว</span></div>`;
  }
  function vDashboard(r) {
    const tab = r.arg && (GOAL_IDS.includes(r.arg)) ? r.arg : 'all', inPlan = today() >= START;
    const shared = store.get(LS.set, {}).dirshare === 'on';
    const kpi = (v, l, s, cls) => `<div class="kpi ${cls || ''}"><b>${v}</b><span>${l}</span>${s ? `<small>${s}</small>` : ''}</div>`;
    const tabs = `<div class="gtabs3 dtabs" role="tablist"><a href="#/dashboard" class="${tab === 'all' ? 'on' : ''}" style="${gvars('ALL')}">${P.legacy ? '<img class="gimg" src="assets/img/logo-256.png" alt="">' : `<span class="gt-ic">${ic('layers')}</span>`}<span><small>ภาพรวม</small>ทั้งแผน</span></a>${P.goals.map((g, i) => `<a href="#/dashboard/${esc(g.id)}" class="${tab === g.id ? 'on' : ''}" style="${gvars(g.id)}">${gIconImg(g.id) || `<span class="gt-ic">${ic(goalIcon(g.id))}</span>`}<span><small>เรื่องที่ ${i + 1}</small>${esc(g.name)}</span></a>`).join('')}</div>`;

    const actions = `<div class="btns dash-act"><a class="btn saf" href="#/report">${ic('print')}ทำรายงานให้ ผอ.</a></div>`;
    if (tab === 'all') {
      const ov = Math.round(overall() * 100), ex = inPlan ? Math.round(GOAL_IDS.reduce((s, g) => s + Math.min(1, goalExpected(g)), 0) / Math.max(1, GOAL_IDS.length) * 100) : 0;
      const doneT = TASKS.filter(x => isDone(x.id)).length, doneM = P.milestones.filter(confirmed).length, ei = evItems(), met = P.indicators.filter(i => isMet(i)).length;
      const lateM = P.milestones.filter(m => !isDone(m.id) && parse(m.date) < today());
      const D7 = todayIso(), rows = P.goals.map((g, i) => ({ g, i, p: Math.round(goalProgress(g.id) * 100), e: inPlan ? Math.round(Math.min(1, goalExpected(g.id)) * 100) : null, s: goalStatus(g.id) }));
      const slow = rows.filter(x => /late|watch/.test(x.s[0])).sort((a, b) => (b.e - b.p) - (a.e - a.p)), wait = ei.filter(x => isDone(x.id) && !hasEv(x.id, x.title)).length;
      const todo = ei.filter(x => !isDone(x.id) && x.due >= D7).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3), od = ei.filter(x => !isDone(x.id) && x.due < D7).length;
      const gOf = id => (P.milestones.find(m => m.id === id) || {}).goal || (TASKS.find(x => x.id === id) || {}).g || 'ALL';
      return `<div class="page-head ph9"><div><h1 class="h1">รายงานและผล</h1><p class="lead">${planName(P)} ณ ${thFull(todayIso())}</p></div>${actions}</div>
        <div class="q3">
          <section class="q9 q9-a"><h2>ถึงไหนแล้ว</h2><div class="q9-n"><b>${ov}%</b><span>${inPlan ? `ควรถึง ${ex}%` : 'ยังไม่เริ่มแผน'}</span></div><div class="q9-b" role="img" aria-label="ทำได้ ${ov}% ควรถึง ${ex}%"><i style="width:${ov}%"></i><em style="left:${Math.min(99, ex)}%"></em></div>
            <p class="q9-m">${inPlan ? `สัปดาห์ที่ ${Math.max(0, Math.min(TOTAL_WEEKS, weekNo(today())))} จาก ${TOTAL_WEEKS} เหลือ ${Math.max(0, Math.ceil((END - today()) / DAY))} วัน` : `เริ่มแผน ${thDate(P.start)}`}</p>
            <dl><div><dt>งานที่ทำแล้ว</dt><dd>${doneT}/${TASKS.length}</dd></div><div><dt>มีหลักฐาน</dt><dd>${ei.filter(confirmed).length}/${ei.length}</dd></div><div><dt>ตัวชี้วัดถึงเป้า</dt><dd>${met}/${P.indicators.length}</dd></div></dl></section>
          <section class="card q9"><h2>อะไรช้า</h2>${slow.length || od || wait ? `<ul class="q9-l">${slow.slice(0, 3).map(x => `<li style="${gvars(x.g.id)}"><a href="#/dashboard/${esc(x.g.id)}"><i></i><span><b>${esc(x.g.name)}</b><small>ทำได้ ${x.p}% ควรถึง ${x.e}%</small></span></a></li>`).join('')}</ul>${od ? `<p class="q9-f">เลยกำหนด <b>${od}</b> งาน</p>` : ''}${wait ? `<p class="q9-f">ทำแล้วแต่รอหลักฐาน <b>${wait}</b> งาน <a href="#/evidence">แนบหลักฐาน</a></p>` : ''}` : `<p class="q9-ok">${ic('check')}ไม่มีเรื่องที่ช้ากว่าแผน</p>`}</section>
          <section class="card q9"><h2>ต้องส่งอะไรต่อ</h2>${todo.length ? `<ul class="q9-l">${todo.map(x => `<li style="${gvars(gOf(x.id))}"><a href="#/submit"><i></i><span><b>${esc(x.title)}</b><small>ภายใน ${thDate(x.due)}</small></span></a></li>`).join('')}</ul>` : '<p class="q9-ok">ส่งครบทุกงานแล้ว</p>'}<a class="btn sec sm" href="#/submit">ดูงานทั้งหมด</a></section>
        </div>
        <section class="card rp9 rp11"><h2 class="h2">ความก้าวหน้ารายเรื่อง <span class="r">แท่ง = ทำได้ · ขีด = ควรถึง</span></h2>
          <table class="t3 bultab"><tbody>${rows.map(({ g, i, p, e, s }) => `<tr style="${gvars(g.id)}"><th><a href="#/dashboard/${esc(g.id)}">${gIconImg(g.id)}<span><small>เรื่องที่ ${i + 1}</small>${esc(g.name)}</span></a></th><td>${bullet(p, e)}</td><td class="n"><b>${p}%</b></td><td class="rs"><small>ผลถึงเป้า</small><b>${goalInds(g.id).filter(x => isMet(x)).length}/${goalInds(g.id).length}</b></td><td>${chip(s)}</td></tr>`).join('')}</tbody></table>
          <p class="meta">แท่งคือส่วนที่ทำแล้วและมีหลักฐาน ส่วน “ผลถึงเป้า” นับตัวชี้วัดที่ถึงค่าเป้าหมายจริง งานเสร็จจึงยังไม่ได้แปลว่าผลถึงเป้า</p>
            <p class="meta privb">${ic('lock')}หน้านี้เห็นเฉพาะท่าน ลิงก์สำหรับ ผอ. ${shared ? 'เปิดอยู่' : 'ปิดอยู่'} <a href="#/profile/share">ตั้งค่า</a></p></section>
        <details class="card dt9 big" data-dt="ind"><summary><span>ตัวชี้วัด ${P.indicators.length} ตัว</span><small>ถึงเป้าแล้ว ${met} ตัว ต้องผ่านอย่างน้อยร้อยละ ${P.successPct || 80} และทุกเรื่องถึงขั้นต่ำ</small></summary>${indTable(P.indicators, false)}</details>
        <details class="card dt9 big" data-dt="ms"><summary><span>จุดส่งงานสำคัญ ${P.milestones.length} จุด</span><small>ยืนยันแล้ว ${doneM}${lateM.length ? ` เลยกำหนด ${lateM.length}` : ''}</small></summary><ul class="msl">${P.milestones.slice().sort(byDate).map(m => `<li class="${isDone(m.id) ? 'ok' : parse(m.date) < today() ? 'late' : ''}" style="${gvars(m.goal)}"><i></i><b>${esc(m.title)}</b><span>${isDone(m.id) ? '✓ ' : ''}${thDate(m.date)}</span></li>`).join('')}</ul></details>
        <details class="card dt9 big" data-dt="mon"><summary><span>ผลงานรายเดือน</span><small>ตลอดแผน ${NM} เดือน</small></summary>${monthBars('')}</details>`;
    }
    const g = goalOf(tab), gi = GOAL_IDS.indexOf(tab), p = Math.round(goalProgress(tab) * 100), e = inPlan ? Math.round(Math.min(1, goalExpected(tab)) * 100) : null;
    const ts = goalTasks(tab), mss = P.milestones.filter(m => m.goal === tab).sort(byDate), inds = P.indicators.filter(i => i.goal === tab), evs = db.evidence.filter(x => x.goal === tab && !isDay(x)).sort(byDate).reverse();
    return `<div class="page-head ph9"><div><h1 class="h1">ผลของเรื่องที่ ${gi + 1}</h1><p class="lead">${esc(g.full || g.name)}</p></div>${actions}</div>${tabs}
      <div class="goalpage" style="${gvars(tab)}">
      ${gBanner(tab) ? `<img class="dash-ban" src="${gBanner(tab)}" alt="">` : ''}
      <div class="kpis6">${kpi(p + '%', 'ความก้าวหน้า', e != null ? 'ควรถึง ' + e + '%' : '', e == null || p >= e ? 'up' : 'dn')}${kpi(ts.filter(x => isDone(x.id)).length + '/' + ts.length, 'งานรายเดือน')}${kpi(mss.filter(confirmed).length + '/' + mss.length, 'จุดส่งงาน ★')}${kpi(inds.filter(i => isMet(i)).length + '/' + inds.length, 'ตัวชี้วัดถึงเป้า')}${kpi(evs.length, 'หลักฐาน')}</div>
      <section class="card gsec"><h2 class="h2 gh">ความก้าวหน้าเทียบเวลา</h2>${bullet(p, e)}<p class="meta">${goalStatus(tab)[1]} · ${isG3(tab) ? isDD() ? 'เฉลี่ยจากตัวชี้วัด 3 ตัว ได้แก่ วันที่เรียน ด่านที่ผ่าน และ Duolingo Score ที่เพิ่มขึ้น' : 'เฉลี่ยจากตัวชี้วัดของเรื่องนี้' : evItems(tab).length ? 'นับเฉพาะผลงานและจุดส่งงานที่มีหลักฐานยืนยัน' : 'คำนวณจากตัวชี้วัด'} · ถ้านับที่ทำแล้วทั้งหมด ${Math.round(goalProgress(tab, true) * 100)}%</p></section>
      <section class="card gsec"><h2 class="h2 gh">งานรายเดือน</h2>${monthBars(tab)}</section>
      <div class="cols"><section class="card gsec"><h2 class="h2 gh">ตัวชี้วัด</h2>${inds.length ? indTable(inds, false) : '<p class="meta">–</p>'}</section>
        <section class="card gsec"><h2 class="h2 gh">จุดส่งงาน ★</h2><ul class="msl">${mss.map(m => `<li class="${isDone(m.id) ? 'ok' : parse(m.date) < today() ? 'late' : ''}" style="${gvars(tab)}"><i></i><b>${esc(m.title)}</b><span>${isDone(m.id) ? '✓ ' : ''}${thDate(m.date)}</span></li>`).join('') || '<li class="meta">–</li>'}</ul></section></div>
      <section class="card gsec"><h2 class="h2 gh">หลักฐานล่าสุด <span class="r">${evs.length} รายการ</span></h2>${evs.length ? `<div class="gal">${evs.slice(0, 8).map(x => evCard(x, false)).join('')}</div>` : '<p class="meta">ยังไม่มีหลักฐาน</p>'}</section></div>`;
  }

  /* ---------- เอกสารแก้ไขได้ + Word + Google Docs ---------- */
  const DOCS_KEY = 'viriya-docs';
  const docSaved = k => store.get(DOCS_KEY, {})[k] || null;
  function docSave(k, html) { const all = store.get(DOCS_KEY, {}); if (html == null) delete all[k]; else all[k] = { html, at: new Date().toISOString() }; store.set(DOCS_KEY, all); }
  const docKey = (name, pid) => (pid || curId) + ':' + name;
  function docView(title, sub, k, gen, extra) {
    const s = docSaved(k);
    return `<div class="doc-head"><div><h1 class="h1">${title}</h1><p class="meta" style="margin:0">${sub}</p></div>
      <div class="doc-tools" data-doc="${esc(k)}" data-title="${esc(title)}">${extra || ''}
        <button class="btn sec" data-act="docedit" aria-pressed="false">${ic('pen')}<span>แก้ไขข้อความ</span></button>
        <button class="btn sec" data-act="docword">${ic('download')}Word</button>
        <button class="btn sec" data-act="docgdoc">${ic('doc')}Google Docs</button>
        <button class="btn saf" data-act="print">${ic('print')}พิมพ์ / PDF</button></div></div>
      <div class="doc-note" id="docNote" ${s ? '' : 'hidden'}>${ic('pen')}<span>เอกสารนี้เป็น<b>ฉบับที่แก้ไขเอง</b>${s ? ' (บันทึกล่าสุด ' + thDate(s.at.slice(0, 10)) + ')' : ''} · ข้อมูลที่บันทึกภายหลังจะไม่อัปเดตในฉบับนี้</span><button class="lnk" data-act="docreset">คืนค่าเป็นฉบับจากข้อมูลล่าสุด</button></div>
      <div class="doc-edit-hint" id="docHint" hidden>${ic('pen')} โหมดแก้ไข: แตะข้อความบนกระดาษแล้วพิมพ์ได้เลย ระบบบันทึกให้อัตโนมัติ · กด “เสร็จสิ้น” เมื่อแก้เสร็จ</div>
      <div class="report-preview" id="docPrev">${s ? s.html : gen}</div>`;
  }
  const cleanDoc = el => { const c = el.cloneNode(true); c.querySelectorAll('[contenteditable]').forEach(x => x.removeAttribute('contenteditable')); return c; };
  function docToggle(btn) {
    const prev = $('#docPrev'), on = !prev.classList.contains('editing'), k = btn.closest('.doc-tools').dataset.doc;
    prev.classList.toggle('editing', on);
    $$('.paper', prev).forEach(p => on ? p.setAttribute('contenteditable', 'true') : p.removeAttribute('contenteditable'));
    btn.setAttribute('aria-pressed', on); btn.querySelector('span').textContent = on ? 'เสร็จสิ้น' : 'แก้ไขข้อความ'; btn.classList.toggle('saf', on); btn.classList.toggle('sec', !on);
    $('#docHint').hidden = !on;
    if (on) { prev.oninput = () => { clearTimeout(prev._t); prev._t = setTimeout(() => { const h = cleanDoc(prev).innerHTML; docSave(k, h); $('#printArea').innerHTML = h; $('#docNote').hidden = false; }, 400); }; const f = $('.paper', prev); f && f.focus(); }
    else { prev.oninput = null; toast('บันทึกเอกสารแล้ว', 'ok'); }
  }
  /* Word และ Google Docs ใช้ไฟล์ .docx เดียวกัน สร้างจากหน้ากระดาษที่เห็นบนจอ (docx.js) */
  const PX = 96 / 2.54;
  async function docBlob(title, opt) {
    const prev = $('#docPrev'); if (prev.classList.contains('editing')) docToggle($('[data-act=docedit]'));
    try { await Promise.all(['400 16px "TH Sarabun New"', '700 16px "TH Sarabun New"'].map(f => document.fonts.load(f, 'กขค'))); } catch (e) { }
    const pages = $$('.paper', prev).map((el, i) => ({ el, no: i + 1, fmt: 'dash', show: i > 0, w: 21 * PX, h: 29.7 * PX, m: { t: (el.classList.contains('memo') ? 1.5 : 2.5) * PX, r: 2 * PX, b: 2 * PX, l: 3 * PX } }));
    return VDocx.build(Object.assign({ pages, title }, opt));
  }
  async function docWord(btn) {
    const title = btn.closest('.doc-tools').dataset.title; btn.disabled = true; toast('กำลังเตรียมไฟล์ Word…');
    try { VDocx.save(await docBlob(title), title); toast('ดาวน์โหลดไฟล์ Word แล้ว', 'ok'); }
    catch (e) { console.error(e); toast('สร้างไฟล์ Word ไม่สำเร็จ ลองโหลดหน้าใหม่แล้วกดอีกครั้ง', 'err'); }
    btn.disabled = false;
  }
  async function docGdoc(btn) {
    const title = btn.closest('.doc-tools').dataset.title; btn.disabled = true; toast('กำลังเตรียมเอกสารสำหรับ Google Docs…');
    let blob, why = '';
    try { blob = await docBlob(title, { font: 'Sarabun', scale: .64, embed: false }); } catch (e) { console.error(e); btn.disabled = false; toast('สร้างเอกสารไม่สำเร็จ ลองโหลดหน้าใหม่แล้วกดอีกครั้ง', 'err'); return; }
    if (!DEMO && navigator.onLine) {
      try {
        const d = await api('saveDocx', { title, data: await VDocx.b64(blob) }); btn.disabled = false;
        openSheet('เอกสารอยู่ใน Google Drive แล้ว', `<p style="margin-top:0">บันทึก <b>${esc(d.name)}</b> ไว้ในโฟลเดอร์ “เอกสาร” ส่วนตัวของท่าน มีเนื้อหาครบ เปิดแล้วแก้ไขได้เลย</p>
          <div class="btns"><a class="btn saf full" href="${esc(d.url)}" target="_blank" rel="noopener">${ic('doc')} เปิดใน Google Docs</a></div>
          <p class="meta">ต้องเข้าสู่ระบบ Google ด้วยบัญชีเดียวกับที่ติดตั้งระบบ</p>`); return;
      } catch (e) { if (e.message === 'AUTH') { btn.disabled = false; toast('กรุณาเข้าสู่ระบบใหม่', 'err'); render(); return; } why = /ไม่รู้จักคำสั่ง/.test(e.message) ? 'ระบบหลังบ้านยังเป็นรุ่นเก่า เมื่ออัปเดต Code.gs เป็นรุ่น 4.14 ปุ่มนี้จะส่งเข้า Drive ให้เอง' : e.message === 'NET' ? 'ต่ออินเทอร์เน็ตไม่ได้ในขณะนี้' : 'ส่งเข้า Drive ไม่สำเร็จ: ' + e.message; }
    }
    btn.disabled = false; VDocx.save(blob, title + ' (Google Docs)');
    openSheet('เปิดใน Google Docs', `<p style="margin-top:0">ดาวน์โหลดไฟล์ <b>${esc(title)} (Google Docs)</b> ไว้ในเครื่องแล้ว</p><ol class="inst"><li>กดปุ่มด้านล่างเพื่อเปิด Google Drive</li><li>ลากไฟล์จากโฟลเดอร์ “ดาวน์โหลด” ไปวางในหน้า Drive (มือถือ: กด + แล้วเลือก “อัปโหลด”)</li><li>ดับเบิลคลิกไฟล์ จะเปิดใน Google Docs พร้อมเนื้อหาครบ</li></ol>
      <div class="btns"><a class="btn saf full" href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener">${ic('doc')} เปิด Google Drive</a></div>
      <p class="meta">${esc(why || (DEMO ? 'โหมดสาธิตยังไม่เชื่อม Google Drive' : ''))}</p>`);
  }

  let calSel = '';
  function dayPanel(d) {
    const ev = calEvents()[d] || [], fut = d > todayIso(), kinds = LOG_ALL.filter(x => (x[0] !== 'quick' || isDD()) && (!x[2] || M(x[2])));
    return `<section class="card cal-day" aria-live="polite"><div class="cdp-h"><b>${+d.slice(8)}</b><div><h2>${parse(d).toLocaleDateString('th-TH', { weekday: 'long' })}</h2><span>${thFull(d)}${d === todayIso() ? ' · วันนี้' : ''}</span></div></div>
      ${ev.length ? `<ul class="cal-list">${calDayList(d, ev)}</ul>` : `<p class="meta">${fut ? 'ยังไม่มีกำหนดการในวันนี้' : 'ยังไม่มีกิจกรรมในวันนี้'}</p>`}
      ${fut ? '' : `<div class="mini-h">บันทึกกิจกรรมของวันนี้</div><div class="daylog">${kinds.map(x => `<a class="btn sec sm" href="#/log/${x[0]}?d=${d}">+ ${x[0] === 'quick' ? 'ส่งด่าน' : x[1]}</a>`).join('')}</div>`}</section>`;
  }
  function vCalendar(r) {
    const t = today(), E = calEvents();
    let y, mo;
    if (r.arg && /^\d{4}-\d{2}$/.test(r.arg)) { y = +r.arg.slice(0, 4); mo = +r.arg.slice(5) - 1; }
    else { const base = t < START ? START : t > END ? END : t; y = base.getFullYear(); mo = base.getMonth(); }
    const first = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate(), lead = first.getDay();
    const key = (yy, mm) => `${yy}-${pad(mm + 1)}`;
    const prev = new Date(y, mo - 1, 1), next = new Date(y, mo + 1, 1);
    const title = first.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
    const inPlan = first >= new Date(START.getFullYear(), START.getMonth(), 1) && first <= END;
    const mi = inPlan ? monthIdx(first) : -1, mt = mi >= 0 ? TASKS.filter(x => x.m === mi) : [];
    const ym = key(y, mo), sel = calSel.startsWith(ym) ? calSel : todayIso().startsWith(ym) ? todayIso() : (Object.keys(E).filter(k => k.startsWith(ym)).sort()[0] || ym + '-01');
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<div class="cd out" aria-hidden="true"></div>');
    for (let d = 1; d <= days; d++) {
      const ds = `${y}-${pad(mo + 1)}-${pad(d)}`, ev = E[ds] || [], dt = new Date(y, mo, d);
      const cls = [ds === todayIso() ? 'today' : '', dt < START || dt > END ? 'off' : '', dt.getDay() === 0 || dt.getDay() === 6 ? 'we' : '', ev.some(e => e.k === 'ms') ? 'hasms' : '', ds === sel ? 'sel' : ''].join(' ');
      const seen = {}, short = ev.filter(e => e.k === 'ms' || !(seen[e.k] = (seen[e.k] || 0) + 1, seen[e.k] > 1)).sort((p, q) => Object.keys(CAL_KIND).indexOf(p.k) - Object.keys(CAL_KIND).indexOf(q.k));
      const pills = short.slice(0, short.length > 3 ? 2 : 3).map(e => `<span class="pill ${e.k === 'ms' ? 'ms' : ''}" style="--c:${e.k === 'ms' ? gcol(e.goal) : CAL_KIND[e.k][1]}">${esc(e.s || e.label)}${seen[e.k] > 1 ? ' ' + seen[e.k] : ''}</span>`).join('') + (short.length > 3 ? `<span class="pill-n">+${short.length - 2}</span>` : '');
      const dots = [...new Set(ev.map(e => e.k))].map(k => `<i style="background:${CAL_KIND[k][1]}" title="${CAL_KIND[k][0]}"></i>`).join('');
      cells.push(`<button class="cd ${cls}" data-act="calday" data-d="${ds}" aria-pressed="${ds === sel}" aria-label="${thFull(ds)} ${ev.length ? ev.length + ' กิจกรรม' : 'ไม่มีกิจกรรม'}"><span class="dn">${d}</span>${pills}${dots ? `<span class="dots">${dots}</span>` : ''}</button>`);
    }
    while (cells.length % 7) cells.push('<div class="cd out" aria-hidden="true"></div>');
    const monthEv = Object.keys(E).filter(k => k.startsWith(key(y, mo))).sort();
    const msMonth = P.milestones.filter(m => m.date.startsWith(key(y, mo))).sort(byDate);
    const cnt = k => monthEv.reduce((s, d) => s + E[d].filter(e => e.k === k).length, 0);
    const duoMon = sum(db.english.filter(x => String(x.date).startsWith(key(y, mo))), x => x.lessons);
    const engMin = db.english.filter(x => String(x.date).startsWith(key(y, mo))).reduce((s, x) => s + num(x.minutes), 0);
    // ภาพรวมทั้งแผน (แกนต์)
    const curM = t >= START && t <= END ? monthIdx(t) : -1;
    const gantt = `<div class="scroll-x"><table class="gt"><thead><tr><th scope="col">เป้าหมาย</th>${Array.from({ length: NM }, (_, i) => { const d = new Date(START.getFullYear(), START.getMonth() + i, 1); return `<th scope="col" class="${i === curM ? 'now' : ''} ${i === mi ? 'sel' : ''}"><a href="#/calendar/${key(d.getFullYear(), d.getMonth())}">${monthLabel(i).replace(' ', '<br>')}</a></th>`; }).join('')}</tr></thead><tbody>
      ${P.goals.map(g => `<tr><th scope="row">${tag(g.id)} <span>${esc(g.name)}</span></th>${Array.from({ length: NM }, (_, i) => {
        const ts = TASKS.filter(x => x.m === i && (x.g === g.id || x.g === 'ALL')), dn = ts.filter(x => isDone(x.id)).length;
        const ms = P.milestones.filter(m => m.goal === g.id && monthIdx(parse(m.date)) === i && parse(m.date) >= START);
        const lvl = ts.length ? (dn === ts.length ? 'full' : dn ? 'part' : 'todo') : '';
        return `<td class="${lvl} ${i === curM ? 'now' : ''}" style="--c:${gcol(g.id)}" title="${esc(g.name)} · ${monthLabel(i)}: งาน ${ts.length} รายการ เสร็จ ${dn}${ms.length ? ' · ★ ' + ms.map(m => m.title).join(', ') : ''}">${ms.length ? '★' : ''}</td>`;
      }).join('')}</tr>`).join('')}
    </tbody></table></div>
    <div class="legend"><span><i class="lg full"></i>ทำเสร็จครบ</span><span><i class="lg part"></i>ทำไปบางส่วน</span><span><i class="lg todo"></i>มีงานตามแผน</span><span>★ จุดส่งงาน</span><span><i class="lg nowl"></i>เดือนปัจจุบัน</span></div>`;
    return `${planBanner()}${calHead('cal')}
      <div class="cal-wrap">
        <section class="card cal" aria-label="ปฏิทินเดือน${esc(title)}">
          <div class="cal-bar"><h2>${esc(title)}</h2>${mi >= 0 ? `<span class="chip st-none">เดือนที่ ${mi + 1} ของแผน</span>` : ''}
            <span class="cal-nav"><a class="btn sec sm" href="#/calendar/${key(t.getFullYear(), t.getMonth())}">วันนี้</a><a class="icon-btn" href="#/calendar/${key(prev.getFullYear(), prev.getMonth())}" aria-label="เดือนก่อนหน้า">‹</a><a class="icon-btn" href="#/calendar/${key(next.getFullYear(), next.getMonth())}" aria-label="เดือนถัดไป">›</a></span></div>
          ${mi >= 0 ? `<div class="cal-k">${monthTitle(mi) ? `<span class="th">${esc(monthTitle(mi))}</span>` : ''}<span><b>${mt.filter(x => isDone(x.id)).length}/${mt.length}</b> งานตามแผน</span>${M('english') ? isDD() ? `<span><b>${fmt(duoMon, 0)}</b> ด่านภาษา</span>` : `<span><b>${fmt(engMin / 60)}</b> ชม. ฝึกภาษา</span>` : ''}${M('meetings') ? `<span><b>${cnt('meet')}</b> นำประชุม</span>` : ''}</div>` : ''}
          <div class="cal-grid"><div class="wd">อา.</div><div class="wd">จ.</div><div class="wd">อ.</div><div class="wd">พ.</div><div class="wd">พฤ.</div><div class="wd">ศ.</div><div class="wd">ส.</div>${cells.join('')}</div>
          <div class="legend">${Object.keys(CAL_KIND).map(k => `<span><i style="background:${CAL_KIND[k][1]}"></i>${CAL_KIND[k][0]}</span>`).join('')}</div>
        </section>
        <div class="cal-side">${dayPanel(sel)}
          <section class="card cal-due"><h2 class="h2">กำหนดส่งเดือนนี้</h2>${msMonth.length ? `<ul class="cal-list">${msMonth.map(m => `<li class="cal-li"><i style="background:${gcol(m.goal)}"></i><div><b>★ ${esc(m.title)}</b><div class="meta">${thFull(m.date)} · ${isDone(m.id) ? '✓ ส่งแล้ว' : parse(m.date) < today() ? 'เลยกำหนด' : 'รอส่ง'}</div></div></li>`).join('')}</ul>` : '<p class="meta" style="margin:0">ไม่มีจุดส่งงาน ★ ในเดือนนี้</p>'}${mi >= 0 ? `<a class="btn" href="#/submit/${mi}">${ic('send')}ดูงานเดือน${monthLabel(mi)}</a>` : ''}</section>
        </div>
      </div>
      <section class="card" style="margin-top:14px"><h2 class="h2">${ic('layers')}ภาพรวมตลอดแผน ${NM} เดือน <span class="r">แตะชื่อเดือนเพื่อเปิดปฏิทิน</span></h2>${gantt}</section>`;
  }

  /* ---------- บันทึก ---------- */
  const LOG_ALL = [['quick', 'ภาษาอังกฤษ', 'english'], ['ind', 'ตัวชี้วัด', ''], ['weekly', 'รายสัปดาห์', 'weekly'], ['quarter', 'ทบทวนไตรมาส', 'quarter'], ['meeting', 'นำประชุม', 'meetings'], ['exam', 'ผลสอบ', 'exams'], ['rating', 'ประเมินตนเอง', 'ratings']];
  const radios = (name, val, req) => `<div class="lk">${[1, 2, 3, 4, 5].map(v => `<label><input type="radio" name="${name}" value="${v}" ${+val === v ? 'checked' : ''} ${req === false ? '' : 'required'}><span>${v}</span></label>`).join('')}</div>`;
  const delBtn = (t, id) => `<button class="icon-btn x" data-act="del" data-t="${t}" data-id="${esc(id)}" title="ลบ" aria-label="ลบรายการ">${ic('trash')}</button>`;
  const fileIn = (id, label, req) => `<label for="${id}">${label} ${req ? '' : '<span class="hint">(หลักฐาน แนบทีหลังได้)</span>'}</label><input id="${id}" type="file" name="file" accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xlsx" ${req ? 'required' : ''}>`;
  function vLog(r) {
    const tabsOn = LOG_ALL.filter(x => !x[2] || M(x[2]) || x[2] === 'exams' && db.exams.length);
    const logDay = /^\d{4}-\d{2}-\d{2}$/.test(r.q.get('d') || '') ? r.q.get('d') : todayIso();
    const tab = tabsOn.some(x => x[0] === r.arg) ? r.arg : (logDay !== todayIso() ? (tabsOn.find(x => x[0] !== 'quick' || isDD()) || tabsOn[0])[0] : tabsOn[0][0]), t = logDay, w = Math.max(1, weekNo(parse(logDay)));
    const tabs = `<div class="tabs" role="tablist">${tabsOn.map(x => `<a href="#/log/${x[0]}${logDay !== todayIso() ? '?d=' + logDay : ''}" class="${x[0] === tab ? 'on' : ''}">${x[1]}</a>`).join('')}</div>`;
    let body = '';
    if (tab === 'quick') {
      const rec = db.english.slice().sort(byDate).reverse().slice(0, 10), useW = P.indicators.some(i => i.source === 'eng_words' || i.id === 'i9' && i.kind), di = duoInd(), dl = di ? indLog(di.id).slice().reverse() : [];
      const duo = di ? `<section class="card form"><h2 class="h2">บันทึก Duolingo Score <span class="r">${dl.length ? `ล่าสุด ${fmt(dl[0].value, 0)} · ${duoStage(num(dl[0].value))}` : 'ยังไม่บันทึก'}</span></h2>
          <p class="meta">เปิด Duolingo แล้วแตะธงของหลักสูตร จะเห็นตัวเลข Score (0–160) บันทึกเดือนละครั้ง และแนบภาพหน้าจอเพื่อให้นับเป็นความก้าวหน้า${di && di.gain ? (dl.length ? ' ระบบเทียบกับคะแนนตั้งต้นให้' : ' ครั้งแรกคือคะแนนตั้งต้น') : ''}</p>
          <form data-form="duo"><div class="row2"><div><label for="du-s">Duolingo Score</label><input id="du-s" type="number" name="score" min="0" max="160" inputmode="numeric" required></div><div><label for="du-d">วันที่</label><input id="du-d" type="date" name="date" value="${t}" required></div></div>
          <div class="row2"><div><label for="du-x">ส่วนที่ (Section) <span class="hint">ไม่บังคับ</span></label><input id="du-x" type="number" name="section" min="1" max="20" inputmode="numeric"></div><div><label for="du-u">หน่วยที่ (Unit) <span class="hint">ไม่บังคับ</span></label><input id="du-u" type="number" name="unit" min="1" max="200" inputmode="numeric"></div></div>
          ${fileIn('du-f', 'ภาพหน้าจอ Duolingo Score')}
          <div class="btns"><button class="btn saf">${ic('check')} บันทึก Score</button></div></form>
          ${dl.length ? dl.slice(0, 6).map(x => `<div class="list-item"><div><b>${fmt(x.value, 0)}</b> · ${duoStage(num(x.value))}<div class="meta">${thDate(x.date)}${x.note ? ' · ' + esc(x.note) : ''}</div></div>${delBtn('indlog', x.id)}</div>`).join('') : ''}</section>` : '';
      if (isDD()) {
        const ev = duoEv(), cur = duoRow(t), nL = cur ? num(cur.lessons) : 2, lr = db.english.filter(x => num(x.lessons)).sort(byDate).reverse().slice(0, 10), st = duoStat();
        body = `<section class="card form"><h2 class="h2">ส่งด่านวันนี้ <span class="r">มีภาพแล้ว ${st.days} วัน · ${fmt(st.les, 0)} ด่าน</span></h2>
          <p class="meta">${cur ? `วันที่ ${thDate(t)} ส่งแล้ว ${nL} ด่าน${ev.has(t) ? ' มีภาพแล้ว' : ' <b>ยังไม่มีภาพ</b>'} · ส่งอีกครั้งเพื่อแก้จำนวนหรือแนบภาพ` : 'เรียน Duolingo จบแล้ว จับภาพหน้าจอ แนบที่นี่ แล้วกดส่ง'}</p>
          <form data-form="duoday"><label class="drop" for="dd-f">${ic('up')}<div><b>แตะเพื่อแนบภาพหน้าจอ Duolingo</b></div><div class="meta" id="dd-name">วันที่ไม่มีภาพยังไม่นับเป็นความก้าวหน้า แนบทีหลังได้</div><input id="dd-f" type="file" name="file" accept="image/*"></label>
          <fieldset class="ddn"><legend>ผ่านกี่ด่าน <span class="hint">5+ นับเป็น 5</span></legend>${[1, 2, 3, 4, 5].map(k => `<label><input type="radio" name="lessons" value="${k}" ${k === Math.min(5, nL) ? 'checked' : ''}><span>${k}${k === 5 ? '+' : ''}</span></label>`).join('')}</fieldset>
          <div class="row2"><div><label for="dd-d">วันที่เรียน</label><input id="dd-d" type="date" name="date" value="${t}" max="${todayIso()}" required></div><div><label for="dd-n">คำหรือประโยคที่ได้วันนี้ <span class="hint">ไม่บังคับ</span></label><input id="dd-n" name="note" maxlength="300" value="${esc(cur ? cur.note : '')}"></div></div>
          <div class="btns"><button class="btn saf">${ic('check')} ส่งด่าน</button></div></form></section>
        ${duo}<section class="card"><h2 class="h2">รายการล่าสุด</h2>${lr.length ? lr.map(x => `<div class="list-item"><div><b>${thDate(x.date)}</b> · ${fmt(x.lessons, 0)} ด่าน ${ev.has(d10(x)) ? '<span class="ok3">✓ มีภาพ</span>' : `<a class="wt3" href="#/log/quick?d=${d10(x)}">รอภาพ</a>`}${x.note ? `<div class="meta">${esc(x.note)}</div>` : ''}</div>${delBtn('english', x.id)}</div>`).join('') : empty('globe', 'ยังไม่มีบันทึก เริ่มเย็นนี้ 2 ด่าน')}</section>`;
      } else body = `<section class="card"><h2 class="h2">บันทึกด่วน (แตะครั้งเดียว) <span class="r">วันนี้ ${fmt(sum(db.english.filter(x => x.date === t), x => x.minutes), 0)} นาที</span></h2>
        <div class="quick"><button class="qb" data-act="quick" data-min="60"><b>+60</b>นาที</button><button class="qb" data-act="quick" data-min="30"><b>+30</b>นาที</button><button class="qb" data-act="quick" data-min="15"><b>+15</b>นาที</button>
        ${useW ? '<button class="qb" data-act="quick" data-words="5"><b>+5</b>คำศัพท์</button><button class="qb" data-act="quick" data-words="10"><b>+10</b>คำศัพท์</button>' : '<button class="qb" data-act="quick" data-min="10" data-duo="1"><b>+10</b>นาที Duolingo</button><button class="qb" data-act="quick" data-min="25" data-duo="1"><b>+25</b>นาที Duolingo</button>'}<a class="qb" href="#/evidence" style="text-decoration:none;color:inherit"><b>${ic('img')}</b>หลักฐาน</a></div></section>
        <section class="card form"><h2 class="h2">บันทึกการฝึกภาษาแบบละเอียด</h2><form data-form="english">
          <div class="row2"><div><label for="e-d">วันที่</label><input id="e-d" type="date" name="date" value="${t}" required></div><div><label for="e-m">นาที</label><input id="e-m" type="number" name="minutes" min="0" max="600" value="60" inputmode="numeric" required></div></div>
          <div class="row2">${useW ? '<div><label for="e-w">คำศัพท์ใหม่</label><input id="e-w" type="number" name="words" min="0" max="200" value="5" inputmode="numeric"></div>' : '<div><label for="e-l">บทเรียน Duolingo ที่ทำจบ <span class="hint">ไม่บังคับ</span></label><input id="e-l" type="number" name="lessons" min="0" max="50" inputmode="numeric"></div>'}
          <div><label for="e-a">กิจกรรม</label><select id="e-a" name="activity"><option>Duolingo</option><option>ฝึกครบชุด (Duolingo + อ่าน ฟัง พูด เขียน)</option><option>ไวยากรณ์และทบทวน</option><option>ฟัง/อ่านเรื่องสั้น</option><option>พูดตาม/เขียนประโยค</option><option>ฝึกสนทนากับคู่ฝึก</option><option>อ่านบทคัดย่อ</option></select></div></div>
          <label for="e-n">บันทึกสั้น ๆ <span class="hint">(ไม่บังคับ)</span></label><input id="e-n" name="note" maxlength="300">
          <div class="btns"><button class="btn saf">${ic('check')} บันทึก</button></div></form></section>
        ${duo}<section class="card"><h2 class="h2">รายการล่าสุด</h2>${rec.length ? rec.map(x => `<div class="list-item"><div><b>${thDate(x.date)}</b> · ${esc(x.minutes)} นาที${num(x.words) ? ` · ${esc(x.words)} คำ` : ''}<div class="meta">${esc(x.activity || '')} ${esc(x.note || '')}</div></div>${delBtn('english', x.id)}</div>`).join('') : empty('pen', 'ยังไม่มีบันทึก เริ่มจากแตะ +60 นาที')}</section>`;
    } else if (tab === 'ind') {
      const rec = db.indlog.filter(x => !['cmp', 'board', 'bcon'].includes(x.ind)).sort(byDate).reverse().slice(0, 12);
      body = `<section class="card"><h2 class="h2">${ic('target')}บันทึกค่าตัวชี้วัด</h2><p class="meta">ตัวชี้วัดแบบนับสะสมให้บันทึกจำนวนที่เพิ่มในแต่ละครั้ง ส่วนแบบค่าล่าสุดและแบบระดับให้บันทึกค่าปัจจุบัน</p>${indTable(P.indicators, true)}</section>
        <section class="card"><h2 class="h2">รายการล่าสุด</h2>${rec.length ? rec.map(x => { const ind = P.indicators.find(i => i.id === x.ind) || { name: x.ind, goal: 'ALL' }; return `<div class="list-item"><div>${tag(ind.goal)} <b>${esc(ind.name)}</b> ${ind.kind === 'gain' ? '' : `· ${esc(x.value)} ${esc(ind.unit || '')}`}<div class="meta">${thDate(x.date)} ${esc(noteText(x))}</div></div>${delBtn('indlog', x.id)}</div>`; }).join('') : empty('target', 'ยังไม่มีบันทึก')}</section>`;
    } else if (tab === 'weekly') {
      const ws = new Date(START.getTime() + (w - 1) * 7 * DAY), we = new Date(ws.getTime() + 6 * DAY);
      const hrs = sum(db.english.filter(x => weekNo(parse(x.date)) === w), x => x.minutes) / 60;
      const old = db.weekly.find(x => +x.week === w) || {}, wl = sum(db.english.filter(x => weekNo(parse(x.date)) === w), x => x.lessons);
      body = `<section class="card form"><h2 class="h2">บันทึกรายสัปดาห์ · สัปดาห์ที่ ${w} <span class="r">${thDate(iso(ws))} – ${thDate(iso(we))}</span></h2>
        <p class="meta">แนะนำให้บันทึกทุกวันอาทิตย์ ใช้เวลาประมาณ 5 นาที</p><form data-form="weekly"><input type="hidden" name="week" value="${w}">
        ${isDD() ? `<label>ด่าน Duolingo สัปดาห์นี้ <span class="hint">(คำนวณจากการส่งด่าน)</span></label><input name="en_hours" value="${fmt(wl, 0)} ด่าน" readonly>` : M('english') ? `<label>ชั่วโมงฝึกภาษาสัปดาห์นี้ <span class="hint">(คำนวณจากบันทึกรายวัน)</span></label><input name="en_hours" value="${esc(old.en_hours || fmt(hrs))}" inputmode="decimal">` : ''}
        <label for="w1">งานที่ทำเสร็จ</label><textarea id="w1" name="done" maxlength="1000">${esc(old.done)}</textarea>
        <label for="w2">${M('meetings') ? 'การพูด/นำประชุม และข้อมูลป้อนกลับที่ได้' : 'ข้อมูลป้อนกลับที่ได้รับ'}</label><textarea id="w2" name="speaking" maxlength="1000">${esc(old.speaking)}</textarea>
        <label for="w3">ความผิดพลาดที่ให้บทเรียน 1 ข้อ</label><input id="w3" name="lesson" maxlength="300" value="${esc(old.lesson)}">
        <label for="w4">สิ่งที่จะปรับสัปดาห์หน้า 1 ข้อ</label><input id="w4" name="next" maxlength="300" value="${esc(old.next)}">
        <div class="btns"><button class="btn saf">${ic('check')} บันทึกสัปดาห์ที่ ${w}</button></div></form></section>
        <section class="card"><h2 class="h2">บันทึกที่ผ่านมา</h2>${db.weekly.length ? db.weekly.slice().sort((a, b) => b.week - a.week).map(x => `<div class="list-item"><div><b>สัปดาห์ที่ ${esc(x.week)}</b>${x.en_hours ? ' · ' + esc(x.en_hours) + (/ด่าน/.test(x.en_hours) ? '' : ' ชม.') : ''}<div class="meta">${esc(x.done)}</div>${x.next ? `<div class="meta">→ ปรับ: ${esc(x.next)}</div>` : ''}</div>${delBtn('weekly', x.id)}</div>`).join('') : empty('pen', 'ยังไม่มีบันทึกรายสัปดาห์')}</section>`;
    } else if (tab === 'quarter') {
      const q = quarterOf(monthIdx(today()));
      body = `<section class="card form"><h2 class="h2">ทบทวนรายไตรมาส (PDCA)</h2><p class="meta">ทบทวนทุก 3 เดือนนับจากวันเริ่มแผน${M('ratings') ? ' พร้อมประเมินตนเองในแท็บ “ประเมินตนเอง”' : ''}</p>
        <form data-form="quarter"><label for="q0">ไตรมาส</label><select id="q0" name="quarter">${Array.from({ length: NQ() }, (_, i) => i + 1).map(i => `<option value="${i}" ${i === q ? 'selected' : ''}>ไตรมาสที่ ${i}</option>`).join('')}</select>
        <label for="q1">P – แผนที่ตั้งไว้ในไตรมาสนี้</label><textarea id="q1" name="plan" required></textarea>
        <label for="q2">D – สิ่งที่ทำได้จริง</label><textarea id="q2" name="do" required></textarea>
        <label for="q3">C – ผลเทียบตัวชี้วัด / สาเหตุที่ไม่ถึงเป้า</label><textarea id="q3" name="check" required></textarea>
        <label for="q4">A – พฤติกรรม 1 ข้อที่จะปรับในไตรมาสหน้า</label><textarea id="q4" name="act" required></textarea>
        <div class="btns"><button class="btn saf">${ic('check')} บันทึกการทบทวน</button></div></form></section>
        <section class="card"><h2 class="h2">ผลการทบทวน</h2>${db.quarter.length ? db.quarter.slice().sort((a, b) => a.quarter - b.quarter).map(x => `<div class="list-item"><div><b>ไตรมาสที่ ${esc(x.quarter)}</b><div class="meta"><b>C:</b> ${esc(x.check)}</div><div class="meta"><b>A:</b> ${esc(x.act)}</div></div>${delBtn('quarter', x.id)}</div>`).join('') : empty('cal', 'ยังไม่มีการทบทวนรายไตรมาส')}</section>`;
    } else if (tab === 'meeting') {
      const no = db.meetings.reduce((m, x) => Math.max(m, num(x.no)), 0) + 1;
      body = `<section class="card form"><h2 class="h2">บันทึกการนำประชุม · ครั้งที่ ${no}</h2><p class="meta">โครงสร้าง 3 ขั้น: เปิดประชุมด้วยเป้าหมาย → รับฟังความเห็น → สรุปข้อตกลงและผู้รับผิดชอบ</p>
        <form data-form="meeting"><div class="row2"><div><label for="m1">ครั้งที่</label><input id="m1" type="number" name="no" value="${no}" min="1" required></div><div><label for="m2">วันที่</label><input id="m2" type="date" name="date" value="${t}" required></div></div>
        <label for="m3">หัวข้อ</label><input id="m3" name="topic" maxlength="200" required>
        <label for="m4">ข้อตกลง/ผู้รับผิดชอบ</label><textarea id="m4" name="agreements" maxlength="1000"></textarea>
        <label for="m5">ข้อมูลป้อนกลับ 1 ข้อจากผู้ร่วมประชุม</label><input id="m5" name="feedback" maxlength="300">
        <label>ความมั่นใจของตนเองในการนำประชุมครั้งนี้ (1–5)</label>${radios('confidence', 3)}
        <div class="btns"><button class="btn saf">${ic('check')} บันทึกการประชุม</button></div></form></section>
        <section class="card"><h2 class="h2">ประวัติการนำประชุม <span class="r">${db.meetings.length} ครั้ง</span></h2>${db.meetings.length ? db.meetings.slice().sort(byDate).reverse().map(x => `<div class="list-item"><div><b>ครั้งที่ ${esc(x.no)}</b> · ${thDate(x.date)} — ${esc(x.topic)}<div class="meta">ความมั่นใจ ${esc(x.confidence)}/5</div></div>${delBtn('meetings', x.id)}</div>`).join('') : empty('users', 'ยังไม่มีบันทึกการประชุม')}</section>`;
    } else if (tab === 'exam') {
      body = `<section class="card form"><h2 class="h2">บันทึกผลสอบวัดระดับภาษา</h2><p class="meta">${P.legacy ? 'สอบ 3 ครั้ง: ม.ค. 70 (ตั้งต้น) • มิ.ย. 70 (เป้า A1) • ธ.ค. 70 (เป้า A2) — ' : ''}แนบภาพผลสอบไว้ด้วย จึงจะนับเป็นความก้าวหน้า</p>
        <form data-form="exam"><div class="row2"><div><label for="x1">วันที่สอบ</label><input id="x1" type="date" name="date" value="${t}" required></div><div><label for="x2">คะแนน</label><input id="x2" type="number" name="score" min="0" max="999" inputmode="numeric" required></div></div>
        <div class="row2"><div><label for="x3">ระดับ CEFR</label><select id="x3" name="level">${LP.cefr.map(c => `<option>${c}</option>`).join('')}</select></div><div><label for="x4">ชื่อการสอบ</label><input id="x4" name="test" value="EF SET" maxlength="40"></div></div>
        ${fileIn('x5', 'ภาพหรือไฟล์ผลสอบ')}
        <div class="btns"><button class="btn saf">${ic('check')} บันทึกผลสอบ</button></div></form></section>
        <section class="card"><h2 class="h2">ผลสอบทั้งหมด</h2>${db.exams.length ? db.exams.slice().sort(byDate).map(x => `<div class="list-item"><div><b>${esc(x.level)}</b> · คะแนน ${esc(x.score)}<div class="meta">${esc(x.test)} · ${thDate(x.date)}</div></div>${delBtn('exams', x.id)}</div>`).join('') : empty('star', 'ยังไม่มีผลสอบ')}</section>`;
    } else if (tab === 'rating') {
      const cs = ratingSeries('conf'), hs = ratingSeries('hbr'), es = ratingSeries('exec'), le = es[es.length - 1], lc = cs[cs.length - 1], lh = hs[hs.length - 1];
      body = `<section class="card form"><h2 class="h2">ประเมินตนเอง (ต้นแผน และทุกไตรมาส)</h2><form data-form="rating">
        <label for="r0">วันที่ประเมิน</label><input id="r0" type="date" name="date" value="${t}" required>
        <h3 class="h2" style="margin-top:16px">ความมั่นใจในการพูดต่อหน้ากลุ่ม</h3>
        ${confItems().map((x, i) => `<div class="rate-row"><div>${esc(x)}</div>${radios('c' + i, lc && lc.items[x])}</div>`).join('')}
        <h3 class="h2" style="margin-top:16px">คุณลักษณะการเรียนรู้ 4 ข้อ (Andersen, 2016)</h3>
        ${hbrItems().map((x, i) => `<div class="rate-row"><div>${esc(x)}</div>${radios('h' + i, lh && lh.items[x])}</div>`).join('')}
        <div class="btns"><button class="btn saf">${ic('check')} บันทึกผลประเมิน</button></div></form></section>
        ${execItems().length ? `<section class="card form" id="exec"><h2 class="h2">สมรรถนะผู้บริหาร 8 ด้าน (ก่อนเริ่ม และเมื่อสิ้นแผน)</h2><p class="meta">1 = เพิ่งเริ่มเรียนรู้, 3 = ทำได้เมื่อมีผู้แนะนำ, 5 = ทำได้เองและแนะนำผู้อื่นได้ ให้คะแนนตามที่ทำได้จริงวันนี้</p><form data-form="exec">
        <label for="r1">วันที่ประเมิน</label><input id="r1" type="date" name="date" value="${t}" required>
        ${execItems().map((x, i) => `<div class="rate-row"><div>${esc(x)}</div>${radios('e' + i, le && le.items[x])}</div>`).join('')}
        <div class="btns"><button class="btn saf">${ic('check')} บันทึกสมรรถนะผู้บริหาร</button></div></form></section>` : ''}
        <section class="card"><h2 class="h2">ประวัติการประเมิน</h2>${cs.length || hs.length || es.length ? `<table class="kv"><tr><th>วันที่</th><th>ความมั่นใจ (เฉลี่ย)</th><th>คุณลักษณะการเรียนรู้ (เฉลี่ย)</th><th>สมรรถนะผู้บริหาร (เฉลี่ย)</th></tr>${Array.from(new Set(cs.concat(hs, es).map(x => x.date))).sort().map(d => { const c = cs.find(x => x.date === d), h = hs.find(x => x.date === d), e = es.find(x => x.date === d); return `<tr><td>${thDate(d)}</td><td>${c ? fmt(c.avg) : '–'}</td><td>${h ? fmt(h.avg) : '–'}</td><td>${e ? fmt(e.avg) : '–'}</td></tr>`; }).join('')}</table>` : empty('target', 'ยังไม่มีผลประเมิน')}</section>`;
    }
    return `${planBanner()}${calHead('log')}${logDay !== todayIso() ? `<div class="banner">${ic('cal')}<span>กำลังบันทึกย้อนหลังของวันที่ <b>${thFull(logDay)}</b></span><a href="#/log/${tab}">กลับเป็นวันนี้</a></div>` : ''}${tabs}<div class="grid">${body}</div>`;
  }

  /* ---------- หลักฐาน ---------- */
  /* หลักฐานตัวอย่าง: แสดงให้เห็นภาพเท่านั้น ไม่ลงฐานข้อมูล ไม่นับในตัวชี้วัด รายงาน หรือหน้าผู้บริหาร */
  const evSampleOn = () => !!(P.legacy && window.SAMPLE_EVIDENCE && store.get('viriya-evsample', DEMO));
  function evList() {
    if (!evSampleOn()) return db.evidence;
    const own = new Set(db.evidence.map(e => e.title));
    return db.evidence.concat(window.SAMPLE_EVIDENCE.filter(e => !own.has(e.title)));
  }
  const isPriv = e => e.type === 'private';
  const EV_KIND = { private: 'ส่วนตัว', image: 'ภาพกิจกรรม', file: 'เอกสาร', video: 'วิดีโอ' };
  function evThumb(e, owner) {
    if (isPriv(e) && (!owner || !e.thumb)) return ic('lock');
    if (e.thumb) return `<img src="${esc(e.thumb)}" alt="${esc(e.title)}" loading="lazy" referrerpolicy="no-referrer">`;
    if (e.type === 'video') return '<span class="vp-b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z"/></svg></span>';
    return e.type === 'image' ? ic('img') : `<span class="pg" aria-hidden="true"><em>${esc(e.title)}</em><i></i><i></i><i></i><i></i></span>`;
  }
  function evCard(e, owner) {
    if (isPriv(e) && !owner) return `<article class="ev" style="${gvars(e.goal)}"><div class="th">${ic('lock')}</div><div class="bd"><b>หลักฐานส่วนตัว</b><span class="meta">เก็บไว้กับเจ้าของแผน · ${thDate(e.date)}</span></div><div class="ft"><span class="gname"><i></i>${esc(e.goal === 'ALL' ? 'ทุกเรื่อง' : goalOf(e.goal).name)}</span></div></article>`;
    return `<article class="ev" style="${gvars(e.goal)}"><button type="button" class="th" data-act="evview" data-id="${esc(e.id)}" aria-label="เปิดดู ${esc(e.title)}">${evThumb(e, owner)}</button>
      <div class="bd"><b>${esc(e.title)}</b><span class="meta">${e.sample ? '<b class="ev-s">ตัวอย่าง</b> ' : ''}${EV_KIND[e.type] || 'เอกสาร'} · ${thDate(e.date)}</span></div><div class="ft"><span class="gname"><i></i>${esc(e.goal === 'ALL' ? 'ทุกเรื่อง' : goalOf(e.goal).name)}</span>${owner && !e.sample ? delBtn('evidence', e.id) : ''}</div></article>`;
  }
  function evView(id) {
    const e = evList().find(x => String(x.id) === String(id)); if (!e) return;
    if (isPriv(e) && !(DEMO || tok())) return;
    const ind = P.indicators.find(i => i.id === e.ind), g = goalOf(e.goal);
    openSheet(e.title, `<div class="evv">${e.thumb ? `<img src="${esc(e.thumb)}" alt="${esc(e.title)}" referrerpolicy="no-referrer">` : e.type === 'video' ? vidPlayer(e, 'วิดีโอรายงาน') : `<div class="evv-no">${ic('doc')}</div>`}
      ${e.sample ? '<p class="evv-n">หลักฐานตัวอย่าง: ชื่อ ตัวเลข และภาพสมมติขึ้นเพื่อให้เห็นรูปแบบ ไม่ใช่ผลงานจริง</p>' : ''}
      ${e.note ? `<p>${esc(e.note)}</p>` : ''}
      <dl><dt>เรื่อง</dt><dd>${esc(g ? g.name : e.goal)}</dd>${ind ? `<dt>ตัวชี้วัด</dt><dd>${esc(ind.name)}</dd>` : ''}<dt>วันที่</dt><dd>${thFull(e.date)}</dd><dt>ประเภท</dt><dd>${EV_KIND[e.type] || 'เอกสาร'}</dd></dl>
      <div class="btns">${e.url ? `<a class="btn" href="${esc(e.url)}" target="_blank" rel="noopener">${ic('link')}เปิดไฟล์ต้นฉบับ</a>` : ''}${e.sample ? `<a class="btn" href="#/evidence?g=${esc(e.goal)}&t=${encodeURIComponent(e.title)}" data-act="close-sheet">${ic('up')}ใส่หลักฐานจริงแทน</a>` : ''}</div></div>`);
  }
  let evOpened = '';
  function evAddSheet(q) {
    const v = k => (q && q.get(k)) || '';
    openSheet('เพิ่มหลักฐาน', `<form class="form" data-form="evidence">
        <label class="drop" for="ev-file">${ic('up')}<div><b>แตะเพื่อถ่ายภาพหรือเลือกไฟล์</b></div><div class="meta" id="ev-name">ภาพ, PDF, Word, PowerPoint, Excel ≤ 10 MB · ย่อภาพอัตโนมัติ</div>
          <input id="ev-file" type="file" name="file" accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xlsx" required></label>
        <label for="ev-t">ชื่อหลักฐาน</label><input id="ev-t" name="title" maxlength="200" placeholder="เช่น ตาราง IOC แบบทดสอบ 30 ข้อ" value="${esc(v('t'))}" required>
        <div class="row2"><div><label for="ev-g">เรื่องที่พัฒนา</label><select id="ev-g" name="goal">${GOAL_IDS.map(g => `<option value="${esc(g)}" ${v('g') === g ? 'selected' : ''}>${esc(goalOf(g).name)}</option>`).join('')}</select></div>
        <div><label for="ev-d">วันที่</label><input id="ev-d" type="date" name="date" value="${todayIso()}"></div></div>
        <label for="ev-i">ตัวชี้วัด <span class="hint">ไม่บังคับ</span></label><select id="ev-i" name="ind"><option value="">– ไม่ระบุ –</option>${P.indicators.map(i => `<option value="${esc(i.id)}" ${v('i') === i.id ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select>
        <label class="ckl"><input type="checkbox" id="ev-p" name="priv" value="1" ${privG(v('g') || GOAL_IDS[0]) ? 'checked' : ''}> เก็บเป็นส่วนตัว <span class="hint">มีใบหน้า ชื่อ หรือคะแนนของนักเรียน (เรื่องวิจัยตั้งไว้ให้ เอาออกได้)</span></label>
        <div class="btns"><button class="btn saf full" id="ev-btn">${ic('up')} บันทึกหลักฐาน</button></div></form>`);
  }
  function vEvidence(r) {
    const f = r.arg || 'all', all = evList(), days = all.filter(isDay), real = all.filter(e => !isDay(e) && !e.sample);
    const pick = e => f === 'duo' ? isDay(e) : !isDay(e) && (f === 'all' || e.goal === f), list = all.filter(pick).sort(byDate).reverse(), mine = list.filter(e => !e.sample), smp = list.filter(e => e.sample);
    if (['g', 't', 'i'].some(k => r.q.get(k)) && evOpened !== location.hash) { evOpened = location.hash; setTimeout(() => evAddSheet(r.q), 0); }
    const need = workItems().filter(x => x.ev), cov = g => { const ls = need.filter(x => !g || x.g === g); return [ls.filter(confirmed).length, ls.length]; };
    const box = (id, g, name) => { const c = cov(g), n = real.filter(e => !g || e.goal === g).length; return `<a href="#/evidence${id === 'all' ? '' : '/' + esc(id)}" class="${f === id ? 'on' : ''}" ${f === id ? 'aria-current="true"' : ''} style="${gvars(g || 'ALL')}"><span class="gname"><i></i>${esc(name)}</span><b>${n}<small> รายการ</small></b><em><u style="width:${c[1] ? c[0] / c[1] * 100 : 0}%"></u></em><small>ยืนยันงานแล้ว ${c[0]}/${c[1]}</small></a>`; };
    const wait = f === 'duo' ? [] : need.filter(x => isDone(x.id) && !hasEv(x.id, x.title) && (f === 'all' || x.g === f));
    const months = ls => { const o = []; ls.forEach(e => { const k = d10(e).slice(0, 7), z = o[o.length - 1]; z && z[0] === k ? z[1].push(e) : o.push([k, [e]]); }); return o; };
    return `${planBanner()}<div class="page-head"><div><h1 class="h1">คลังหลักฐาน</h1><p class="lead">ผลงานที่ยืนยันความก้าวหน้าของ${planName(P)}${DEMO ? ' · โหมดสาธิตเก็บภาพย่อในเครื่องนี้' : ' · เก็บใน Google Drive'}</p></div><button type="button" class="btn saf" data-act="evadd">${ic('up')}เพิ่มหลักฐาน</button></div>
      <nav class="evf" aria-label="กรองตามเรื่อง">${box('all', '', 'ทั้งหมด')}${P.goals.map(g => box(g.id, g.id, g.name)).join('')}</nav>
      ${days.length ? `<a class="evduo ${f === 'duo' ? 'on' : ''}" href="#/evidence${f === 'duo' ? '' : '/duo'}">${ic('img')}<span><b>ภาพส่งด่าน Duolingo ${days.length} วัน</b></span><em>${f === 'duo' ? '← กลับไปดูหลักฐานทั้งหมด' : 'ดูภาพรายวัน →'}</em></a>` : ''}
      ${wait.length ? `<section class="card evw"><h2 class="h2">ทำแล้ว แต่ยังไม่มีหลักฐาน <span class="r">${wait.length} งาน</span></h2><ul class="si-list">${wait.slice(0, 4).map(x => subItem(x)).join('')}</ul>${wait.length > 4 ? `<p class="meta">และอีก ${wait.length - 4} งาน ดูได้ที่หน้าส่งงาน</p>` : ''}</section>` : ''}
      ${mine.length ? months(mine).map(x => `<section class="evm"><h2>${parse(x[0] + '-01').toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}<span>${x[1].length} รายการ</span></h2><div class="gal ${f === 'duo' ? 'dd' : ''}">${x[1].map(e => evCard(e, true)).join('')}</div></section>`).join('') : `<section class="card evz">${ic('img')}<h2>ยังไม่มีหลักฐาน${f === 'all' || f === 'duo' ? '' : 'ของเรื่องนี้'}</h2><p class="meta">เริ่มจากถ่ายภาพเอกสารหรือกิจกรรม 1 ภาพ แล้วเลือกว่าเป็นของเรื่องใด</p><button type="button" class="btn" data-act="evadd">${ic('up')}เพิ่มหลักฐานแรก</button></section>`}
      ${P.legacy && window.SAMPLE_EVIDENCE && f !== 'duo' ? `<section class="evm smp"><h2>ตัวอย่างหลักฐาน<span>ภาพสมมติ ไม่นับในตัวชี้วัดและรายงาน</span><button type="button" class="btn sec sm" data-act="evsample">${evSampleOn() ? 'ซ่อนตัวอย่าง' : 'แสดงตัวอย่าง'}</button></h2>${smp.length ? `<div class="gal">${smp.map(e => evCard(e, true)).join('')}</div>` : ''}</section>` : ''}`;
  }
  /* บันทึกไฟล์หลักฐาน 1 รายการ (ใช้ร่วมกันทุกแบบฟอร์ม) คืนค่าแถวหลักฐาน */
  async function saveEvidence(file, o) {
    if (file.size > 10 * 1048576) throw new Error('ไฟล์ใหญ่เกิน 10 MB');
    const isImg = /^image\//.test(file.type), d = Object.assign({ date: todayIso(), goal: 'ALL', ind: '', task: '', title: file.name }, o);
    if (DEMO) return put('evidence', { date: d.date, goal: d.goal, ind: d.ind, task: d.task, title: d.title, type: d.priv ? 'private' : isImg ? 'image' : 'file', thumb: isImg ? await resizeImage(file, d.task === 'approval' ? 1000 : isDay(d) ? 300 : 480, isDay(d) ? 0.55 : 0.75) : '', url: '' });
    if (!navigator.onLine) throw new Error('ต้องเชื่อมต่ออินเทอร์เน็ตเพื่ออัปโหลด');
    const dataUrl = isImg ? await resizeImage(file, 1600, 0.8) : await readAsDataURL(file);
    const row = await api('uploadEvidence', { dataUrl, name: file.name, task: d.task, title: d.title, goal: d.goal, ind: d.ind, date: d.date, plan_id: curId, priv: d.priv ? 1 : '' });
    FULL.evidence.push(row); saveDb(); bindData(); return row;
  }
  /* แนบไฟล์ถ้ามี: คืน true เมื่อสำเร็จหรือไม่มีไฟล์ */
  async function attachIf(f, btn, o) {
    const el = f.querySelector('input[type=file]'), file = el && el.files[0]; if (!file) return true;
    btn.disabled = true;
    try { await saveEvidence(file, o); return true; } catch (x) { toast('แนบไฟล์ไม่สำเร็จ: ' + x.message, 'err'); btn.disabled = false; return false; }
  }
  function readAsDataURL(file) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); }); }
  async function resizeImage(file, max, q) {
    const url = await readAsDataURL(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', q);
  }

  /* ---------- วิดีโอรายงานรายไตรมาส (เก็บในตารางหลักฐาน type = video, task = vq<ไตรมาส> จึงไม่ต้องแก้ Google Sheets) ---------- */
  function vidInfo(u) {
    let x; try { x = new URL(String(u || '').trim()); } catch (e) { return null; }
    if (x.protocol !== 'https:') return null;
    const h = x.hostname.replace(/^(www|m)\./, ''); let id = '';
    if (h === 'youtu.be') id = x.pathname.slice(1).split('/')[0];
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com') id = x.searchParams.get('v') || (x.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]+)/) || [])[1] || '';
    if (/^[\w-]{11}$/.test(id)) return { kind: 'YouTube', embed: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, url: x.href };
    const d = h === 'drive.google.com' && ((x.pathname.match(/^\/file\/d\/([\w-]{10,})/) || [])[1] || x.searchParams.get('id'));
    if (d && /^[\w-]{10,}$/.test(d)) return { kind: 'Google Drive', embed: `https://drive.google.com/file/d/${d}/preview`, url: x.href };
    return { kind: h, embed: '', url: x.href };
  }
  const vidOf = q => db.evidence.find(e => e.type === 'video' && String(e.task) === 'vq' + q);
  function quarterInfo(q) {
    const ms = Array.from({ length: NM }, (_, i) => i).filter(i => quarterOf(i) === q), f = ms[0] || 0, l = ms.length ? ms[ms.length - 1] : f;
    const s = f === 0 ? START : new Date(START.getFullYear(), START.getMonth() + f, 1), le = new Date(START.getFullYear(), START.getMonth() + l + 1, 0), e = le > END ? END : le;
    return { q, ms, s, e, label: f === l ? monthLabel(f) : `${monthLabel(f)} – ${monthLabel(l)}` };
  }
  const quarters = () => Array.from({ length: NQ() }, (_, i) => quarterInfo(i + 1)).filter(x => x.ms.length);
  function vidPlayer(e, label) {
    const v = vidInfo(e.url); if (!v) return `<div class="vp vp-0">${ic('x')}<span>ลิงก์ไม่ถูกต้อง</span></div>`;
    const face = `<span class="vp-q">${esc(label)}</span><span class="vp-b"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z"/></svg></span><span class="vp-k">${esc(v.kind)}</span>`;
    return v.embed ? `<button type="button" class="vp" data-act="vplay" data-src="${esc(v.embed)}" aria-label="เล่นวิดีโอ ${esc(e.title)}">${face}</button>` : `<a class="vp" href="${esc(v.url)}" target="_blank" rel="noopener" aria-label="เปิดวิดีโอ ${esc(e.title)} ในแท็บใหม่">${face}</a>`;
  }
  function vidCard(x, owner) {
    const e = vidOf(x.q), t = today(), nowQ = t >= START && t <= END && quarterOf(monthIdx(t)) === x.q, past = t > x.e;
    const st = e ? ['ok', 'มีวิดีโอแล้ว'] : past ? ['due', 'ถึงรอบแล้ว ยังไม่มีวิดีโอ'] : nowQ ? ['now', `ไตรมาสนี้ · อัดได้ช่วง ${thDate(iso(x.e))}`] : ['', 'ยังไม่ถึงรอบ'];
    return `<article class="card vc ${nowQ ? 'now' : ''}">${e ? vidPlayer(e, 'ไตรมาสที่ ' + x.q) : `<span class="vp-w" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z"/></svg></span>`}
      <div class="vc-b"><h2>${e ? esc(e.title) : `ไตรมาสที่ ${x.q}`}</h2><p class="meta">${e ? `บันทึกเมื่อ ${thDate(e.date)} · ` : ''}${esc(x.label)}</p><span class="vst ${st[0]}">${st[1]}</span></div>
      ${owner ? `<div class="btns"><button type="button" class="btn ${e ? 'sec' : nowQ || past ? 'saf' : 'sec'}" data-act="vidadd" data-q="${x.q}">${ic(e ? 'pen' : 'plus')}${e ? 'แก้ไข' : 'ใส่ลิงก์วิดีโอ'}</button><button type="button" class="btn sec" data-act="vidscript" data-q="${x.q}">${ic('doc')}ร่างบทพูด</button>${e ? delBtn('evidence', e.id) : ''}</div>` : ''}</article>`;
  }
  function vVideos() {
    const qs = quarters(), n = qs.filter(x => vidOf(x.q)).length;
    return `${planBanner()}<h1 class="h1">วิดีโอรายงานความก้าวหน้า</h1><p class="lead">คลิปสั้น 2–3 นาที ไตรมาสละ 1 เรื่อง เล่าว่าทำอะไรไปแล้ว ได้ผลอย่างไร และจะทำอะไรต่อ · มีแล้ว ${n} จาก ${qs.length} เรื่อง</p>
      <div class="vgrid">${qs.map(x => vidCard(x, true)).join('')}</div>
      <section class="card vhow"><h2 class="h2">ทำคลิปใน 4 ขั้น</h2><ol>
        <li><b>ร่างบทพูด</b><span>กด “ร่างบทพูด” ระบบเขียนให้จากข้อมูลจริงในแผน แล้วเติมส่วนใน [ ] เอง</span></li>
        <li><b>อัดด้วยมือถือ</b><span>วางแนวนอน แสงเข้าด้านหน้า ห้องเงียบ พูดทีละหัวข้อ</span></li>
        <li><b>อัปโหลด</b><span>YouTube เลือก “ไม่เป็นสาธารณะ (Unlisted)” หรือ Google Drive เลือก “ทุกคนที่มีลิงก์”</span></li>
        <li><b>วางลิงก์</b><span>กด “ใส่ลิงก์วิดีโอ” ในไตรมาสนั้น ผู้อำนวยการเปิดดูได้จากหน้าของท่าน</span></li></ol>
        <p class="meta">หากเห็นหน้านักเรียนในคลิป ต้องได้รับอนุญาตจากผู้ปกครองและโรงเรียนก่อน</p></section>`;
  }
  function vidSheet(q) {
    const e = vidOf(q) || {};
    openSheet('วิดีโอรายงาน ไตรมาสที่ ' + q, `<form class="form" data-form="video" data-q="${q}"><label for="vu">ลิงก์วิดีโอ</label><input id="vu" name="url" type="url" inputmode="url" maxlength="500" placeholder="https://youtu.be/…" value="${esc(e.url || '')}" required><p class="meta">วางลิงก์จาก YouTube หรือ Google Drive จะเล่นในหน้านี้ได้ ลิงก์อื่นจะเปิดในแท็บใหม่</p>
      <label for="vt">ชื่อวิดีโอ</label><input id="vt" name="title" maxlength="150" value="${esc(e.title || 'รายงานความก้าวหน้า ไตรมาสที่ ' + q)}" required><label for="vd">วันที่บันทึก</label><input id="vd" type="date" name="date" value="${esc(e.date ? String(e.date).slice(0, 10) : todayIso())}" required>
      <div class="btns"><button class="btn saf full">${ic('check')}บันทึกวิดีโอ</button></div></form>`);
  }
  const vsKey = q => `viriya-vscript-${curId}-${q}`;
  function vidDraft(q) {
    const x = quarterInfo(q), nm = String(P.profile.name || '').split(' (')[0], inQ = d => { const v = parse(d); return v >= x.s && v <= x.e; };
    const ts = TASKS.filter(t => x.ms.includes(t.m)), dn = ts.filter(t => isDone(t.id)).length, ms = P.milestones.filter(m => inQ(m.date)).sort(byDate), md = ms.filter(m => isDone(m.id)), mw = ms.filter(m => !isDone(m.id) && parse(m.date) < today());
    const cp = cmpRows(false).filter(r => r.a).slice(0, 2), nx = P.milestones.filter(m => !isDone(m.id) && parse(m.date) >= today()).sort(byDate).slice(0, 2);
    return `1) เปิดเรื่อง (ประมาณ 15 วินาที)
เรียนท่านผู้อำนวยการและคณะครูทุกท่าน ข้าพเจ้า ${nm} ขอรายงานความก้าวหน้าแผนพัฒนาตนเอง ไตรมาสที่ ${q} ช่วง ${x.label}

2) สิ่งที่ทำแล้ว (ประมาณ 45 วินาที)
แผนนี้พัฒนา ${P.goals.length} เรื่อง คือ ${P.goals.map(g => g.name).join(' ')}
ไตรมาสนี้ทำงานตามแผนได้ ${dn} จาก ${ts.length} งาน${md.length ? `\nงานสำคัญที่สำเร็จแล้ว ได้แก่ ${md.map(m => m.title).join(' และ ')}` : ''}
[เล่าเหตุการณ์จริง 1 เรื่องที่ภูมิใจที่สุด]

3) ผลที่เกิดขึ้น (ประมาณ 40 วินาที)
${cp.length ? cp.map(r => `${r.name} จาก ${r.b.t} เป็น ${r.a.t}`).join('\n') : `ความก้าวหน้ารวมทั้งแผนขณะนี้ร้อยละ ${Math.round(overall() * 100)}`}
[บอกว่าผลนี้ช่วยนักเรียนหรือโรงเรียนอย่างไร]

4) ปัญหาและสิ่งที่ได้เรียนรู้ (ประมาณ 30 วินาที)
${mw.length ? `งานที่ยังไม่เสร็จคือ ${mw.map(m => m.title).join(' และ ')}\n` : ''}[สาเหตุ และวิธีที่จะแก้ไข]

5) ก้าวต่อไป (ประมาณ 20 วินาที)
${nx.length ? `งานสำคัญที่จะทำต่อคือ ${nx.map(m => `${m.title} ภายในวันที่ ${thFull(m.date)}`).join(' และ ')}` : '[สิ่งที่จะทำต่อ]'}
ขอขอบคุณทุกท่านที่ให้การสนับสนุน และยินดีรับข้อเสนอแนะ`;
  }
  function scriptSheet(q) {
    openSheet('บทพูด ไตรมาสที่ ' + q, `<div class="form"><p class="meta" style="margin-top:0">ตัวเลขมาจากข้อมูลที่บันทึกไว้ในแผน แก้ไขได้ทันที ระบบจำไว้ในเครื่องนี้ ส่วนใน [ ] ต้องเติมเอง</p><label for="vs" class="sr">บทพูด</label><textarea id="vs" class="vs" data-k="${vsKey(q)}">${esc(store.get(vsKey(q), '') || vidDraft(q))}</textarea>
      <div class="btns"><button type="button" class="btn saf" data-act="vscopy">${ic('doc')}คัดลอกบทพูด</button><button type="button" class="btn sec" data-act="vsreset" data-q="${q}">ร่างใหม่จากข้อมูลล่าสุด</button></div></div>`);
  }

  /* ---------- ก่อน–หลังพัฒนา (คู่ที่กรอกเองเก็บใน indlog, ind = cmp, รายละเอียดเป็น JSON ใน note) ---------- */
  function cmpRows(withSample) {
    const out = [], day = d => String(d || '').slice(0, 10), pt = (v, t, d) => ({ v, t, d: day(d) });
    const add = (id, name, goal, src, b, a, o) => out.push(Object.assign({ id, name, goal, src, b, a }, o));
    if (M('ratings') || db.ratings.length) [['conf', 'ความมั่นใจในการพูดต่อหน้ากลุ่ม', 'G4'], ['hbr', 'คุณลักษณะการเรียนรู้ 4 ข้อ', 'G4'], ['exec', 'สมรรถนะผู้บริหาร 8 ด้าน', 'ALL']].forEach(([k, n, g]) => {
      const s = ratingSeries(k); if (!s.length) return; const f = s[0], l = s[s.length - 1], p = z => pt(z.avg, fmt(z.avg) + ' / 5', z.date);
      add('r-' + k, n, P.legacy ? g : 'ALL', 'ประเมินตนเอง ค่าเฉลี่ย', p(f), s.length > 1 ? p(l) : null, { max: 5, go: '#/log/rating' });
    });
    const tests = {}; db.exams.slice().sort(byDate).forEach(e => (tests[e.test || 'ผลสอบ'] = tests[e.test || 'ผลสอบ'] || []).push(e));
    Object.keys(tests).forEach(k => { const s = tests[k], p = z => pt(num(z.score), `${fmt(z.score)} คะแนน${z.level ? ` (${z.level})` : ''}`, z.date); add('x-' + k, 'ผลสอบ ' + k, P.legacy ? 'G3' : 'ALL', 'ผลสอบ', p(s[0]), s.length > 1 ? p(s[s.length - 1]) : null, { go: '#/log/exam' }); });
    const rq = reflectionByQuarter(); if (rq.length > 1) { const p = z => pt(z.avg, `${fmt(z.avg, 2)} / 5`, ''), l = rq[rq.length - 1]; add('rq', 'ผลสะท้อนการนำจากเพื่อนครู', P.legacy ? 'G4' : 'ALL', `ไตรมาส ${rq[0].quarter} เทียบไตรมาส ${l.quarter}`, p(rq[0]), p(l), { max: 5 }); }
    P.indicators.filter(i => i.kind === 'manual' || (!i.kind && !i.source && !['count', 'done'].includes(i.type))).forEach(i => {
      const s = indLog(i.id), u = i.unit ? ' ' + i.unit : '', p = z => pt(num(z.value), fmt(z.value) + u, z.date), base = !i.kind && has(i.baseline) ? pt(num(i.baseline), fmt(i.baseline) + u, P.start) : null, b = base || (s.length > 1 ? p(s[0]) : null);
      if (b && s.length) add('i-' + i.id, i.name, i.goal, 'ค่าตัวชี้วัด', b, p(s[s.length - 1]), { max: i.unit === '%' ? 100 : 0 });
    });
    P.indicators.filter(i => i.kind === 'gain').forEach(i => { const n = gainOf(i.id); if (n) add('g-' + i.id, 'คะแนนเฉลี่ยก่อนเรียน–หลังเรียน', i.goal, `แบบทดสอบ ${fmt(n.full)} คะแนน${n.n ? ` นักเรียน ${n.n} รูป` : ''}`, pt(n.pre, fmt(n.pre) + ' คะแนน', n.pd), has(n.post) ? pt(n.post, fmt(n.post) + ' คะแนน', n.od) : null, { max: n.full, go: '#/log/ind' }); });
    P.indicators.filter(i => i.kind === 'duo').forEach(i => { const s = indLog(i.id), p = z => pt(num(z.value), `${fmt(z.value, 0)} (${duoStage(num(z.value))})`, z.date); if (s.length) add('d-' + i.id, 'Duolingo Score', i.goal, 'ความก้าวหน้าในบทเรียน', p(s[0]), s.length > 1 ? p(s[s.length - 1]) : null, { go: '#/log/quick' }); });
    const man = (r, sample) => { let n; try { n = JSON.parse(r.note); } catch (e) { return; } if (!n || !n.t) return;
      const p = (v, d) => pt(has(v) ? Number(v) : null, (has(v) ? fmt(v) : String(v)) + (n.u ? ' ' + n.u : ''), d), f = v => v !== '' && v != null;
      add(r.id, n.t, n.g || 'ALL', n.s || '', p(n.b, r.date), f(n.a) ? p(n.a, n.ad) : null, { max: n.u === '%' ? 100 : 0, low: !!n.low, manual: !sample, sample }); };
    db.indlog.filter(r => r.ind === 'cmp').sort(byDate).forEach(r => man(r, false));
    if (withSample && evSampleOn()) (window.SAMPLE_COMPARE || []).forEach(r => man(r, true));
    return out;
  }
  function cmpChange(r) {
    if (!r.a) return ['wait', 'รอผลครั้งหลัง'];
    if (r.b.v == null || r.a.v == null) return ['txt', 'เปลี่ยนแปลงเชิงคุณภาพ'];
    const d = Math.round((r.a.v - r.b.v) * 100) / 100; if (!d) return ['same', 'เท่าเดิม'];
    return [(d > 0) !== !!r.low ? 'good' : 'bad', `${d > 0 ? 'เพิ่มขึ้น' : 'ลดลง'} ${fmt(Math.abs(d), 2)}`];
  }
  function cmpCard(r, owner) {
    const ch = cmpChange(r), nums = r.b.v != null && (!r.a || r.a.v != null), mx = r.max || Math.max(r.b.v || 0, r.a ? r.a.v || 0 : 0) * 1.15 || 1, x = v => Math.max(0, Math.min(100, v / mx * 100)), xb = x(r.b.v || 0), xa = r.a ? x(r.a.v || 0) : xb;
    return `<article class="card cx" style="${gvars(r.goal)}"><header>${tag(r.goal)}<h2>${esc(r.name)}</h2>${r.sample ? '<b class="cx-s">ตัวอย่าง</b>' : ''}</header>
      <div class="cx-v ${nums ? '' : 'q'}"><div><small>ก่อน${r.b.d ? ' · ' + thDate(r.b.d) : ''}</small><b>${esc(r.b.t)}</b></div><span class="cx-a" aria-hidden="true">${ic('right')}</span><div class="af"><small>หลัง${r.a && r.a.d ? ' · ' + thDate(r.a.d) : ''}</small><b>${r.a ? esc(r.a.t) : '–'}</b></div></div>
      ${nums && (r.a || r.max) ? `<div class="cx-t" aria-hidden="true">${r.a ? `<i class="ln" style="left:${Math.min(xb, xa)}%;width:${Math.abs(xa - xb)}%"></i>` : ''}<i class="p0" style="left:${xb}%"></i>${r.a ? `<i class="p1" style="left:${xa}%"></i>` : ''}</div>` : ''}
      <footer><span class="cx-c ${ch[0]}">${ch[1]}</span>${r.src ? `<span class="meta">${esc(r.src)}</span>` : ''}${!owner ? '' : r.manual ? `<span class="cx-e"><button type="button" class="btn sec sm" data-act="cmpadd" data-id="${esc(r.id)}">${r.a ? 'แก้ไข' : 'ใส่ผลครั้งหลัง'}</button>${delBtn('indlog', r.id)}</span>` : !r.a && r.go ? `<a class="btn sec sm cx-e" href="${r.go}">ประเมินครั้งหลัง</a>` : ''}</footer></article>`;
  }
  function vCompare() {
    const rows = cmpRows(true), real = rows.filter(r => !r.sample), full = real.filter(r => r.a), up = full.filter(r => cmpChange(r)[0] === 'good').length;
    return `${planBanner()}<div class="page-head"><div><h1 class="h1">ก่อน–หลังพัฒนา</h1><p class="lead">เทียบผลครั้งแรกกับครั้งล่าสุด ให้เห็นว่าการพัฒนาตนเองเกิดผลจริง</p></div><div class="btns"><button type="button" class="btn saf" data-act="cmpadd">${ic('plus')}เพิ่มคู่เปรียบเทียบ</button></div></div>
      <p class="cx-sum"><b class="cx-n">${full.length ? `มีผลครบทั้งก่อนและหลัง ${full.length} รายการ · ดีขึ้น ${up} รายการ` : 'ยังไม่มีผลจริงครบทั้งก่อนและหลัง เมื่อประเมินหรือสอบครั้งที่ 2 ระบบจะเทียบให้เอง'}</b><span><i class="p0"></i>ก่อน <i class="p1"></i>หลัง</span></p>
      ${P.legacy && window.SAMPLE_COMPARE ? `<div class="evs-bar"><span>${evSampleOn() ? 'รายการที่มีป้าย <b>ตัวอย่าง</b> เป็นตัวเลขสมมติ ไม่นับและไม่ขึ้นในรายงาน' : 'ซ่อนรายการตัวอย่างอยู่'}</span><button type="button" class="btn sec sm" data-act="evsample">${evSampleOn() ? 'ซ่อนตัวอย่าง' : 'แสดงตัวอย่าง'}</button></div>` : ''}
      ${rows.length ? `<div class="cxg">${rows.map(r => cmpCard(r, true)).join('')}</div>` : empty('target', 'ยังไม่มีข้อมูล เริ่มจากประเมินตนเองครั้งแรก หรือกด “เพิ่มคู่เปรียบเทียบ”')}`;
  }
  function cmpSheet(id) {
    const r = id && db.indlog.find(x => String(x.id) === String(id)); let n = {}; try { n = r ? JSON.parse(r.note) : {}; } catch (e) {}
    const v = k => esc(n[k] == null ? '' : n[k]);
    openSheet(r ? 'แก้ไขคู่เปรียบเทียบ' : 'เพิ่มคู่เปรียบเทียบ', `<form class="form" data-form="cmp" data-id="${esc(id || '')}"><label for="ct">เปรียบเทียบเรื่องอะไร</label><input id="ct" name="t" maxlength="120" placeholder="เช่น คะแนนเฉลี่ยก่อนเรียน–หลังเรียน ม.1/1" value="${v('t')}" required>
      <div class="row2"><div><label for="cg">เรื่องที่พัฒนา</label><select id="cg" name="g">${GOAL_IDS.concat('ALL').map(g => `<option value="${esc(g)}" ${n.g === g ? 'selected' : ''}>${g === 'ALL' ? 'ทั้งแผน' : esc(g + ' ' + goalOf(g).name)}</option>`).join('')}</select></div><div><label for="cu">หน่วย <span class="hint">(ถ้ามี)</span></label><input id="cu" name="u" maxlength="20" placeholder="คะแนน, %, นาที" value="${v('u')}"></div></div>
      <div class="row2"><div><label for="cb">ก่อน</label><input id="cb" name="b" maxlength="200" value="${v('b')}" required></div><div><label for="cbd">วันที่ (ก่อน)</label><input id="cbd" type="date" name="bd" value="${esc(r ? String(r.date).slice(0, 10) : P.start)}" required></div></div>
      <div class="row2"><div><label for="ca">หลัง <span class="hint">(เว้นไว้ก่อนได้)</span></label><input id="ca" name="a" maxlength="200" value="${v('a')}"></div><div><label for="cad">วันที่ (หลัง)</label><input id="cad" type="date" name="ad" value="${v('ad')}"></div></div>
      <label for="cs">ที่มาของข้อมูล</label><input id="cs" name="s" maxlength="120" placeholder="เช่น แบบทดสอบ 30 ข้อ นักเรียน 25 รูป" value="${v('s')}">
      <label class="ckl"><input type="checkbox" name="low" value="1" ${n.low ? 'checked' : ''}> ค่ายิ่งน้อยยิ่งดี (เช่น จำนวนข้อผิด)</label>
      <p class="meta">ใส่เป็นตัวเลขหรือข้อความก็ได้ ผลของนักเรียนให้ใช้ค่าเฉลี่ยทั้งห้อง ไม่ใส่ชื่อ</p><div class="btns"><button class="btn saf full">${ic('check')}บันทึก</button></div></form>`);
  }
  function gainSheet(ind) {
    const n = gainOf(ind.id) || {}, v = k => esc(n[k] == null ? '' : n[k]);
    openSheet('คะแนนก่อน–หลังเรียน', `<p class="meta" style="margin-top:0">ใส่คะแนนเฉลี่ยของนักเรียนที่สอบครบทั้งสองครั้ง บันทึกคะแนนก่อนเรียนไว้ก่อนได้ แล้วกลับมาเติมหลังเรียน · รายงานผลตามจริงเสมอ แม้ไม่ถึงเป้า</p>
      <form class="form" data-form="gain" data-id="${esc(ind.id)}"><div class="row2"><div><label for="gn">จำนวนนักเรียน (รูป)</label><input id="gn" type="number" name="n" min="1" max="999" value="${v('n') || 36}" required></div><div><label for="gf">คะแนนเต็ม</label><input id="gf" type="number" name="full" min="1" max="1000" value="${v('full') || 30}" required></div></div>
      <div class="row2"><div><label for="gb">คะแนนเฉลี่ยก่อนเรียน</label><input id="gb" type="number" step="any" min="0" name="pre" value="${v('pre')}" required></div><div><label for="gbd">วันที่ทดสอบก่อนเรียน</label><input id="gbd" type="date" name="pd" value="${v('pd') || todayIso()}" required></div></div>
      <div class="row2"><div><label for="ga">คะแนนเฉลี่ยหลังเรียน <span class="hint">เว้นไว้ก่อนได้</span></label><input id="ga" type="number" step="any" min="0" name="post" value="${v('post')}"></div><div><label for="gad">วันที่ทดสอบหลังเรียน</label><input id="gad" type="date" name="od" value="${v('od')}"></div></div>
      ${fileIn('gev', 'ตารางคะแนน (ใช้รหัสแทนชื่อนักเรียน)')}
      <p class="meta">พัฒนาการ = (หลัง − ก่อน) ÷ (เต็ม − ก่อน) เช่น 12 → 18 จาก 30 ได้ 6 ÷ 18 = 0.33</p>
      <div class="btns"><button class="btn saf full">${ic('check')}บันทึกคะแนน</button></div></form>`);
  }
  /* ส่วนที่ใช้ร่วมกับหน้าผู้บริหารและรายงาน: เฉพาะข้อมูลจริง */
  const cmpFull = () => cmpRows(false).filter(r => r.a);
  function growthBlock() {
    const v = quarters().filter(x => vidOf(x.q)), c = cmpFull();
    return `${v.length ? `<section class="card"><h2 class="h2">วิดีโอรายงาน</h2><div class="vgrid in">${v.map(x => vidCard(x, false)).join('')}</div></section>` : ''}${c.length ? `<section class="card"><h2 class="h2">ก่อน–หลังพัฒนา</h2><div class="cxg in">${c.map(r => cmpCard(r, false)).join('')}</div></section>` : ''}`;
  }
  function cmpDoc(h) {
    const c = cmpFull(), v = quarters().map(x => vidOf(x.q)).filter(Boolean);
    return (c.length ? `<h2>${h()}ผลเปรียบเทียบก่อนและหลังการพัฒนา</h2><table><tr><th style="width:7%">ที่</th><th>รายการ</th><th style="width:21%">ก่อน</th><th style="width:21%">หลัง</th><th style="width:18%">การเปลี่ยนแปลง</th></tr>${c.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.b.t)}${r.b.d ? `<br><small>${thDate(r.b.d)}</small>` : ''}</td><td>${esc(r.a.t)}${r.a.d ? `<br><small>${thDate(r.a.d)}</small>` : ''}</td><td class="c">${cmpChange(r)[1]}</td></tr>`).join('')}</table>` : '')
      + (v.length ? `<h2>${h()}วิดีโอรายงานความก้าวหน้า</h2><table><tr><th style="width:24%">วันที่</th><th>รายการ (กดเพื่อเปิดในไฟล์ PDF)</th></tr>${v.map(e => `<tr><td>${thDate(e.date)}</td><td>${vidInfo(e.url) ? `<a href="${esc(vidInfo(e.url).url)}">${esc(e.title)}</a>` : esc(e.title)}</td></tr>`).join('')}</table>` : '');
  }

  /* ---------- 4.7 โมเดลและโจทย์ · คณะที่ปรึกษา · เอกสาร · โหมดนำเสนอ ----------
     ที่นั่งเก็บใน indlog (ind = board) บันทึกการปรึกษา (ind = bcon) รายละเอียดเป็น JSON ใน note จึงไม่ต้องแก้ Google Sheets */
  const MD = window.MODELS;
  const jnote = r => { try { return JSON.parse(r.note) || {}; } catch (e) { return {}; } };
  const consults = () => db.indlog.filter(r => r.ind === 'bcon').sort(byDate);
  const seatRow = id => db.indlog.filter(r => r.ind === 'board').find(r => jnote(r).s === id);
  const seatOf = s => { const r = seatRow(s.id), n = r ? jnote(r) : {}; return Object.assign({}, s, { row: r, name: n.n || '', ok: !!n.ok, freq: n.f || s.freq }); };
  const MODEL_TABS = [['', 'layers', '3 โมเดล'], ['board', 'users', 'คณะที่ปรึกษา'], ['path', 'flag', 'เส้นทางผู้บริหาร'], ['link', 'link', 'เชื่อมโยงรายวิชา'], ['rubric', 'check', 'เกณฑ์ 7 ข้อ']];
  const draftNote = '<p class="mdraft"><b>ร่าง โปรดตรวจ</b> เขียนจากชื่อรายวิชาและโจทย์ ยังไม่ได้เทียบกับเอกสารประกอบการสอน</p>';
  function vModel(r) {
    const tab = MODEL_TABS.some(t => t[0] === r.arg) ? r.arg : '';
    const head = `<div class="page-head ph9"><div><h1 class="h1">โมเดลและโจทย์</h1><p class="lead">ที่มาของแผน: โจทย์ของรายวิชา โมเดลที่เลือก และผู้ที่ช่วยให้แผนสำเร็จ</p></div><button type="button" class="btn saf" data-act="present">${ic('eye')}โหมดนำเสนอ</button></div>
      <nav class="seg mseg" aria-label="หัวข้อ">${MODEL_TABS.map(t => `<a href="#/model${t[0] ? '/' + t[0] : ''}" class="${t[0] === tab ? 'on' : ''}" ${t[0] === tab ? 'aria-current="page"' : ''}>${ic(t[1])}${t[2]}</a>`).join('')}</nav>`;
    return head + ({ '': mdModels, board: mdBoard, path: mdPath, link: mdLink, rubric: mdRubric })[tab]();
  }
  function mdModels() {
    return `<section class="mtask"><div><small>โจทย์ของรายวิชา ${esc(MD.course.code)}</small><h2>${esc(MD.course.name)}</h2></div><div><p>${esc(MD.course.task)}</p><p class="mrule">${esc(MD.course.rule)}</p></div></section>
      <section class="card mpick wr1"><h2 class="h2">เลือกหมวดก่อน แล้วจึงเลือกโมเดล</h2><p>เริ่มจากช่องว่างของตนเอง ถามว่าต้องการความช่วยเหลือแบบใด เลือกหมวดที่ทำหน้าที่นั้น แล้วจึงเลือกโมเดลในหมวด</p>
        ${mdTable(['ช่องว่างของตนเอง', 'หมวดที่เลือก', 'เหตุผลที่เลือกหมวดนี้', 'โมเดลในหมวด'], MD.pick, ['27%', '22%', '', '18%'])}
        <p class="mdraft">${esc(MD.pickNote)}</p>
        <details class="dt9"><summary>ตรวจตามหลักเลือกหมวด 7 ข้อของอาจารย์</summary>${mdTable(['หลักการ', 'ในแผนนี้'], MD.pick7, ['38%', ''])}</details></section>
      <section class="card mflow"><h2 class="h2">สามโมเดลทำงานต่อกันเป็นวงจรเดียว</h2>
        <ol class="mf">${MD.models.map((m, i) => `<li class="mcard m${i + 1}"><div class="mf-n"><span class="mrole">${esc(m.role)}</span></div><h3>${esc(m.name)}</h3><p class="mf-th">${esc(m.th)}</p><p>${esc(m.use)}</p><a href="${m.link[0]}">${esc(m.link[1])}${ic('right')}</a>
          <details class="dt9"><summary>เหตุผลและหลักที่ใช้</summary><p>${esc(m.why)}</p><ul>${m.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="meta">โมเดล ${esc(m.no)} · ${esc(m.cat)} · กลุ่ม ${esc(m.grp)}</p></details></li>`).join('')}</ol>
        <p class="mf-back">ข้อแนะนำจากที่ปรึกษานำกลับไปวิเคราะห์ตนเองและปรับแผนรอบถัดไป</p></section>
      <details class="card dt9 big"><summary><span>เครื่องมือเสริม ${MD.support.length} อย่าง</span><small>ไม่นับเป็น 3 โมเดลหลัก</small></summary><div class="scroll-x"><table class="t3 grid3 stack"><thead><tr><th style="width:34%">เครื่องมือ</th><th>ใช้ทำอะไรในแผนนี้</th></tr></thead><tbody>${MD.support.map(x => `<tr><td data-l="เครื่องมือ"><b>${esc(x[0])}</b></td><td data-l="ใช้ทำอะไร">${esc(x[1])}</td></tr>`).join('')}</tbody></table></div></details>`;
  }
  function mdBoard() {
    const cs = consults(), ss = MD.seats.map(seatOf), named = ss.filter(s => s.name).length, ind = P.indicators.find(i => i.kind === 'board'), goal = ind ? ind.goalVal : 8;
    const last = id => cs.filter(c => jnote(c).s === id).pop();
    return `<section class="card"><div class="bd-h"><h2 class="h2">คณะที่ปรึกษาส่วนตัว 6 ที่นั่ง</h2><button type="button" class="btn sec" data-act="bconadd">${ic('plus')}บันทึกการปรึกษา</button></div>
        <div class="bd-n"><div><b>${named}/6</b><span>ที่นั่งที่ระบุชื่อแล้ว</span></div><div><b>${ss.filter(s => s.ok).length}/6</b><span>ตอบรับแล้ว</span></div><div><b>${cs.length}/${goal}</b><span>ครั้งที่ปรึกษา</span></div></div></section>
      <div class="bgrid">${ss.map((s, i) => { const l = last(s.id); return `<article class="card seat ${s.name ? '' : 'na'}"><header><i>${i + 1}</i><div><h2>${esc(s.en)}</h2><span>${esc(s.th)}</span></div></header>
        <p class="seat-n">${s.name ? esc(s.name) : 'ยังไม่ระบุชื่อ'}${s.name ? `<span class="chip ${s.ok ? 'st-ok' : 'st-watch'}">${s.ok ? '✓ ตอบรับแล้ว' : 'รอตอบรับ'}</span>` : ''}</p>
        <dl><dt>ผู้ที่เหมาะ</dt><dd>${esc(s.who)}</dd><dt>ขอความช่วยเหลือเรื่อง</dt><dd>${esc(s.help)}</dd><dt>รอบพบ</dt><dd>${esc(s.freq)}</dd><dt>ปรึกษาล่าสุด</dt><dd>${l ? thDate(l.date) : 'ยังไม่เคย'}</dd></dl>
        <button type="button" class="btn sec sm" data-act="seatedit" data-id="${s.id}">${ic('pen')}${s.name ? 'แก้ไข' : 'ระบุชื่อ'}</button></article>`; }).join('')}</div>
      <section class="card"><h2 class="h2">บันทึกการปรึกษา <span class="r">${cs.length} ครั้ง</span></h2>${cs.length ? `<div class="scroll-x"><table class="t3 grid3 stack"><thead><tr><th style="width:110px">วันที่</th><th style="width:20%">ผู้ให้คำปรึกษา</th><th>เรื่องและข้อแนะนำ</th><th style="width:26%">สิ่งที่จะทำต่อ</th><th style="width:1%">ลบ</th></tr></thead><tbody>${cs.slice().reverse().map(c => { const n = jnote(c), s = ss.find(x => x.id === n.s) || { en: '–', name: '' }; return `<tr><td data-l="วันที่" class="n">${thDate(c.date)}</td><td data-l="ผู้ให้คำปรึกษา"><b>${esc(s.name || s.en)}</b>${s.name ? `<div class="meta">${esc(s.en)}</div>` : ''}</td><td data-l="เรื่อง"><b>${esc(n.q || '')}</b><div>${esc(n.r || '')}</div></td><td data-l="ทำต่อ">${esc(n.a || '–')}<div class="meta">${n.fb ? '✓ แจ้งผลกลับแล้ว' : 'ยังไม่ได้แจ้งผลกลับ'}</div></td><td data-l="ลบ">${delBtn('indlog', c.id)}</td></tr>`; }).join('')}</tbody></table></div>` : empty('msg', 'ยังไม่มีบันทึก หลังพบที่ปรึกษาแต่ละครั้งให้จดข้อแนะนำ 1 ข้อและสิ่งที่จะทำต่อ')}</section>
      <section class="card"><h2 class="h2">วิธีใช้คณะที่ปรึกษา</h2><ol class="how3"><li><b>1</b>ดูว่ายังขาดความช่วยเหลือเรื่องใด</li><li><b>2</b>เชิญทีละคน บอกขอบเขตและเวลา</li><li><b>3</b>พบตามรอบ เตรียมคำถาม 1–2 ข้อ</li><li><b>4</b>แจ้งผลกลับ และทบทวนที่นั่งทุก 6 เดือน</li></ol><p class="meta">รายชื่อและบันทึกนี้เห็นเฉพาะท่าน ผู้อำนวยการเห็นเพียงจำนวนครั้ง</p></section>`;
  }
  const mdTable = (hd, rows, w) => `<div class="scroll-x"><table class="t3 grid3 stack"><thead><tr>${hd.map((h, i) => `<th ${w && w[i] ? `style="width:${w[i]}"` : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(x => `<tr>${x.map((c, i) => `<td data-l="${hd[i]}">${i ? esc(c) : `<b>${esc(c)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function mdPath() {
    const es = ratingSeries('exec'), f = es[0], l = es.length > 1 ? es[es.length - 1] : null, S = { ok: ['st-ok', '✓ ครบแล้ว'], wait: ['st-watch', 'กำลังดำเนินการ'], ask: ['st-none', 'ต้องตรวจสอบ'] };
    return `<section class="card wr1"><h2 class="h2">คุณสมบัติที่ต้องเตรียม</h2><p>แผน 1 ปีนี้เป็นช่วงแรกของเส้นทางสู่ผู้บริหารสถานศึกษา ตารางนี้เทียบข้อกำหนดกับสถานะปัจจุบัน</p>
        <div class="scroll-x"><table class="t3 grid3 stack"><thead><tr><th style="width:32%">ข้อกำหนด</th><th style="width:22%">สถานะตอนนี้</th><th>สิ่งที่ต้องทำต่อ</th><th style="width:150px">ความพร้อม</th></tr></thead><tbody>${MD.path.map(x => `<tr><td data-l="ข้อกำหนด"><b>${esc(x[0])}</b></td><td data-l="สถานะตอนนี้">${esc(x[1])}</td><td data-l="ต้องทำต่อ">${esc(x[2])}</td><td data-l="ความพร้อม">${chip(S[x[3]])}</td></tr>`).join('')}</tbody></table></div><p class="meta">${esc(MD.pathSrc)}</p></section>
      <section class="card"><h2 class="h2">เส้นทางระยะยาว</h2><ol class="pth">${MD.pathYears.map(x => `<li><b>${esc(x[0])}</b><div><h3>${esc(x[1])}</h3><p>${esc(x[2])}</p></div></li>`).join('')}</ol></section>
      <section class="card"><h2 class="h2">สมรรถนะผู้บริหาร 8 ด้าน <span class="r">ก่อนเริ่ม และเมื่อสิ้นแผน</span></h2>
        <div class="scroll-x"><table class="t3 grid3 stack"><thead><tr><th>สมรรถนะ</th><th style="width:14%">ก่อน</th><th style="width:14%">หลัง</th><th style="width:36%">สิ่งที่ฝึกในแผน</th></tr></thead><tbody>${MD.comp.map(x => `<tr><td data-l="สมรรถนะ"><b>${esc(x[1])}</b></td><td data-l="ก่อน">${f && f.items[x[1]] ? f.items[x[1]] + '/5' : '–'}</td><td data-l="หลัง">${l && l.items[x[1]] ? l.items[x[1]] + '/5' : '–'}</td><td data-l="สิ่งที่ฝึก">${esc(x[3])}</td></tr>`).join('')}</tbody></table></div>
        ${f ? `<p class="meta">ก่อน: ${thDate(f.date)}${l ? ` หลัง: ${thDate(l.date)}` : ' ประเมินครั้งหลังเมื่อสิ้นแผน'}</p>` : '<p class="mdraft">ยังไม่มีคะแนนตั้งต้น ควรประเมินภายในเดือนแรก เพื่อให้เทียบผลเมื่อสิ้นแผนได้</p>'}
        <div class="btns"><a class="btn ${f ? 'sec' : 'saf'}" href="#/log/rating">${ic('pen')}${f ? 'ประเมินอีกครั้ง' : 'ประเมินครั้งแรก'}</a></div></section>`;
  }
  function mdLink() {
    const d = (t, s, h, o) => `<details class="card dt9 big" ${o ? 'open' : ''}><summary><span>${t}</span><small>${s}</small></summary>${h}</details>`;
    return draftNote + d('งานบริหารบุคคล 5 ด้าน', 'เนื้อหาของรายวิชานี้', mdTable(['ขอบข่ายงานบุคคล', 'นำมาใช้ในแผนนี้อย่างไร', 'เรื่อง', 'หลักฐาน'], MD.hr, ['27%', '', '12%', '20%']), 1)
      + d('บทความ HBR', `${MD.hbr.length} บทความ`, mdTable(['บทความ', 'แนวคิดหลัก', 'นำมาใช้ในแผนนี้อย่างไร', 'เรื่อง'], MD.hbr, ['24%', '26%', '', '12%']))
      + d('สมรรถนะผู้บริหารสถานศึกษา', `${MD.comp.length} สมรรถนะ`, mdTable(['กลุ่มสมรรถนะ', 'สมรรถนะ', 'เรื่อง', 'สิ่งที่ฝึกในแผน'], MD.comp, ['16%', '27%', '14%', '']) + `<p class="meta">${esc(MD.src)}</p>`);
  }
  const rubKey = () => 'viriya-rubric-' + curId;
  function mdRubric() {
    const sc = store.get(rubKey(), {}), v = MD.rubric.map((x, i) => num(sc[i])).filter(Boolean), tot = sum(v, x => x);
    return `<section class="card"><div class="bd-h"><h2 class="h2">ตรวจแผนตามเกณฑ์ 7 ข้อของโจทย์</h2><b class="rb-s">${v.length ? `${tot}/28 คะแนน` : 'ยังไม่ได้ประเมิน'}</b></div>
      <p class="mdraft"><b>ร่าง</b> หัวข้อ 7 ข้อมาจากโจทย์ ส่วนคำอธิบาย 4 ระดับเขียนขึ้นเพื่อตรวจตนเอง ถ้าอาจารย์มีเกณฑ์ของท่าน ให้ใช้ของอาจารย์</p>
      <div class="rb">${MD.rubric.map((x, i) => `<details class="rb-d" name="rb"><summary><i>${i + 1}</i><b>${esc(x.c)}</b><span class="rb-v ${num(sc[i]) ? 'on' : ''}" data-rbv="${i}">${num(sc[i]) ? num(sc[i]) + '/4' : 'ยังไม่ประเมิน'}</span></summary><fieldset class="rb-i"><legend class="vh">${esc(x.c)}</legend><p class="meta">ดูได้ที่: <a href="${x.link}" ${x.link[0] === '#' ? '' : 'target="_blank" rel="noopener"'}>${esc(x.at)}</a></p><div class="rb-l">${x.lv.map((l, k) => `<label><input type="radio" name="rb${i}" data-rub="${i}" value="${4 - k}" ${num(sc[i]) === 4 - k ? 'checked' : ''}><span><b>${MD.lvName[k]}</b>${esc(l)}</span></label>`).join('')}</div></fieldset></details>`).join('')}</div>
      <p class="meta">คะแนนนี้ประเมินตนเองเท่านั้น เก็บในเครื่องนี้ และไม่ขึ้นในรายงาน</p></section>`;
  }
  function seatSheet(id) {
    const s = seatOf(MD.seats.find(x => x.id === id));
    openSheet(s.en + ' · ' + s.th, `<form class="form" data-form="seat" data-id="${s.id}"><p class="meta" style="margin-top:0">ผู้ที่เหมาะ: ${esc(s.who)}</p><label for="bn">ชื่อที่ปรึกษา</label><input id="bn" name="n" maxlength="100" value="${esc(s.name)}" required>
      <label for="bf">รอบพบ</label><input id="bf" name="f" maxlength="80" value="${esc(s.freq)}"><label class="ckl"><input type="checkbox" name="ok" value="1" ${s.ok ? 'checked' : ''}> ตอบรับเป็นที่ปรึกษาแล้ว</label>
      <div class="btns"><button class="btn saf full">${ic('check')}บันทึก</button>${s.row ? delBtn('indlog', s.row.id) : ''}</div></form>`);
  }
  function bconSheet() {
    const ss = MD.seats.map(seatOf);
    openSheet('บันทึกการปรึกษา', `<form class="form" data-form="bcon"><div class="row2"><div><label for="bs">ปรึกษากับ</label><select id="bs" name="s">${ss.map(s => `<option value="${s.id}">${esc(s.name ? s.name + ' (' + s.en + ')' : s.en + ' · ' + s.th)}</option>`).join('')}</select></div><div><label for="bd">วันที่</label><input id="bd" type="date" name="date" value="${todayIso()}" max="${todayIso()}" required></div></div>
      <label for="bq">เรื่องที่ปรึกษา</label><input id="bq" name="q" maxlength="200" required><label for="br">ข้อแนะนำที่ได้</label><textarea id="br" name="r" maxlength="600" required></textarea>
      <label for="ba">สิ่งที่จะทำต่อ 1 ข้อ</label><input id="ba" name="a" maxlength="200"><label class="ckl"><input type="checkbox" name="fb" value="1"> แจ้งผลกลับให้ที่ปรึกษาแล้ว</label><div class="btns"><button class="btn saf full">${ic('check')}บันทึก</button></div></form>`);
  }
  /* ---------- 4.9 รูปเล่มรายปีการศึกษา: สรุปข้อมูลจริงของแต่ละปีไว้ให้ book.html อ่าน ----------
     แผนเดียวคร่อมหลายปีได้ ผลแยกลงเล่มตามวันที่ทำจริง */
  const ACAD = 'viriya-acad', acStart = () => { const v = store.get(ACAD, ''); return /^\d\d-\d\d$/.test(v) ? v : '05-16'; };
  const acYear = d => { const x = String(d).slice(0, 10), y = +x.slice(0, 4) + 543; return x.slice(5) >= acStart() ? y : y - 1; };
  const acRange = y => [`${y - 543}-${acStart()}`, addDays(`${y - 542}-${acStart()}`, -1)];
  const bookPlans = () => allPlans().filter(p => !['template', 'draft'].includes(pst(p)));
  function acYears() { const s = new Set([2569, 2570, 2571]); bookPlans().forEach(p => { for (let y = acYear(p.start); y <= acYear(p.end); y++) s.add(y); }); return [...s].sort(); }
  /* ปีหนึ่งใช้แผนที่กินเวลาในปีนั้นนานที่สุด */
  function planOfYear(y) {
    const [a, b] = acRange(y); let best = null, bd = 0;
    bookPlans().forEach(p => { const s = p.start > a ? p.start : a, e = p.end < b ? p.end : b, d = s <= e ? (parse(e) - parse(s)) / DAY + 1 : 0; if (d > bd) { bd = d; best = p; } }); return best;
  }
  function bookRange(y, p) { const [a, b] = acRange(y), is = q => { const o = planOfYear(q); return !!o && o.id === p.id; }; return [is(y - 1) ? a : p.start, is(y + 1) ? b : p.end]; }
  function bookSnap(y) {
    const p = planOfYear(y); if (!p) return { plan: null };
    const [from, to] = bookRange(y, p), now = todayIso(), last = !(planOfYear(y + 1) && planOfYear(y + 1).id === p.id), asof = now < to ? now : to;
    return withPlan(p.id, () => {
      const day = d => String(d || '').slice(0, 10), up = r => !r.date || day(r.date) <= asof, inn = d => day(d) >= from && day(d) <= asof;
      ['english', 'weekly', 'meetings', 'exams', 'indlog', 'ratings'].forEach(k => { db[k] = db[k].filter(up); });
      db.taskStatus = db.taskStatus.filter(r => !r.done_at || day(r.done_at) <= asof);
      const doneAt = id => { const tw = twinOf(id), r = db.taskStatus.find(x => (String(x.id) === String(id) || (tw && x.id === tw)) && (x.done === true || num(x.done) === 1)); return r ? day(r.done_at) : ''; };
      const cl = last && P.closure ? P.closure : null, RES = { met: 'บรรลุเป้าหมาย', min: 'ถึงขั้นต่ำ', not: 'ยังไม่บรรลุ' };
      const works = GOAL_IDS.reduce((a, g) => a.concat(evItems(g).filter(x => isDone(x.id)).map(x => ({ g, t: x.title, d: doneAt(x.id), ev: hasEv(x.id, x.title) })).filter(x => inn(x.d))), []).sort((a, b) => a.d.localeCompare(b.d));
      const dueN = g => evItems(g).filter(x => x.due >= from && x.due <= asof).length;
      const evs = db.evidence.filter(e => !isDay(e) && inn(e.date)).sort(byDate), pub = evs.filter(e => !isPriv(e));
      const duo = {}, shots = duoEv(); db.english.filter(r => num(r.lessons) > 0 && inn(r.date) && shots.has(d10(r))).forEach(r => { const m = d10(r).slice(0, 7), o = duo[m] = duo[m] || { m, s: new Set(), l: 0 }; o.s.add(d10(r)); o.l += num(r.lessons); });
      const hs = ratingSeries('hbr'), hc = hs.length > 5 ? [hs[0]].concat(hs.slice(-4)) : hs, xs = ratingSeries('exec'), xc = xs.length > 2 ? [xs[0], xs[xs.length - 1]] : xs, seats = window.MODELS ? MD.seats.map(seatOf) : [];
      const cons = consults().filter(r => inn(r.date)).map(r => { const n = jnote(r), s = seats.find(x => x.id === n.s) || {}; return { d: day(r.date), t: `ปรึกษา${s.th || 'ที่ปรึกษา'}: ${n.q || ''}`, r: [n.r, n.a].filter(Boolean).join(' สิ่งที่จะทำต่อ: ') }; });
      const meets = db.meetings.filter(r => inn(r.date)).sort(byDate).map(r => ({ d: day(r.date), t: `นำประชุมครั้งที่ ${r.no || '–'}${r.topic ? ' เรื่อง ' + r.topic : ''}`, r: r.agreements || '' }));
      const exams = db.exams.filter(r => inn(r.date)).map(r => ({ d: day(r.date), t: 'สอบ ' + (r.test || 'วัดระดับ'), r: [has(r.score) ? r.score + ' คะแนน' : '', r.level].filter(Boolean).join(' ') }));
      const qs = quarters().filter(q => iso(q.e) >= from && iso(q.s) <= asof).map(q => q.q);
      return {
        from, to, asof, ended: now > to || !!cl, started: now >= from, overall: overall(),
        plan: { id: P.id, legacy: !!P.legacy, name: P.profile.name || '', vision: P.vision || (P.profile || {}).vision || '', start: P.start, end: P.end, swot: P.legacy ? null : P.swot, goals: P.legacy ? [] : P.goals.map(g => ({ name: g.name, full: g.full, why: g.why, method: g.method, target: g.target, min: g.min })), ms: P.legacy ? [] : P.milestones.map(m => ({ date: m.date, title: m.title })) },
        goals: P.goals.map(g => ({ id: g.id, name: g.name, full: g.full || g.name, p: goalProgress(g.id), due: dueN(g.id) })), due: GOAL_IDS.reduce((s, g) => s + dueN(g), 0),
        inds: P.indicators.map(i => { const c = cl && cl.results && cl.results[i.id], r = c ? c.res : evalInd(i); return { goal: i.goal, name: i.name, target: tgtText(i), cur: c ? c.cur : indicator(i).cur, r, res: RES[r] || '' }; }),
        works, meetings: meets, consults: cons, log: meets.concat(cons, exams).sort((a, b) => a.d.localeCompare(b.d)),
        duo: Object.keys(duo).sort().map(k => ({ m: k, d: duo[k].s.size, l: duo[k].l })), days: Object.values(duo).reduce((s, x) => s + x.s.size, 0),
        hbr: { cols: hc.map(x => thDate(x.date)), rows: hc.length ? hbrItems().map(n => ({ n, v: hc.map(x => x.items[n] == null ? null : x.items[n]) })) : [] },
        exec: { cols: xc.map(x => thDate(x.date)), rows: xc.length ? execItems().map(n => ({ n, v: xc.map(x => x.items[n] == null ? null : x.items[n]) })) : [] },
        cmp: cmpFull().filter(r => !r.a.d || inn(r.a.d)).map(r => ({ n: r.name, b: r.b.t, bd: r.b.d, a: r.a.t, ad: r.a.d, c: cmpChange(r)[1] })),
        quarter: db.quarter.filter(r => qs.includes(num(r.quarter)) && (r.do || r.check || r.act)).sort((a, b) => num(a.quarter) - num(b.quarter)).map(r => ({ q: r.quarter, d: r.do || '–', c: r.check || '–', a: r.act || '–' })),
        weekly: db.weekly.filter(r => inn(r.date) && (r.lesson || r.next)).sort(byDate).map(r => ({ w: r.week || thDate(r.date), l: r.lesson || '', n: r.next || '' })),
        revs: (P.revisions || []).filter(r => inn(r.date)).map(r => ({ v: r.ver, d: day(r.date), r: r.reason || '', c: r.changes || [] })),
        closure: { reflect: cl ? LIB.reflectQ.map((q, i) => [q, (cl.reflect || {})['q' + (i + 1)] || '']).filter(x => x[1]) : [], next: cl ? cl.next || '' : '' },
        ev: pub.map(e => ({ id: e.id, d: day(e.date), t: e.title || 'หลักฐาน', g: e.goal || 'ALL' })), priv: evs.length - pub.length
      };
    });
  }
  function saveBook() { const y = {}; acYears().forEach(k => { y[k] = bookSnap(k); }); store.set('viriya-book', { cur: acYear(todayIso()), at: todayIso(), years: y }); return y; }
  let bookT = 0; const queueBook = () => { clearTimeout(bookT); bookT = setTimeout(() => { try { saveBook(); } catch (e) { console.error('book', e); } }, 900); };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('a[href^="book.html"]')) { clearTimeout(bookT); try { saveBook(); } catch (x) { console.error('book', x); } } }, true);
  document.addEventListener('change', e => { if (!e.target.closest || !e.target.closest('[data-acad]')) return; const d = $('#acD'), m = $('#acM'), mx = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m.value - 1]; store.set(ACAD, pad(+m.value) + '-' + pad(Math.min(mx, +d.value))); render(); toast('แยกเล่มตามวันใหม่แล้ว', 'ok'); });
  const yearCover = y => `assets/img/cover-${y}-s.webp`;
  const coverImg = y => y >= 2569 && y <= 2571 ? `<img src="${yearCover(y)}" width="420" height="594" alt="ปก ID Plan ปีการศึกษา ${y}">` : `<span class="cv-t">ID Plan<b>${y}</b></span>`;

  function vDocs() {
    const Y = saveBook(), ys = Object.keys(Y).map(Number), cy = acYear(todayIso()), cur = ys.includes(cy) ? cy : ys[0];
    const st = y => { const d = Y[y]; return !d.plan ? ['st-none', 'ยังไม่มีแผน'] : d.ended ? ['st-done', 'สิ้นปีแล้ว'] : d.started ? ['st-ok', 'กำลังดำเนินการ'] : ['st-none', 'ยังไม่ถึงกำหนด']; };
    const ok = x => `<span class="rd ok">✓ ${x}</span>`, wt = x => `<span class="rd wt">${x}</span>`, no = x => `<span class="rd">${x}</span>`;
    const parts = [
      ['ปก คำนำ และสารบัญ', d => d.plan ? ok('พร้อม') : wt('มีเฉพาะปก')],
      ['บทที่ 1–3 บทนำ การวิเคราะห์ตนเอง และแผน', d => d.plan ? ok('พร้อม') : no('รอแผน')],
      ['บทที่ 4 ผลการดำเนินงาน', d => !d.plan ? no('รอแผน') : !d.started ? no('ยังไม่ถึงกำหนด') : d.works.length ? ok(`${fmt(d.works.length)} งาน มีหลักฐาน ${fmt(d.works.filter(x => x.ev).length)}`) : wt('ยังไม่มีข้อมูล')],
      ['บทที่ 5 สรุปผล และบทสรุปย่อ', d => !d.plan ? no('รอแผน') : d.ended ? wt('เปิดให้เขียนแล้ว') : no('เขียนเมื่อสิ้นปี')],
      ['ภาคผนวกหลักฐาน', d => !d.plan ? no('รอแผน') : !d.started ? no('ยังไม่ถึงกำหนด') : d.ev.length ? ok(`${fmt(d.ev.length)} รายการ`) : wt('ยังไม่มีหลักฐาน')]
    ];
    const row = (href, icn, t, d, act) => `<li>${href ? `<a href="${href}">` : `<button type="button" data-act="${act}">`}<span class="dl-i">${ic(icn)}</span><span><b>${t}</b><small>${d}</small></span>${ic('right')}${href ? '</a>' : '</button>'}</li>`;
    const [am, ad] = acStart().split('-').map(Number), MN = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
    return `<div class="page-head ph9"><div><h1 class="h1">รูปเล่มและเอกสาร</h1><p class="lead">เล่มละหนึ่งปีการศึกษา เนื้อหาผลงานมาจากสิ่งที่บันทึกจริง</p></div></div>
      <section class="shelf" aria-label="รูปเล่มแต่ละปีการศึกษา"><div class="sh-r">${ys.map(y => { const d = Y[y], s = st(y); return `<article class="bk9 ${y === cur ? 'cur' : ''}"><a class="bk9-c" href="book.html?y=${y}" target="_blank" rel="noopener" aria-label="เปิดเล่มปีการศึกษา ${y}">${coverImg(y)}</a>
        <div class="bk9-t"><h2>ปีการศึกษา ${y}</h2>${chip(s)}<p>${d.plan ? `${thDate(d.from)} – ${thDate(d.to)}` : 'มีปกรอไว้ เริ่มใช้เมื่อสร้างแผนใหม่'}</p><a class="btn ${y === cur ? 'saf' : 'sec'}" href="book.html?y=${y}" target="_blank" rel="noopener">${d.plan ? 'เปิดเล่ม' : 'ดูปก'}${ic('right')}</a></div></article>`; }).join('')}</div></section>
      <div class="cols docs9"><section class="card"><h2 class="h2">ความพร้อมของแต่ละเล่ม</h2><div class="scroll-x"><table class="t3 grid3 stack rdt"><thead><tr><th>ส่วนของเล่ม</th>${ys.map(y => `<th>${y}</th>`).join('')}</tr></thead><tbody>${parts.map(p => `<tr><td data-l="ส่วน"><b>${p[0]}</b></td>${ys.map(y => `<td data-l="${y}">${p[1](Y[y])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <details class="dt9"><summary>วันที่ใช้แยกเล่ม: ${ad} ${MN[am - 1]}</summary><div class="ac9" data-acad><label for="acD">เริ่มปีการศึกษาวันที่</label><select id="acD">${Array.from({ length: 31 }, (_, i) => fopt(i + 1, ad, i + 1)).join('')}</select><label for="acM" class="vh">เดือน</label><select id="acM">${MN.map((m, i) => fopt(i + 1, am, m)).join('')}</select></div><p class="meta">ผลที่ทำก่อนวันนี้ลงเล่มปีก่อน ตั้งแต่วันนี้ไปลงเล่มปีใหม่ ปรับให้ตรงกับวันเปิดปีการศึกษาของโรงเรียนได้</p></details></section>
      <section class="card"><h2 class="h2">เอกสารอื่น</h2><ul class="dl9">
        ${row('#/memo/' + esc(P.id), 'doc', 'บันทึกเสนอแผน', `ขออนุมัติต่อผู้อำนวยการ สถานะ: ${LIB.status[pst(P)][0]}`)}
        ${row('#/report', 'print', 'รายงานความก้าวหน้า', 'ส่งผู้อำนวยการระหว่างปี')}
        ${row('', 'eye', 'โหมดนำเสนอ', 'สไลด์เต็มจอสำหรับรายงานหน้าชั้น', 'present')}
        ${['closed', 'archived'].includes(pst(P)) ? row('#/endreport/' + esc(P.id), 'flag', 'รายงานสิ้นแผน', 'สรุปผลเมื่อปิดแผน') : ''}</ul></section></div>`;
  }
  /* แท็บร่วมของหน้าที่รวมไว้ในเมนูเดียวกัน */
  const GROUPS = [
    [['dashboard', 'สรุปผล', 'target'], ['report', 'รายงานความก้าวหน้า', 'doc'], ['videos', 'วิดีโอรายงาน', 'eye'], ['compare', 'ก่อน–หลังพัฒนา', 'layers']],
    [['docs', 'เอกสารทั้งหมด', 'book'], ['memo', 'บันทึกเสนอแผน', 'doc']],
    [['plans', 'จัดการแผน', 'layers'], ['portfolio', 'แฟ้มผลงาน', 'book']]
  ];
  const hasClosed = () => allPlans().some(p => ['closed', 'archived'].includes(pst(p)));
  function groupTabs(name) {
    const g0 = GROUPS.find(x => x.some(y => y[0] === name)); if (!g0) return '';
    const g = g0.filter(x => x[0] !== 'portfolio' || name === 'portfolio' || hasClosed()); if (g.length < 2) return ''; /* แฟ้มผลงานใช้ได้เมื่อมีแผนที่ปิดแล้ว */
    return `<nav class="seg gseg" aria-label="หน้าในกลุ่มนี้">${g.map(x => `<a href="#/${x[0]}" class="${x[0] === name ? 'on' : ''}" ${x[0] === name ? 'aria-current="page"' : ''}>${ic(x[2])}${x[1]}</a>`).join('')}</nav>`;
  }
  /* จอมือถือ: การ์ดที่ยาวมากแสดงส่วนต้น แล้วกดดูทั้งหมด */
  const FOLD = ['home', 'dashboard', 'goals', 'revise', 'close', 'director', 'plans', 'evidence', 'model'], foldOpen = new Set();
  function foldLong(name) {
    if (window.innerWidth > 599 || !FOLD.includes(name)) return;
    $$('#main section.card, #main form[data-form="close1"] > .scroll-x').forEach((el, i) => {
      if (el.closest('.fold') || el.offsetHeight < 760 || el.querySelector('[required]')) return;
      const k = location.hash + i, h = el.querySelector('h1,h2'); if (foldOpen.has(k)) return;
      el.classList.add('fold'); const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sec fold-b'; b.textContent = 'ดูทั้งหมด';
      b.setAttribute('aria-label', 'ดูทั้งหมด' + (h ? ': ' + h.textContent.trim() : ''));
      const open = () => { foldOpen.add(k); el.classList.remove('fold'); b.remove(); };
      b.onclick = open; el.addEventListener('focusin', e => { if (e.target !== b && el.classList.contains('fold') && e.target.getBoundingClientRect().bottom > b.getBoundingClientRect().top) open(); }); el.appendChild(b);
    });
  }
  /* ---------- โหมดนำเสนอ 4.8 ----------
     หลัก: 1 สไลด์ 1 ประเด็น · ข้อความน้อย ตัวใหญ่ · ใช้ภาพและแผนภาพแทนหัวข้อย่อย · ชุดสีเดียวทั้งชุด · จางเปลี่ยนแบบเดียว
     แต่ละสไลด์: k = ชื่อย่อ, t = ธีม, h = เนื้อหา, n = บทพูด */
  const psNum = t => { t = String(t || ''); const m = t.match(/≥\s*(ร้อยละ\s*)?([\d,.]*\d)/) || t.match(/()([\d,.]*\d)/); return m ? (m[1] ? m[2] + '%' : m[2]) : ''; };
  const psCut = (t, n) => { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; };
  function psFacts(g) {
    const D = MD && MD.deck && P.legacy ? MD.deck.facts[g.id] : null, find = id => P.indicators.find(i => i.id === id);
    if (D) return D.map(f => { const i = find(f[0]); if (!i) return null; const dt = f[3] && (String(i.target).match(/ภายใน\s*(\d+\s*\S+)/) || [])[1]; return { v: dt || psNum(i.target), u: f[1], l: f[2], dt: !!dt }; }).filter(x => x && x.v);
    return P.indicators.filter(i => i.goal === g.id).slice(0, 3).map(i => ({ v: psNum(tgtText(i)) || '✓', u: i.unit || '', l: psCut(i.name, 44) }));
  }
  function slides() {
    const pf = P.profile, s = planSwot(P), L = P.legacy && MD, K = L ? MD.deck : null, out = [], N = P.goals.length, st = pst(P);
    const add = (k, t, h, n) => out.push({ k, t, h, n: n || '' });
    const em = (g, c) => P.legacy && BANNERS[g] ? `<img class="${c || ''}" src="assets/goals/${g}-emblem.webp" alt="">` : `<span class="pe ${c || ''}" style="${gvars(g)}">${ic(goalIcon(g))}</span>`;
    const wheel = '<img class="pw" src="assets/img/wheel.webp" alt="">', name = String(pf.name || '').split(' (')[0];
    add('หน้าปก', 'dark cover', `${wheel}<div class="pc-t"><img class="pc-logo" src="assets/img/logo.webp" alt=""><small>แผนพัฒนาตนเองรายบุคคล · ID Plan</small><h2>${esc(name)}</h2><p>${esc(posText(P))}<br>${esc(pf.school || '')}</p><p class="pc-d">${thDate(P.start)} – ${thDate(P.end)}</p></div>${P.legacy ? '<img class="pc-ph" src="assets/img/hero-monk.webp" alt="">' : ''}`, `แนะนำตัวสั้น ๆ: ${pf.name || ''} ${posText(P)} ${pf.school || ''}`);
    add('คำถามเปิด', 'gold say', `${wheel}<p class="ps-q">${K ? esc(K.ask) : 'อีก 1 ปีข้างหน้า<br>เราอยากเก่งขึ้นเรื่องอะไร?'}</p>`, 'ถามผู้ฟัง แล้วเว้นจังหวะ 2–3 วินาทีก่อนไปต่อ');
    if (pf.vision) add('วิสัยทัศน์', 'dark say', `${wheel}<small>วิสัยทัศน์ 3–5 ปี</small><p class="px-vis${pf.vision.length > 130 ? ' px-long' : ''}">${esc(pf.vision)}</p>`, 'อ่านช้า ๆ แล้วบอกว่าแผน 1 ปีนี้เป็นก้าวแรกของภาพนี้');
    if (s) add('SWOT', 'light', `<h2>${K ? esc(K.swotT) : 'จุดเริ่มต้นของแผน'}</h2><div class="px-swot">${'SWOT'.split('').map(k => { const a = s[k] || [], own = P.swot && P.swot[k] && JSON.stringify(P.swot[k]) !== JSON.stringify(PD.swot[k]), tx = K && !own ? K.swot[k] : a[0] ? psCut(a[0][1], 60) : '–'; return `<div class="q-${k}"><i>${k}</i><div><small>${SWOT_META[k][0]}</small><b>${esc(tx)}</b></div></div>`; }).join('')}</div>`, 'SWOT'.split('').map(k => `${SWOT_META[k][0]}: ${(s[k] || []).slice(0, 3).map(x => x[1]).join(' / ')}`).join('\n'));
    if (L) add('เลือกหมวดก่อน', 'light', `<h2>เลือกหมวดก่อน แล้วจึงเลือกโมเดล</h2><table class="px-pk"><thead><tr><th>ช่องว่างของตน</th><th>หมวด</th><th>โมเดล</th></tr></thead><tbody>${K.pick.map(x => `<tr>${x.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`, MD.pick.map(x => `${x[0]} → ${x[1]}: ${x[2]} จึงใช้ ${x[3]}`).join('\n') + '\n' + MD.pickNote);
    if (L) add('3 โมเดล', 'light', `<h2>3 โมเดล ทำงานต่อกัน</h2><div class="px-flow">${MD.models.map((m, i) => `<div><i>${esc(m.role)}</i><b>${esc(m.name)}</b><span>${esc(m.th)}</span></div>${i < 2 ? `<em>${ic('right')}</em>` : ''}`).join('')}</div>`, MD.models.map(m => `${m.role} – ${m.name} (${m.cat}): ${m.why}`).join('\n'));
    add(`${N} เรื่อง`, 'light', `<h2>${N} เรื่องที่พัฒนา</h2><div class="px-em n${Math.min(N, 5)}">${P.goals.map(g => `<div style="${gvars(g.id)}">${em(g.id)}<b>${esc(g.name)}</b></div>`).join('')}</div>`, P.goals.map((g, i) => `เรื่องที่ ${i + 1} ${g.full || g.name}`).join('\n'));
    P.goals.forEach((g, i) => { const f = psFacts(g); add(g.name, 'split', `<div class="px-side" style="${gvars(g.id)}">${em(g.id)}</div><div class="px-main" style="${gvars(g.id)}"><small>เรื่องที่ ${i + 1}</small><h2>${esc(K && K.head[g.id] || psCut(g.full || g.name, 60))}</h2><div class="px-facts">${f.map(x => `<div><b class="${x.dt ? 'dt' : ''}">${esc(x.v)}</b><span>${x.u ? `<em>${esc(x.u)}</em>` : ''}${esc(x.l)}</span></div>`).join('')}</div></div>`, `เป้าหมาย: ${g.target}${g.min ? `\nขั้นต่ำที่ยอมรับได้: ${g.min}` : ''}`); });
    const ms = P.milestones.slice().sort(byDate), by = []; ms.forEach(m => { const l = by[by.length - 1]; if (l && l.d === m.date) l.a.push(m); else by.push({ d: m.date, a: [m] }); });
    for (let i = 0; i < by.length; i += 8) { const part = by.slice(i, i + 8); add('เส้นทาง', 'light', `<h2>${ms.length} จุดส่งงาน ใน ${monthsSpan(P.start, P.end)} เดือน${by.length > 8 ? ` (${i / 8 + 1}/${Math.ceil(by.length / 8)})` : ''}</h2><ol class="px-line" style="--n:${part.length}">${part.map(x => `<li class="${x.a.every(confirmed) ? 'ok' : ''}"><i>${x.a.every(confirmed) ? ic('check') : ic('star')}</i><b>${thDate(x.d)}</b>${x.a.slice(0, 3).map(m => `<span style="${gvars(m.goal)}">${esc(K && K.ms[m.id] || psCut(m.title, 34))}</span>`).join('')}${x.a.length > 3 ? `<span>และอีก ${x.a.length - 3} งาน</span>` : ''}</li>`).join('')}</ol>`, part.map(x => `${thDate(x.d)}: ${x.a.map(m => m.title).join(' / ')}`).join('\n')); }
    const cnt = P.goals.map(g => [g, P.indicators.filter(i => i.goal === g.id).length]), all = P.indicators.filter(i => !P.goals.some(g => g.id === i.goal)).length;
    add('ตัวชี้วัด', 'split', `<div class="px-side" style="${gvars('ALL')}">${em('ALL')}</div><div class="px-main"><small>วัดผลอย่างไร</small><h2><span class="px-huge">${P.indicators.length}</span> ตัวชี้วัด</h2><ul class="px-cnt">${cnt.map(([g, n]) => `<li style="${gvars(g.id)}"><span>${esc(g.name)}</span><i>${'<u></u>'.repeat(n)}</i><b>${n}</b></li>`).join('')}${all ? `<li style="${gvars('ALL')}"><span>รวมทั้งแผน</span><i>${'<u></u>'.repeat(all)}</i><b>${all}</b></li>` : ''}</ul><p class="px-rule">${ic('check')}นับเฉพาะผลที่มีหลักฐาน</p></div>`, P.indicators.map(x => `${x.name}: ${tgtText(x)}`).join('\n'));
    if (L) {
      add('คณะที่ปรึกษา', 'light', `<h2>6 ที่นั่ง ที่ช่วยให้ไปถึง</h2><div class="px-seat">${MD.seats.map((x, i) => `<div><i>${i + 1}</i><b>${esc(x.en)}</b><span>${esc(x.th)}</span></div>`).join('')}</div>`, MD.seats.map(x => `${x.en}: ${x.who} – ${x.help}`).join('\n'));
      const on = (t, g) => t === 'ทุกเรื่อง' || t.includes(g);
      add('งานบุคคล', 'light', `<h2>เชื่อมกับงานบริหารบุคคล 5 ด้าน</h2><table class="px-mx"><thead><tr><th></th>${P.goals.map(g => `<th>${em(g.id)}<span>${esc(g.name)}</span></th>`).join('')}</tr></thead><tbody>${MD.hr.map((x, i) => `<tr><th>${esc(K.hr[i])}</th>${x[2] === 'รวม' ? `<td class="all" colspan="${P.goals.length}">ไม่ใช่เรื่องที่พัฒนาในแผนนี้</td>` : P.goals.map(g => `<td style="${gvars(g.id)}">${on(x[2], g.id) ? `<i>${ic('check')}<span class="sr">เชื่อมกัน</span></i>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`, MD.hr.map(x => `${x[0]}: ${x[1]}`).join('\n'));
      add('HBR', 'light', `<h2>2 บทความ HBR ที่ใช้จริง</h2><div class="px-hbr">${K.hbr.map(x => `<div><b>${esc(x[0])}</b><p>${esc(x[1])}</p><small>${esc(x[2])}</small></div>`).join('')}</div>`, MD.hbr.map(x => `${x[0]}: ${x[1]} นำมาใช้โดย ${x[2]}`).join('\n'));
    }
    const ov = Math.round(overall() * 100);
    add('ความก้าวหน้า', 'dark', `<h2>วันนี้มาถึงไหนแล้ว</h2><div class="px-now"><div class="px-ring" style="--p:${ov}"><b>${ov}%</b><span>ทั้งแผน</span></div><ul>${P.goals.map(g => { const v = Math.round(goalProgress(g.id) * 100); return `<li>${em(g.id)}<span>${esc(g.name)}</span><i><u style="width:${v}%"></u></i><b>${v}%</b></li>`; }).join('')}</ul></div><p class="px-src">ข้อมูล ณ ${thDate(todayIso())} · นับเฉพาะผลที่มีหลักฐาน</p>`, `ความก้าวหน้ารวม ${ov}%\n${P.goals.map(g => `${g.name} ${Math.round(goalProgress(g.id) * 100)}%`).join(' · ')}`);
    add('สรุป', 'light', `<h2>จำ 3 เรื่องนี้</h2><ol class="px-take">${(K ? K.take : ['พัฒนาจากช่องว่างจริง', 'ทำทีละขั้น และตรวจทุกไตรมาส', 'วัดผลด้วยหลักฐาน']).map(x => `<li><b>${esc(x)}</b></li>`).join('')}</ol>`, 'ย้ำทีละข้อ แล้วเชื่อมไปหน้าถัดไป');
    const ask = ['draft', 'proposed', 'changes'].includes(st) ? ['ขอความเห็นชอบ', 'เพื่อเริ่มแผนพัฒนาตนเองฉบับนี้'] : ['ขอคำแนะนำ 1 ข้อ', 'ที่จะช่วยให้แผนนี้ดีขึ้น'];
    add('ปิดท้าย', 'dark say end', `${wheel}<img class="pc-logo" src="assets/img/logo.webp" alt=""><p class="ps-q">${ask[0]}</p><p class="ps-sub">${ask[1]}</p><small>ขออนุโมทนา · ${esc(name)}</small>`, 'บอกสิ่งที่ขอจากผู้ฟังให้ชัด แล้วเปิดรับคำถาม');
    return out;
  }
  let psEl = null;
  function present() {
    if (psEl) return; const S = slides(), back = document.activeElement, t0 = Date.now(); let i = -1, x0 = null, fs = false, grid = false, notes = false;
    const el = psEl = document.createElement('div'); el.className = 'ps'; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'โหมดนำเสนอ');
    const q = c => el.querySelector(c), html = (x, n) => `<section class="px ${x.t}" ${n == null ? '' : 'aria-hidden="true"'}>${x.h}</section>`;
    /* เวทีขนาดคงที่ แล้วย่อขยายให้พอดีจอ จึงหน้าตาเหมือนกันทุกเครื่อง */
    const fit = () => { const b = q('.ps-s').getBoundingClientRect(), port = b.width < b.height * .9, W = port ? 540 : Math.round(Math.max(1200, Math.min(1560, 720 * b.width / b.height))), H = port ? Math.max(760, Math.min(1100, Math.round(540 * b.height / b.width))) : Math.round(Math.max(720, Math.min(980, W * b.height / b.width))), k = Math.min(b.width / W, b.height / H); el.classList.toggle('port', port); el.style.setProperty('--w', W + 'px'); el.style.setProperty('--h', H + 'px'); el.style.setProperty('--k', k); };
    const go = k => { k = Math.max(0, Math.min(S.length - 1, k)); if (k === i) return; i = k; q('.ps-st').innerHTML = html(S[i]); q('.ps-s').className = 'ps-s ' + S[i].t; q('.ps-c').textContent = `${i + 1} / ${S.length}`; q('.ps-p i').style.width = (i + 1) / S.length * 100 + '%'; q('[data-p="-1"]').disabled = !i; q('[data-p="1"]').disabled = i === S.length - 1; q('.ps-n p').textContent = S[i].n; q('.ps-n').scrollTop = 0; };
    const setGrid = v => { grid = v; const g = q('.ps-g'); g.hidden = !v; q('[data-t=grid]').setAttribute('aria-pressed', v); if (v) { g.innerHTML = S.map((x, n) => `<button type="button" data-go="${n}" class="${n === i ? 'on' : ''}"><span class="ps-th"><span>${html(x, n)}</span></span><b>${n + 1}. ${esc(x.k)}</b></button>`).join(''); const c = g.querySelector('.on'); c.scrollIntoView({ block: 'center' }); c.focus(); } else el.focus(); };
    const setNotes = v => { notes = v; q('.ps-n').hidden = !v; q('[data-t=notes]').setAttribute('aria-pressed', v); fit(); };
    const onFs = () => { if (fs && !document.fullscreenElement) end(); };
    const key = e => { const k = e.key, btn = e.target.tagName === 'BUTTON'; if (k === 'Escape') { if (grid) setGrid(false); else end(); } else if (k === 'g' || k === 'G' || k === 'เ') setGrid(!grid); else if (k === 'n' || k === 'N' || k === 'ื') setNotes(!notes);
      else if (k === 'Tab') { const f = [...el.querySelectorAll('button:not(:disabled)')].filter(b => b.offsetParent), n = f.indexOf(document.activeElement); f[(n + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); e.preventDefault(); } else if (grid) return;
      else if (['ArrowRight', 'PageDown'].includes(k) || k === ' ' && !btn) { go(i + 1); e.preventDefault(); } else if (['ArrowLeft', 'PageUp'].includes(k)) { go(i - 1); e.preventDefault(); } else if (k === 'Home') go(0); else if (k === 'End') go(S.length - 1); };
    const tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); q('.ps-t').textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; }, 1000);
    function end() { if (!psEl) return; psEl = null; clearInterval(tick); document.removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', onFs); window.removeEventListener('hashchange', end); window.removeEventListener('resize', fit); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); el.remove(); document.body.style.overflow = ''; if (back && back.focus) back.focus(); }
    el.innerHTML = `<div class="ps-s"><div class="ps-st" aria-live="polite"></div></div><div class="ps-n" hidden><b>บทพูด</b><p></p></div><div class="ps-g" hidden></div><div class="ps-p"><i></i></div>
      <div class="ps-b"><button type="button" data-p="-1" aria-label="ก่อนหน้า">${ic('right')}</button><span class="ps-c"></span><button type="button" data-p="1" aria-label="ถัดไป">${ic('right')}</button><span class="ps-t" aria-label="เวลาที่ใช้">0:00</span><button type="button" class="ps-tx" data-t="notes" aria-pressed="false">${ic('pen')}<span>บทพูด</span></button><button type="button" class="ps-tx" data-t="grid" aria-pressed="false">${ic('layers')}<span>ทุกหน้า</span></button><button type="button" class="ps-x" aria-label="ปิดโหมดนำเสนอ">${ic('x')}</button></div>`;
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) { if (e.target.closest('.ps-s')) go(i + (e.clientX < innerWidth * .3 ? -1 : 1)); return; } if (b.classList.contains('ps-x')) end(); else if (b.dataset.go) { go(+b.dataset.go); setGrid(false); } else if (b.dataset.t === 'grid') setGrid(!grid); else if (b.dataset.t === 'notes') setNotes(!notes); else go(i + +b.dataset.p); });
    q('.ps-s').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); q('.ps-s').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 60) { e.preventDefault(); go(i + (d < 0 ? 1 : -1)); } });
    document.body.appendChild(el); document.body.style.overflow = 'hidden'; document.addEventListener('keydown', key); document.addEventListener('fullscreenchange', onFs); window.addEventListener('hashchange', end); window.addEventListener('resize', fit); fit(); go(0); el.focus();
    if (el.requestFullscreen) el.requestFullscreen().then(() => { fs = true; fit(); }).catch(() => {});
  }

  /* ---------- มุมผู้บริหาร (ดูความก้าวหน้า + พิจารณาแผน + รับทราบการปรับแผน) ---------- */
  function planSummaryHTML(p) {
    return `<table class="kv stack"><thead><tr><th>เป้าหมาย</th><th>ตัวชี้วัด / ค่าเป้าหมาย</th></tr></thead><tbody>${p.goals.map(g => `<tr><td data-l="เป้าหมาย">${tag(g.id)} <b>${esc(g.name)}</b><div class="meta">ด้าน${esc(domainOf(g.domain).short)} · ${esc(g.target)}</div></td><td data-l="ตัวชี้วัด">${p.indicators.filter(i => i.goal === g.id).map(i => `• ${esc(i.name)} — ${esc(tgtText(i))}`).join('<br>') || '–'}</td></tr>`).join('')}</tbody></table>
      <p class="meta">จุดส่งงานสำคัญ ${p.milestones.length} รายการ · งานรายเดือน ${(p.tasks || []).length} งาน · ระยะเวลา ${monthsSpan(p.start, p.end)} เดือน (${thDate(p.start)} – ${thDate(p.end)})</p>`;
  }
  function vDirector(r) {
    const owner = DEMO || !!tok();
    if (!DEMO && !owner && !(r.q.get('k') || store.get(LS.dirk, ''))) return `<div class="login card">${ic('lock')}<h1 class="h1">ลิงก์ไม่ถูกต้อง</h1><p class="meta">กรุณาเปิดจากลิงก์ที่เจ้าของแผนส่งให้</p></div>`;
    const notes = db.notes.slice().sort(byDate).reverse(), ov = overall(), s = pst(P);
    const pendRev = (P.revisions || []).filter(v => !v.ack);
    if (!owner && window.DIR_CLOSED && !['proposed', 'changes'].includes(s)) return `<div class="login card">${ic('lock')}<h1 class="h1">ลิงก์ติดตามปิดอยู่</h1><p class="meta">เจ้าของแผนจะส่งรายงานความก้าวหน้าให้ท่านเป็นเอกสารตามรอบการรายงาน (${esc(P.title)})</p></div>`;
    const review = s === 'proposed' ? `<section class="card review"><h2 class="h2">${ic('doc')}แผนที่เสนอเพื่อพิจารณา</h2><p><b>${esc(P.title)}</b> ${stBadge(P)}<br><span class="meta">เสนอเมื่อ ${P.proposed_at ? thDate(P.proposed_at) : '–'} · ด้านการพัฒนา: ${P.domains.map(d => esc(domainOf(d).short)).join(', ')}</span></p>${planSummaryHTML(P)}
      <form class="form" data-form="review">${DEMO ? '<p class="warn">โหมดสาธิต: ปุ่มด้านล่างใช้ทดลองหน้าจอเท่านั้น ไม่ใช่การอนุมัติจริง และไม่ขึ้นในเอกสาร</p>' : '<p class="meta">การกดอนุมัติเป็นการแจ้งผลเบื้องต้น หลักฐานหลักคือบันทึกข้อความที่ท่านลงนาม</p>'}<label for="rv">ข้อเสนอแนะ <span class="hint">(จำเป็นเมื่อขอให้ปรับปรุง)</span></label><textarea id="rv" name="comment" maxlength="1000"></textarea>
      <div class="btns"><button class="btn" name="decision" value="approve">${ic('check')} อนุมัติแผน${DEMO ? ' (จำลอง)' : ''}</button><button class="btn danger" name="decision" value="changes">ขอให้ปรับปรุง</button><a class="btn sec" href="#/memo/${P.id}">${ic('print')} บันทึกข้อความ</a></div></form></section>` : '';
    const revs = pendRev.length ? `<section class="card review"><h2 class="h2">${ic('pen')}การปรับแผนที่รอรับทราบ</h2>${pendRev.map(v => `<div class="list-item"><div style="flex:1"><b>ฉบับ ${esc(v.ver)}</b> · ${thDate(v.date)}<div class="meta">เหตุผล: ${esc(v.reason)}</div><ul class="chg">${v.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div><button class="btn sec" data-act="ackrev" data-ver="${esc(v.ver)}">รับทราบ</button></div>`).join('')}</section>` : '';
    const goalCell = g => P.legacy && g.id === 'G3' ? `${Math.round(goalProgress('G3') * 100)}% · ${isDD() ? `เรียน ${duoStat().days} วัน ${fmt(duoStat().les, 0)} ด่าน` : `ฝึก ${fmt(engHours())} ชม.`}` : P.legacy && g.id === 'G4' ? `${Math.round(goalProgress('G4') * 100)}% · นำประชุม ${db.meetings.length} ครั้ง` : Math.round(goalProgress(g.id) * 100) + '%';
    return `<div class="banner">${ic('eye')}<span>มุมมองผู้บริหาร · ไม่ต้องเข้าสู่ระบบ</span>${owner ? '<a href="#/home" style="margin-left:auto">← กลับแอป</a>' : ''}</div>
      ${review}${revs}
      <section class="card profile-card" style="margin-bottom:14px"><img class="ph" src="assets/img/profile-full.jpg" alt="ภาพเจ้าของแผน" style="width:96px;height:120px">
        <div style="flex:1;min-width:200px"><h1 class="h1">ความก้าวหน้าแผนพัฒนาตนเอง</h1><div><b>${esc(P.profile.name)}</b> ${stBadge(P)}</div><div class="meta">${esc(P.title)} · ${esc(P.profile.position)} · ${esc(P.profile.school)}</div><div class="meta">ข้อมูล ณ ${thDate(todayIso(), true)} · สัปดาห์ที่ ${Math.max(0, Math.min(TOTAL_WEEKS, weekNo(today())))}/${TOTAL_WEEKS} · ฉบับ ${esc(P.version || '1.0')}</div></div>
        <div class="ring" style="--p:${Math.round(ov * 100)};background:conic-gradient(var(--saffron-b) calc(var(--p)*1%),#E9E2D4 0)"><span style="background:var(--primary);color:#fff">${Math.round(ov * 100)}%<small>ทั้งแผน</small></span></div></section>
      <div class="cols c3"><div class="grid">
        ${growthBlock()}<section class="card"><h2 class="h2">สรุป ${P.goals.length} เป้าหมาย</h2><table class="kv stack"><thead><tr><th>เป้าหมาย</th><th>ความคืบหน้า</th><th>สถานะ</th></tr></thead><tbody>${P.goals.map(g => `<tr><td data-l="เป้าหมาย">${tag(g.id)} ${esc(g.name)}</td><td data-l="ความคืบหน้า" class="n">${goalCell(g)}</td><td data-l="สถานะ">${chip(goalStatus(g.id))}</td></tr>`).join('')}</tbody></table></section>
        <section class="card"><h2 class="h2">${ic('star')}จุดส่งงานสำคัญ</h2><table class="kv stack"><thead><tr><th>กำหนด</th><th>งาน</th><th>สถานะ</th></tr></thead><tbody>${P.milestones.slice().sort(byDate).map(m => `<tr><td data-l="กำหนด" class="n">${thDate(m.date)}</td><td data-l="งาน">${tag(m.goal)} ${esc(m.title)}</td><td data-l="สถานะ">${confirmed(m) ? '<span class="chip st-done">✓ สำเร็จ</span>' : isDone(m.id) ? '<span class="chip st-watch">ทำแล้ว รอหลักฐาน</span>' : parse(m.date) < today() ? '<span class="chip st-late">เลยกำหนด</span>' : '<span class="chip st-none">รอดำเนินการ</span>'}</td></tr>`).join('')}</tbody></table></section>
        <section class="card"><h2 class="h2">ตัวชี้วัด ${P.indicators.length} ตัว</h2>${indTable(P.indicators, false)}</section>
        ${isDD() ? `<section class="card"><h2 class="h2">การเรียนภาษาอังกฤษรายวัน <span class="r">มีภาพ ${duoStat().days} วัน</span></h2>${duoCal()}${duoEv().size ? `<div class="gal sm" style="margin-top:14px">${db.evidence.filter(isDay).sort(byDate).reverse().slice(0, 6).map(e => evCard(e, false)).join('')}</div>` : ''}</section>` : ''}
        <section class="card"><h2 class="h2">หลักฐานล่าสุด</h2>${db.evidence.some(e => !isDay(e)) ? `<div class="gal">${db.evidence.filter(e => !isDay(e)).sort(byDate).reverse().slice(0, 8).map(e => evCard(e, false)).join('')}</div>` : '<p class="meta">ยังไม่มีหลักฐาน</p>'}</section>
      </div><div class="grid" style="align-content:start">
        <section class="card form"><h2 class="h2">${ic('msg')}ความเห็นของผู้บริหาร</h2><form data-form="dirnote">
          <label for="dn" class="sr">ความเห็น</label><textarea id="dn" name="text" maxlength="2000" placeholder="พิมพ์ความเห็นหรือข้อเสนอแนะ"></textarea>
          <div class="btns"><button type="button" class="btn" data-act="ack">${ic('check')} รับทราบ</button><button class="btn sec">ส่งความเห็น</button></div></form></section>
        <section class="card"><h2 class="h2">ประวัติความเห็น</h2>${notes.length ? notes.map(n => noteCard(n, false)).join('') : '<p class="meta">ยังไม่มีความเห็น</p>'}</section>
        <a class="btn sec full" href="#/report">${ic('print')} พิมพ์รายงานความก้าวหน้า (A4)</a>
        ${['closed', 'archived'].includes(s) ? `<a class="btn sec full" href="#/endreport/${P.id}">${ic('print')} รายงานผลสิ้นแผน</a>` : ''}
      </div></div>`;
  }

  /* ---------- แบบสะท้อนการนำ ---------- */
  function vPeer(r) {
    const q = quarterOf(monthIdx(today())), key = 'viriya-peer-' + curId + '-q' + q;
    if (store.get(key, false)) return `<div class="login card"><img src="assets/img/school.png" alt="ตราโรงเรียน" style="height:90px"><h1 class="h1">อนุโมทนาขอบคุณ</h1><p>ได้รับแบบสะท้อนไตรมาสที่ ${q} ของท่านแล้ว</p><p class="meta">คำตอบไม่ระบุชื่อ และจะนำไปพัฒนาการนำของหัวหน้ากลุ่มวิชา</p></div>`;
    let n = 0;
    return `<div class="banner saf">${ic('users')}<span>แบบสะท้อนการนำ ไตรมาสที่ ${q} · ไม่ต้องระบุชื่อ</span></div>
      <section class="card" style="display:flex;gap:14px;align-items:center;margin-bottom:14px"><img src="assets/img/school.png" alt="ตราโรงเรียน" style="height:64px"><div><h1 class="h1">ช่วยสะท้อนการนำของหัวหน้ากลุ่มวิชา</h1><div class="meta">${esc(P.profile.name)} · 12 ข้อ ใช้เวลาประมาณ 3 นาที · 1 = น้อยที่สุด, 5 = มากที่สุด</div></div></section>
      <form class="card form" data-form="peer" data-q="${q}">${LP.reflection.map(g => `<h2 class="h2" style="margin-top:12px">${esc(g.group)}</h2>${g.items.map(it => { n++; return `<fieldset class="rate-row" style="border:0;margin:0;padding:10px 0"><legend style="margin-bottom:6px">${esc(it)}</legend>${radios('i' + n)}</fieldset>`; }).join('')}`).join('')}
        <label for="sg">ข้อเสนอแนะ 1 ข้อที่อยากให้หัวหน้ากลุ่มวิชาปรับ</label><textarea id="sg" name="suggestion" maxlength="1000"></textarea>
        <div class="btns"><button class="btn saf full">ส่งแบบสะท้อน</button></div></form>`;
  }

  /* ---------- ลิงก์สำหรับผู้อื่น ---------- */
  const baseUrl = () => location.href.split('#')[0];
  function directorLink(p) {
    if (DEMO) return baseUrl() + '#/director?p=' + p.id;
    if (p.dkey) return baseUrl() + '#/director?k=' + p.dkey;
    const keys = store.get(LS.keys, {});
    return p.id === LEGACY_ID && keys.k ? baseUrl() + '#/director?k=' + keys.k : '';
  }
  function peerLink(p) {
    if (DEMO) return baseUrl() + '#/peer?p=' + p.id;
    const keys = store.get(LS.keys, {});
    return keys.q ? baseUrl() + '#/peer?q=' + keys.q + '&p=' + p.id : '';
  }
  const linkRow = (label, url, tip) => `<div class="list-item"><div style="flex:1;min-width:0"><b>${label}</b><div class="meta" style="word-break:break-all">${url ? esc(url) : 'ซิงก์ข้อมูลก่อนเพื่อรับลิงก์'}</div><div class="meta">${tip}</div></div>${url ? `<button class="icon-btn" data-act="copy" data-url="${esc(url)}" title="คัดลอกลิงก์">${ic('link')}</button>` : ''}</div>`;

  /* ---------- โปรไฟล์และตั้งค่า ---------- */
  /* ---------- เข้าสู่ระบบ ---------- */
  function vLogin() {
    return `<div class="login card"><img class="face" src="assets/img/profile.jpg" alt=""><h1 class="h1">วิริยะ ID Plan</h1><p class="meta">${esc(P.profile.name)}</p>
      <form class="form" data-form="login"><label for="pin">PIN 6 หลัก</label><input id="pin" class="pin" name="pin" type="password" inputmode="numeric" pattern="\\d{6}" maxlength="6" autocomplete="current-password" required>
      <div class="btns"><button class="btn full">${ic('lock')} เข้าสู่ระบบ</button></div></form>
      <p class="meta" style="margin-top:14px">ผู้บริหารและครูไม่ต้องเข้าสู่ระบบ ใช้ลิงก์ที่ได้รับ</p></div>`;
  }

  /* ---------- รายงานความก้าวหน้า A4 ---------- */
  /* เลขไทยเฉพาะข้อความ ไม่แตะแท็ก แอตทริบิวต์ และรหัสที่ติดตัวอักษรอังกฤษ เช่น G1 A2 */
  const thaiNum = h => String(h).replace(/<[^>]*>|&#?\w+;|[A-Za-z]+\d+|\d/g, m => m.length === 1 ? '๐๑๒๓๔๕๖๗๘๙'[m] : m);
  /* โครงบันทึกข้อความ: ส่วนหัว 4 รายการเส้นประ → คำขึ้นต้น → เหตุ / ความประสงค์ / สรุป → ลงชื่อเริ่มกึ่งกลางหน้า */
  function memoShell(p, o) {
    const nm = String(p.profile.name || '').split(' (')[0];
    return `<div class="memo-h"><img src="assets/img/garuda.png" alt="ตราครุฑ" width="53" height="57"><h1 class="memo-t">บันทึกข้อความ</h1></div>
      <table class="mt"><tr><td class="k">ส่วนราชการ</td><td class="v" colspan="3">${esc(p.profile.school)}</td></tr></table>
      <table class="mt mt2"><tr><td class="k">ที่</td><td class="v v1">&nbsp;</td><td class="k">วันที่</td><td class="v">${o.date ? thFull(o.date) : '&nbsp;'}</td></tr></table>
      <table class="mt"><tr><td class="k">เรื่อง</td><td class="v" colspan="3">${o.subject}</td></tr></table>
      <p class="ml to">เรียน&nbsp; ผู้อำนวยการ${esc(p.profile.school)}</p>
      ${o.body}
      <div class="sig1"><br><br><br>(${esc(nm)})<br>${esc(posText(p))}</div>`;
  }
  const posText = p => String(p.profile.position || '').replace(/\s*•\s*/g, ' ');
  const sigOwner = (p, role) => `<div>ลงชื่อ ..........................................<br>(${esc(p.profile.name)})<br>${role}<br>วันที่ ........ / ........ / ........</div>`;
  const sigDirector = p => `<div style="text-align:left">ความเห็นของผู้อำนวยการ<span class="dots"></span><span class="dots"></span><span class="dots"></span>
        <div style="text-align:center;margin-top:10pt">ลงชื่อ ..........................................<br>(..........................................)<br>ผู้อำนวยการ${esc(p.profile.school)}<br>วันที่ ........ / ........ / ........</div></div>`;
  function reportHTML() {
    const t = todayIso(), ov = overall(), w = Math.max(0, Math.min(TOTAL_WEEKS, weekNo(today())));
    const met = P.indicators.filter(i => isMet(i)).length, notes = db.notes.slice().sort(byDate);
    const msDoneN = P.milestones.filter(confirmed).length; let hn = 3;
    return thaiNum(`<section class="paper memo">${memoShell(P, { date: t, subject: `รายงานความก้าวหน้าแผนพัฒนาตนเองรายบุคคล (ID Plan) ${esc(P.title.replace(/^ID Plan\s*/, ''))}`, body: `
      <p>ตามที่ข้าพเจ้า ${esc(P.profile.name)} ตำแหน่ง ${esc(posText(P))} ได้จัดทำแผนพัฒนาตนเองรายบุคคล (ID Plan) ระหว่างวันที่ ${thFull(P.start)} ถึงวันที่ ${thFull(P.end)} นั้น</p>
      <p>บัดนี้ การดำเนินงานถึงสัปดาห์ที่ ${w} จาก ${TOTAL_WEEKS} สัปดาห์ มีความก้าวหน้ารวมร้อยละ ${Math.round(ov * 100)} และตัวชี้วัดถึงค่าเป้าหมายแล้ว ${met} ตัว จาก ${P.indicators.length} ตัว ข้าพเจ้าจึงขอรายงานความก้าวหน้า รายละเอียดตามเอกสารที่แนบมาพร้อมนี้</p>
      <p>จึงเรียนมาเพื่อโปรดทราบ</p>` })}
    </section><section class="paper">
      <div class="head"><img src="assets/img/school.png" alt="ตราโรงเรียนพระปริยัติธรรมวัดธรรมมงคล"></div>
      <h1>รายงานความก้าวหน้าแผนพัฒนาตนเองรายบุคคล (ID Plan)<br>${esc(P.title.replace(/^ID Plan\s*/, ''))}</h1>
      <p class="c" style="text-indent:0;text-align:center">ข้อมูล ณ วันที่ ${thFull(t)} · ฉบับ ${esc(P.version || '1.0')}</p>
      <table><tr><td rowspan="6" style="width:3.2cm;text-align:center;vertical-align:middle"><img class="ph" src="assets/img/profile-full.jpg" alt=""></td><td style="width:4cm">ชื่อ – ฉายา – นามสกุล</td><td>${esc(P.profile.name)}</td></tr>
        <tr><td>ตำแหน่ง</td><td>${esc(posText(P))}</td></tr><tr><td>สถานศึกษา</td><td>${esc(P.profile.school)}</td></tr>
        <tr><td>สังกัด</td><td>${esc(P.profile.affiliation)}</td></tr><tr><td>การศึกษา</td><td>${esc(P.profile.study)}</td></tr>
        <tr><td>ระยะเวลาแผน</td><td>${thFull(P.start)} – ${thFull(P.end)}</td></tr></table>
      <h2>1. สรุปภาพรวม</h2>
      <p>ณ วันที่รายงาน ข้าพเจ้าดำเนินการตามแผนถึงสัปดาห์ที่ ${w} จาก ${TOTAL_WEEKS} สัปดาห์ ความคืบหน้ารวมร้อยละ ${Math.round(ov * 100)} โดยนับเฉพาะผลงานที่มีหลักฐานยืนยัน สถานะโดยรวม “${goalStatus('ALL')[1].replace(/^[^ ]+ /, '')}” ทำจุดส่งงานสำคัญสำเร็จ ${msDoneN} จาก ${P.milestones.length} รายการ และตัวชี้วัดถึงค่าเป้าหมายแล้ว ${met} จาก ${P.indicators.length} ตัว${M('english') ? isDD() ? ` เรียนภาษาอังกฤษช่วงเย็นและมีภาพหน้าจอยืนยัน ${duoStat().days} วัน รวม ${fmt(duoStat().les, 0)} ด่าน` : ` ฝึกภาษาสะสม ${fmt(engHours())} ชั่วโมง` : ''}${M('meetings') ? ` นำประชุม ${db.meetings.length} ครั้ง` : ''} และมีหลักฐานประกอบ ${db.evidence.length} รายการ</p>
      <table><tr><th style="width:9%">ที่</th><th>เป้าหมาย</th><th style="width:22%">ความคืบหน้า</th><th style="width:20%">สถานะ</th></tr>
        ${P.goals.map((g, i) => `<tr><td class="c">${i + 1}</td><td>${esc(g.full || g.name)}</td><td class="c">${Math.round(goalProgress(g.id) * 100)}%</td><td class="c">${goalStatus(g.id)[1].replace(/^[^ ]+ /, '')}</td></tr>`).join('')}</table>
    </section><section class="paper cmpct">
      <h2>2. ผลตามตัวชี้วัด</h2>
      <table><tr><th style="width:7%">ที่</th><th>ตัวชี้วัด</th><th style="width:30%">ค่าเป้าหมาย</th><th style="width:20%">ผล ณ ปัจจุบัน</th><th style="width:10%">ถึงเป้า</th></tr>
        ${P.indicators.map((ind, i) => { const v = indicator(ind), mt = isMet(ind); return `<tr><td class="c">${i + 1}</td><td>${ind.goal === 'ALL' ? '' : esc(ind.goal) + ' '}${esc(ind.name)}</td><td>${esc(tgtText(ind))}</td><td>${esc(v.cur)}</td><td class="c">${mt ? '✓' : v.pct >= 1 ? 'รอหลักฐาน' : ''}</td></tr>`; }).join('')}</table>
      <h2>3. จุดส่งงานสำคัญ</h2>
      <table><tr><th style="width:22%">กำหนด</th><th>งาน</th><th style="width:20%">ผล</th></tr>${P.milestones.slice().sort(byDate).map(m => `<tr><td>${thDate(m.date)}</td><td>${esc(m.title)}</td><td class="c">${confirmed(m) ? 'สำเร็จ' : isDone(m.id) ? 'ทำแล้ว รอหลักฐาน' : parse(m.date) < today() ? 'เลยกำหนด' : 'รอดำเนินการ'}</td></tr>`).join('')}</table>
      ${cmpDoc(() => ++hn + '. ')}
      <h2>${++hn}. ความเห็นของผู้บริหารที่ผ่านมา</h2>
      ${notes.length ? `<table>${notes.map(n => `<tr><td style="width:22%">${thDate(n.date)}</td><td>${n.kind === 'ack' ? 'รับทราบ' : ''} ${esc(n.text)}${n.reply ? '<br>การดำเนินการ: ' + esc(n.reply) : ''}</td></tr>`).join('')}</table>` : '<p>– ยังไม่มี –</p>'}
      <div class="sig">${sigOwner(P, 'ผู้รายงาน')}${sigDirector(P)}</div>
    </section>`);
  }
  const printBar = (title, sub, extra) => `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><div style="flex:1;min-width:220px"><h1 class="h1">${title}</h1><p class="meta" style="margin:0">${sub}</p></div>${extra || ''}<button class="btn saf" data-act="print">${ic('print')} พิมพ์ / บันทึก PDF</button></div>`;
  function vReport() { return docView('รายงานความก้าวหน้า', `${planName(P)} · A4 ตามแบบหนังสือราชการ · มีช่องลงนามผู้อำนวยการ`, docKey('report'), reportHTML()); }

  /* ---------- แบบที่ 1 บันทึกข้อความขออนุมัติแผน ---------- */
  function memoHTML(p) {
    const prev = p.from && p.from.mode === 'clone' ? planById(p.from.id) : null, la = approvedInfo(p);
    const d = p.proposed_at || (pst(p) === 'draft' ? '' : p.updated && p.updated.slice(0, 10));
    const list = p.goals.map((g, i) => { const m = p.milestones.filter(x => x.goal === g.id).sort(byDate).pop(); return `<p class="it">${i + 1}. ${esc(g.full || g.name)}${m ? ` ภายในวันที่ ${thFull(m.date)}` : ''}</p>`; }).join('');
    return thaiNum(`<section class="paper memo">${memoShell(p, { date: d, subject: `ขออนุมัติแผนพัฒนาตนเองรายบุคคล (ID Plan) ${esc(p.title.replace(/^ID Plan\s*/, ''))}`, body: `
      <p>ด้วยข้าพเจ้า ${esc(p.profile.name)} ตำแหน่ง ${esc(posText(p))} ได้จัดทำแผนพัฒนาตนเองรายบุคคล (ID Plan) ระหว่างวันที่ ${thFull(p.start)} ถึงวันที่ ${thFull(p.end)}${prev && prev.closure ? ` ต่อเนื่องจาก${esc(prev.title)} ซึ่งมีตัวชี้วัดผ่านเกณฑ์ร้อยละ ${prev.closure.pct}` : ''} เพื่อพัฒนาสมรรถนะในการปฏิบัติหน้าที่ อันจะเกิดประโยชน์ต่อผู้เรียนและสถานศึกษา</p>
      <p>ในการนี้ ข้าพเจ้าขออนุมัติดำเนินการตามแผนดังกล่าว รายละเอียดตามเอกสารที่แนบมาพร้อมนี้ โดยมีเป้าหมายการพัฒนา ${p.goals.length} เรื่อง ดังนี้</p>${list}
      <p>ทั้งนี้ กำหนดเกณฑ์ความสำเร็จของแผนไว้ที่ตัวชี้วัดผ่านเกณฑ์ไม่น้อยกว่าร้อยละ ${p.successPct || 80} โดยทุกเรื่องต้องถึงขั้นต่ำที่ยอมรับได้ และจะรายงานความก้าวหน้าให้ทราบเป็นระยะ</p>
      <p>จึงเรียนมาเพื่อโปรดพิจารณาอนุมัติ</p>` })}
      <div class="dirbox"><b>ความเห็นของผู้อำนวยการ</b><br>☐ อนุมัติ &nbsp;&nbsp;&nbsp; ☐ ให้ปรับปรุงในประเด็น ....................................................................
        <div class="sig1"><br>(..........................................)<br>ผู้อำนวยการโรงเรียน<br>วันที่ ........ / ........ / ........${la ? `<br><small>${la.signed ? `(อนุมัติตามบันทึกที่ลงนามแล้ว เมื่อ ${thFull(la.date)})` : `(แจ้งผลผ่านลิงก์เมื่อ ${thFull(la.date)} รอบันทึกที่ลงนาม)`}</small>` : ''}</div></div>
    </section>`);
  }
  function vMemo(r) {
    const p = planById(r.arg) || P;
    const sg = signedOf(p), s = pst(p), own = DEMO || !!tok();
    const bar = !own || !['proposed', 'approved', 'active'].includes(s) ? '' : sg ? `<div class="sg3 ok">${ic('check')}<div><b>อนุมัติแล้วโดย ${esc(sg.name)}</b><span class="meta">${thFull(sg.date)}${sg.no ? ` · เลขที่ ${esc(sg.no)}` : ''} · แนบบันทึกที่ลงนามแล้ว</span></div><button class="btn sec sm" data-act="evview" data-id="${esc(sg.ev)}">ดูหลักฐาน</button></div>`
      : `<div class="sg3">${ic('doc')}<div><b>ผอ. ลงนามแล้วหรือยัง?</b><span class="meta">หลักฐานการอนุมัติคือบันทึกข้อความที่ลงนามจริง ถ่ายภาพหรือสแกนแล้วแนบที่นี่${simApproved(p) ? ' · สถานะอนุมัติตอนนี้เป็นการจำลองในโหมดสาธิต' : ''}</span></div><button class="btn saf sm" data-act="signadd" data-id="${p.id}">${ic('up')}แนบบันทึกที่ลงนาม</button></div>`;
    return bar + docView('บันทึกข้อความขออนุมัติแผน', `${esc(p.title)} · แบบบันทึกข้อความราชการ · เว้นเลขที่หนังสือไว้ให้งานสารบรรณ`, docKey('memo', p.id), memoHTML(p), `<a class="btn sec" href="#/plans">← จัดการแผน</a>`);
  }

  function signSheet(p) {
    openSheet('แนบบันทึกที่ลงนาม', `<form class="form" data-form="signed" data-id="${p.id}"><p class="meta" style="margin-top:0">${esc(p.title)}</p>
      <label for="sn">ชื่อผู้อำนวยการที่ลงนาม</label><input id="sn" name="name" maxlength="100" required>
      <div class="row2"><div><label for="sd">วันที่ลงนาม</label><input id="sd" type="date" name="date" value="${todayIso()}" required></div><div><label for="so">เลขที่หนังสือ <span class="hint">ถ้ามี</span></label><input id="so" name="no" maxlength="40"></div></div>
      ${fileIn('sf', 'ภาพถ่ายหรือ PDF ของบันทึกที่ลงนาม', true)}
      <p class="meta">${DEMO ? 'โหมดสาธิตเก็บเฉพาะภาพย่อในเครื่อง ถ้าเป็น PDF จะเก็บเพียงชื่อรายการ ควรเก็บต้นฉบับไว้ด้วย' : 'ไฟล์นี้เก็บในโฟลเดอร์ส่วนตัวของท่าน ไม่แชร์ลิงก์'}</p>
      <div class="btns"><button class="btn saf full">${ic('check')}บันทึกการอนุมัติ</button></div></form>`);
  }

  /* ---------- แบบที่ 2 รายงานผลเมื่อสิ้นสุดแผน ---------- */
  function closeResults(p) {
    return withPlan(p.id, () => {
      const res = P.indicators.map(ind => { const v = indicator(ind), auto = evalInd(ind), c = p.closure && p.closure.results && p.closure.results[ind.id]; return { ind, cur: c ? c.cur : v.cur, res: c ? c.res : auto, note: c ? c.note : '' }; });
      const pass = res.filter(x => x.res !== 'not').length, met = res.filter(x => x.res === 'met').length, total = res.length;
      return { res, pass, met, total, pct: total ? Math.round(pass / total * 100) : 0, miss: p.closure ? p.closure.miss || [] : minMiss(i => evalInd(i)), ev: db.evidence.length, msDone: P.milestones.filter(confirmed).length, ms: P.milestones.length };
    });
  }
  function endHTML(p) {
    const r = closeResults(p), c = p.closure || {}, la = approvedInfo(p), ok = p.closure ? !!p.closure.success : r.pct >= (p.successPct || 80) && !r.miss.length;
    return thaiNum(`<section class="paper memo">${memoShell(p, { date: p.closure ? p.closure.date : '', subject: `รายงานผลการพัฒนาตนเองเมื่อสิ้นสุดแผน (ID Plan) ${esc(p.title.replace(/^ID Plan\s*/, ''))}`, body: `
      <p>ตามที่ข้าพเจ้า ${esc(p.profile.name)} ตำแหน่ง ${esc(posText(p))} ได้${la ? 'รับอนุมัติให้' : ''}ดำเนินการตามแผนพัฒนาตนเองรายบุคคล (ID Plan) ระหว่างวันที่ ${thFull(p.start)} ถึงวันที่ ${thFull(p.end)} นั้น</p>
      <p>${p.closure ? 'บัดนี้ การดำเนินงานตามแผนสิ้นสุดแล้ว' : '(ร่าง) ผลการดำเนินงาน ณ ปัจจุบัน'} ตัวชี้วัดผ่านเกณฑ์ ${r.pass} ตัว จาก ${r.total} ตัว คิดเป็นร้อยละ ${r.pct} ข้าพเจ้าจึงขอรายงานผลการพัฒนาตนเอง รายละเอียดตามเอกสารที่แนบมาพร้อมนี้</p>
      <p>จึงเรียนมาเพื่อโปรดทราบ</p>` })}
    </section><section class="paper">${p.closure ? '' : '<p class="draftmark">ร่าง — ยังไม่ปิดแผน ผลเป็นค่า ณ วันนี้</p>'}
      <h1>รายงานผลการพัฒนาตนเองเมื่อสิ้นสุดแผน<br>แผนพัฒนาตนเองรายบุคคล (ID Plan) ${esc(p.title.replace(/^ID Plan\s*/, ''))}</h1>
      <p class="c" style="text-indent:0;text-align:center">ระยะเวลา ${thFull(p.start)} – ${thFull(p.end)} · ฉบับที่ใช้ประเมิน ${esc(p.version || '1.0')}</p>
      <h2>ตอนที่ 1 ข้อมูลผู้รายงาน</h2>
      <p>${esc(p.profile.name)} ${esc(posText(p))} ${esc(p.profile.school)}${la ? ` • ผู้อำนวยการอนุมัติแผนเมื่อ ${thFull(la.date)}${la.signed ? ' ตามบันทึกข้อความที่ลงนามแล้ว' : ' (แจ้งผลผ่านลิงก์ รอบันทึกที่ลงนาม)'}` : ''}</p>
      <h2>ตอนที่ 2 ผลตามตัวชี้วัด</h2>
      <table><tr><th style="width:6%">ที่</th><th>ตัวชี้วัด</th><th style="width:20%">ค่าเป้าหมาย</th><th style="width:12%">ขั้นต่ำ</th><th style="width:17%">ผลที่ได้</th><th style="width:15%">ผลการประเมิน</th></tr>
        ${r.res.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${esc(x.ind.name)}${x.note ? `<br><small>${esc(x.note)}</small>` : ''}</td><td>${esc(tgtText(x.ind))}</td><td>${esc(minText(x.ind))}</td><td>${esc(x.cur)}</td><td class="c">${LIB.results[x.res][0]}</td></tr>`).join('')}</table>
      <p><b>สรุป</b> ตัวชี้วัดผ่านเกณฑ์ ${r.pass} จาก ${r.total} ตัว (บรรลุ ${r.met} ตัว บรรลุขั้นต่ำ ${r.pass - r.met} ตัว) คิดเป็นร้อยละ ${r.pct} เทียบเกณฑ์ร้อยละ ${p.successPct || 80} ${r.miss.length ? `เรื่องที่ยังไม่ถึงขั้นต่ำ ได้แก่ ${esc(r.miss.join(', '))} ` : p.closure && !p.closure.miss ? '' : 'และทุกเรื่องถึงขั้นต่ำที่ยอมรับได้ '}จึง<b>${ok ? 'บรรลุ' : 'ยังไม่บรรลุ'}เป้าหมายของแผน</b> ทำจุดส่งงานสำคัญสำเร็จ ${r.msDone} จาก ${r.ms} รายการ และมีหลักฐานประกอบ ${r.ev} รายการ</p>
      ${p.id === curId ? cmpDoc(() => '') : withPlan(p.id, () => cmpDoc(() => ''))}
      <h2>ตอนที่ 3 การปรับแผนระหว่างปี</h2>
      ${(p.revisions || []).length ? `<table><tr><th style="width:12%">ฉบับ</th><th style="width:18%">วันที่</th><th>รายการที่ปรับ</th><th style="width:28%">เหตุผล</th></tr>${p.revisions.map(v => `<tr><td class="c">${esc(v.ver)}</td><td>${thDate(v.date)}${v.ack ? '<br><small>ผอ. รับทราบ ' + thDate(v.ack) + '</small>' : ''}</td><td>${v.changes.map(esc).join('<br>')}</td><td>${esc(v.reason)}</td></tr>`).join('')}</table>` : '<p>– ไม่มีการปรับแผน –</p>'}
      <h2>ตอนที่ 4 การสะท้อนตนเอง</h2>
      ${LIB.reflectQ.map((q, i) => `<p style="text-indent:0"><b>${i + 1}) ${q}</b> ${esc((c.reflect || {})['q' + (i + 1)] || '.................................................................')}</p>`).join('')}
      <h2>ตอนที่ 5 ทิศทางการพัฒนาในแผนถัดไป</h2>
      <p>${esc(c.next || '.................................................................')}</p>
      <div class="sig">${sigOwner(p, 'ผู้รายงาน')}${sigDirector(p)}</div>
    </section>`);
  }
  function vEndReport(r) {
    const p = planById(r.arg) || P;
    return docView('รายงานผลการพัฒนาตนเองเมื่อสิ้นสุดแผน', `${esc(p.title)} · แบบที่ 2`, docKey('end', p.id), endHTML(p), `<button class="btn sec" data-act="exportplan" data-id="${p.id}">${ic('download')} สำรองแผนนี้</button>`);
  }

  /* ---------- จัดการแผน ---------- */
  /* ---------- จัดการแผน (รุ่น 3.1): การ์ดแผนกระชับ ปุ่มหลัก 2–3 ปุ่ม ที่เหลืออยู่ในเมนู “เพิ่มเติม” ---------- */
  const nwYear = s => esc(s).replace(/(\d{4}\s*[–-]\s*\d{2,4})/g, '<span class="nw">$1</span>');
  /* ขั้นของแผน: ร่าง → เสนอ → อนุมัติ → ดำเนินการ → ปิด */
  function planSteps(s) {
    const at = { draft: 0, changes: 1, proposed: 1, approved: 2, active: 3, closed: 5, archived: 5 }[s];
    return `<ol class="ps9" aria-label="ขั้นของแผน">${['ร่าง', 'เสนอ ผอ.', 'อนุมัติ', 'ดำเนินการ', 'ปิดแผน'].map((x, i) => `<li class="${i < at ? 'ok' : i === at ? 'on' : ''}" ${i === at ? 'aria-current="step"' : ''}><i>${i < at ? '✓' : i + 1}</i>${x}</li>`).join('')}</ol>`;
  }
  /* เส้นเวลาทุกปีการศึกษาในภาพเดียว */
  function planTimeline(ps) {
    const ys = acYears(), a = parse(acRange(ys[0])[0]), b = addDays(acRange(ys[ys.length - 1])[1], 1), W = parse(b) - a, x = d => Math.max(0, Math.min(100, (parse(d) - a) / W * 100)), now = x(todayIso());
    return `<div class="tl9" style="--n:${ys.length}"><div class="tl9-y">${ys.map(y => { const p = planOfYear(y); return `<div class="${y === acYear(todayIso()) ? 'cur' : ''}"><a href="book.html?y=${y}" target="_blank" rel="noopener" aria-label="เปิดเล่ม ${y}">${coverImg(y)}</a><div><b>ปีการศึกษา ${y}</b><small>${p ? planName(p) : 'ยังไม่มีแผน'}</small></div></div>`; }).join('')}</div>
      <div class="tl9-t">${ps.map(p => { const l = x(p.start), w = x(addDays(p.end, 1)) - l; return `<div class="tl9-row"><a class="tl9-b s-${pst(p)}" href="#pc-${esc(p.id)}" data-act="pjump" data-id="${esc(p.id)}" style="left:${l}%;width:${Math.max(4, w)}%"><b>${planName(p)}</b><span>${(LIB.status[pst(p)] || LIB.status.draft)[0]}</span></a></div>`; }).join('')}${now > 0 && now < 100 ? `<i class="tl9-now" style="left:${now}%"><em>วันนี้</em></i>` : ''}</div></div>`;
  }
  document.addEventListener('click', e => { const j = e.target.closest && e.target.closest('[data-act="pjump"]'); if (!j) return; e.preventDefault(); const c = document.getElementById('pc-' + j.dataset.id); if (c) { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); c.focus({ preventScroll: true }); } });
  function planCard(p) {
    const s = pst(p), id = p.id, tr = !['draft', 'template'].includes(s), isCur = id === curId && tr;
    const ov = tr ? withPlan(id, overall) : 0, lc = lastChange(p), pc = Math.round(ov * 100);
    const b = (act, label, cls, icn, extra) => `<button class="btn ${cls || 'sec'} sm" data-act="${act}" data-id="${id}" ${extra || ''}>${icn ? ic(icn) : ''}${label}</button>`;
    const a = (href, label, cls, icn) => `<a class="btn ${cls || 'sec'} sm" href="${href}">${icn ? ic(icn) : ''}${label}</a>`;
    const mi = (act, label, icn, extra) => `<button type="button" data-act="${act}" data-id="${id}" ${extra || ''}>${ic(icn)}${label}</button>`;
    const ml = (href, label, icn) => `<a href="${href}">${ic(icn)}${label}</a>`;
    let pri = '', more = '';
    if (s === 'draft') { pri = a(`#/builder/${id}`, 'แก้ไขร่าง', '', 'pen') + a(`#/memo/${id}`, 'บันทึกข้อความ', 'sec', 'doc'); more = mi('delplan', 'ลบร่าง', 'x'); }
    else if (s === 'changes') pri = a(`#/builder/${id}`, 'แก้ไขตามข้อเสนอ', '', 'pen') + b('useplan', 'เปิดติดตาม', 'sec', 'eye');
    else if (s === 'proposed') { pri = (isCur ? '' : b('useplan', 'เปิดติดตาม', '', 'eye')) + a(`#/memo/${id}`, 'พิมพ์บันทึกข้อความ', isCur ? '' : 'sec', 'print'); more = mi('dirlink', 'ลิงก์ ผอ.', 'link') + mi('withdraw', 'ถอนกลับมาแก้', 'pen'); }
    else if (s === 'approved' || s === 'active') { pri = (isCur ? a('#/home', 'ไปหน้าหลัก', '', 'home') : b('useplan', 'เปิดติดตาม', '', 'eye')) + a(`#/revise?p=${id}`, 'ปรับแผน', 'sec', 'pen') + a(`#/close?p=${id}`, 'ปิดแผน', 'sec', 'flag'); more = mi('dirlink', 'ลิงก์ ผอ.', 'link'); }
    else if (s === 'closed') { pri = a(`#/endreport/${id}`, 'รายงานสิ้นแผน', '', 'print') + b('clonefrom', 'ต่อยอดเป็นแผนใหม่', 'sec', 'layers'); more = mi('archive', 'เก็บถาวร', 'book'); }
    else if (s === 'archived') { pri = a(`#/endreport/${id}`, 'รายงานสิ้นแผน', 'sec', 'print'); more = mi('unarchive', 'นำออกจากที่เก็บ', 'up'); }
    else if (s === 'template') { pri = b('clonefrom', 'ใช้แม่แบบนี้', '', 'layers', 'data-tpl="1"'); more = mi('delplan', 'ลบแม่แบบ', 'x'); }
    if (s !== 'template') more += mi('tpl', 'บันทึกเป็นแม่แบบ', 'star');
    more += mi('exportplan', 'ส่งออกไฟล์ (สำรอง)', 'download');
    const dates = s === 'template' ? `${monthsSpan(p.start, p.end)} เดือน · ${p.goals.length} เป้าหมาย · ${p.indicators.length} ตัวชี้วัด` : `${thDate(p.start)} – ${thDate(p.end)} · ${monthsSpan(p.start, p.end)} เดือน · ฉบับ ${esc(p.version || '1.0')}`;
    return `<article id="pc-${esc(id)}" tabindex="-1" class="card pc3 ${isCur ? 'cur' : ''} pcs-${s}">
      ${isCur ? '<span class="pc3-flag">แผนที่เปิดใช้อยู่</span>' : ''}
      ${s === 'template' ? '' : planSteps(s)}<div class="pc3-h"><div class="pc3-t"><h3>${nwYear(p.title)}</h3><div class="meta">${dates}</div></div>${stBadge(p)}</div>
      <div class="doms">${(p.domains || []).map(d => { const D = domainOf(d); return `<span class="dom-chip" style="--c:${D.color}">${esc(D.short)}</span>`; }).join('')}</div>
      ${tr ? `<div class="pc3-p"><div class="bar"><i style="width:${pc}%"></i></div><b>${pc}%</b></div>
        <div class="meta">${p.closure ? `ตัวชี้วัดผ่าน ${p.closure.pass}/${p.closure.total} (ร้อยละ ${p.closure.pct}) ${p.closure.success ? '· ✓ บรรลุเป้าหมายของแผน' : ''}` : 'ความคืบหน้าทั้งแผน'}</div>` : ''}
      ${s === 'changes' && lc ? `<p class="warn" style="margin:8px 0 0">ข้อเสนอของ ผอ.: ${esc(lc.comment || '–')}</p>` : ''}
      ${p.from ? `<div class="meta">ที่มา: ${p.from.mode === 'template' ? 'แม่แบบ' : p.from.mode === 'file' ? 'นำเข้าจากไฟล์' : 'ต่อยอดจาก'} ${esc(p.from.title || '')}</div>` : ''}
      <div class="pc3-a">${pri}<details class="more3"><summary class="btn sec sm" aria-label="คำสั่งเพิ่มเติม">เพิ่มเติม ▾</summary><div class="menu3">${more}</div></details></div></article>`;
  }
  function vPlans() {
    const ps = allPlans(), g = st => ps.filter(p => st.includes(pst(p)));
    const sec = (title, icn, list, note) => list.length ? `<section class="pl-sec"><h2 class="sec-t">${ic(icn)}${title} <span class="cnt">${list.length}</span></h2>${note ? `<p class="meta pl-note">${note}</p>` : ''}<div class="pgrid">${list.map(planCard).join('')}</div></section>` : '';
    return `<div class="page-head ph9"><div><h1 class="h1">จัดการแผน</h1><p class="lead">ดูทุกปีบนเส้นเวลาเดียว แล้วปรับหรือปิดแผนจากการ์ดของแผนนั้น</p></div><button class="btn saf" data-act="newplan">${ic('plus')}สร้างแผนใหม่</button></div>
      <section class="card tlc">${planTimeline(ps.filter(p => pst(p) !== 'template').sort((a, b) => a.start.localeCompare(b.start)))}</section>
      ${alertsHTML(6)}
      ${sec('กำลังดำเนินการ / รอเริ่ม', 'route', g(['active', 'approved']))}
      ${sec('รอการพิจารณา', 'send', g(['proposed', 'changes']))}
      ${sec('ร่าง', 'pen', g(['draft']), 'ร่างแผนได้หลายฉบับ ยังไม่มีผลจนกว่าจะเสนอผู้อำนวยการ')}
      ${sec('ปิดแล้ว', 'flag', g(['closed', 'archived']))}
      ${sec('แม่แบบ', 'star', g(['template']), 'แผนที่ได้ผลดีเก็บไว้ใช้ซ้ำ วันที่จะปรับตามวันเริ่มของแผนใหม่')}`;
  }
  document.addEventListener('click', e => { $$('details.more3[open]').forEach(d => { if (!d.contains(e.target) || e.target.closest('.menu3 [data-act], .menu3 a')) d.open = false; }); });

  /* ---------- ปรับแผนระหว่างปี (รุ่น 3.1): ตาราง + นับรายการที่เปลี่ยน ---------- */
  function vRevise() {
    if (!['approved', 'active'].includes(pst(P))) return `<section class="card empty3"><h1 class="h1">ปรับแผน</h1><p>ปรับได้เฉพาะแผนที่อนุมัติแล้ว ตอนนี้${planName(P)}อยู่ในสถานะ ${stBadge(P)}</p><a class="btn sec" href="#/plans">← จัดการแผน</a></section>`;
    const gopts = cur => GOAL_IDS.map(g => fopt(g, cur, g + ' ' + goalOf(g).name)).join('');
    const v = String(P.version || '1.0').split('.'), nextVer = v[0] + '.' + (num(v[1]) + 1);
    const indRows = P.indicators.map((ind, i) => {
      let c2, c3;
      if (ind.kind) { c2 = `<input name="tt.${esc(ind.id)}" value="${esc(ind.target)}" aria-label="ค่าเป้าหมาย ${esc(ind.name)}">`; c3 = ind.goalVal ? `<input name="tv.${esc(ind.id)}" value="${esc(ind.goalVal)}" inputmode="decimal" aria-label="ค่าตัวเลข ${esc(ind.name)}">` : '<span class="meta">–</span>'; }
      else if (ind.type === 'done') { c2 = '<span class="meta">ทำ / ไม่ทำ</span>'; c3 = '<span class="meta">–</span>'; }
      else { c2 = `<input name="tg.${esc(ind.id)}" value="${esc(ind.target)}" inputmode="decimal" aria-label="ค่าเป้าหมาย ${esc(ind.name)}">`; c3 = `<input name="mn.${esc(ind.id)}" value="${esc(ind.min)}" inputmode="decimal" aria-label="ขั้นต่ำ ${esc(ind.name)}">`; }
      return `<tr><td class="c no" data-l="ที่">${i + 1}</td><td data-l="ตัวชี้วัด">${tag(ind.goal)} ${esc(ind.name)}${ind.type && LIB.itypes[ind.type] ? `<div class="meta">${LIB.itypes[ind.type].label}</div>` : ''}</td><td data-l="ค่าเป้าหมาย">${c2}</td><td data-l="${ind.kind ? 'ค่าตัวเลข' : 'ขั้นต่ำ'}">${c3}</td></tr>`;
    }).join('');
    const msRows = P.milestones.slice().sort(byDate).map((m, i) => `<tr><td class="c no" data-l="ที่">${i + 1}</td><td data-l="เรื่อง">${tag(m.goal)}</td><td data-l="กำหนดส่ง"><input type="date" name="md.${esc(m.id)}" value="${esc(m.date)}" min="${P.start}" max="${P.end}" aria-label="กำหนดส่ง ${esc(m.title)}"></td><td data-l="งาน"><input name="mt.${esc(m.id)}" value="${esc(m.title)}" aria-label="ชื่องาน"></td></tr>`).join('');
    const newRows = [0, 1, 2].map(i => `<tr><td class="c no" data-l="ที่">${i + 1}</td><td data-l="เดือน"><select name="nm.${i}" aria-label="เดือน">${Array.from({ length: NM }, (_, k) => fopt(k, monthIdx(today()), monthLabel(k))).join('')}</select></td><td data-l="เรื่อง"><select name="ng.${i}" aria-label="เรื่อง">${gopts()}</select></td><td data-l="งาน"><input name="nt.${i}" maxlength="300" placeholder="(ไม่บังคับ) ชื่องานที่จะเพิ่ม" aria-label="งานใหม่"></td></tr>`).join('');
    const hist = (P.revisions || []).slice().reverse();
    return `<a class="back9" href="#/plans">← จัดการแผน</a><section class="pg-head card"><div class="pg-ic">${ic('pen')}</div><div><h1 class="h1">ปรับแผนระหว่างปี</h1><p class="meta">${planName(P)} · ฉบับปัจจุบัน <b>${esc(P.version || '1.0')}</b> → เมื่อบันทึกจะเป็นฉบับ <b>${nextVer}</b></p></div></section>
      <ol class="wst3 rvw" aria-label="ขั้นตอนปรับแผน">${[['เหตุผล', 'ปรับเพราะอะไร'], ['ค่าเป้าหมาย', `ตัวชี้วัด ${P.indicators.length} ตัว`], ['งานและกำหนดส่ง', 'เลื่อนวันหรือเพิ่มงาน'], ['ตรวจและบันทึก', `เป็นฉบับ ${nextVer}`]].map((x, i) => `<li class="${i ? '' : 'on'}"><button type="button" data-act="rvgo" data-s="${i + 1}"><b>${i + 1}</b><span>${x[0]}<small>${x[1]}</small></span></button></li>`).join('')}</ol>
      <form class="form rv3" data-form="revise" data-step="1">
        <section class="card" data-st="1"><h2 class="h2">${ic('pen')}เหตุผลของการปรับ <span class="r">จำเป็น</span></h2>
          <textarea id="rv-r" name="reason" maxlength="500" required placeholder="เช่น ภาระงานสอบปลายภาคเพิ่มขึ้น จึงเลื่อนกำหนดส่งร่างบทที่ 3" aria-label="เหตุผลของการปรับ"></textarea></section>
        <section class="card" data-st="2" hidden><h2 class="h2">${ic('target')}ค่าเป้าหมายของตัวชี้วัด <span class="r">${P.indicators.length} ตัว</span></h2>
          <div class="scroll-x"><table class="t3 grid3 rvt stack"><thead><tr><th class="c" style="width:44px">ที่</th><th>ตัวชี้วัด</th><th style="width:28%">ค่าเป้าหมาย</th><th style="width:18%">ขั้นต่ำ / ค่าตัวเลข</th></tr></thead><tbody>${indRows}</tbody></table></div></section>
        <section class="card" data-st="3" hidden><h2 class="h2">${ic('star')}จุดส่งงานสำคัญ <span class="r">${P.milestones.length} จุด</span></h2>
          <div class="scroll-x"><table class="t3 grid3 rvt stack"><thead><tr><th class="c" style="width:44px">ที่</th><th style="width:64px">เรื่อง</th><th style="width:180px">กำหนดส่ง</th><th>งาน</th></tr></thead><tbody>${msRows}</tbody></table></div></section>
        <section class="card" data-st="3" hidden><h2 class="h2">${ic('plus')}เพิ่มงานรายเดือน <span class="r">ไม่บังคับ</span></h2>
          <div class="scroll-x"><table class="t3 grid3 rvt stack"><thead><tr><th class="c" style="width:44px">ที่</th><th style="width:150px">เดือน</th><th style="width:220px">เรื่อง</th><th>งาน</th></tr></thead><tbody>${newRows}</tbody></table></div></section>
        <section class="card" data-st="4" hidden><h2 class="h2">${ic('check')}ตรวจก่อนบันทึก</h2><div id="rvSum"></div></section>
        <div class="rv-bar"><span class="rv-cnt" id="rvCnt">ยังไม่มีรายการที่เปลี่ยน</span><button type="button" class="btn sec" id="rvPrev" data-act="rvgo" data-s="-1" hidden>← ย้อนกลับ</button><button type="button" class="btn saf" id="rvNext" data-act="rvgo" data-s="+1">ถัดไป →</button><button class="btn saf" id="rvSave" hidden>${ic('check')}บันทึกเป็นฉบับ ${nextVer}</button></div></form>
      <section class="card"><h2 class="h2">${ic('clock')}ประวัติการปรับแผน <span class="r">${hist.length} ครั้ง</span></h2>
        ${hist.length ? `<ol class="rvh">${hist.map(x => `<li><span class="rvh-v">${esc(x.ver)}</span><div><div class="rvh-h"><b>ฉบับ ${esc(x.ver)}</b> · ${thDate(x.date)} ${x.ack ? `<span class="chip st-ok">ผอ. รับทราบ ${thDate(x.ack)}</span>` : '<span class="chip st-watch">รอ ผอ. รับทราบ</span>'}</div><div class="meta">เหตุผล: ${esc(x.reason)}</div><ul class="chg">${x.changes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div></li>`).join('')}</ol>` : `<p class="meta" style="margin:0">ยังไม่เคยปรับแผน · ฉบับ 1.0 คือฉบับที่ ผอ. อนุมัติ</p>`}</section>`;
  }
  document.addEventListener('input', e => {
    const f = e.target.closest && e.target.closest('form[data-form="revise"]'); if (!f) return;
    const el = e.target; if (el.name === 'reason') return;
    const ch = el.tagName === 'SELECT' ? false : el.value !== el.defaultValue;
    el.classList.toggle('chg', ch);
    const n = $$('input.chg', f).length, c = $('#rvCnt'); if (c) c.innerHTML = n ? `เปลี่ยนแล้ว <b>${n}</b> รายการ` : 'ยังไม่มีรายการที่เปลี่ยน';
  });

  /* ปรับแผนทีละขั้น: ค่าที่กรอกอยู่ในฟอร์มเดียวกันตลอด */
  function rvGo(f, to) {
    const cur = +f.dataset.step; to = Math.max(1, Math.min(4, to)); const re = f.elements.reason;
    if (to > 1 && !re.value.trim()) { re.value = ''; if (cur !== 1) rvGo(f, 1); re.reportValidity(); return; }
    if (to > cur) { const bad = $$(`[data-st="${cur}"] input`, f).find(x => !x.checkValidity()); if (bad) { bad.reportValidity(); return; } }
    f.dataset.step = to; $$('[data-st]', f).forEach(s => { s.hidden = +s.dataset.st !== to; });
    $$('.rvw li').forEach((l, i) => { l.className = i + 1 === to ? 'on' : i + 1 < to ? 'ok' : ''; $('b', l).textContent = i + 1 < to ? '✓' : i + 1; });
    $('#rvPrev').hidden = to === 1; $('#rvNext').hidden = to === 4; $('#rvSave').hidden = to !== 4;
    if (to === 4) {
      const ch = $$('input', f).filter(x => /^(tt|tv|tg|mn|md|mt)\./.test(x.name) && x.value !== x.defaultValue).map(x => { const d = x.type === 'date'; return `<li>${esc(x.getAttribute('aria-label') || '')}: ${esc(d ? thDate(x.defaultValue) : x.defaultValue || '–')} → <b>${esc(d && x.value ? thDate(x.value) : x.value || '–')}</b></li>`; });
      [0, 1, 2].forEach(i => { const n = f.elements['nt.' + i]; if (n && n.value.trim()) ch.push(`<li>เพิ่มงาน: <b>${esc(n.value.trim())}</b> (${esc(f.elements['nm.' + i].selectedOptions[0].textContent)})</li>`); });
      $('#rvSum').innerHTML = `<p><b>เหตุผล</b> ${esc(re.value.trim())}</p>${ch.length ? `<ul class="chg">${ch.join('')}</ul>` : '<p class="warn">ยังไม่มีรายการที่เปลี่ยน กลับไปแก้ในขั้นที่ 2 หรือ 3 ก่อน</p>'}`; $('#rvSave').disabled = !ch.length;
    }
    $('.rvw').scrollIntoView({ block: 'nearest' });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act="rvgo"]'), f = $('form[data-form="revise"]'); if (!b || !f) return; const s = b.dataset.s; rvGo(f, /^[-+]/.test(s) ? +f.dataset.step + +s : +s); });
  document.addEventListener('submit', e => { const f = e.target; if (f.dataset && f.dataset.form === 'revise' && +f.dataset.step < 4) { e.preventDefault(); e.stopImmediatePropagation(); rvGo(f, +f.dataset.step + 1); } }, true);

  /* ---------- ปิดแผน (รุ่น 3.1) ---------- */
  function vClose(r) {
    const s = pst(P);
    if (s === 'closed' || s === 'archived') {
      const c = P.closure || {};
      return `<section class="card done3"><div class="d3-ring ring" data-p="${c.pct || 0}" style="--p:0;--rc:${c.success ? 'var(--success)' : 'var(--gold)'}"><span><em class="rv"><b data-count="${c.pct || 0}">0</b>%</em><small>ผ่านเกณฑ์</small></span></div>
        <div><span class="chip st-done">ปิดแผนแล้ว ${c.date ? thDate(c.date) : ''}</span><h1 class="h1">${planName(P)}</h1><p>ตัวชี้วัดผ่านเกณฑ์ <b>${c.pass}/${c.total}</b> ตัว (ร้อยละ ${c.pct}) — ${c.success ? '<b style="color:var(--success)">บรรลุเป้าหมายของแผน</b>' : 'ยังไม่บรรลุเกณฑ์ของแผน'}</p>
        <div class="btns"><a class="btn saf" href="#/endreport/${P.id}">${ic('print')}รายงานผลสิ้นแผน (A4)</a><button class="btn sec" data-act="clonefrom" data-id="${P.id}">${ic('layers')}ต่อยอดเป็นแผนใหม่</button><button class="btn sec" data-act="exportplan" data-id="${P.id}">${ic('download')}สำรองแผนเป็นไฟล์</button><button class="btn sec" data-act="tpl" data-id="${P.id}">${ic('star')}บันทึกเป็นแม่แบบ</button></div></div></section>`;
    }
    if (!['active', 'approved'].includes(s)) return `<section class="card empty3"><h1 class="h1">ปิดแผน</h1><p>ปิดได้เฉพาะแผนที่อนุมัติแล้ว ตอนนี้${planName(P)}อยู่ในสถานะ ${stBadge(P)}</p><a class="btn sec" href="#/plans">← จัดการแผน</a></section>`;
    const st = Math.max(1, Math.min(3, +(r.q.get('s') || 1))), cd = store.get(closeKey(), { over: {}, note: {}, reflect: {}, next: '', carry: null });
    const res = P.indicators.map(ind => ({ ind, v: indicator(ind), auto: evalInd(ind) })), cur = x => cd.over[x.ind.id] || x.auto;
    const pass = res.filter(x => cur(x) !== 'not').length, met = res.filter(x => cur(x) === 'met').length, pct = res.length ? Math.round(pass / res.length * 100) : 0, need = P.successPct || 80, by = Object.fromEntries(res.map(x => [x.ind.id, cur(x)])), miss = minMiss(i => by[i.id]), ok = pct >= need && !miss.length;
    const steps = `<ol class="wst3" aria-label="ขั้นตอนปิดแผน">${[['สรุปผลตัวชี้วัด', 'ตรวจผลที่ระบบประเมิน'], ['สะท้อนตนเอง', 'ตอบ 4 คำถาม'], ['ส่งต่อและปิดแผน', 'เลือกสิ่งที่ยกไปแผนใหม่']].map((x, i) => `<li class="${i + 1 === st ? 'on' : i + 1 < st ? 'ok' : ''}"><a href="#/close?s=${i + 1}"><b>${i + 1 < st ? '✓' : i + 1}</b><span>${x[0]}<small>${x[1]}</small></span></a></li>`).join('')}</ol>`;
    const sum = `<div class="cl-sum"><div><b>${pass}/${res.length}</b><span>ตัวชี้วัดผ่าน</span></div><div><b>${met}</b><span>บรรลุเต็ม</span></div><div><b>${pct}%</b><span>ผ่านเกณฑ์ (ต้อง ≥ ${need}%)</span></div><div class="${ok ? 'ok' : 'no'}"><b>${ok ? '✓ บรรลุ' : 'ยังไม่บรรลุ'}</b><span>เป้าหมายของแผน</span></div></div><p class="cl-min ${miss.length ? 'no' : 'ok'}">${miss.length ? `ยังไม่ถึงขั้นต่ำที่ยอมรับได้: ${esc(miss.join(', '))}` : '✓ ทุกเรื่องถึงขั้นต่ำที่ยอมรับได้'}</p>`;
    let body = '';
    if (st === 1) body = `<form class="card form" data-form="close1"><h2 class="h2">${ic('target')}ขั้นที่ 1 สรุปผลตัวชี้วัด</h2>
      <p class="meta" style="margin-top:0">ระบบประเมินให้อัตโนมัติจากข้อมูลที่บันทึก ปรับผลได้เมื่อมีหลักฐานนอกระบบ พร้อมระบุเหตุผล${today() < END ? ` · <b>หมายเหตุ</b> ยังไม่ถึงวันสิ้นแผน (${thDate(P.end)})` : ''}</p>
      <div class="scroll-x"><table class="t3 grid3 clt stack"><thead><tr><th class="c" style="width:44px">ที่</th><th>ตัวชี้วัด</th><th style="width:15%">ผลที่ได้</th><th style="width:20%">เป้าหมาย / ขั้นต่ำ</th><th style="width:26%">ผลการประเมิน</th></tr></thead><tbody>
      ${res.map((x, i) => `<tr><td class="c no" data-l="ที่">${i + 1}</td><td data-l="ตัวชี้วัด">${tag(x.ind.goal)} ${esc(x.ind.name)}</td><td data-l="ผลที่ได้" class="n"><b>${esc(x.v.cur)}</b></td><td data-l="เป้าหมาย">${esc(tgtText(x.ind))}<div class="meta">ขั้นต่ำ ${esc(minText(x.ind))}</div></td>
        <td data-l="ผลการประเมิน"><select name="r.${esc(x.ind.id)}" class="res-${cur(x)}" aria-label="ผลการประเมิน ${esc(x.ind.name)}">${Object.keys(LIB.results).map(k => fopt(k, cur(x), LIB.results[k][0] + (k === x.auto ? ' (อัตโนมัติ)' : ''))).join('')}</select><input name="n.${esc(x.ind.id)}" value="${esc(cd.note[x.ind.id] || '')}" placeholder="เหตุผลเมื่อปรับผล" aria-label="เหตุผลเมื่อปรับผล ${esc(x.ind.name)}" maxlength="200"></td></tr>`).join('')}
      </tbody></table></div>
      <div class="btns bnav"><a class="btn sec" href="#/plans">ยกเลิก</a><button class="btn saf">บันทึกและไปขั้นที่ 2 →</button></div></form>`;
    else if (st === 2) body = `<form class="card form" data-form="close2"><h2 class="h2">${ic('idea')}ขั้นที่ 2 สะท้อนตนเอง <span class="r">ตามหลักอิทธิบาท 4</span></h2>
      <div class="rq3">${LIB.reflectQ.map((q, i) => `<div class="rq"><label for="cq${i}"><b>${i + 1}</b>${q}</label><textarea id="cq${i}" name="q${i + 1}" maxlength="1000">${esc(cd.reflect['q' + (i + 1)] || '')}</textarea></div>`).join('')}
      <div class="rq"><label for="cnx"><b>→</b>ทิศทางการพัฒนาในแผนถัดไป</label><textarea id="cnx" name="next" maxlength="1000" placeholder="เช่น ยกบทที่ 3 ไปต่อ ภาษาอังกฤษตั้งเป้า B1 เพิ่มด้านนวัตกรรม">${esc(cd.next)}</textarea></div></div>
      <div class="btns bnav"><a class="btn sec" href="#/close?s=1">← ย้อนกลับ</a><button class="btn saf">บันทึกและไปขั้นที่ 3 →</button></div></form>`;
    else {
      const carry = cd.carry || res.filter(x => cur(x) !== 'met').map(x => x.ind.id);
      body = `<form class="card form" data-form="close3"><h2 class="h2">${ic('layers')}ขั้นที่ 3 เลือกสิ่งที่จะส่งต่อ และปิดแผน</h2>
        <p class="meta" style="margin-top:0">ตัวชี้วัดที่เลือกจะติดป้าย “ต่อเนื่อง” เมื่อต่อยอดเป็นแผนใหม่ และใช้ผลล่าสุดเป็นค่าตั้งต้น ส่วนแฟ้มผลงานจะเชื่อมผลข้ามปีให้อัตโนมัติ</p>
        <div class="carry3">${res.map(x => `<label><input type="checkbox" name="carry" value="${esc(x.ind.id)}" ${carry.includes(x.ind.id) ? 'checked' : ''}><span>${tag(x.ind.goal)} ${esc(x.ind.name)}</span><span class="chip ${LIB.results[cur(x)][1]}">${LIB.results[cur(x)][0]}</span></label>`).join('')}</div>
        <div class="sumbox"><b>ก่อนปิด:</b> หลักฐาน ${db.evidence.length} รายการ · การปรับแผน ${(P.revisions || []).length} ครั้ง · เมื่อปิดแล้วแผนจะเป็นแบบอ่านอย่างเดียว และพิมพ์รายงานสิ้นแผนได้ทันที</div>
        <div class="btns bnav"><a class="btn sec" href="#/close?s=2">← ย้อนกลับ</a><button class="btn saf">${ic('check')}ยืนยันปิดแผน</button></div></form>`;
    }
    return `<a class="back9" href="#/plans">← จัดการแผน</a><section class="pg-head card"><div class="pg-ic">${ic('flag')}</div><div><h1 class="h1">ปิดแผนและสรุปผล</h1><p class="meta">${planName(P)} · ${thDate(P.start)} – ${thDate(P.end)} · ใช้เวลาประมาณ 15 นาที</p></div></section>
      ${steps}${sum}${body}`;
  }

  /* ---------- โปรไฟล์และตั้งค่า (รุ่น 4.12): หัวข้อซ้าย เนื้อหาขวา เปิดทีละหัวข้อ ---------- */
  let health = null;
  const PF_SEC = { me: 'ข้อมูลส่วนตัว', data: 'ข้อมูลและการเชื่อมต่อ', share: 'การแชร์และลิงก์', app: 'การเตือนและแอป' };
  function vProfile(r) {
    const set = store.get(LS.set, { remind: 'on' }), pf = P.profile, share = set.dirshare === 'on', sec = PF_SEC[r.arg] ? r.arg : 'me';
    const name = String(pf.name || '').split(' (')[0], sur = (String(pf.name || '').match(/\(([^)]+)\)/) || [])[1];
    const nav = [['me', 'user', 'ชื่อ ตำแหน่ง วิสัยทัศน์'], ['data', 'cloud', DEMO ? 'โหมดสาธิต' : 'เชื่อม Google Sheets แล้ว'], ['share', 'lock', share ? 'ผอ. ติดตามได้' : 'ปิดอยู่'], ['app', 'bell', 'อีเมลและติดตั้งแอป']];
    return `<section class="pf4">
        <img class="pf4-ph" src="assets/img/profile.jpg" alt="ภาพเจ้าของแผน">
        <div class="pf4-b"><h1>${name.split(' ').map(x => `<span class="nb">${esc(x)}</span>`).join(' ')}</h1>${sur ? `<div class="pf4-sur">(${esc(sur)})</div>` : ''}<p>${esc(String(pf.position || '').replace(/\s*•\s*/g, ' · '))}</p></div>
        <div class="pf4-logos"><img src="assets/img/school.png" alt="ตราโรงเรียนพระปริยัติธรรมวัดธรรมมงคล"><img src="assets/img/sbu-seal.png" alt="ตรามหาวิทยาลัยเซาธ์อีสท์บางกอก"></div>
      </section>
      <div class="st-g"><nav class="st-n" aria-label="หัวข้อการตั้งค่า">${nav.map(x => `<a href="#/profile/${x[0]}" class="${x[0] === sec ? 'on' : ''}" ${x[0] === sec ? 'aria-current="page"' : ''}>${ic(x[1])}<span><b>${PF_SEC[x[0]].replace(/^(ข้อมูลและ|การแชร์|การเตือน)(.+)$/, '<span class="nb">$1</span><span class="nb">$2</span>')}</b><small>${x[2]}</small></span></a>`).join('')}</nav>
        <div class="st-p">${{ me: pfMe, data: pfData, share: pfShare, app: pfApp }[sec](pf, set, share)}</div></div>
      <p class="meta st-ver">วิริยะ ID Plan 4.14</p>`;
  }
  const stCard = (id, t, d, body) => `<section class="card st" id="${id}"><h2>${t}</h2>${d ? `<p class="st-d">${d}</p>` : ''}${body}</section>`;
  const stRow = (t, d, ctl) => `<div class="st-r"><div class="st-t"><b>${t}</b>${d ? `<span>${d}</span>` : ''}</div>${ctl ? `<div class="st-c">${ctl}</div>` : ''}</div>`;
  const stSw = (act, on, lab) => `<label class="swt"><input type="checkbox" role="switch" data-act="${act}" ${on ? 'checked' : ''} aria-label="${lab}"><i></i></label>`;
  function pfMe(pf) {
    const lock = ['closed', 'archived'].includes(pst(P)), row = (k, v) => `<div><dt>${k}</dt><dd>${v ? esc(v) : '<em>ยังไม่ได้กรอก</em>'}</dd></div>`;
    return stCard('pf-vis', 'วิสัยทัศน์', 'แก้ที่นี่ที่เดียว หน้าหลักและรูปเล่มจะเปลี่ยนตาม', `<blockquote class="st-q">${pf.vision ? esc(pf.vision) : 'ยังไม่ได้เขียนวิสัยทัศน์'}</blockquote>${lock ? '' : `<div class="btns"><button class="btn saf" data-act="visedit">${ic('pen')}แก้ไขวิสัยทัศน์</button></div>`}`)
      + stCard('pf-me', 'ข้อมูลส่วนตัว', `ใช้ในรายงานและบันทึกข้อความของ${planName(P)}`, `<dl class="st-dl">${row('ชื่อ', pf.name)}${row('ตำแหน่ง', String(pf.position || '').replace(/\s*•\s*/g, ' · '))}${row('สถานศึกษา', pf.school)}${row('สังกัด', pf.affiliation)}${row('การศึกษา', pf.study)}</dl>${lock ? '' : `<div class="btns"><button class="btn sec" data-act="pfedit">${ic('pen')}แก้ไขข้อมูล</button></div>`}`)
      + stCard('pf-plan', 'แผนที่ใช้อยู่', '', stRow(nwYear(P.title), `${thDate(P.start)} – ${thDate(P.end)} · ฉบับ ${esc(P.version || '1.0')} · ${stBadge(P)}`, `<a class="btn sec" href="#/plans">${ic('layers')}จัดการแผน</a>`) + (hasClosed() ? stRow('แฟ้มผลงานหลายปี', 'รวมทุกแผนที่ปิดแล้ว', `<a class="btn sec" href="#/portfolio">${ic('book')}เปิดแฟ้ม</a>`) : ''));
  }
  function pfShare(pf, set, share) {
    const link = (t, d, u) => stRow(t, d + (u ? `<code>${esc(u)}</code>` : '<code>ซิงก์ข้อมูลก่อนเพื่อรับลิงก์</code>'), u ? `<button class="btn sec" data-act="copy" data-url="${esc(u)}">${ic('link')}คัดลอก</button>` : '');
    return stCard('share', 'การติดตามของผู้อำนวยการ', '', stRow('เปิดลิงก์ติดตามความก้าวหน้า', share ? 'เปิดอยู่ ผอ. เปิดดูได้ตลอดเวลา แต่แก้ไขไม่ได้' : 'ปิดอยู่ ผอ. เห็นเฉพาะตอนแผน “รออนุมัติ”', stSw('dirshare', share, 'เปิดลิงก์ติดตามความก้าวหน้า')) + `<details class="st-m"><summary>ผอ. ทำอะไรได้บ้าง</summary><ul class="ul-s"><li>อนุมัติหรือส่งกลับแผนที่ท่านเสนอ กดรับทราบ และเขียนความเห็น</li><li>แก้แผน งาน หรือข้อมูลของท่านไม่ได้</li><li>หลักฐานส่วนตัว เห็นเพียงว่ามี ไม่เห็นชื่อและไฟล์</li></ul></details>`)
      + stCard('pf-links', 'ลิงก์สำหรับผู้อื่น', DEMO ? 'โหมดสาธิต: ลิงก์เปิดได้เฉพาะในเครื่องนี้ ยังส่งให้ผู้อื่นไม่ได้' : 'ผู้ที่มีลิงก์เปิดได้ทันที จึงควรส่งให้เจ้าตัวเท่านั้น', OPEN && !realTok() ? `<p class="st-d">ลิงก์ของ ผอ. ใช้อนุมัติแผนได้ จึงซ่อนไว้ ใส่ PIN ที่ตั้งตอนติดตั้งเพื่อดูลิงก์ (ส่วนอื่นของแอปไม่ต้องใส่)</p><form class="form st-u" data-form="login"><label for="pin">PIN 6 หลัก</label><div><input id="pin" name="pin" type="password" inputmode="numeric" pattern="\\d{6}" maxlength="6" autocomplete="current-password" required><button class="btn saf">${ic('lock')}แสดงลิงก์</button></div></form>` : link('ลิงก์ผู้บริหาร', 'ให้ ผอ. อ่านแผนและให้ความเห็น', directorLink(P)) + (M('peer') ? link('ลิงก์แบบสะท้อนการนำ', 'ให้ผู้ร่วมประชุมอย่างน้อย 5 คนตอบทุกไตรมาส ไม่ระบุชื่อ', peerLink(P)) : ''));
  }
  function pfApp(pf, set) {
    return stCard('pf-app', 'การเตือน', '', stRow('ในแอป', 'ที่ปุ่มกระดิ่ง เมื่อจุดส่งงานใกล้ถึงใน 7 วันหรือเลยกำหนด และเมื่อแผนใกล้สิ้นสุด', '<span class="st-yes">เปิดเสมอ</span>') + stRow('ทางอีเมล', DEMO ? 'ใช้ได้เมื่อเชื่อม Google Sheets แล้ว' : 'ส่งถึงบัญชี Google ของท่านราว 07.00 น. เฉพาะวันที่มีเรื่องต้องเตือน', DEMO ? '<span class="st-off">ยังใช้ไม่ได้</span>' : stSw('remind', set.remind !== 'off', 'เตือนทางอีเมล')))
      + stCard('pf-inst', 'ติดตั้งเป็นแอป', '', stRow('เพิ่มลงหน้าจอโฮม', 'ใช้ได้ทั้งมือถือ iPad และคอมพิวเตอร์ เปิดเต็มจอ และเปิดได้แม้เน็ตหลุดชั่วคราว', `<button class="btn sec" data-act="install">${ic('download')}ติดตั้ง</button>`));
  }
  function pfData() {
    const sim = store.get(LS.today, ''), bk = store.get('viriya-lastbk', null), L = !DEMO && store.get(LOCAL, null);
    const head = (k, t, d) => `<div class="st-h ${k}"><i></i><div><b>${t}</b><span>${d}</span></div></div>`;
    const bkup = stCard('pf-bk', 'สำรองข้อมูล', '', stRow('บันทึกเป็นไฟล์', (bk ? 'ล่าสุด ' + thDate(iso(new Date(bk))) : 'ยังไม่เคยสำรอง') + (DEMO ? '' : ` · ระบบสำรอง Google Sheets ให้${OPEN ? 'ทุกวัน' : 'ทุกวันอาทิตย์'}ด้วย`), `<button class="btn sec" data-act="export">${ic('download')}สำรอง</button>`) + stRow('นำเข้าจากไฟล์', 'แทนที่ข้อมูลในเครื่องด้วยไฟล์ที่สำรองไว้', `<label class="btn sec st-f">${ic('up')}เลือกไฟล์<input type="file" accept="application/json" data-act="import" aria-label="เลือกไฟล์สำรอง"></label>`));
    if (DEMO) {
      const S = [['ปิดการแชร์ไฟล์ Google Sheets', 'เปิดไฟล์ กด “แชร์” แล้วเปลี่ยน “การเข้าถึงทั่วไป” เป็น “จำกัด” เพราะในไฟล์จะมีข้อมูลส่วนตัว'], ['วางโค้ด', 'ในไฟล์นั้น เปิด ส่วนขยาย › Apps Script ลบโค้ดเดิม วางโค้ดจาก Code.gs แล้วใส่ PIN 6 หลักที่ SETUP_PIN'], ['เรียกใช้ setup', 'เลือกฟังก์ชัน setup กด “เรียกใช้” และอนุญาตสิทธิ์ เสร็จแล้วลบ PIN ออกจากโค้ดและบันทึก'], ['ทำให้ใช้งานได้', 'เลือก “เว็บแอป” เรียกใช้ในฐานะ “ฉัน” ผู้มีสิทธิ์เข้าถึง “ทุกคน” แล้วคัดลอก URL ที่ลงท้าย /exec'], ['ตรวจ URL', 'วาง URL ด้านล่าง ถ้าใช้ได้ แอปจะสร้างไฟล์ config.js ให้']];
      return stCard('pf-data', 'เชื่อมกับ Google Sheets', '', head('', 'ตอนนี้เป็นโหมดสาธิต', 'ข้อมูลอยู่ในเบราว์เซอร์นี้ที่เดียว ยังไม่ขึ้นในเครื่องอื่น') + `<ol class="st-s">${S.map(x => `<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ol>
          <form class="form st-u" data-form="apiurl"><label for="api-u">URL เว็บแอป</label><div><input id="api-u" name="url" type="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" required><button class="btn saf">${ic('check')}ตรวจการเชื่อมต่อ</button></div><div id="api-r" class="api-r" role="status"></div></form>`) + bkup
        + `<section class="card st" id="pf-demo"><details class="st-m"><summary>เครื่องมือทดลองของโหมดสาธิต</summary>${stRow('ข้อมูลตัวอย่าง', 'แทนที่ข้อมูลในเครื่องด้วยข้อมูลสมมติ', '<button class="btn sec" data-act="sample">โหลดตัวอย่าง</button>')}${stRow('จำลองวันที่', sim ? 'กำลังจำลอง ' + thDate(sim) : 'ใช้ดูหน้าจอในอนาคต เช่น ช่วงปิดแผน', `<input id="simd" type="date" value="${esc(sim)}" data-act="simdate" aria-label="จำลองวันที่">${sim ? '<button class="btn sec" data-act="simclear">ใช้วันจริง</button>' : ''}`)}${stRow('ล้างข้อมูลทั้งหมด', 'ลบทุกแผนในเครื่องนี้ กู้คืนไม่ได้ ควรสำรองก่อน', '<button class="btn danger" data-act="reset">ล้างข้อมูล</button>')}</details></section>`;
    }
    if (!health) { health = { wait: 1 }; api('health').then(h => { health = h; }).catch(e => { health = { err: e.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต' : e.message }; }).then(() => { const x = route(); if (x.name === 'profile' && x.arg === 'data') render(); }); }
    const h = health, bad = h.err || h.sheetOpen || h.folder === false || (h.missing || []).length, ck = (ok, t, d) => `<li class="${ok ? 'ok' : 'no'}">${ic(ok ? 'check' : 'bell')}<span><b>${t}</b>${ok ? '' : `<small>${d}</small>`}</span></li>`;
    return stCard('pf-data', 'ฐานข้อมูล Google Sheets', '', head(h.wait ? '' : bad ? 'fix' : 'on', h.wait ? 'กำลังตรวจ…' : h.err ? 'ตรวจไม่ได้' : bad ? 'เชื่อมต่อแล้ว มีเรื่องต้องแก้' : 'เชื่อมต่อแล้ว พร้อมใช้งาน', h.err ? esc(h.err) : outbox.length ? `รอส่ง ${outbox.length} รายการ` : 'ข้อมูลเป็นปัจจุบัน')
        + (h.wait || h.err ? '' : `<ul class="st-ck">${ck(!h.sheetOpen, h.sheetOpen ? 'ไฟล์ฐานข้อมูลเปิดให้คนที่มีลิงก์ดูได้' : 'ไฟล์ฐานข้อมูลเป็นส่วนตัว', 'เปิดไฟล์ กด “แชร์” แล้วเปลี่ยน “การเข้าถึงทั่วไป” เป็น “จำกัด”')}${ck(!h.missing.length, h.missing.length ? 'แผ่นงานไม่ครบ' : 'แผ่นงานครบ', 'เรียกใช้ setup ใน Apps Script อีกครั้ง')}${ck(h.folder, h.folder ? 'โฟลเดอร์หลักฐานพร้อม' : 'ไม่พบโฟลเดอร์หลักฐาน', 'ตรวจถังขยะใน Google Drive')}${ck(h.drive, h.drive ? 'ส่งเอกสารไป Google Docs ได้' : 'ยังส่งเอกสารไป Google Docs ไม่ได้', 'ไม่บังคับ: เพิ่มบริการ Drive API ใน Apps Script')}</ul>`)
        + `<div class="btns"><button class="btn saf" data-act="sync">${ic('cloud')}ซิงก์ตอนนี้</button><button class="btn sec" data-act="health">ตรวจอีกครั้ง</button>${h.sheetUrl ? `<a class="btn sec" href="${esc(h.sheetUrl)}" target="_blank" rel="noopener">${ic('link')}เปิด Google Sheets</a>` : ''}</div>`)
      + (L ? stCard('pf-mv', 'ข้อมูลเดิมในเครื่องนี้', '', stRow('ยังไม่ได้ย้ายขึ้น Google Sheets', `${rowCount(L.db)} รายการจากโหมดสาธิต`, `<button class="btn sec" data-act="mvopen">${ic('up')}ย้ายข้อมูล</button>`)) : '')
      + bkup + stCard('pf-out', 'การเข้าสู่ระบบ', '', OPEN && !realTok() ? stRow('เปิดใช้โดยไม่ต้องใส่ PIN', 'ใครเปิดที่อยู่เว็บนี้ก็ดู แก้ และลบข้อมูลได้ จึงไม่ควรส่งที่อยู่หลักให้ผู้อื่น ระบบสำรองข้อมูลทุกวันและเก็บย้อนหลัง 21 ฉบับ · เปิดใช้ PIN อีกครั้ง: เปลี่ยน NO_PIN เป็น false ทั้งใน Code.gs และ config.js', '') : OPEN ? stRow('กำลังแสดงลิงก์ของ ผอ. ในเครื่องนี้', 'กดซ่อนเมื่อใช้เสร็จ แอปยังใช้งานได้ตามปกติ', '<button class="btn sec" data-act="logout">ซ่อนลิงก์</button>') : stRow('ออกจากระบบในเครื่องนี้', 'ครั้งหน้าต้องใส่ PIN อีกครั้ง', '<button class="btn danger" data-act="logout">ออกจากระบบ</button>'));
  }

  /* ---------- สร้างแผนใหม่ / คัดลอก / แม่แบบ / นำเข้า ---------- */
  function newPlanBase() {
    const live = allPlans().filter(p => p.status !== 'template' && p.status !== 'draft').sort((a, b) => String(a.end).localeCompare(String(b.end)));
    const last = live[live.length - 1];
    const start = last && last.end >= todayIso() ? addDays(last.end, 1) : todayIso();
    const id = 'p' + Date.now().toString(36);
    return { id, title: `ID Plan ปี ${beYear(start)}`, short: `แผน ${beYear(start)}`, status: 'draft', version: '1.0', start, end: addDays(addMonths(start, 12), -1), created: todayIso(),
      profile: clone((last || allPlans()[0]).profile), domains: [], goals: [], indicators: [], milestones: [], tasks: [], monthTitles: [], modules: { weekly: 1, quarter: 1 }, successPct: 80, approvals: [], revisions: [] };
  }
  function convertLegacyInd(ind, v) {
    const b = { id: ind.id, goal: ind.goal, name: ind.name, series_key: ind.series_key || ind.id, unit: ind.unit || '', min: '' };
    if (ind.kind === 'ms') return Object.assign(b, { type: 'done', ms: ind.ms });
    if (ind.kind === 'manual') return Object.assign(b, { type: 'latest', target: ind.goalVal, baseline: v != null ? v : '' });
    if (ind.kind === 'gain') return Object.assign(b, { type: 'latest', unit: '(ค่าพัฒนาการ)', target: ind.goalVal || 0.3, baseline: '' });
    if (ind.kind === 'duoday' || ind.kind === 'duoles') return Object.assign(b, { type: 'count', source: ind.kind === 'duoday' ? 'duo_days' : 'duo_lessons', target: ind.goalVal });
    if (ind.kind === 'duo' && ind.gain) return Object.assign(b, { name: 'Duolingo Score', type: 'latest', target: (v || 0) + 10, baseline: v != null ? v : '' });
    if (ind.kind === 'duo') return Object.assign(b, { type: 'latest', target: Math.max(60, Math.ceil(((v || 0) + 20) / 10) * 10), baseline: v != null ? v : '' });
    const map = { i7: { type: 'count', source: 'eng_hours', unit: 'ชม.', target: 200 }, i9: { type: 'count', source: 'eng_words', unit: 'คำ', target: 1000 }, i11: { type: 'count', source: 'meetings', unit: 'ครั้ง', target: 10 }, i8: { type: 'latest', unit: 'ระดับ (1=A1 2=A2 3=B1)', target: 3 } };
    return Object.assign(b, map[ind.id] || { type: 'level', target: 4 }, ind.id === 'i8' || !map[ind.id] ? { baseline: v != null ? Math.round(v * 10) / 10 : '' } : {});
  }
  function cloneFrom(src, opt) {
    opt = opt || {};
    const p = newPlanBase(), md = monthsSpan(src.start, p.start) - 1, len = src.legacy || parse(src.start).getDate() > 1 && monthsSpan(src.start, src.end) === 13 ? 12 : monthsSpan(src.start, src.end);
    p.end = addDays(addMonths(p.start, len), -1);
    p.profile = clone(src.profile); p.domains = (src.domains || []).slice(); p.modules = clone(src.modules || {}); p.successPct = src.successPct || 80;
    const PDG = src.legacy && window.PLAN_DETAIL ? window.PLAN_DETAIL.goals : {};
    p.goals = src.goals.map(g => { const d = PDG[g.id] || {};
      return { id: g.id, domain: g.domain, name: g.name, full: g.full || g.name, target: g.target, min: g.min,
        why: g.why || d.why || '', swotRefs: g.swotRefs || (d.swot || []).join(' '), method: g.method || (d.design || []).map(x => x[0] + ': ' + x[1]).join('\n'), benefit: g.benefit || (d.benefit || []).join('\n') }; });
    const sw = src.swot || (src.legacy && window.PLAN_DETAIL ? window.PLAN_DETAIL.swot : null); if (sw) p.swot = clone(sw);
    const vals = opt.tpl || opt.file ? {} : withPlan(src.id, () => { const o = {}; src.indicators.forEach(i => (o[i.id] = indicator(i).v)); return o; });
    const carry = src.closure && src.closure.carry;
    const msMap = {};
    p.milestones = src.milestones.map((m, k) => { const id = p.id + '-m' + (k + 1); msMap[m.id] = id; let d = addMonths(m.date, md); if (d < p.start) d = p.start; if (d > p.end) d = p.end; return { id, date: d, goal: m.goal, title: m.title }; });
    p.indicators = src.indicators.map(ind => {
      const n = ind.kind ? convertLegacyInd(ind, vals[ind.id]) : Object.assign(clone(ind), { baseline: vals[ind.id] != null && ind.type !== 'count' && ind.type !== 'done' ? vals[ind.id] : ind.baseline || '' });
      if (n.ms) n.ms = msMap[n.ms] || '';
      if (!opt.tpl && !opt.file) { n.carried_from = src.id; n.series_key = n.series_key || ind.id; n.carried = carry ? carry.includes(ind.id) : false; }
      delete n.kind; return n;
    }).filter(n => !carry || !src.closure || n.carried || !opt.carryOnly);
    p.tasks = (src.tasks || []).map((t, k) => ({ id: p.id + '-t' + (k + 1), m: Math.min(t.m, len - 1), g: t.g, t: t.t, d: t.d || 0 }));
    p.monthTitles = (src.monthTitles || []).slice();
    p.from = { id: src.id, title: src.title, mode: opt.tpl ? 'template' : opt.file ? 'file' : 'clone' };
    if (src.closure && src.closure.next) p.carryNote = src.closure.next;
    return p;
  }
  function newPlanSheet() {
    const srcs = allPlans().filter(p => !['draft', 'template'].includes(pst(p))), tpls = allPlans().filter(p => p.status === 'template');
    openSheet('สร้างแผนใหม่', `<div class="opts">
      <button class="opt" data-act="newblank">${ic('plus')}<b>เริ่มจากแผนเปล่า</b><span>เลือกด้านและตั้งเป้าหมายใหม่ทั้งหมด</span></button>
      <details class="opt"><summary>${ic('layers')}<b>ต่อยอดจากแผนเดิม</b><span>คัดลอกเป้าหมาย ตัวชี้วัด และงานรายเดือน ใช้ผลล่าสุดเป็นค่าตั้งต้น</span></summary>${srcs.map(p => `<button class="btn sec sm" data-act="clonefrom" data-id="${p.id}">${esc(p.title)} ${stBadge(p)}</button>`).join('') || '<p class="meta">ยังไม่มีแผนให้คัดลอก</p>'}</details>
      <details class="opt"><summary>${ic('star')}<b>จากแม่แบบ</b><span>ใช้โครงแผนที่เคยได้ผลดี</span></summary>${tpls.map(p => `<button class="btn sec sm" data-act="clonefrom" data-tpl="1" data-id="${p.id}">${esc(p.title)}</button>`).join('') || '<p class="meta">ยังไม่มีแม่แบบ — บันทึกได้จากการ์ดแผนในหน้าจัดการแผน</p>'}</details>
      <label class="opt" style="position:relative">${ic('up')}<b>นำเข้าจากไฟล์</b><span>ไฟล์ .json ที่ส่งออกจากระบบนี้</span><input type="file" accept="application/json" data-act="importplan" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div>`);
  }
  function startPlan(p) { PLANS.push(p); savePlan(p, { local: true }); closeSheet(); location.hash = `#/builder/${p.id}`; toast('สร้างร่างแผนแล้ว', 'ok'); }

  /* ---------- ตัวสร้างแผน 5 ขั้น ---------- */
  const BSTEPS = ['ข้อมูลแผน', 'ด้านการพัฒนา', 'เป้าหมายและตัวชี้วัด', 'แผนงานรายเดือน', 'ตรวจและเสนอ'];
  function planChecks(p) {
    const n = monthsSpan(p.start, p.end), c = [];
    c.push([!!(p.title && p.start && p.end && p.end > p.start), 'มีชื่อแผน วันเริ่ม และวันสิ้นสุด']);
    c.push([n >= 3 && n <= 36, `ระยะเวลา 3–36 เดือน (ตอนนี้ ${n} เดือน)`]);
    c.push([p.domains.length > 0, 'เลือกด้านการพัฒนาอย่างน้อย 1 ด้าน']);
    c.push([p.goals.length > 0 && p.goals.every(g => g.name && g.target), 'มีเป้าหมาย และทุกเป้าหมายมีชื่อและค่าเป้าหมาย (SMART)']);
    c.push([p.goals.length > 0 && p.goals.every(g => p.indicators.some(i => i.goal === g.id)), 'ทุกเป้าหมายมีตัวชี้วัดอย่างน้อย 1 ตัว']);
    c.push([p.indicators.length > 0 && p.indicators.every(i => i.name && (i.kind || i.type === 'done' || num(i.target) > 0)), 'ทุกตัวชี้วัดมีชื่อและค่าเป้าหมายเป็นตัวเลข']);
    c.push([p.indicators.every(i => i.kind || i.type === 'done' || !has(i.min) || num(i.min) <= num(i.target)), 'ค่าขั้นต่ำไม่เกินค่าเป้าหมาย']);
    c.push([p.milestones.length > 0 && p.milestones.every(m => m.date >= p.start && m.date <= p.end), 'มีจุดส่งงานสำคัญ และทุกจุดอยู่ในช่วงแผน']);
    return { list: c, ok: c.every(x => x[0]), warn: (p.tasks || []).length ? '' : 'ยังไม่มีงานรายเดือน (เสนอได้ แต่ความคืบหน้าจะคำนวณจากตัวชี้วัดแทน)' };
  }
  const fopt = (v, cur, label) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(label)}</option>`;
  function vBuilder(r) {
    const p = planById(r.arg);
    if (!p) return empty('layers', 'ไม่พบแผนนี้ <a href="#/plans">กลับหน้าจัดการแผน</a>');
    if (!['draft', 'changes'].includes(p.status)) return `<div class="card"><h1 class="h1">${esc(p.title)}</h1><p>แผนนี้อยู่ในสถานะ ${stBadge(p)} จึงแก้ในตัวสร้างแผนไม่ได้ ${['approved', 'active'].includes(pst(p)) ? 'หากต้องปรับระหว่างปีให้ใช้ <a href="#/revise?p=' + p.id + '">ปรับแผน</a> ซึ่งบันทึกเหตุผลและแจ้ง ผอ. รับทราบ' : ''}</p><a class="btn sec" href="#/plans">← จัดการแผน</a></div>`;
    const s = Math.max(1, Math.min(5, +(r.q.get('s') || 1))), lc = lastChange(p);
    const steps = `<nav class="wsteps" aria-label="ขั้นตอน">${BSTEPS.map((x, i) => `<a href="#/builder/${p.id}?s=${i + 1}" class="${i + 1 === s ? 'on' : i + 1 < s ? 'ok' : ''}"><b>${i + 1 < s ? '✓' : i + 1}</b><span>${x}</span></a>`).join('')}</nav>`;
    const nav = (last) => `<div class="btns bnav">${s > 1 ? `<a class="btn sec" href="#/builder/${p.id}?s=${s - 1}">← ย้อนกลับ</a>` : `<a class="btn sec" href="#/plans">ยกเลิก</a>`}<button class="btn saf">${last || 'บันทึกและไปต่อ →'}</button></div>`;
    let body = '';
    if (s === 1) {
      const n = monthsSpan(p.start, p.end), pr = p.profile;
      body = `<form class="card form" data-form="b1" data-id="${p.id}"><h2 class="h2">1. ข้อมูลแผน</h2>
        <label for="b-t">ชื่อแผน</label><input id="b-t" name="title" value="${esc(p.title)}" maxlength="80" required>
        <div class="row2"><div><label for="b-sh">ชื่อย่อ <span class="hint">(แสดงที่หัวแอป)</span></label><input id="b-sh" name="short" value="${esc(p.short)}" maxlength="20"></div><div><label for="b-sp">เกณฑ์ความสำเร็จของแผน (%)</label><input id="b-sp" name="successPct" type="number" min="50" max="100" value="${esc(p.successPct || 80)}"></div></div>
        <div class="row2"><div><label for="b-s">วันเริ่ม</label><input id="b-s" type="date" name="start" value="${esc(p.start)}" required></div><div><label for="b-e">วันสิ้นสุด</label><input id="b-e" type="date" name="end" value="${esc(p.end)}" required></div></div>
        <p class="meta">ระยะเวลา ${n} เดือน (กำหนดได้ 3–36 เดือน) · งานรายเดือนผูกกับ “เดือนที่ 1, 2, …” นับจากวันเริ่ม จึงเลื่อนวันได้โดยงานไม่หาย</p>
        <h3 class="h2" style="margin-top:16px">ข้อมูลประจำแผน <span class="r">บันทึกแยกต่อแผน</span></h3>
        <p class="meta" style="margin-top:-6px">ตำแหน่งหรือสถานศึกษาที่เปลี่ยนในอนาคต จะไม่กระทบรายงานของแผนเก่า</p>
        <label for="b-n">ชื่อ – ฉายา – นามสกุล</label><input id="b-n" name="p_name" value="${esc(pr.name)}" required>
        <div class="row2"><div><label for="b-ns">ชื่อที่ใช้ทักทาย</label><input id="b-ns" name="p_short" value="${esc(pr.short)}"></div><div><label for="b-po">ตำแหน่ง</label><input id="b-po" name="p_position" value="${esc(pr.position)}"></div></div>
        <label for="b-sc">สถานศึกษา</label><input id="b-sc" name="p_school" value="${esc(pr.school)}">
        <div class="row2"><div><label for="b-af">สังกัด</label><input id="b-af" name="p_affiliation" value="${esc(pr.affiliation)}"></div><div><label for="b-st">การศึกษา</label><input id="b-st" name="p_study" value="${esc(pr.study)}"></div></div>
        <label for="b-v">วิสัยทัศน์การพัฒนาตนเอง</label><textarea id="b-v" name="p_vision">${esc(pr.vision)}</textarea>
        <h3 class="h2" style="margin-top:16px">การวิเคราะห์ตนเอง (Personal SWOT) <span class="r">แสดงเป็นตาราง 4 ช่องที่หน้าหลัก</span></h3>
        <p class="meta" style="margin-top:-6px">พิมพ์ 1 ข้อต่อ 1 บรรทัด ระบบจะใส่รหัส S1, S2 … ให้อัตโนมัติ เพื่อใช้อ้างอิงในเป้าหมายแต่ละเรื่อง</p>
        <div class="row2">${'SWOT'.split('').map(k => `<div><label for="b-sw${k}">${k} – ${SWOT_META[k][0]}</label><textarea id="b-sw${k}" name="sw_${k}" rows="4">${esc(((p.swot || {})[k] || []).map(x => x[1]).join('\n'))}</textarea></div>`).join('')}</div>
        ${nav()}</form>`;
    } else if (s === 2) {
      body = `<form class="card form" data-form="b2" data-id="${p.id}"><h2 class="h2">2. เลือกด้านที่จะพัฒนาในแผนนี้</h2><p class="meta">เลือกได้ 1–5 ด้าน ตามที่ต้องการพัฒนาในปีนี้ แต่ละด้านมีสีประจำที่ใช้ทุกปี เพื่อให้แฟ้มผลงานหลายปีเทียบกันได้</p>
        <div class="domsel">${LIB.domains.map(d => `<label class="domc" style="--c:${d.color}"><input type="checkbox" name="dom" value="${d.id}" ${p.domains.includes(d.id) ? 'checked' : ''}><span><b>${esc(d.name)}</b><small>${esc(d.hint)}</small></span></label>`).join('')}</div>
        ${nav()}</form>`;
    } else if (s === 3) {
      const doms = p.domains.length ? p.domains : LIB.domains.map(d => d.id);
      body = `<form class="card form" data-form="b3" data-id="${p.id}"><h2 class="h2">3. เป้าหมายและตัวชี้วัด</h2>
        ${p.carryNote ? `<p class="banner">${ic('layers')}<span>ทิศทางที่ตั้งไว้เมื่อปิดแผนก่อน: “${esc(p.carryNote)}”</span></p>` : ''}
        <details class="hintbox"><summary>ตัวชี้วัด 4 แบบ</summary>${Object.keys(LIB.itypes).map(k => `<div><b>${LIB.itypes[k].label}</b> — ${LIB.itypes[k].tip}</div>`).join('')}<div class="meta">ค่าขั้นต่ำ: ถ้าไม่ถึงเป้าแต่ถึงขั้นต่ำ ผลจะเป็น “บรรลุขั้นต่ำ” · ค่าตั้งต้น: ใช้คำนวณความคืบหน้าของแบบค่าล่าสุดและแบบระดับ</div></details>
        ${p.goals.map((g, gi) => `<fieldset class="bgoal" style="--c:${domainOf(g.domain).color}"><legend>${tag(g.id)} เป้าหมายที่ ${gi + 1}</legend>
          <div class="row2"><div><label>ด้าน</label><select name="g.${gi}.domain">${doms.map(d => fopt(d, g.domain, domainOf(d).short)).join('')}</select></div><div><label>ชื่อเป้าหมาย (สั้น)</label><input name="g.${gi}.name" value="${esc(g.name)}" maxlength="40" required></div></div>
          <label>รายละเอียดเป้าหมาย</label><input name="g.${gi}.full" value="${esc(g.full)}" maxlength="200">
          <div class="row2"><div><label>ค่าเป้าหมาย (SMART)</label><textarea name="g.${gi}.target" maxlength="300">${esc(g.target)}</textarea></div><div><label>ขั้นต่ำที่ยอมรับได้</label><textarea name="g.${gi}.min" maxlength="300">${esc(g.min)}</textarea></div></div>
          <details class="hintbox" ${g.why || g.method ? 'open' : ''}><summary>รายละเอียดสำหรับหน้า “4 เรื่องที่พัฒนา” (ไม่บังคับ)</summary>
          <div class="row2"><div><label>ทำไมต้องพัฒนาเรื่องนี้</label><textarea name="g.${gi}.why" maxlength="500">${esc(g.why || '')}</textarea></div><div><label>อ้างอิง SWOT <span class="hint">เช่น W3 O3</span></label><input name="g.${gi}.swotRefs" value="${esc(g.swotRefs || '')}" maxlength="60"></div></div>
          <div class="row2"><div><label>วิธีการพัฒนา</label><textarea name="g.${gi}.method" maxlength="800">${esc(g.method || '')}</textarea></div><div><label>ประโยชน์ที่คาดว่าจะได้รับ <span class="hint">1 ข้อต่อบรรทัด</span></label><textarea name="g.${gi}.benefit" maxlength="600">${esc(g.benefit || '')}</textarea></div></div></details>
          <div class="meta" style="margin-top:10px;font-weight:700">ตัวชี้วัด</div>
          ${p.indicators.map((ind, k) => ind.goal !== g.id ? '' : ind.kind ? `<div class="brow"><div class="w2"><label>ชื่อตัวชี้วัด (แบบเดิม)</label><input name="i.${k}.name" value="${esc(ind.name)}"></div><div class="w2"><label>ค่าเป้าหมาย</label><input name="i.${k}.target" value="${esc(ind.target)}"></div><button type="button" class="icon-btn" data-act="brm" data-what="ind" data-k="${k}" title="ลบตัวชี้วัด">${ic('trash')}</button></div>` : `<div class="brow">
            <div class="w2"><label>ชื่อตัวชี้วัด${ind.carried_from ? ' <span class="chip st-none">ต่อเนื่อง</span>' : ''}</label><input name="i.${k}.name" value="${esc(ind.name)}" maxlength="120" required></div>
            <div><label>ชนิด</label><select name="i.${k}.type">${Object.keys(LIB.itypes).map(t => fopt(t, ind.type, LIB.itypes[t].label)).join('')}</select></div>
            <div><label>หน่วย</label><input name="i.${k}.unit" value="${esc(ind.unit)}" maxlength="30"></div>
            <div><label>ค่าตั้งต้น</label><input name="i.${k}.baseline" value="${esc(ind.baseline)}" inputmode="decimal"></div>
            <div><label>ค่าเป้าหมาย</label><input name="i.${k}.target" value="${esc(ind.target)}" inputmode="decimal"></div>
            <div><label>ขั้นต่ำ</label><input name="i.${k}.min" value="${esc(ind.min)}" inputmode="decimal"></div>
            <div class="w2"><label>ที่มาของค่า</label><select name="i.${k}.source">${Object.keys(LIB.sources).map(x => fopt(x, ind.source || '', LIB.sources[x])).join('')}</select></div>
            <button type="button" class="icon-btn" data-act="brm" data-what="ind" data-k="${k}" title="ลบตัวชี้วัด">${ic('trash')}</button></div>`).join('')}
          <div class="btns"><button type="button" class="btn sec sm" data-act="badd" data-what="ind" data-g="${esc(g.id)}">${ic('plus')} เพิ่มตัวชี้วัด</button><button type="button" class="btn danger sm" data-act="brm" data-what="goal" data-k="${gi}">ลบเป้าหมายนี้</button></div></fieldset>`).join('')}
        <div class="btns"><button type="button" class="btn sec" data-act="badd" data-what="goal">${ic('plus')} เพิ่มเป้าหมาย</button></div>
        ${nav()}</form>`;
    } else if (s === 4) {
      const n = monthsSpan(p.start, p.end), gopts = cur => fopt('ALL', cur, 'รวม') + p.goals.map(g => fopt(g.id, cur, g.id + ' ' + g.name)).join('');
      const mlab = i => { const d = parse(p.start); d.setDate(1); d.setMonth(d.getMonth() + i); return d.toLocaleDateString('th-TH', { month: 'short', year: '2-digit' }); };
      body = `<form class="card form" data-form="b4" data-id="${p.id}"><h2 class="h2">4. จุดส่งงานสำคัญและแผนงานรายเดือน</h2>
        <h3 class="h2" style="margin-top:8px">${ic('star')}จุดส่งงานสำคัญ ★</h3><p class="meta" style="margin-top:-6px">ระบบเตือนล่วงหน้า 7 วัน และ 1 วัน ก่อนถึงกำหนด</p>
        ${p.milestones.map((m, k) => `<div class="brow"><div><label>กำหนด</label><input type="date" name="m.${k}.date" value="${esc(m.date)}" min="${p.start}" max="${p.end}" required></div><div><label>เป้าหมาย</label><select name="m.${k}.goal">${gopts(m.goal)}</select></div><div class="w3"><label>งาน</label><input name="m.${k}.title" value="${esc(m.title)}" maxlength="150" required></div><button type="button" class="icon-btn" data-act="brm" data-what="ms" data-k="${k}" title="ลบ">${ic('trash')}</button></div>`).join('')}
        <div class="btns"><button type="button" class="btn sec sm" data-act="badd" data-what="ms">${ic('plus')} เพิ่มจุดส่งงาน</button></div>
        <h3 class="h2" style="margin-top:18px">${ic('cal')}งานรายเดือน <span class="r">${(p.tasks || []).length} งาน</span></h3>
        ${Array.from({ length: n }, (_, i) => { const ts = (p.tasks || []).map((t, k) => [t, k]).filter(x => x[0].m === i); return `<details class="mon" ${ts.length ? '' : ''}><summary><b>เดือนที่ ${i + 1}</b> · ${mlab(i)} <span class="meta">${ts.length} งาน</span></summary>
          <label>หัวข้อของเดือน <span class="hint">(ไม่บังคับ)</span></label><input name="mt.${i}" value="${esc((p.monthTitles || [])[i] || '')}" maxlength="80">
          ${ts.map(([t, k]) => `<div class="brow"><input type="hidden" name="t.${k}.m" value="${i}"><div><label>เป้าหมาย</label><select name="t.${k}.g">${gopts(t.g)}</select></div><div class="w3"><label>งาน</label><input name="t.${k}.t" value="${esc(t.t)}" maxlength="300"></div><button type="button" class="icon-btn" data-act="brm" data-what="task" data-k="${k}" title="ลบ">${ic('trash')}</button></div>`).join('')}
          <button type="button" class="btn sec sm" data-act="badd" data-what="task" data-m="${i}">${ic('plus')} เพิ่มงานในเดือนนี้</button></details>`; }).join('')}
        <h3 class="h2" style="margin-top:18px">เครื่องมือบันทึกที่ใช้ในแผนนี้</h3>
        <div class="modsel">${Object.keys(LIB.modules).map(k => `<label class="sw"><input type="checkbox" name="mod" value="${k}" ${p.modules && num(p.modules[k]) ? 'checked' : ''}> ${LIB.modules[k]}</label>`).join('')}</div>
        ${nav()}</form>`;
    } else {
      const ck = planChecks(p);
      body = `<section class="card"><h2 class="h2">5. ตรวจความครบถ้วนและเสนอผู้อำนวยการ</h2>
        <ul class="checks">${ck.list.map(c => `<li class="${c[0] ? 'ok' : 'no'}">${c[0] ? '✓' : '✗'} ${esc(c[1])}</li>`).join('')}${ck.warn ? `<li class="wa">! ${esc(ck.warn)}</li>` : ''}</ul></section>
        <section class="card"><h2 class="h2">${esc(p.title)} <span class="r">${thDate(p.start)} – ${thDate(p.end)}</span></h2>${planSummaryHTML(p)}</section>
        <div class="btns bnav"><a class="btn sec" href="#/builder/${p.id}?s=4">← ย้อนกลับ</a><a class="btn sec" href="#/plans">บันทึกร่างไว้ก่อน</a><a class="btn sec" href="#/memo/${p.id}">${ic('print')} ดูบันทึกข้อความ</a><button class="btn saf" data-act="propose" data-id="${p.id}" ${ck.ok ? '' : 'disabled'}>${ic('check')} เสนอผู้อำนวยการ</button></div>
        ${ck.ok ? '' : '<p class="meta">แก้รายการที่มีเครื่องหมาย ✗ ก่อน จึงจะเสนอได้</p>'}`;
    }
    return `<div class="bhead"><h1 class="h1">${p.status === 'changes' ? 'แก้ไขแผนตามข้อเสนอ' : 'ตัวสร้างแผน'} · ${esc(p.title)}</h1>${stBadge(p)}</div>
      ${p.status === 'changes' && lc ? `<p class="warn">ข้อเสนอของผู้อำนวยการ (${thDate(lc.date)}): ${esc(lc.comment || '–')}</p>` : ''}${steps}${body}`;
  }
  /* อ่านค่าจากฟอร์มของตัวสร้างแผนกลับเข้าแผน (ใช้ทั้งตอนกดไปต่อ และก่อนเพิ่ม/ลบแถว) */
  function harvest(f, p) {
    const fd = new FormData(f), g = k => fd.get(k), step = f.dataset.form;
    if (step === 'b1') {
      ['title', 'short', 'start', 'end'].forEach(k => (p[k] = String(g(k) || '').trim()));
      p.successPct = Math.max(50, Math.min(100, num(g('successPct')) || 80));
      ['name', 'short', 'position', 'school', 'affiliation', 'study', 'vision'].forEach(k => (p.profile[k] = String(g('p_' + k) || '').trim()));
      p.swot = {}; 'SWOT'.split('').forEach(k => (p.swot[k] = String(g('sw_' + k) || '').split('\n').map(x => x.trim()).filter(Boolean).map((x, i) => [k + (i + 1), x])));
      const n = monthsSpan(p.start, p.end); p.tasks = (p.tasks || []).filter(t => t.m < n);
    } else if (step === 'b2') {
      p.domains = fd.getAll('dom');
    } else if (step === 'b3') {
      p.goals.forEach((x, i) => ['domain', 'name', 'full', 'target', 'min', 'why', 'swotRefs', 'method', 'benefit'].forEach(k => { const v = g(`g.${i}.${k}`); if (v != null) x[k] = String(v).trim(); }));
      p.indicators.forEach((x, k) => {
        if (x.kind) { ['name', 'target'].forEach(f2 => { const v = g(`i.${k}.${f2}`); if (v != null) x[f2] = String(v).trim(); }); return; }
        ['name', 'type', 'unit', 'baseline', 'target', 'min', 'source'].forEach(f2 => { const v = g(`i.${k}.${f2}`); if (v != null) x[f2] = String(v).trim(); });
        ['baseline', 'target', 'min'].forEach(f2 => { if (x[f2] !== '' && !isNaN(Number(x[f2]))) x[f2] = Number(x[f2]); });
      });
    } else if (step === 'b4') {
      p.milestones.forEach((x, k) => ['date', 'goal', 'title'].forEach(f2 => { const v = g(`m.${k}.${f2}`); if (v != null) x[f2] = String(v).trim(); }));
      (p.tasks || []).forEach((x, k) => { const gv = g(`t.${k}.g`), tv = g(`t.${k}.t`); if (gv != null) x.g = gv; if (tv != null) x.t = String(tv).trim(); });
      p.tasks = (p.tasks || []).filter(t => t.t);
      const n = monthsSpan(p.start, p.end); p.monthTitles = Array.from({ length: n }, (_, i) => String(g('mt.' + i) || '').trim());
      const mods = fd.getAll('mod'); p.modules = {}; mods.forEach(m => (p.modules[m] = 1));
    }
  }
  function builderEdit(b) {
    const f = $('form[data-form^="b"]'), p = planById(f ? f.dataset.id : route().arg); if (!p) return;
    if (f) harvest(f, p);
    const w = b.dataset.what, k = +b.dataset.k, nid = pre => { let i = 1; const ids = new Set([].concat(p.goals, p.indicators, p.milestones, p.tasks || []).map(x => x.id)); while (ids.has(pre + i)) i++; return pre + i; };
    if (b.dataset.act === 'badd') {
      if (w === 'goal') { const used = p.goals.map(x => x.domain), d = p.domains.find(x => !used.includes(x)) || p.domains[0] || 'd1'; p.goals.push({ id: nid('G'), domain: d, name: '', full: '', target: '', min: '' }); }
      if (w === 'ind') p.indicators.push({ id: nid('i'), goal: b.dataset.g, name: '', type: 'count', unit: '', baseline: '', target: '', min: '', source: '' });
      if (w === 'ms') p.milestones.push({ id: nid(p.id + '-m'), date: p.start, goal: p.goals[0] ? p.goals[0].id : 'ALL', title: '' });
      if (w === 'task') { p.tasks = p.tasks || []; p.tasks.push({ id: nid(p.id + '-t'), m: +b.dataset.m, g: p.goals[0] ? p.goals[0].id : 'ALL', t: 'งานใหม่' }); }
    } else {
      if (w === 'goal') { if (!confirm('ลบเป้าหมายนี้ พร้อมตัวชี้วัดของเป้าหมาย?')) return; const gid = p.goals[k].id; p.goals.splice(k, 1); p.indicators = p.indicators.filter(x => x.goal !== gid); }
      if (w === 'ind') p.indicators.splice(k, 1);
      if (w === 'ms') p.milestones.splice(k, 1);
      if (w === 'task') p.tasks.splice(k, 1);
    }
    savePlan(p, { local: true });
    const open = $$('details.mon[open]').map(d => $$('details.mon').indexOf(d));
    const y = window.scrollY; render(); window.scrollTo(0, y);
    if (w === 'task' && b.dataset.act === 'badd') open.push(+b.dataset.m);
    open.forEach(i => { const d = $$('details.mon')[i]; if (d) d.open = true; });
  }

  /* ---------- ปรับแผนระหว่างปี ---------- */
  function saveRevision(f) {
    const fd = new FormData(f), g = k => fd.get(k), ch = [], p = P;
    const n = v => String(v == null ? '' : v).trim();
    p.indicators.forEach(ind => {
      if (ind.kind) {
        const t = n(g('tt.' + ind.id)); if (t && t !== ind.target) { ch.push(`ตัวชี้วัด “${ind.name}”: ${ind.target} → ${t}`); ind.target = t; }
        const v = g('tv.' + ind.id); if (v != null && n(v) !== '' && num(v) !== num(ind.goalVal)) { ch.push(`ค่าเป้าหมายตัวเลข “${ind.name}”: ${ind.goalVal} → ${num(v)}`); ind.goalVal = num(v); }
        return;
      }
      if (ind.type === 'done') return;
      const t = g('tg.' + ind.id), m = g('mn.' + ind.id);
      if (t != null && n(t) !== '' && num(t) !== num(ind.target)) { ch.push(`เป้าหมาย “${ind.name}”: ${fmt(num(ind.target))} → ${fmt(num(t))} ${ind.unit || ''}`.trim()); ind.target = num(t); }
      if (m != null && n(m) !== n(ind.min)) { ch.push(`ขั้นต่ำ “${ind.name}”: ${has(ind.min) ? fmt(num(ind.min)) : '–'} → ${n(m) === '' ? '–' : fmt(num(m))}`); ind.min = n(m) === '' ? '' : num(m); }
    });
    p.milestones.forEach(ms => {
      const d = n(g('md.' + ms.id)), t = n(g('mt.' + ms.id));
      if (d && d !== ms.date) { ch.push(`เลื่อนกำหนด “${ms.title}”: ${thDate(ms.date)} → ${thDate(d)}`); ms.date = d; }
      if (t && t !== ms.title) { ch.push(`แก้ชื่องาน “${ms.title}” → “${t}”`); ms.title = t; }
    });
    [0, 1, 2].forEach(i => { const t = n(g('nt.' + i)); if (t) { const m = num(g('nm.' + i)); p.tasks = (p.tasks || []).concat([{ id: uid(p.id + '-t'), m, g: g('ng.' + i), t }]); ch.push(`เพิ่มงานเดือน${monthLabel(m)}: ${t}`); } });
    if (!ch.length) { toast('ยังไม่มีรายการที่เปลี่ยน', 'err'); return false; }
    const v = String(p.version || '1.0').split('.'), ver = v[0] + '.' + (num(v[1]) + 1);
    p.version = ver; p.revisions = (p.revisions || []).concat([{ ver, date: todayIso(), reason: n(g('reason')), changes: ch, ack: '' }]);
    savePlan(p); toast(`บันทึกการปรับแผน ฉบับ ${ver} แล้ว`, 'ok'); return true;
  }

  /* ---------- ปิดแผน 3 ขั้น ---------- */
  const closeKey = () => 'viriya-close-' + curId;
  function closeSubmit(kind, f) {
    const fd = new FormData(f), cd = store.get(closeKey(), { over: {}, note: {}, reflect: {}, next: '', carry: null });
    if (kind === 'close1') { P.indicators.forEach(ind => { const v = fd.get('r.' + ind.id); if (v) { if (v !== evalInd(ind)) cd.over[ind.id] = v; else delete cd.over[ind.id]; } cd.note[ind.id] = String(fd.get('n.' + ind.id) || '').trim(); }); store.set(closeKey(), cd); location.hash = '#/close?s=2'; return; }
    if (kind === 'close2') { [1, 2, 3, 4].forEach(i => (cd.reflect['q' + i] = String(fd.get('q' + i) || '').trim())); cd.next = String(fd.get('next') || '').trim(); store.set(closeKey(), cd); location.hash = '#/close?s=3'; return; }
    cd.carry = fd.getAll('carry'); store.set(closeKey(), cd);
    if (!confirm(`ยืนยันปิด${P.short || P.title}? หลังปิดแล้วจะปรับแผนไม่ได้`)) return;
    const results = {}; let pass = 0, met = 0;
    P.indicators.forEach(ind => { const v = indicator(ind), auto = evalInd(ind), res = cd.over[ind.id] || auto; results[ind.id] = { cur: v.cur, v: v.v == null ? null : v.v, auto, res, note: cd.note[ind.id] || '' }; if (res !== 'not') pass++; if (res === 'met') met++; });
    const total = P.indicators.length, pct = total ? Math.round(pass / total * 100) : 0, miss = minMiss(i => results[i.id].res);
    P.closure = { miss, date: todayIso(), results, pass, met, total, pct, success: pct >= (P.successPct || 80) && !miss.length, reflect: cd.reflect, next: cd.next, carry: cd.carry, evidence: db.evidence.length };
    P.status = 'closed'; savePlan(P); store.del(closeKey()); confetti(); toast('ปิดแผนเรียบร้อย อนุโมทนา!', 'ok'); location.hash = '#/close';
  }

  /* ---------- แฟ้มผลงานหลายปี ---------- */
  function portfolioData() {
    const ps = allPlans().filter(p => !['draft', 'template'].includes(pst(p))).sort((a, b) => String(a.start).localeCompare(String(b.start)));
    const rows = ps.map(p => Object.assign({ p }, withPlan(p.id, () => ({ ov: overall(), ev: db.evidence.length, met: P.indicators.filter(i => isMet(i)).length, vals: Object.fromEntries(P.indicators.map(i => [i.series_key || i.id, { name: i.name, cur: indicator(i).cur }])) }))));
    const series = {}; rows.forEach(r => Object.keys(r.vals).forEach(k => { (series[k] = series[k] || {})[r.p.id] = r.vals[k]; }));
    const multi = Object.keys(series).filter(k => Object.keys(series[k]).length > 1);
    return { ps, rows, series, multi };
  }
  function vPortfolio() {
    const d = portfolioData();
    return printBar('แฟ้มผลงานการพัฒนาตนเองหลายปี', `${d.ps.length} แผน · เชื่อมผลตัวชี้วัดข้ามปีด้วยรหัสชุดข้อมูล`, '<a class="btn sec" href="#/plans">← จัดการแผน</a>') + `
      <div class="tl">${d.rows.map(r => { const p = r.p, c = p.closure; return `<article class="card tli"><div class="pc-h"><div style="flex:1"><h3>${esc(p.title)}</h3><div class="meta">${thDate(p.start)} – ${thDate(p.end)} · ฉบับ ${esc(p.version || '1.0')}</div></div>${stBadge(p)}</div>
        <div class="doms">${(p.domains || []).map(x => { const D = domainOf(x); return `<span class="dom-chip" style="--c:${D.color}">${esc(D.short)}</span>`; }).join('')}</div>
        <div class="tiles"><div><b>${c ? c.pct + '%' : Math.round(r.ov * 100) + '%'}</b><span>${c ? 'ตัวชี้วัดผ่าน' : 'ความคืบหน้า'}</span></div><div><b>${c ? c.pass + '/' + c.total : r.met + '/' + p.indicators.length}</b><span>${c ? 'ผ่านเกณฑ์' : 'ถึงเป้าแล้ว'}</span></div><div><b>${r.ev}</b><span>หลักฐาน</span></div><div><b>${(p.revisions || []).length}</b><span>ปรับแผน</span></div></div>
        ${c ? `<p class="meta">${c.success ? '✓ บรรลุเป้าหมายของแผน' : 'ยังไม่บรรลุเกณฑ์ของแผน'}${c.next ? ' · ทิศทางต่อไป: ' + esc(c.next) : ''}</p>` : ''}</article>`; }).join('')}</div>
      <section class="card"><h2 class="h2">ด้านที่พัฒนาในแต่ละแผน</h2><div class="scroll-x"><table class="kv"><tr><th>ด้าน</th>${d.ps.map(p => `<th>${planName(p)}</th>`).join('')}</tr>${LIB.domains.map(D => `<tr><td><span class="dot" style="background:${D.color}"></span>${esc(D.short)}</td>${d.ps.map(p => `<td>${(p.domains || []).includes(D.id) ? '✓' : ''}</td>`).join('')}</tr>`).join('')}</table></div></section>
      <section class="card"><h2 class="h2">ตัวชี้วัดต่อเนื่องข้ามแผน</h2>${d.multi.length ? `<div class="scroll-x"><table class="kv"><tr><th>ตัวชี้วัด</th>${d.ps.map(p => `<th>${planName(p)}</th>`).join('')}</tr>${d.multi.map(k => { const any = Object.values(d.series[k])[0]; return `<tr><td>${esc(any.name)}</td>${d.ps.map(p => `<td>${d.series[k][p.id] ? esc(d.series[k][p.id].cur) : '–'}</td>`).join('')}</tr>`; }).join('')}</table></div>` : '<p class="meta">จะแสดงเมื่อมีแผนที่ต่อยอดจากแผนเดิมตั้งแต่ 2 แผนขึ้นไป</p>'}</section>`;
  }
  function portfolioHTML() {
    const d = portfolioData();
    return `<section class="paper"><h1>แฟ้มผลงานการพัฒนาตนเองรายบุคคล</h1><p class="c" style="text-indent:0;text-align:center">${esc(P.profile.name)} · ข้อมูล ณ ${thFull(todayIso())}</p>
      <table><tr><th>แผน</th><th style="width:28%">ระยะเวลา</th><th style="width:16%">สถานะ</th><th style="width:18%">ผลตัวชี้วัด</th><th style="width:10%">หลักฐาน</th></tr>${d.rows.map(r => `<tr><td>${esc(r.p.title)}</td><td>${thDate(r.p.start)} – ${thDate(r.p.end)}</td><td class="c">${LIB.status[pst(r.p)][0]}</td><td class="c">${r.p.closure ? `ผ่าน ${r.p.closure.pass}/${r.p.closure.total} (${r.p.closure.pct}%)` : `ถึงเป้า ${r.met}/${r.p.indicators.length}`}</td><td class="c">${r.ev}</td></tr>`).join('')}</table>
      ${d.multi.length ? `<h2>ตัวชี้วัดต่อเนื่องข้ามแผน</h2><table><tr><th>ตัวชี้วัด</th>${d.ps.map(p => `<th>${planName(p)}</th>`).join('')}</tr>${d.multi.map(k => `<tr><td>${esc(Object.values(d.series[k])[0].name)}</td>${d.ps.map(p => `<td class="c">${d.series[k][p.id] ? esc(d.series[k][p.id].cur) : '–'}</td>`).join('')}</tr>`).join('')}</table>` : ''}</section>`;
  }

  /* ---------- ตัวจัดเส้นทาง ---------- */
  function route() {
    const h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?');
    const path = i < 0 ? h : h.slice(0, i), parts = path.split('/');
    return { name: parts[0] || 'home', arg: parts[1], q: new URLSearchParams(i < 0 ? '' : h.slice(i + 1)) };
  }
  /* ---------- คู่มือการใช้งาน (ภาพจริง + กรอบ + ลูกศร + เลขกำกับ) ---------- */
  const nic = n => `<svg class="i" aria-hidden="true"><use href="#${n}"/></svg>`;
  function gfig(id, alt) {
    const S = (window.GUIDE_SHOTS || {})[id]; if (!S) return '';
    const W = S.w, H = S.h, k = W / H, sw = W / 330, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    let svg = '', tags = '';
    S.m.forEach((m, i) => {
      if (!m) return; const n = i + 1, [x, y, w, h] = m, cx = x + w / 2, cy = y + h / 2;
      const big = w > 55 || (w > 30 && h > 40), dx = 7, dy = 7 * k;
      let bx, by, ex, ey;
      if (big) { bx = x + 1.2; by = y + 1.2 * k; }
      else if (y + h < 14 && h < 12) { bx = cx; by = y + h + dy; ex = cx; ey = y + h; }
      else if (y > 84 && h < 12) { bx = cx; by = y - dy; ex = cx; ey = y; }
      else if (cx < 38) { bx = x + w + dx; by = cy; ex = x + w; ey = cy; }
      else if (cx > 62) { bx = x - dx; by = cy; ex = x; ey = cy; }
      else if (y > 14 * Math.min(1, k)) { bx = cx; by = y - dy; ex = cx; ey = y; }
      else { bx = cx; by = y + h + dy; ex = cx; ey = y + h; }
      bx = cl(bx, 2.5, 97.5); by = cl(by, 2.5 * k, 100 - 2.5 * k);
      const X = v => (v * W / 100).toFixed(1), Y = v => (v * H / 100).toFixed(1);
      svg += `<g class="gbx" data-gn="${n}"><rect class="gbx-u" x="${X(x)}" y="${Y(y)}" width="${X(w)}" height="${Y(h)}" rx="${(sw * 2.4).toFixed(1)}" stroke-width="${(sw * 2.2).toFixed(1)}"/><rect class="gbx-r" x="${X(x)}" y="${Y(y)}" width="${X(w)}" height="${Y(h)}" rx="${(sw * 2.4).toFixed(1)}" stroke-width="${(sw * 1.1).toFixed(1)}"/>`
        + (ex != null ? `<line class="gar-u" x1="${X(bx)}" y1="${Y(by)}" x2="${X(ex)}" y2="${Y(ey)}" stroke-width="${(sw * 2.2).toFixed(1)}"/><line class="gar" x1="${X(bx)}" y1="${Y(by)}" x2="${X(ex)}" y2="${Y(ey)}" stroke-width="${(sw * 1.1).toFixed(1)}" marker-end="url(#gah-${esc(id)})"/>` : '') + '</g>';
      tags += `<button type="button" class="gb" data-gn="${n}" style="left:${bx.toFixed(2)}%;top:${(by / 1).toFixed(2)}%" aria-label="ข้อ ${n}">${n}</button>`;
    });
    return `<div class="gfw${W > H ? ' wide' : ''}"><figure class="gfig" style="--ar:${W}/${H}"><img src="assets/guide/${esc(id)}.jpg" width="${W}" height="${H}" loading="lazy" alt="${esc(alt)}">
      <svg class="gsvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><marker id="gah-${esc(id)}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#E3B54F" stroke="#0C2149" stroke-width="1"/></marker></defs>${svg}</svg>${tags}</figure></div>${W > H ? '<p class="gswipe">เลื่อนภาพไปทางซ้าย–ขวาได้ · แตะข้อด้านล่างเพื่อดูกรอบในภาพ</p>' : ''}`;
  }
  /* ---------- คู่มือรุ่น 3: อ่านทีละบท + สปอตไลต์ทีละจุดบนภาพจริง ---------- */
  const GREAD = 'viriya-guide-read';
  const gRead = () => store.get(GREAD, []);
  function gSpot(c, k) {
    const S = (window.GUIDE_SHOTS || {})[c.shot]; if (!S) return '';
    const W = S.w, H = S.h, X = v => (v * W / 100).toFixed(1), Y = v => (v * H / 100).toFixed(1), u = W / 330;
    const m = k > 0 ? S.m[k - 1] : null;
    let hole = '', ring = '', badge = '';
    if (m) {
      const [x, y, w, h] = m, p = 0.8;
      hole = `<rect x="${X(x - p)}" y="${Y(y - p)}" width="${X(w + 2 * p)}" height="${Y(h + 2 * p)}" rx="${(u * 3).toFixed(1)}" fill="#000"/>`;
      ring = `<rect class="gs-ring" x="${X(x - p)}" y="${Y(y - p)}" width="${X(w + 2 * p)}" height="${Y(h + 2 * p)}" rx="${(u * 3).toFixed(1)}" stroke-width="${(u * 1.6).toFixed(1)}"/>`;
      const bx = Math.min(96, Math.max(3, x - 0.5)), by = Math.max(3, y - 0.5);
      badge = `<span class="gs-badge" style="left:${bx}%;top:${by}%">${k}</span>`;
    }
    return `<figure class="gs-fig${W > H * 1.15 ? ' wide' : ''}" style="--ar:${W}/${H}"><img src="assets/guide/${esc(c.shot)}.jpg" width="${W}" height="${H}" alt="ภาพหน้าจอ: ${esc(c.title)}" loading="lazy">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="gsm"><rect width="${W}" height="${H}" fill="#fff"/>${hole}</mask></defs>
        ${m ? `<rect class="gs-dim" width="${W}" height="${H}" mask="url(#gsm)"/>${ring}` : ''}</svg>${badge}</figure>`;
  }
  function gStage(ci, k) {
    const C = window.GUIDE.chapters, c = C[ci], n = c.steps.length, s = k > 0 ? c.steps[k - 1] : null;
    return `<div class="gs-wrap${c.tall ? ' tall' : ''}">${gSpot(c, k)}
      <div class="gs-cap" aria-live="polite">
        ${s ? `<div class="gs-k">จุดที่ ${k} จาก ${n}</div><h3>${esc(s[0])}</h3><p>${esc(s[1])}</p>` : `<div class="gs-k">ภาพรวมของบทนี้</div><h3>${esc(c.title)}</h3><p>${esc(c.lead)}</p><p class="meta">กด “เริ่มดูทีละจุด” แล้วกรอบทองจะพาไปทีละจุด</p>`}
        <div class="gs-dots">${c.steps.map((_, j) => `<button type="button" data-act="gstep" data-k="${j + 1}" class="${j + 1 === k ? 'on' : ''}" aria-label="จุดที่ ${j + 1}">${j + 1}</button>`).join('')}</div>
        <div class="gs-nav"><button class="btn sec sm" data-act="gstep" data-k="${Math.max(0, k - 1)}" ${k ? '' : 'disabled'}>← ก่อนหน้า</button>
          ${k < n ? `<button class="btn saf" data-act="gstep" data-k="${k + 1}">${k ? 'ถัดไป →' : 'เริ่มดูทีละจุด →'}</button>` : (C[ci + 1] ? `<a class="btn saf" href="#/guide/${ci + 2}">บทต่อไป →</a>` : `<a class="btn saf" href="#/guide">จบคู่มือ ✓</a>`)}</div>
      </div></div>`;
  }
  let gK = 0, gCh = -1;
  function vGuide(r) {
    const G = window.GUIDE; if (!G) return empty('doc', 'ไม่พบไฟล์คู่มือ');
    const C = G.chapters, read = gRead(), pct = Math.round(read.filter(id => C.some(c => c.id === id)).length / C.length * 100);
    const ci = r.arg && !isNaN(+r.arg) ? Math.max(0, Math.min(C.length - 1, +r.arg - 1)) : -1;
    const parts = G.parts.map(p => [p, C.map((c, i) => [c, i]).filter(x => x[0].part === p[0])]);
    const rail = `<nav class="g-rail" aria-label="บทในคู่มือ"><a class="g-home${ci < 0 ? ' on' : ''}" href="#/guide">${nic('n-guide')}เริ่มต้น</a>
      <div class="g-prog"><div class="bar"><i style="width:${pct}%"></i></div><small>อ่านแล้ว ${pct}%</small></div>
      ${parts.map(([p, cs]) => `<div class="g-part"><b>${esc(p[1])}</b>${cs.map(([c, i]) => `<a href="#/guide/${i + 1}" class="${i === ci ? 'on' : ''} ${read.includes(c.id) ? 'rd' : ''}"><em>${read.includes(c.id) ? '✓' : i + 1}</em><span>${esc(c.title)}</span></a>`).join('')}</div>`).join('')}
      <a href="#/guide/faq" class="${r.arg === 'faq' ? 'on' : ''}"><em>?</em><span>คำถามที่พบบ่อย</span></a></nav>`;
    if (r.arg === 'faq') return `<div class="g3">${rail}<div class="g-main"><section class="card gfaq"><h1 class="h1">คำถามที่พบบ่อย</h1>${G.faq.map(f => `<details><summary>${esc(f[0])}</summary><p>${esc(f[1])}</p></details>`).join('')}</section></div></div>`;
    if (ci < 0) {
      const I = G.intro;
      return `<div class="g3">${rail}<div class="g-main">
        <section class="g-cover"><div class="g-cover-t"><span class="g-cover-k">คู่มือการใช้งาน · ${C.length} บท</span><h1>${esc(I.title)}</h1><p>${esc(I.lead)}</p>
          <div class="btns"><a class="btn saf" href="#/guide/${Math.max(1, C.findIndex(c => !read.includes(c.id)) + 1)}">${pct ? 'อ่านต่อ →' : 'เริ่มบทที่ 1 →'}</a><button class="btn sec" data-act="tour" data-route="home">${nic('n-guide')}ลองพาชมบนหน้าจริง</button></div></div>
          <div class="g-what"><b>เว็บนี้คืออะไร?</b><p>${esc(I.what)}</p></div></section>
        <h2 class="sec-t">กิจวัตร 4 อย่าง</h2>
        <div class="g-routine">${I.routine.map((x, i) => `<div style="--d:${i * 80}ms"><span>${nic(x[0])}</span><b>${esc(x[1])}</b><small>${esc(x[2])}</small></div>`).join('')}</div>
        <h2 class="sec-t">เลือกบทที่อยากอ่าน</h2>
        ${parts.map(([p, cs]) => `<section class="g-pgrid"><h3><i>${esc(p[0])}</i>${esc(p[1])}</h3><div>${cs.map(([c, i]) => `<a class="g-tile ${read.includes(c.id) ? 'rd' : ''}" href="#/guide/${i + 1}"><img src="assets/guide/${esc(c.shot)}.jpg" alt="" loading="lazy"><span><em>บทที่ ${i + 1}${read.includes(c.id) ? ' · อ่านแล้ว ✓' : ''}</em>${esc(c.title)}</span></a>`).join('')}</div></section>`).join('')}
      </div></div>`;
    }
    const c = C[ci];
    if (gCh !== ci) { gCh = ci; gK = 0; }
    if (!read.includes(c.id)) store.set(GREAD, read.concat(c.id));
    return `<div class="g3">${rail}<div class="g-main">
      <header class="g-head"><span class="g-no">${ci + 1}</span><div><span class="g-k">บทที่ ${ci + 1} จาก ${C.length} · ${esc((G.parts.find(p => p[0] === c.part) || ['', ''])[1])}</span><h1>${esc(c.title)}</h1></div>
        <div class="g-head-a"><a class="btn sec sm" href="#/${esc(c.route)}" data-act="tryroute" data-route="${esc(c.route)}">${nic('n-send')}ไปที่หน้านี้จริง</a></div></header>
      <p class="g-lead">${esc(c.lead)}</p>
      <div id="gstage">${gStage(ci, gK)}</div>
      ${c.try ? `<div class="gtry"><b>${nic('n-send')} ลองทำดู</b><ol>${c.try.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}
      ${c.tip ? `<div class="gtip">${ic('star')}<div><b>จำง่าย ๆ</b> ${esc(c.tip)}</div></div>` : ''}
      <div class="g-pn">${ci ? `<a href="#/guide/${ci}" class="g-pv"><small>← บทก่อน</small>${esc(C[ci - 1].title)}</a>` : '<span></span>'}${C[ci + 1] ? `<a href="#/guide/${ci + 2}" class="g-nx"><small>บทต่อไป →</small>${esc(C[ci + 1].title)}</a>` : '<a href="#/guide/faq" class="g-nx"><small>ต่อไป →</small>คำถามที่พบบ่อย</a>'}</div>
    </div></div>`;
  }
  function gGo(k) {
    const ci = gCh, c = window.GUIDE.chapters[ci]; if (!c) return;
    gK = Math.max(0, Math.min(c.steps.length, k)); const st = $('#gstage'); if (st) st.innerHTML = gStage(ci, gK);
  }
  document.addEventListener('keydown', e => {
    if (route().name !== 'guide' || !$('#gstage') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { gGo(gK + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { gGo(gK - 1); e.preventDefault(); }
  });


  const VIEWS = { guide: vGuide, home: vHome, goals: vGoals, plan: vSubmit, submit: vSubmit, calendar: vCalendar, log: vLog, evidence: vEvidence, director: vDirector, dashboard: vDashboard, peer: vPeer, profile: vProfile, report: vReport, plans: vPlans, builder: vBuilder, memo: vMemo, endreport: vEndReport, revise: vRevise, close: vClose, portfolio: vPortfolio, videos: vVideos, compare: vCompare, model: vModel, docs: vDocs };
  const TITLES = { guide: 'คู่มือการใช้งาน', home: 'หน้าหลัก', goals: '4 เรื่องที่พัฒนา', plan: 'ส่งงาน', submit: 'ส่งงาน', calendar: 'ปฏิทินและบันทึก', log: 'ปฏิทินและบันทึก', dashboard: 'รายงานและผล', evidence: 'หลักฐาน', director: 'มุมผู้บริหาร', peer: 'แบบสะท้อนการนำ', profile: 'โปรไฟล์', report: 'รายงานความก้าวหน้า', plans: 'จัดการแผน', builder: 'ตัวสร้างแผน', memo: 'บันทึกข้อความเสนอแผน', endreport: 'รายงานสิ้นแผน', revise: 'ปรับแผน', close: 'ปิดแผน', portfolio: 'แฟ้มผลงาน', videos: 'วิดีโอรายงาน', compare: 'ก่อน–หลังพัฒนา', model: 'โมเดลและโจทย์', docs: 'รูปเล่มและเอกสาร' };
  const NAV_OF = { builder: 'plans', endreport: 'plans', plan: 'submit', peer: 'dashboard', director: 'dashboard', log: 'calendar', report: 'dashboard', videos: 'dashboard', compare: 'dashboard', memo: 'docs', revise: 'plans', close: 'plans', portfolio: 'plans' };
  /* ส่วนของเมนู: 1 แผนปัจจุบัน · 2 สำหรับผู้บริหาร · 3 วางแผนพัฒนาตนเอง  [ส่วน, ชื่อหน้า, หน้านี้ใช้ทำอะไร] */
  const SECTIONS = { 1: 'แผนปัจจุบัน', 2: 'รายงานและเอกสาร', 3: 'จัดการแผน', 4: 'บัญชีและช่วยเหลือ' };
  const ROUTE_INFO = {
    guide: [4, 'คู่มือการใช้งาน', 'วิธีใช้เว็บทีละขั้น พร้อมภาพประกอบและคำอธิบายง่าย ๆ'],
    home: [1, 'หน้าหลัก', 'ภาพรวมแผน เส้นทางการทำงาน SWOT และ 4 เรื่องที่พัฒนา'],
    goals: [1, '4 เรื่องที่พัฒนา', 'รายละเอียดเต็มของแต่ละเรื่อง: เหตุผล เป้าหมาย วิธีการ กิจกรรม ตัวชี้วัด หลักฐาน'],
    submit: [1, 'ส่งงาน', 'เริ่มจาก “ภารกิจตอนนี้” แล้วไล่ทำตามลำดับ: เลยกำหนด → 7 วัน → เดือนนี้'],
    plan: [1, 'ส่งงาน', 'เริ่มจาก “ภารกิจตอนนี้” แล้วไล่ทำตามลำดับ: เลยกำหนด → 7 วัน → เดือนนี้'],
    calendar: [1, 'ปฏิทินและบันทึก', 'ดูกำหนดการ แตะวันที่เพื่อจดสิ่งที่ทำจริงในวันนั้น'],
    log: [1, 'ปฏิทินและบันทึก', 'จดสิ่งที่ทำจริง เช่น ส่งด่าน Duolingo การนำประชุม การประเมินตนเอง (นับเป็นตัวชี้วัด)'],
    dashboard: [2, 'รายงานและผล', 'ถึงไหนแล้ว อะไรช้า และต้องส่งอะไรต่อ'],
    evidence: [1, 'หลักฐาน', 'เก็บภาพ เอกสาร และไฟล์ผลงาน ผูกกับเรื่องที่พัฒนา'],
    director: [2, 'มุมผู้บริหาร', 'หน้าที่ผู้อำนวยการเห็นเมื่อเปิดลิงก์: อนุมัติแผน รับทราบ และให้ความเห็น'],
    report: [2, 'รายงานความก้าวหน้า', 'เอกสาร A4 แก้ไขข้อความได้ พิมพ์ บันทึก PDF ดาวน์โหลด Word หรือเปิดใน Google Docs'],
    memo: [2, 'บันทึกข้อความเสนอแผน', 'เอกสาร A4 พร้อมตราครุฑ แก้ไขข้อความได้ แล้วพิมพ์หรือส่งออก Word / Google Docs'],
    videos: [2, 'วิดีโอรายงาน', 'คลิปสั้นรายไตรมาส พร้อมร่างบทพูดจากข้อมูลจริง'],
    compare: [2, 'ก่อน–หลังพัฒนา', 'เทียบผลครั้งแรกกับครั้งล่าสุด'],
    model: [2, 'โมเดลและโจทย์', 'โจทย์รายวิชา 3 โมเดล คณะที่ปรึกษา และเกณฑ์ 7 ข้อ'],
    docs: [2, 'รูปเล่มและเอกสาร', 'เอกสารสำหรับส่งอาจารย์และผู้อำนวยการ'],
    portfolio: [3, 'แฟ้มผลงาน', 'รวมผลการพัฒนาทุกแผนทุกปีไว้ในที่เดียว พิมพ์เป็น PDF ได้'],
    endreport: [2, 'รายงานผลสิ้นแผน', 'เอกสาร A4 สรุปผลเมื่อปิดแผน'],
    plans: [3, 'จัดการแผน', 'จัดการแผนทุกปี: สร้าง เสนอ เปิดติดตาม ปรับ และปิดแผน'],
    builder: [3, 'ตัวสร้างแผน', 'เขียนแผนใหม่ 5 ขั้น แล้วเสนอผู้อำนวยการ'],
    revise: [3, 'ปรับแผน', 'แก้เป้าหมาย/งานระหว่างปีพร้อมเหตุผล ผู้อำนวยการกดรับทราบ'],
    close: [3, 'ปิดแผน', 'สรุปผลตัวชี้วัด สะท้อนตนเอง และส่งต่อไปแผนถัดไป'],
    profile: [4, 'โปรไฟล์และตั้งค่า', 'ข้อมูลส่วนตัว ลิงก์สำหรับผู้อื่น การเตือน และการสำรองข้อมูล']
  };
  function crumb(r) {
    const ri = ROUTE_INFO[r.name]; if (!ri || r.name === 'home') return '';
    return `<div class="crumb" aria-label="ตำแหน่งของหน้านี้"><span class="cs">${ri[0]}</span><a href="#/home">${SECTIONS[ri[0]]}</a><span aria-hidden="true">›</span><b>${ri[1]}</b><span class="cp">${ri[2]}</span></div>`;
  }
  const main = $('#main');
  const GOV_FOOT = '<footer class="gov-foot"><b>โรงเรียนพระปริยัติธรรมวัดธรรมมงคล แผนกสามัญศึกษา</b><br>สำนักงานการศึกษาพระปริยัติธรรม แผนกสามัญศึกษา เขต 1 · สำนักงานพระพุทธศาสนาแห่งชาติ<br>วิริยะ ID Plan · ระบบติดตามแผนพัฒนาตนเองรายบุคคล (Individual Development Plan)</footer>';
  function printHTML(r) {
    const sv = k => { const s = docSaved(k); return s ? s.html : null; };
    if (r.name === 'memo') { const p = planById(r.arg) || P; return sv(docKey('memo', p.id)) || memoHTML(p); }
    if (r.name === 'endreport') { const p = planById(r.arg) || P; return sv(docKey('end', p.id)) || endHTML(p); }
    if (r.name === 'report') return sv(docKey('report')) || reportHTML();
    if (r.name === 'portfolio') return portfolioHTML();
    return reportHTML();
  }
  function render() {
    const r = route(), owner = DEMO || !!tok();
    const qp = r.q.get('p');
    if (qp && qp !== curId && planById(qp) && (owner || DEMO)) bindPlan(qp);
    const guest = r.name === 'peer' || (r.name === 'director' && !owner);
    document.body.classList.toggle('guest', guest);
    document.body.dataset.route = r.name;
    $('.acct').style.visibility = guest ? 'hidden' : '';
    $('#psw').hidden = guest;
    if (!guest && !owner) { main.innerHTML = vLogin(); document.body.classList.add('guest'); $('#psw').hidden = true; return; }
    const v = VIEWS[r.name] || vHome;
    main.innerHTML = '<div class="view">' + (owner ? gsBanner() + crumb(r) + groupTabs(r.name) : '') + v(r) + '</div>' + GOV_FOOT;
    document.body.dataset.sec = (ROUTE_INFO[r.name] || [1])[0];
    animateIn(); foldLong(r.name); if (owner) { updateBell(); queueBook(); }
    const sOn = $('.mst .on'); if (sOn) sOn.parentNode.scrollLeft = sOn.offsetLeft - (sOn.parentNode.clientWidth - sOn.offsetWidth) / 2;
    const nn = NAV_OF[r.name] || (VIEWS[r.name] ? r.name : 'home');
    $('#navMore').classList.toggle('on', !['home', 'goals', 'submit', 'plan', 'calendar', 'log'].includes(nn));
    $$('#nav a').forEach(a => { const on = a.dataset.r === nn; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    const nv = $('#nav'), an = $('#nav a.on'); /* เมนูยาวกว่าจอ: เลื่อนให้เห็นหน้าที่เปิดอยู่ */
    if (an && nv.scrollHeight > nv.clientHeight) { const y = an.offsetTop - nv.offsetTop; if (y < nv.scrollTop + 8 || y + an.offsetHeight > nv.scrollTop + nv.clientHeight - 52) nv.scrollTop = y - nv.clientHeight / 2; }
    document.title = (TITLES[r.name] || 'หน้าหลัก') + ' · วิริยะ ID Plan';
    $('#printArea').innerHTML = ['report', 'memo', 'endreport', 'portfolio'].includes(r.name) ? printHTML(r) : '';
  }
  let lastRoute = '';
  window.addEventListener('hashchange', () => {
    const r = route(); evOpened = ''; closeSheet(); render();
    if (r.name !== lastRoute || r.name === 'builder' || r.name === 'close') { window.scrollTo(0, 0); main.focus({ preventScroll: true }); }
    lastRoute = r.name;
  });

  /* ---------- ลูกเล่น ---------- */
  function toast(msg, kind) { const t = $('#toast'); t.textContent = msg; t.className = 'toast show ' + (kind || ''); clearTimeout(t._h); t._h = setTimeout(() => (t.className = 'toast'), 2400); }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = $('#confetti'), cols = ['#C9962E', '#14336B', '#1F7A4D', '#2B6C8F', '#4B3F8F', '#8C5A1E'];
    for (let i = 0; i < 60; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % 6]; p.style.animationDelay = Math.random() * 0.5 + 's'; c.appendChild(p); }
    setTimeout(() => (c.innerHTML = ''), 2400);
  }
  function openSheet(title, html) { $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html; $('#sheetBack').hidden = false; setTimeout(() => { const f = $('#sheetBody .ms-a, #sheetBody .nt') || $(matchMedia('(pointer:coarse)').matches ? '#sheetClose' : '#sheetBody .ti-b') || $('#sheetBody input:not([type=file]),#sheetBody textarea,#sheetBody button'); /* มือถือ: ไม่ให้แป้นพิมพ์เด้งเองจนบังกล่อง */ f && f.focus({ preventScroll: true }); $('.sheet').scrollTop = 0; }, 50); }
  function moreSheet() {
    const nav = $('#nav'); let html = '', open = false;
    Array.from(nav.children).forEach(el => {
      if (el.classList.contains('nav-head')) { if (open) html += '</div>'; html += `<div class="ms-sec ${[...el.classList].find(c => /^s\d/.test(c)) || ''}"><div class="ms-h">${el.innerHTML}</div>`; open = true; }
      else if (el.tagName === 'A') { const c = el.cloneNode(true); c.className = 'ms-a' + (el.classList.contains('on') ? ' on' : ''); c.removeAttribute('data-r'); html += c.outerHTML; }
    });
    if (window.VTour && window.VTour.has(route().name)) html += `<button type="button" class="ms-a" data-act="tour"><span class="ic"><svg class="i"><use href="#i-route"/></svg></span><span>พาชมหน้านี้</span></button>`;
    if (open) html += '</div>';
    html += `<div class="ms-sec s4"><div class="ms-h"><i>?</i>บัญชีและช่วยเหลือ</div><a class="ms-a" href="#/profile"><span class="ic"><svg class="i"><use href="#n-profile"/></svg></span><span>โปรไฟล์และตั้งค่า</span></a><a class="ms-a" href="#/guide"><span class="ic"><svg class="i"><use href="#n-guide"/></svg></span><span>คู่มือการใช้งาน</span></a></div>`;
    openSheet('เมนูทั้งหมด', `<div class="moremenu">${html}</div>`);
  }
  function closeSheet() { $('#sheetBack').hidden = true; }
  $('#sheetClose').onclick = closeSheet;
  $('#sheetBack').addEventListener('click', e => { if (e.target.id === 'sheetBack') closeSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheetBack').hidden) closeSheet(); });
  document.addEventListener('change', e => { const i = e.target.dataset && e.target.dataset.rub; if (i == null) return; const s = store.get(rubKey(), {}); s[i] = +e.target.value; store.set(rubKey(), s); const v = Object.values(s); $('.rb-s').textContent = `${sum(v, x => x)}/28 คะแนน`; const rv = $(`[data-rbv="${i}"]`); if (rv) { rv.textContent = e.target.value + '/4'; rv.classList.add('on'); } });
  function download(name, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(blob), l = document.createElement('a');
    l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  }
  function exportPlan(p) {
    const data = {}; TABLES.forEach(t => (data[t] = FULL[t].filter(r => pidOf(r) === p.id)));
    download(`viriya-${p.id}-${todayIso()}.json`, { kind: 'viriya-plan', version: 2, exported: new Date().toISOString(), plan: Object.assign(clone(p), { legacy: undefined }), data });
  }
  function switcherSheet() {
    const ps = allPlans().filter(p => !['draft', 'template'].includes(pst(p)));
    openSheet('เลือกแผน', `${ps.map(p => `<button class="mini wide ${p.id === curId ? 'on' : ''}" data-act="useplan" data-id="${p.id}"><b>${esc(p.title)}</b>${stBadge(p)}<span class="meta">${thDate(p.start)} – ${thDate(p.end)}</span></button>`).join('')}
      <div class="btns"><a class="btn" href="#/plans" data-act="close-sheet">${ic('layers')} จัดการแผน</a>${hasClosed() ? `<a class="btn sec" href="#/portfolio" data-act="close-sheet">${ic('book')} แฟ้มผลงาน</a>` : ''}</div>`);
  }

  /* ---------- เหตุการณ์ ---------- */
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.dataset.task) {
      const id = el.dataset.task, on = el.checked;
      setDone(id, on);
      const wi = on && workItems().find(x => String(x.id) === String(id));
      if (wi && wi.ev && !hasEv(id, wi.title)) toast('ทำแล้ว · แนบหลักฐานที่หน้า “ส่งงาน” จึงจะนับเป็นความก้าวหน้า', 'ok');
      else if (on) {
        if (el.dataset.ms) { toast('อนุโมทนา! สำเร็จจุดส่งงานสำคัญ ★', 'ok'); confetti(); }
        else {
          const t = TASKS.find(x => x.id === id);
          const left = t ? TASKS.filter(x => x.m === t.m && !isDone(x.id)).length : 1;
          if (!left) { toast('ครบทุกงานของเดือนนี้แล้ว 🎉', 'ok'); confetti(); } else toast('ดีมาก! ทำเสร็จอีก 1 งาน (เหลือ ' + left + ')', 'ok');
        }
      }
      setTimeout(render, 350);
    }
    if (el.dataset.act === 'import' && el.files[0]) {
      try {
        const d = JSON.parse(await el.files[0].text()); if (!d || typeof d !== 'object') throw 0;
        const isV2 = d.kind === 'viriya-backup', rows = isV2 ? d.db : d;
        if (!Array.isArray(rows.english)) throw 0;
        if (!confirm('นำเข้าข้อมูลจากไฟล์นี้แทนข้อมูลในเครื่อง?')) return;
        FULL = Object.assign(emptyDb(), rows); saveDb();
        if (isV2 && Array.isArray(d.plans)) { PLANS = d.plans; savePlans(); }
if (!DEMO) { toast('กำลังส่งข้อมูลขึ้น Google Sheets…'); try { await pushAll(FULL, PLANS); await syncAll(); } catch (e2) { toast('ส่งขึ้นไม่ครบ: ' + (e2.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต' : e2.message) + ' · นำเข้าไฟล์เดิมซ้ำได้', 'err'); return; } }
        bindPlan(curId); toast('นำเข้าข้อมูลแล้ว', 'ok'); render();
      } catch (x) { toast('ไฟล์ไม่ถูกต้อง', 'err'); }
    }
    if (el.dataset.act === 'importplan' && el.files[0]) {
      try {
        const d = JSON.parse(await el.files[0].text());
        if (!d || d.kind !== 'viriya-plan' || !d.plan || !Array.isArray(d.plan.goals)) throw 0;
        startPlan(cloneFrom(Object.assign({ milestones: [], indicators: [], tasks: [] }, d.plan), { file: true }));
      } catch (x) { toast('ไฟล์แผนไม่ถูกต้อง', 'err'); }
    }
    if (el.dataset.act === 'simdate') { if (el.value) { store.set(LS.today, el.value); bindPlan(curId); toast('จำลองวันที่ ' + thDate(el.value), 'ok'); render(); } }
    if (el.dataset.act === 'remind') {
      const v = el.checked ? 'on' : 'off';
      try { await api('setSetting', { key: 'remind', value: v }); store.set(LS.set, Object.assign(store.get(LS.set, {}), { remind: v })); toast(el.checked ? 'เปิดการเตือนทางอีเมลแล้ว' : 'ปิดการเตือนทางอีเมลแล้ว', 'ok'); }
      catch (x) { el.checked = !el.checked; toast(x.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต' : x.message, 'err'); }
    }
    if (el.id === 'ev-g' && $('#ev-p')) $('#ev-p').checked = privG(el.value);
    if (el.id === 'dd-f' && el.files[0]) $('#dd-name').textContent = '✓ เลือกภาพแล้ว: ' + el.files[0].name;
    if (el.id === 'ev-file' && el.files[0]) { $('#ev-name').textContent = el.files[0].name + ' · ' + fmt(el.files[0].size / 1048576) + ' MB'; const ti = $('#ev-t'); if (ti && !ti.value) ti.value = el.files[0].name.replace(/\.[^.]+$/, ''); }
    if (el.dataset.act === 'dirshare') { const v = el.checked ? 'on' : 'off'; try { if (!DEMO) await api('setSetting', { key: 'dirshare', value: v }); store.set(LS.set, Object.assign(store.get(LS.set, {}), { dirshare: v })); toast(el.checked ? 'เปิดลิงก์ติดตามออนไลน์สำหรับ ผอ. แล้ว' : 'ปิดลิงก์ติดตามออนไลน์แล้ว', 'ok'); } catch (x) { el.checked = !el.checked; toast(x.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต' : x.message, 'err'); } }
  });

  document.addEventListener('click', async e => {
    if (e.target.closest('#psw')) { switcherSheet(); return; }
    if (e.target.closest('#navMore')) { moreSheet(); return; }
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
    const a = b.dataset.act, pid = b.dataset.id, bp = pid ? planById(pid) : null;
    if (b.tagName === 'A' && (a === 'toc' || a === 'newplan' || a === 'tryroute')) e.preventDefault();
    if (a === 'toc') { const el = document.getElementById(b.getAttribute('href').slice(1)); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (a === 'close-sheet') { closeSheet(); return; }
    if (a === 'mqtoggle') { const m = b.closest('.mq'), off = m.classList.toggle('off'); store.set('viriya-mqoff', off); b.setAttribute('aria-label', off ? 'เล่นตัวหนังสือวิ่ง' : 'หยุดตัวหนังสือวิ่ง'); return; }
    if (a === 'vplay') { const s = b.dataset.src; if (!/^https:\/\/(www\.youtube-nocookie\.com|drive\.google\.com)\//.test(s)) return; if (!navigator.onLine) { toast('ต้องเชื่อมต่ออินเทอร์เน็ตเพื่อดูวิดีโอ', 'err'); return; } const f = document.createElement('iframe'); f.className = 'vp vp-f'; f.src = s; f.title = b.getAttribute('aria-label'); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'; b.replaceWith(f); return; }
    if (a === 'vidadd') { vidSheet(+b.dataset.q); return; }
    if (a === 'vidscript') { scriptSheet(+b.dataset.q); return; }
    if (a === 'vsreset') { if (confirm('ร่างบทพูดใหม่จากข้อมูลล่าสุด? ข้อความที่แก้ไว้จะหายไป')) { store.del(vsKey(b.dataset.q)); $('#vs').value = vidDraft(+b.dataset.q); } return; }
    if (a === 'vscopy') { const t = $('#vs'); try { await navigator.clipboard.writeText(t.value); toast('คัดลอกบทพูดแล้ว', 'ok'); } catch (x) { t.focus(); t.select(); toast('กด Ctrl+C เพื่อคัดลอก'); } return; }
    if (a === 'visedit') { openSheet('วิสัยทัศน์การพัฒนาตนเอง', `<form class="form" data-form="vision"><label for="vz">วิสัยทัศน์ (3–5 ปี)</label><textarea id="vz" name="vision" maxlength="400" style="min-height:150px" required>${esc(P.profile.vision || '')}</textarea><p class="meta">ใช้ข้อความนี้ทั้งหน้าหลัก โปรไฟล์ และรูปเล่ม · ถ้าเคยแก้หน้าวิสัยทัศน์ในรูปเล่มไว้ หน้านั้นจะกลับเป็นต้นฉบับพร้อมข้อความใหม่</p><div class="btns"><button class="btn saf full">${ic('check')}บันทึก</button></div></form>`); return; }
    if (a === 'signadd') { if (bp) signSheet(bp); return; }
    if (a === 'present') { present(); return; }
    if (a === 'seatedit') { seatSheet(b.dataset.id); return; }
    if (a === 'bconadd') { bconSheet(); return; }
    if (a === 'cmpadd') { cmpSheet(b.dataset.id); return; }
    if (a === 'evview') { evView(b.dataset.id); return; }
    if (a === 'evsample') { const on = !evSampleOn(); store.set('viriya-evsample', on); toast(on ? 'แสดงหลักฐานตัวอย่างแล้ว' : 'ซ่อนหลักฐานตัวอย่างแล้ว', 'ok'); render(); return; }
    if (a === 'evadd') { const g = route().arg; evAddSheet(new URLSearchParams(GOAL_IDS.includes(g) ? { g } : {})); return; }
    if (a === 'taskinfo') { if (!e.target.closest('.si-ck')) infoSheet(b.dataset.id); return; }
    if (a === 'sendtask') { sendSheet(b.dataset.id); return; }
    if (a === 'donetask') { closeSheet(); setDone(b.dataset.id, 1); toast('ดีมาก! ทำเสร็จอีก 1 งาน', 'ok'); render(); return; }
    if (a === 'docedit') { docToggle(b); return; }
    if (a === 'docword') { docWord(b); return; }
    if (a === 'docgdoc') { docGdoc(b); return; }
    if (a === 'docreset') { if (!confirm('ลบฉบับที่แก้ไขเอง แล้วกลับไปใช้ฉบับที่สร้างจากข้อมูลล่าสุด?')) return; docSave($('.doc-tools').dataset.doc, null); toast('คืนค่าเอกสารแล้ว', 'ok'); render(); return; }
    if (a === 'help') { helpSheet(); return; }
    if (a === 'notices') { noticeSheet(); return; }
    if (a === 'tour') { closeSheet(); const rt = b.dataset.route; if (rt && route().name !== rt) { location.hash = '#/' + rt; setTimeout(() => window.VTour && window.VTour.start(rt), 700); } else if (window.VTour) window.VTour.start(route().name); return; }
    if (a === 'gstep') { gGo(+b.dataset.k); return; }
    if (a === 'tryroute') { e.preventDefault(); const rt = b.dataset.route; location.hash = '#/' + rt; setTimeout(() => window.VTour && window.VTour.start(rt.split('/')[0]), 800); return; }
    if (a === 'dirshare') return;
    if (a === 'quick') {
      const min = num(b.dataset.min), words = num(b.dataset.words), t = todayIso();
      put('english', { date: t, minutes: min, words: words, activity: b.dataset.duo ? 'Duolingo' : min ? 'บันทึกด่วน' : 'คำศัพท์', note: '' });
      const s = streak();
      toast(min ? `บันทึก ${min} นาที · 🔥 ${s} วันติด · รวม ${fmt(engHours())} ชม.` : `+${words} คำ · รวม ${fmt(engWords(), 0)} คำ`, 'ok');
      if (min && s > 0 && s % 7 === 0) confetti();
      render();
    } else if (a === 'del') {
      if (!confirm('ลบรายการนี้?')) return;
      del(b.dataset.t, b.dataset.id); toast('ลบแล้ว'); closeSheet(); render();
    } else if (a === 'ind') {
      const ind = P.indicators.find(i => i.id === b.dataset.id); if (ind.kind === 'gain') { gainSheet(ind); return; }
      const hist = indLog(ind.id).reverse(), type = ind.kind ? 'latest' : ind.type, u = esc(ind.unit || '');
      const field = type === 'count' ? `<label for="iv">จำนวนที่เพิ่มครั้งนี้ ${u ? '(' + u + ')' : ''}</label><input id="iv" type="number" step="any" min="0" name="value" value="1" required>`
        : type === 'level' ? `<label>ระดับปัจจุบัน (1–5)</label>${radios('value', latestInd(ind.id))}`
        : type === 'done' ? `<label for="iv">สถานะ</label><select id="iv" name="value"><option value="1">สำเร็จแล้ว</option><option value="0">ยังไม่สำเร็จ</option></select>`
        : `<label for="iv">ค่าปัจจุบัน ${u ? '(' + u + ')' : ''}</label><input id="iv" type="number" step="any" min="${ind.max ? 1 : 0}" ${ind.max ? `max="${ind.max}"` : ''} name="value" value="${latestInd(ind.id) ?? ''}" required>`;
      openSheet('บันทึกค่าตัวชี้วัด', `<p><b>${tag(ind.goal)} ${esc(ind.name)}</b><br><span class="meta">${ind.kind ? '' : LIB.itypes[type].label + ' · '}ค่าเป้าหมาย: ${esc(tgtText(ind))} · ตอนนี้ ${esc(indicator(ind).cur)}</span></p>
        <form class="form" data-form="ind" data-id="${esc(ind.id)}">${field}<div class="row2"><div><label for="idt">วันที่</label><input id="idt" type="date" name="date" value="${todayIso()}"></div><div><label for="inote">หมายเหตุ</label><input id="inote" name="note" maxlength="300"></div></div>${indEv(ind) == null ? '' : fileIn('iev', indEv(ind) ? 'แนบหลักฐานเพิ่ม' : 'หลักฐาน')}<div class="btns"><button class="btn saf full">บันทึก</button></div></form>
        ${hist.length ? '<h3 class="h2" style="margin-top:14px">ประวัติ</h3>' + hist.map(h => `<div class="list-item"><span>${thDate(h.date)}${h.note ? ' · ' + esc(h.note) : ''}</span><b style="margin-left:auto">${type === 'count' ? '+' : ''}${esc(h.value)} ${u}</b>${delBtn('indlog', h.id)}</div>`).join('') : ''}`);
    } else if (a === 'reply') {
      const n = db.notes.find(x => String(x.id) === b.dataset.id);
      openSheet('ตอบกลับความเห็นผู้บริหาร', `<p>“${esc(n.text)}”</p><form class="form" data-form="reply" data-id="${esc(n.id)}"><label for="rp">การดำเนินการ/คำตอบ</label><textarea id="rp" name="reply" maxlength="1000" required>${esc(n.reply)}</textarea><div class="btns"><button class="btn saf full">บันทึก</button></div></form>`);
    } else if (a === 'ack') {
      await directorNote('acknowledge', 'รับทราบความก้าวหน้า'); confetti();
    } else if (a === 'ackrev') {
      await directorAct('ackRevision', { ver: b.dataset.ver }, p => { const v = p.revisions.find(x => x.ver === b.dataset.ver); if (v) v.ack = todayIso(); }, 'รับทราบการปรับแผนแล้ว');
    } else if (a === 'copy') {
      try { await navigator.clipboard.writeText(b.dataset.url); toast('คัดลอกลิงก์แล้ว', 'ok'); } catch (x) { prompt('คัดลอกลิงก์นี้', b.dataset.url); }
    } else if (a === 'print') { window.print(); }
    else if (a === 'install') { installApp(); }
    else if (a === 'export') { store.set('viriya-lastbk', Date.now()); download('viriya-idplan-' + todayIso() + '.json', { kind: 'viriya-backup', version: 2, exported: new Date().toISOString(), plans: PLANS, db: FULL }); }
    else if (a === 'sample') { if (confirm('แทนที่ข้อมูลในเครื่องด้วยข้อมูลตัวอย่าง?')) { loadSample(); toast('โหลดข้อมูลตัวอย่างแล้ว', 'ok'); location.hash = '#/home'; render(); } }
    else if (a === 'reset') { if (confirm('ล้างข้อมูลทั้งหมดในเครื่องนี้ รวมทุกแผน? ไม่สามารถกู้คืนได้')) { FULL = emptyDb(); saveDb(); PLANS = []; savePlans(); store.del(LS.today); store.del(LS.cur); bindPlan(defaultPlanId()); toast('ล้างข้อมูลแล้ว'); render(); } }
    else if (a === 'simclear') { store.del(LS.today); bindPlan(curId); toast('ใช้วันที่จริงแล้ว', 'ok'); render(); }
    else if (a === 'logout') { store.del(LS.tok); store.del(LS.keys); render(); }
    else if (a === 'sync') { syncAll(); }
    else if (a === 'mvopen') { moveSheet(); }
    else if (a === 'mvup') {
      const L = store.get(LOCAL, null), out = $('#mv-p'); if (!L) return;
      b.disabled = true; out.hidden = false; out.textContent = 'กำลังย้าย… อย่าปิดหน้านี้';
      try { await pushAll(L.db, L.plans || [], (n, m) => { out.textContent = `กำลังย้าย ${n} จาก ${m} รายการ… อย่าปิดหน้านี้`; }); store.del(LOCAL); closeSheet(); toast('ย้ายข้อมูลขึ้น Google Sheets แล้ว', 'ok'); await syncAll(); }
      catch (x) { b.disabled = false; out.textContent = 'ย้ายไม่ครบ: ' + (x.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต' : x.message) + ' · กดอีกครั้งเพื่อทำต่อ ข้อมูลจะไม่ซ้ำ'; }
    }
    else if (a === 'health') { health = null; render(); }
    else if (a === 'cfgdl') { const u = b.dataset.url, x = document.createElement('a'); x.href = URL.createObjectURL(new Blob([`/* ตั้งค่าการเชื่อมต่อ: URL เว็บแอปจาก Apps Script · ไฟล์นี้ไม่มีรหัสลับ */\nwindow.VIRIYA_CONFIG = {\n  API_URL: '${u}'\n};\n`], { type: 'text/javascript' })); x.download = 'config.js'; x.click(); setTimeout(() => URL.revokeObjectURL(x.href), 2000); }
    else if (a === 'pfedit') {
      const q = P.profile, fl = (id, l, n, h) => `<label for="${id}">${l}${h ? ` <span class="hint">${h}</span>` : ''}</label>${String(q[n] || '').length > 26 || ['study', 'school', 'position', 'affiliation'].includes(n) ? `<textarea id="${id}" name="${n}" rows="2" maxlength="160" class="ta1">${esc(q[n] || '')}</textarea>` : `<input id="${id}" name="${n}" value="${esc(q[n] || '')}" maxlength="160">`}`;
      openSheet('แก้ไขข้อมูลส่วนตัว', `<form class="form" data-form="pfinfo">${fl('pi1', 'ชื่อ ฉายา (นามสกุล)', 'name')}${fl('pi2', 'ชื่อที่ใช้ทักทาย', 'short')}${fl('pi3', 'ตำแหน่ง', 'position')}${fl('pi4', 'สถานศึกษา', 'school')}${fl('pi5', 'สังกัด', 'affiliation')}${fl('pi6', 'การศึกษา', 'study')}<p class="meta">ใช้ในโปรไฟล์ รายงาน และบันทึกข้อความ · ประวัติในรูปเล่มแก้ที่ปุ่ม “แก้ไขรูปเล่ม”</p><div class="btns"><button class="btn saf full">${ic('check')}บันทึก</button></div></form>`);
    }
    else if (a === 'calday') { calSel = b.dataset.d; $$('.cd.sel').forEach(x => { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); }); b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); $('.cal-day').outerHTML = dayPanel(calSel); const pn = $('.cal-day'); if (innerWidth < 1100) pn.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }); }
    else if (a === 'useplan') { bindPlan(pid); closeSheet(); toast('เปิด' + (P.short || P.title), 'ok'); if (route().name === 'home') render(); else location.hash = '#/home'; }
    else if (a === 'newplan') { newPlanSheet(); }
    else if (a === 'newblank') { startPlan(newPlanBase()); }
    else if (a === 'clonefrom') { if (bp) startPlan(cloneFrom(bp, { tpl: !!b.dataset.tpl })); }
    else if (a === 'tpl') { const t = cloneFrom(bp, { tpl: true }); t.status = 'template'; t.title = 'แม่แบบ: ' + bp.title; t.short = 'แม่แบบ'; PLANS.push(t); savePlan(t); toast('บันทึกเป็นแม่แบบแล้ว', 'ok'); render(); }
    else if (a === 'exportplan') { exportPlan(bp); }
    else if (a === 'delplan') { if (confirm(`ลบ “${bp.title}”? ไม่สามารถกู้คืนได้`)) { removePlan(pid); toast('ลบแล้ว'); render(); } }
    else if (a === 'withdraw') { if (confirm('ถอนแผนกลับมาเป็นร่างเพื่อแก้ไข?')) { bp.status = 'draft'; savePlan(bp); location.hash = `#/builder/${pid}`; } }
    else if (a === 'archive') { bp.status = 'archived'; savePlan(bp); toast('ย้ายไปที่เก็บถาวรแล้ว'); render(); }
    else if (a === 'unarchive') { bp.status = 'closed'; savePlan(bp); render(); }
    else if (a === 'dirlink') { const u = directorLink(bp); openSheet('ลิงก์สำหรับผู้อำนวยการ', `<p><b>${esc(bp.title)}</b> ${stBadge(bp)}</p>${linkRow('ลิงก์ผู้บริหาร', u, 'ผู้อำนวยการเปิดดู ให้ความเห็น และแจ้งผลเบื้องต้นได้โดยไม่ต้องเข้าสู่ระบบ หลักฐานการอนุมัติยังเป็นบันทึกที่ลงนาม')}`); }
    else if (a === 'badd' || a === 'brm') { builderEdit(b); }
    else if (a === 'propose') {
      const p = bp; if (!planChecks(p).ok) { toast('ยังตรวจไม่ผ่านทุกข้อ', 'err'); return; }
      if (!confirm(`เสนอ “${p.title}” ต่อผู้อำนวยการ?`)) return;
      p.status = 'proposed'; p.proposed_at = todayIso(); savePlan(p); confetti();
      location.hash = '#/plans';
      setTimeout(() => openSheet('เสนอแผนแล้ว', `<p>สถานะ “${esc(p.title)}” เป็น <b>รออนุมัติ</b> ขั้นต่อไป:</p><ol class="inst"><li>พิมพ์บันทึกข้อความ ลงนาม แล้วเสนอผู้อำนวยการ</li><li>เมื่อผู้อำนวยการลงนามแล้ว ถ่ายภาพหรือสแกน แล้วแนบในหน้า “บันทึกเสนอแผน” สถานะจะเป็นอนุมัติ</li><li>ลิงก์ด้านล่างให้ผู้อำนวยการเปิดอ่านแผนและให้ความเห็นได้ (ไม่บังคับ)</li></ol>${linkRow('ลิงก์ผู้บริหาร', directorLink(p), DEMO ? 'โหมดสาธิต: เปิดลิงก์นี้ในเครื่องเดียวกันเพื่อทดลองบทบาทผู้อำนวยการ' : 'ลิงก์เฉพาะแผนนี้')}<div class="btns"><a class="btn saf" href="#/memo/${p.id}" data-act="close-sheet">${ic('print')} พิมพ์บันทึกข้อความ</a></div>`), 100);
    }
  });

  async function directorNote(kind, text) {
    const r = route(), row = { id: uid('n'), date: todayIso(), kind: kind === 'acknowledge' ? 'ack' : 'comment', text, reply: '' };
    if (DEMO || tok()) put('notes', row);
    else {
      try { const d = await api(kind, { k: r.q.get('k') || store.get(LS.dirk, ''), text }); FULL.notes.push(d); bindData(); }
      catch (e) { toast(e.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต กรุณาลองใหม่' : e.message, 'err'); return; }
    }
    toast(kind === 'acknowledge' ? 'รับทราบแล้ว ขอบคุณครับ' : 'ส่งความเห็นแล้ว', 'ok'); render();
  }
  /* การกระทำของผู้อำนวยการ: โหมดสาธิตแก้ในเครื่อง • โหมดจริงส่งผ่านลิงก์ผู้บริหาร (k) */
  async function directorAct(action, payload, localFn, okMsg) {
    if (DEMO) { localFn(P); savePlan(P); toast(okMsg, 'ok'); render(); return; }
    if (!(route().q.get('k') || (!tok() && store.get(LS.dirk, '')))) { toast('ต้องเปิดจากลิงก์ผู้บริหาร จึงจะบันทึกการพิจารณาได้', 'err'); return; }
    try { await api(action, Object.assign({ k: route().q.get('k') || store.get(LS.dirk, '') }, payload)); toast(okMsg, 'ok'); await syncAll(); }
    catch (e) { toast(e.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต กรุณาลองใหม่' : e.message, 'err'); }
  }

  document.addEventListener('input', e => { if (e.target.id === 'vs') store.set(e.target.dataset.k, e.target.value); });

  document.addEventListener('submit', async e => {
    const f = e.target, kind = f.dataset.form; if (!kind) return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    const btn = e.submitter || f.querySelector('button:not([type=button])');
    switch (kind) {
      case 'login':
        btn.disabled = true;
        try { const r = await api('login', { pin: d.pin }); store.set(LS.tok, r.token); store.set(LS.keys, { k: r.viewerKey, q: r.peerCode }); toast(OPEN ? 'แสดงลิงก์แล้ว' : 'ยินดีต้อนรับ', 'ok'); render(); syncAll(); }
        catch (x) { toast(x.message === 'NET' ? 'เชื่อมต่อไม่ได้' : x.message, 'err'); btn.disabled = false; }
        return;
      case 'b1': case 'b2': case 'b3': case 'b4': {
        const p = planById(f.dataset.id); harvest(f, p);
        if (kind === 'b1' && !(p.end > p.start)) { toast('วันสิ้นสุดต้องหลังวันเริ่ม', 'err'); return; }
        if (kind === 'b1') { const n = monthsSpan(p.start, p.end); if (n < 3 || n > 36) { toast('ระยะเวลาแผนต้องอยู่ระหว่าง 3–36 เดือน', 'err'); return; } }
        if (kind === 'b2' && !p.domains.length) { toast('เลือกอย่างน้อย 1 ด้าน', 'err'); return; }
        if (kind === 'b2' && !p.goals.length) p.domains.forEach((dm, i) => p.goals.push({ id: 'G' + (i + 1), domain: dm, name: '', full: '', target: '', min: '' }));
        savePlan(p); const nx = +kind.slice(1) + 1; location.hash = `#/builder/${p.id}?s=${nx}`; toast('บันทึกแล้ว', 'ok'); return;
      }
      case 'review': {
        const dec = btn && btn.value === 'changes' ? 'changes' : 'approve', comment = String(d.comment || '').trim();
        if (dec === 'changes' && !comment) { toast('กรุณาระบุประเด็นที่ขอให้ปรับปรุง', 'err'); return; }
        if (!confirm(dec === 'approve' ? 'ยืนยันอนุมัติแผนนี้?' : 'ส่งกลับให้ปรับปรุงแผน?')) return;
        await directorAct('reviewPlan', { decision: dec, comment }, p => { p.approvals = (p.approvals || []).concat([{ date: todayIso(), decision: dec, comment, by: 'จำลองในโหมดสาธิต', demo: true }]); p.status = dec === 'approve' ? 'approved' : 'changes'; }, dec === 'approve' ? (DEMO ? 'จำลองการอนุมัติแล้ว' : 'อนุมัติแผนแล้ว') : 'ส่งกลับให้ปรับปรุงแล้ว');
        if (dec === 'approve') confetti();
        return;
      }
      case 'revise': if (saveRevision(f)) location.hash = '#/plans'; return;
      case 'close1': case 'close2': case 'close3': closeSubmit(kind, f); return;
      case 'english': put('english', { date: d.date, minutes: num(d.minutes), words: num(d.words), activity: d.activity, note: [num(d.lessons) ? num(d.lessons) + ' บทเรียน' : '', d.note].filter(Boolean).join(' · ') }); toast('บันทึกแล้ว · รวม ' + fmt(engHours()) + ' ชม.', 'ok'); break;
      case 'duoday': {
        const n = Math.round(num(d.lessons)), day = String(d.date), old = duoRow(day), fl = f.querySelector('input[type=file]').files[0], di = P.indicators.find(i => i.kind === 'duoday' || i.source === 'duo_days') || P.indicators.find(i => i.kind === 'duoles' || i.source === 'duo_lessons');
        if (!n || day > todayIso()) { toast('เลือกจำนวนด่าน และวันที่ไม่เกินวันนี้', 'err'); return; }
        if (fl && !/^image\//.test(fl.type)) { toast('แนบได้เฉพาะไฟล์ภาพ', 'err'); return; }
        const met0 = isMet(di);
        if (!await attachIf(f, btn, { date: day, goal: di.goal, ind: di.id, task: 'duo:' + day, title: 'ภาพส่งด่าน ' + thDate(day) })) return;
        put('english', Object.assign({ minutes: 0, words: 0, activity: 'Duolingo' }, old || {}, { date: day, lessons: n, note: d.note || '' }));
        const s = streak(); toast(duoEv().has(day) ? `ส่ง ${n} ด่านแล้ว · มีภาพรวม ${duoStat().days} วัน${s > 1 ? ` · ต่อเนื่อง ${s} วัน` : ''}` : `บันทึก ${n} ด่านแล้ว · แนบภาพเพื่อให้นับ`, 'ok');
        if (!met0 && isMet(di)) confetti(); break;
      }
      case 'weekly': { const old = db.weekly.find(x => +x.week === +d.week); put('weekly', Object.assign({ id: old ? old.id : undefined, date: todayIso() }, d), true); toast('บันทึกสัปดาห์ที่ ' + d.week + ' แล้ว', 'ok'); break; }
      case 'quarter': put('quarter', d); toast('บันทึกการทบทวนไตรมาสแล้ว', 'ok'); confetti(); break;
      case 'meeting': put('meetings', Object.assign(d, { no: num(d.no), confidence: num(d.confidence) })); toast(`บันทึกการประชุมครั้งที่ ${d.no} แล้ว`, 'ok'); if (+d.no === 10) confetti(); break;
      case 'video': {
        const v = vidInfo(d.url), old = vidOf(f.dataset.q); if (!v) { toast('ลิงก์ไม่ถูกต้อง ต้องขึ้นต้นด้วย https://', 'err'); return; }
        put('evidence', { id: old ? old.id : undefined, date: d.date || todayIso(), goal: 'ALL', ind: '', task: 'vq' + f.dataset.q, title: d.title.trim(), type: 'video', url: v.url, thumb: '' }); closeSheet(); toast('บันทึกวิดีโอแล้ว', 'ok'); break;
      }
      case 'seat': {
        const o = seatRow(f.dataset.id); put('indlog', { id: o ? o.id : undefined, ind: 'board', date: todayIso(), value: '', note: JSON.stringify({ s: f.dataset.id, n: d.n.trim(), f: d.f.trim(), ok: d.ok ? 1 : 0 }) }); closeSheet(); toast('บันทึกที่ปรึกษาแล้ว', 'ok'); break;
      }
      case 'bcon': {
        put('indlog', { ind: 'bcon', date: d.date, value: '', note: JSON.stringify({ s: d.s, q: d.q.trim(), r: d.r.trim(), a: d.a.trim(), fb: d.fb ? 1 : 0 }) }); closeSheet(); toast('บันทึกการปรึกษาแล้ว', 'ok'); break;
      }
      case 'cmp': {
        const a2 = d.a.trim(), ad = a2 ? d.ad || todayIso() : ''; if (ad && ad < d.bd) { toast('วันที่ (หลัง) ต้องไม่ก่อนวันที่ (ก่อน)', 'err'); return; }
        put('indlog', { id: f.dataset.id || undefined, ind: 'cmp', date: d.bd, value: '', note: JSON.stringify({ t: d.t.trim(), g: d.g, u: d.u.trim(), b: d.b.trim(), a: a2, ad, s: d.s.trim(), low: d.low ? 1 : 0 }) }); closeSheet(); toast('บันทึกคู่เปรียบเทียบแล้ว', 'ok'); break;
      }
      case 'exam': {
        if (!await attachIf(f, btn, { date: d.date, goal: P.legacy ? 'G3' : 'ALL', ind: P.legacy ? 'i8' : '', title: `ผลสอบ ${d.test || ''} ${d.level}` })) return;
        put('exams', { date: d.date, score: num(d.score), level: d.level, test: d.test }); toast('บันทึกผลสอบแล้ว', 'ok'); break;
      }
      case 'duo': {
        const di = duoInd(), v = Math.round(num(d.score)); if (!di) return;
        /* ภาพ Score รายเดือนคือ “ผลงานเมื่อสิ้นเดือน” ของเดือนนั้น: ส่งครั้งเดียวนับทั้งสองที่ (ยกเว้นเดือนที่ต้องเขียนสรุป ★) */
        const mt = isDD() && P.legacy && f.querySelector('input[type=file]').files[0] && parse(d.date) >= START && parse(d.date) <= END ? TASKS.find(x => x.g === di.goal && x.d && x.m === monthIdx(parse(d.date)) && !twinOf(x.id)) : null;
        if (!await attachIf(f, btn, { date: d.date, goal: di.goal, ind: di.id, task: mt ? mt.id : '', title: `Duolingo Score ${v}` })) return;
        if (mt && !isDone(mt.id)) setDone(mt.id, true);
        const was = reached(di); put('indlog', { ind: di.id, date: d.date, value: v, note: [d.section ? 'ส่วนที่ ' + num(d.section) : '', d.unit ? 'หน่วยที่ ' + num(d.unit) : ''].filter(Boolean).join(' ') });
        toast(`บันทึก Score ${v} แล้ว · ${duoStage(v)}${indEv(di) ? '' : ' · แนบภาพเพื่อให้นับ'}`, 'ok'); if (!was && isMet(di)) confetti(); break;
      }
      case 'gain': {
        const ind = P.indicators.find(i => i.id === f.dataset.id), full = num(d.full), pre = num(d.pre), post = d.post === '' ? '' : num(d.post), od = post === '' ? '' : d.od || todayIso();
        if (pre > full || post > full) { toast('คะแนนเฉลี่ยต้องไม่เกินคะแนนเต็ม', 'err'); return; }
        if (od && od < d.pd) { toast('วันที่หลังเรียนต้องไม่ก่อนวันที่ก่อนเรียน', 'err'); return; }
        if (!await attachIf(f, btn, { date: od || d.pd, goal: ind.goal, ind: post === '' ? '' : ind.id, title: post === '' ? 'ตารางคะแนนก่อนเรียน' : 'ตารางคะแนนก่อน–หลังเรียน', priv: 1 })) return;
        const old = gainOf(ind.id), g = post === '' ? '' : full > pre ? Math.round((post - pre) / (full - pre) * 1000) / 1000 : 0;
        put('indlog', { id: old ? old.row.id : undefined, ind: ind.id, date: od || d.pd, value: g, note: JSON.stringify({ n: num(d.n), full, pre, post, pd: d.pd, od }) }, true); closeSheet();
        toast(post === '' ? 'บันทึกคะแนนก่อนเรียนแล้ว' : `บันทึกแล้ว · ${indicator(ind).cur}`, 'ok'); if (isMet(ind)) confetti(); break;
      }
      case 'pfinfo': if (!d.name.trim()) { toast('กรุณาใส่ชื่อ', 'err'); return; } P.profile = Object.assign({}, P.profile, Object.fromEntries(['name', 'short', 'position', 'school', 'affiliation', 'study'].map(k => [k, d[k].replace(/\s+/g, ' ').trim()]))); savePlan(P); closeSheet(); toast('บันทึกข้อมูลส่วนตัวแล้ว', 'ok'); break;
      case 'apiurl': {
        const u = d.url.trim(), out = $('#api-r'), say = (k, h) => { out.className = 'api-r ' + k; out.innerHTML = h; };
        if (!/^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|macros)\/s\/[\w-]+\/exec$/.test(u)) { say('bad', 'URL ต้องขึ้นต้นด้วย https://script.google.com/ และลงท้ายด้วย /exec'); return; }
        btn.disabled = true; say('', 'กำลังตรวจ…');
        try {
          const j = await (await fetch(u)).json(); if (!j.ok || !/วิริยะ ID Plan API/.test(j.data)) throw 0;
          say('good', `<b>เชื่อมต่อได้</b> ดาวน์โหลด config.js แล้วอัปโหลดทับไฟล์เดิมบน GitHub แล้วเปิดแอปใหม่<div class="btns"><button type="button" class="btn saf" data-act="cfgdl" data-url="${esc(u)}">${ic('download')}ดาวน์โหลด config.js</button></div>`);
        } catch (x) { say('bad', 'ยังเชื่อมต่อไม่ได้ ตรวจว่าตั้ง “ผู้ที่มีสิทธิ์เข้าถึง” เป็น “ทุกคน” และใช้โค้ดรุ่นล่าสุด'); }
        btn.disabled = false; return;
      }
      case 'vision': P.profile = Object.assign({}, P.profile, { vision: d.vision.trim() }); savePlan(P); closeSheet(); toast('บันทึกวิสัยทัศน์แล้ว ทุกหน้าใช้ข้อความนี้', 'ok'); break;
      case 'signed': {
        const p = planById(f.dataset.id), file = f.querySelector('input[type=file]').files[0]; if (!p || !file) return;
        if (d.date > todayIso()) { toast('วันที่ลงนามต้องไม่เกินวันนี้', 'err'); return; }
        btn.disabled = true; let ev; const prev = curId;
        try { if (p.id !== curId) bindPlan(p.id, true); ev = await saveEvidence(file, { date: d.date, goal: 'ALL', task: 'approval', title: 'บันทึกข้อความอนุมัติแผน (ลงนามแล้ว)' }); }
        catch (x) { toast('แนบไฟล์ไม่สำเร็จ: ' + x.message, 'err'); btn.disabled = false; return; }
        finally { if (curId !== prev) bindPlan(prev, true); }
        p.signed = { name: d.name.trim(), date: d.date, no: d.no.trim(), ev: ev.id }; if (p.status === 'proposed') p.status = 'approved';
        savePlan(p); closeSheet(); confetti(); toast('บันทึกการอนุมัติพร้อมหลักฐานแล้ว', 'ok'); break;
      }
      case 'rating':
        confItems().forEach((x, i) => put('ratings', { date: d.date, kind: 'conf', item: x, score: num(d['c' + i]) }));
        hbrItems().forEach((x, i) => put('ratings', { date: d.date, kind: 'hbr', item: x, score: num(d['h' + i]) }));
        toast('บันทึกผลประเมินตนเองแล้ว', 'ok'); break;
      case 'exec':
        execItems().forEach((x, i) => put('ratings', { date: d.date, kind: 'exec', item: x, score: num(d['e' + i]) }));
        toast('บันทึกสมรรถนะผู้บริหารแล้ว', 'ok'); break;
      case 'ind': {
        const ind = P.indicators.find(i => i.id === f.dataset.id);
        if (!await attachIf(f, btn, { date: d.date || todayIso(), goal: ind.goal, ind: ind.id, title: ind.name, priv: privG(ind.goal) ? 1 : '' })) return;
        put('indlog', { ind: f.dataset.id, date: d.date || todayIso(), value: num(d.value), note: d.note }); closeSheet();
        toast(`บันทึกแล้ว · ตอนนี้ ${indicator(ind).cur}${reached(ind) && !isMet(ind) ? ' · รอแนบหลักฐาน' : ''}`, 'ok'); if (isMet(ind)) confetti(); break;
      }
      case 'reply': { const n = db.notes.find(x => String(x.id) === f.dataset.id); put('notes', Object.assign({}, n, { reply: d.reply }), true); closeSheet(); toast('บันทึกคำตอบแล้ว', 'ok'); break; }
      case 'dirnote': if (!String(d.text || '').trim()) { toast('กรุณาพิมพ์ความเห็นก่อน', 'err'); return; } await directorNote('addNote', d.text.trim()); return;
      case 'peer': {
        const row = { quarter: f.dataset.q, suggestion: d.suggestion || '' }; for (let i = 1; i <= 12; i++) row['i' + i] = num(d['i' + i]);
        btn.disabled = true;
        try { if (DEMO) put('reflections', row); else await api('submitReflection', Object.assign({ q: route().q.get('q'), p: route().q.get('p') || curId }, row)); store.set('viriya-peer-' + curId + '-q' + f.dataset.q, true); render(); window.scrollTo(0, 0); }
        catch (x) { toast(x.message === 'NET' ? 'ไม่มีอินเทอร์เน็ต กรุณาลองใหม่' : x.message, 'err'); btn.disabled = false; }
        return;
      }
      case 'evidence': {
        const file = f.querySelector('input[type=file]').files[0];
        const markDone = () => { if (d.task) setDone(d.task, 1); };
        if (!file) { if (d.task) { markDone(); closeSheet(); toast('บันทึกว่าทำแล้ว · แนบหลักฐานเมื่อพร้อม จึงจะนับเป็นความก้าวหน้า', 'ok'); break; } return; }
        btn.disabled = true; btn.textContent = 'กำลังอัปโหลด…';
        try {
          await saveEvidence(file, { date: d.date || todayIso(), goal: d.goal, ind: d.ind || '', task: d.task || '', title: d.title, priv: d.priv });
          markDone(); closeSheet(); toast(d.task ? 'ส่งงานพร้อมหลักฐานแล้ว อนุโมทนา' : 'อัปโหลดหลักฐานแล้ว', 'ok'); if (d.ms) confetti();
        } catch (x) { toast('อัปโหลดไม่สำเร็จ: ' + x.message, 'err'); btn.disabled = false; btn.textContent = 'อัปโหลด'; return; }
        break;
      }
    }
    render();
  });

  /* ---------- ข้อมูลตัวอย่าง (โหมดสาธิต) ---------- */
  function loadSample() {
    const sim = '2027-02-16', L = legacyPlan(), S = parse(L.start), end = parse(sim); let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const db0 = emptyDb(), u = r => Object.assign(r, { plan_id: LEGACY_ID });
    for (let d = new Date(S); d <= end; d = new Date(d.getTime() + DAY)) if (rnd() < 0.6) {
      const s = iso(d); db0.english.push(u({ id: uid('en'), date: s, minutes: 0, words: 0, lessons: [1, 2, 2, 2, 2, 3][Math.floor(rnd() * 6)], activity: 'Duolingo', note: '' }));
      if (rnd() < 0.9) db0.evidence.push(u({ id: uid('ev'), date: s, goal: 'G3', ind: 'i18', task: 'duo:' + s, title: 'ภาพส่งด่าน ' + thDate(s), type: 'image', thumb: 'assets/evidence/g3-day.webp', url: '' }));
    }
    const late = L.tasks.find(t => t.m === 0 && t.g === 'G4' && !t.d); /* เหลืองานค้าง 1 ชิ้นให้เห็นช่อง “ค้างส่ง” */
    L.tasks.forEach(t => { if (t === late) return; if ((t.m === 0 && rnd() < 0.93) || (t.m === 1 && rnd() < 0.4)) db0.taskStatus.push(u({ id: t.id, done: 1, done_at: t.m === 0 ? '2027-01-29' : '2027-02-12' })); });
    /* หลักฐานตัวอย่างของข้อมูลจำลอง: เฉพาะผลงานเดือนแรก ๆ ที่ติ๊กแล้ว เพื่อให้เห็นความต่างของ “ทำแล้ว” กับ “มีหลักฐาน” */
    L.tasks.filter(t => t.d && db0.taskStatus.some(x => x.id === t.id)).forEach((t, k) => { if (k % 4 !== 3) db0.evidence.push(u({ id: uid('ev'), date: t.m === 0 ? '2027-01-29' : '2027-02-12', goal: t.g, ind: '', task: t.id, title: t.t, type: 'file', thumb: '', url: '' })); });
    [['2027-01-05', 4, 'ส่วนที่ 1 หน่วยที่ 2'], ['2027-01-31', 6, 'ส่วนที่ 1 หน่วยที่ 5']].forEach(x => { db0.indlog.push(u({ id: uid('il'), ind: 'i17', date: x[0], value: x[1], note: x[2] })); db0.evidence.push(u({ id: uid('ev'), date: x[0], goal: 'G3', ind: 'i17', task: '', title: 'Duolingo Score ' + x[1], type: 'file', thumb: '', url: '' })); });
    db0.indlog.push(u({ id: uid('il'), ind: 'i15', date: '2027-01-21', value: '', note: JSON.stringify({ n: 36, full: 30, pre: 12.4, post: '', pd: '2027-01-21', od: '' }) }));
    db0.meetings.push(u({ id: uid('me'), no: 1, date: '2027-01-27', topic: 'วางแผนการสอนภาคเรียนที่ 2 และการใช้เกมทบทวน', agreements: 'แบ่งหน้าที่ทำสื่อหน่วยละ 1 คน', feedback: 'พูดเร็วไป ควรเว้นจังหวะให้ครูถาม', confidence: 2 }));
    db0.meetings.push(u({ id: uid('me'), no: 2, date: '2027-02-12', topic: 'สรุปผลการทดสอบก่อนเรียน', agreements: 'ครูทุกท่านตรวจข้อสอบร่วมกันวันศุกร์', feedback: 'สรุปข้อตกลงชัดเจนขึ้น', confidence: 3 }));
    [[2, 1, 1, 2], [3, 3, 4, 2], [3, 3, 3, 2, 2, 2, 2, 2]].forEach((sc, k) => [LP.confidenceItems, LP.hbrItems, MD.comp.map(z => z[1])][k].forEach((x, i) => db0.ratings.push(u({ id: uid('ra'), date: '2027-01-05', kind: ['conf', 'hbr', 'exec'][k], item: x, score: sc[i] }))));
    db0.indlog.push(u({ id: uid('il'), ind: 'i5', date: '2027-01-31', value: 19, note: 'จากบทความเดิม 15 + อ่านเพิ่ม 4' }), u({ id: uid('il'), ind: 'i5', date: '2027-02-14', value: 27, note: '' }), u({ id: uid('il'), ind: 'i2', date: '2027-02-13', value: 72, note: 'ม.1/1 76% ม.1/2 68%' }));
    [['s1', 'อาจารย์ที่ปรึกษา (ตัวอย่าง)', 1], ['s2', 'ผู้อำนวยการ (ตัวอย่าง)', 1], ['s3', 'ครูกลุ่มวิชา ก (ตัวอย่าง)', 1], ['s6', 'เพื่อนร่วมรุ่น ข (ตัวอย่าง)', 0]].forEach(x => db0.indlog.push(u({ id: uid('il'), ind: 'board', date: '2027-01-10', value: '', note: JSON.stringify({ s: x[0], n: x[1], ok: x[2], f: MD.seats.find(z => z.id === x[0]).freq }) })));
    [['2027-01-18', 's1', 'ขอบเขตหัวข้อวิทยานิพนธ์', 'ลดตัวแปรให้เหลือ 2 ตัว', 'ปรับชื่อเรื่องและส่งใหม่', 1], ['2027-02-12', 's3', 'การนำประชุมครั้งที่ 2', 'เว้นจังหวะให้ครูถาม', 'ถามความเห็นทุกคนก่อนสรุป', 0]].forEach(x => db0.indlog.push(u({ id: uid('il'), ind: 'bcon', date: x[0], value: '', note: JSON.stringify({ s: x[1], q: x[2], r: x[3], a: x[4], fb: x[5] }) })));
    db0.weekly.push(u({ id: uid('wk'), week: 6, date: '2027-02-07', en_hours: '9 ด่าน', done: 'สอนหน่วยที่ 12 ครบ 2 ห้อง; อ่านงานวิจัย 2 เรื่อง', speaking: 'ซ้อมบทเปิดประชุม 2 รอบ', lesson: 'ลืมตรวจข้อมูลเกมวันศุกร์', next: 'ตั้งเตือนวันศุกร์ 15.30 น.' }));
    db0.notes.push(u({ id: uid('no'), date: '2027-01-15', kind: 'ack', text: 'รับทราบแผน', reply: '' }), u({ id: uid('no'), date: '2027-02-09', kind: 'comment', text: 'ผลการทดสอบก่อนเรียนชัดเจนดี ขอให้นำเสนอในที่ประชุมครูเดือนมิถุนายน', reply: 'รับทราบ จะเตรียมสไลด์ไม่เกิน 10 หน้า' }));
    FULL = db0; saveDb();
    L.status = 'approved'; L.proposed_at = '2026-12-28'; L.approvals = [{ date: '2027-01-04', decision: 'approve', comment: '', by: 'ข้อมูลตัวอย่าง', demo: true }];
    PLANS = []; delete L.legacy; PLANS.push(L); savePlans();
    store.set(LS.today, sim); bindPlan(LEGACY_ID);
  }

  /* ---------- ติดตั้งแอป (PWA) ---------- */
  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => toast('ติดตั้งแอปเรียบร้อย', 'ok'));
  function installApp() {
    if (deferred) { deferred.prompt(); deferred.userChoice.finally(() => (deferred = null)); return; }
    const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), line = /\bLine\//i.test(ua);
    openSheet('ติดตั้งแอปลงหน้าจอโฮม', `${line ? `<p class="warn">กำลังเปิดในแอป LINE ซึ่งติดตั้งไม่ได้ — แตะ ${ic('dots')} แล้วเลือก “เปิดในเบราว์เซอร์” ก่อน</p>` : ''}
      ${ios || !/Android/i.test(ua) ? `<h3 class="h2">${ic('phone')} iPhone / iPad (Safari หรือ Chrome)</h3><ol class="inst"><li>แตะปุ่ม <b>แชร์</b> ${ic('share')} (Safari อยู่แถบล่าง · Chrome อยู่ในช่องลิงก์ด้านบน)</li><li><b>เลื่อนรายการลงไปจนสุด</b> แล้วเลือก <b>เพิ่มไปยังหน้าจอโฮม</b> ${ic('plus')}</li><li>แตะ <b>เพิ่ม</b> มุมขวาบน</li></ol>` : ''}
      ${!ios ? `<h3 class="h2">${ic('phone')} Android (Chrome)</h3><ol class="inst"><li>แตะ ${ic('dots')} มุมขวาบน</li><li>เลือก <b>ติดตั้งแอป</b> หรือ <b>เพิ่มลงในหน้าจอหลัก</b></li><li>แตะ <b>ติดตั้ง</b></li></ol><h3 class="h2">คอมพิวเตอร์ (Chrome / Edge)</h3><p>คลิกไอคอนติดตั้ง ${ic('download')} ท้ายช่องที่อยู่เว็บ</p>` : ''}`);
  }
  const secure = location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  if ('serviceWorker' in navigator && secure) {
    let reloading = !navigator.serviceWorker.controller; /* เปิดครั้งแรกไม่ต้องโหลดซ้ำ โหลดซ้ำเฉพาะตอนเปลี่ยนรุ่น */
    const showUpdate = w => { if (!w || !navigator.serviceWorker.controller) return; $('#updateBar').hidden = false; $('#updateBtn').onclick = () => { $('#updateBar').hidden = true; w.postMessage('SKIP_WAITING'); }; };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) { reloading = false; return; } reloading = true; location.reload(); });
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { scope: './' }).then(reg => {
      if (reg.waiting) showUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => { const nw = reg.installing; nw && nw.addEventListener('statechange', () => { if (nw.state === 'installed') showUpdate(nw); }); });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {}));
  }

  /* ---------- เริ่มทำงาน ---------- */
  window.addEventListener('beforeprint', () => { if (!$('#printArea').innerHTML) $('#printArea').innerHTML = reportHTML(); });
  window.addEventListener('afterprint', () => { if (!['report', 'memo', 'endreport', 'portfolio'].includes(route().name)) $('#printArea').innerHTML = ''; });
  /* ใช้ถ่ายภาพประกอบคู่มือ: เปิดในเบราว์เซอร์ใหม่ที่ยังไม่มีข้อมูลเท่านั้น */
  if (DEMO && /[?&]guide-sample\b/.test(location.search) && !localStorage.getItem(LS.db)) loadSample();
  bindPlan(store.get(LS.cur, null) || defaultPlanId());
  lastRoute = route().name;
  render(); setSync(DEMO ? 'demo' : !tok() && !['peer', 'director'].includes(lastRoute) ? 'auth' : outbox.length ? 'off' : 'ok'); syncAll();
})();
