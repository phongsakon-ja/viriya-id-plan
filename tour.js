/* วิริยะ ID Plan 3.0 — "พาชมหน้านี้": ไฮไลต์ส่วนสำคัญของหน้าจริงทีละจุด (coach marks) */
(function () {
  'use strict';
  const STEPS = {
    home: [
      ['.hb-main', 'ภาพรวมของท่าน', 'ปุ่มสีทองบอกว่าวันนี้ควรทำอะไรต่อ ไฟสถานะบอกว่าแผนเป็นอย่างไร: เขียว = ตามแผน ส้ม = เฝ้าระวัง แดง = ล่าช้า แถวล่างคือตัวเลขสำคัญ 4 ตัว'],
      ['.dst', 'สัญญาณไฟส่งด่านวันนี้', 'แดง = ยังไม่ส่ง ส้ม = เรียนแล้วรอภาพ เขียว = ส่งแล้ว กดปุ่มเพื่อส่งได้เลย'],
      ['.hb-ring', 'ความก้าวหน้า', 'วงแหวน 4 วงคือ 4 เรื่องที่พัฒนา นับเฉพาะงานที่มีหลักฐาน จุดบนวงคือจุดที่ควรถึงในวันนี้'],
      ['.journey', 'ตอนนี้อยู่ขั้นไหน', 'เส้นทาง 5 ขั้นของแผน ขั้นที่กะพริบคือขั้นปัจจุบัน กดปุ่มในกล่อง “สิ่งที่ต้องทำต่อไป” ได้เลย'],
      ['.devs', '4 เรื่องที่พัฒนา', 'แตะการ์ดเพื่อดูรายละเอียดเต็มของเรื่องนั้น แต่ละเรื่องมีสีประจำตัวของมันเอง'],
      ['.swot', 'ที่มาของแผน (SWOT)', 'จุดแข็ง จุดที่ควรพัฒนา โอกาส และอุปสรรค เป็นเหตุผลว่าทำไมจึงเลือก 4 เรื่องนี้']
    ],
    goals: [
      ['.gtabs3', 'เลือกเรื่อง', 'แตะแท็บเพื่อสลับดูเรื่องที่ 1–4 หรือดูตัวชี้วัดรวมทั้งหมด'],
      ['.gx', 'หัวเรื่อง', 'ชื่อเรื่องเต็ม ความก้าวหน้าเทียบกับที่ควรถึง งานที่ทำแล้ว ตัวชี้วัด และหลักฐาน ดูจบในกรอบเดียว'],
      ['.gv', '3 มุมมอง', '“ภาพรวม” บอกเป้าหมายและเหตุผล “แผนงาน” บอกหมุดหมายและ PDCA “ผลและหลักฐาน” บอกตัวชี้วัดและผลงาน'],
      ['.gn', 'งานถัดไป', 'งานที่ควรทำต่อของเรื่องนี้ กดปุ่มเพื่อไปส่งงานได้เลย']
    ],
    submit: [
      ['.mst', 'เลือกเดือน', 'แตะเดือนที่ต้องการดู ใต้ชื่อเดือนบอกว่าทำแล้วกี่งาน ขีดทองคือเดือนปัจจุบัน'],
      ['.mission', 'เริ่มที่นี่เสมอ', '“ภารกิจตอนนี้” คืองานที่ควรทำก่อนที่สุด ระบบเลือกให้จากวันกำหนดส่ง'],
      ['.sx-r', 'ความคืบหน้าและตัวกรอง', 'ดูว่าเดือนนี้ทำแล้วเท่าไร และแตะชื่อเรื่องเพื่อดูเฉพาะเรื่องนั้น'],
      ['.lane', 'ไล่ทำจากบนลงล่าง', 'งานเลยกำหนดอยู่บนสุด งานของเดือนนี้จัดกลุ่มตามเรื่อง ติ๊กช่องเมื่อทำเสร็จ แตะกรอบงานเพื่ออ่านคำอธิบาย หรือกด “ส่งงาน” เพื่อแนบหลักฐาน']
    ],
    calendar: [
      ['.seg', 'สองโหมดในหน้าเดียว', '“ปฏิทิน” ไว้ดูวันเวลา “บันทึกกิจกรรม” ไว้จดสิ่งที่ทำจริง'],
      ['.cal-grid', 'แตะวันที่', 'แตะวันใดก็ได้ รายละเอียดของวันนั้นจะขึ้นในกรอบข้างปฏิทิน (มือถืออยู่ใต้ปฏิทิน) และบันทึกย้อนหลังได้'],
      ['.gt', 'ภาพรวม 12 เดือน', 'สีเข้ม = ทำครบ สีอ่อน = ทำบางส่วน ★ = จุดส่งงาน']
    ],
    log: [
      ['.seg', 'บันทึกกิจกรรม', 'บันทึก = จดสิ่งที่ทำจริงในแต่ละวัน ต่างจาก “ส่งงาน” ที่เป็นการติ๊กงานตามแผน'],
      ['.tabs', 'เลือกประเภท', 'เลือกชนิดบันทึก เช่น ส่งด่านภาษาอังกฤษ ประชุม ประเมินตนเอง ค่าที่บันทึกจะไปนับเป็นตัวชี้วัด']
    ],
    dashboard: [
      ['.q9-a,.kpis6', 'ถึงไหนแล้ว', 'ตัวเลขใหญ่คือความก้าวหน้ารวม ขีดขาวบนแท่งคือจุดที่ควรถึงวันนี้'],
      ['.q3 .q9:nth-child(2)', 'อะไรช้า', 'เรื่องที่ห่างจากแผนมากที่สุดอยู่บนสุด แตะเพื่อดูรายละเอียด'],
      ['.q3 .q9:nth-child(3)', 'ต้องส่งอะไรต่อ', 'งาน 3 รายการที่ใกล้ถึงกำหนดที่สุด'],
      ['.bultab,.bul', 'แท่งเทียบเป้า', 'แท่งสี = ทำได้จริง ขีดดำ = ควรถึง ณ วันนี้ ถ้าแท่งเลยขีด แปลว่านำหน้าแผน'],
      ['.dt9.big,.mbars', 'รายละเอียดเพิ่มเติม', 'กดเปิดดูตัวชี้วัด จุดส่งงาน และผลงานรายเดือน']
    ],
    videos: [
      ['.vc.now,.vc', 'ไตรมาสละ 1 คลิป', 'กรอบทองคือไตรมาสปัจจุบัน เมื่อใส่ลิงก์แล้วกดเล่นได้ในหน้านี้'],
      ['[data-act=vidscript]', 'ไม่รู้จะพูดอะไร?', 'ระบบร่างบทพูดจากข้อมูลจริงในแผนให้ เติมเฉพาะส่วนใน [ ]'],
      ['.vhow', '4 ขั้นทำคลิป', 'ร่างบท อัด อัปโหลด แล้ววางลิงก์']
    ],
    compare: [
      ['.page-head .btn', 'เพิ่มคู่เปรียบเทียบ', 'ใส่ผลก่อนไว้ก่อนได้ แล้วค่อยกลับมาใส่ผลหลัง'],
      ['.cx', 'อ่านการ์ด', 'ซ้ายคือก่อน ขวาคือหลัง วงกลมโปร่งคือก่อน วงกลมทึบคือหลัง']
    ],
    report: [
      ['.doc-tools', 'ปุ่มเอกสาร', 'แก้ไขข้อความ → ดาวน์โหลด Word → เปิดใน Google Docs → พิมพ์ / PDF'],
      ['.report-preview', 'กระดาษ A4', 'หน้าตาเหมือนที่จะพิมพ์จริง กด “แก้ไขข้อความ” แล้วแตะบนกระดาษเพื่อพิมพ์แก้ได้เลย']
    ],
    docs: [
      ['.shelf', 'ชั้นหนังสือ', 'เล่มละหนึ่งปีการศึกษา ปุ่มสีทองคือเล่มของปีนี้'],
      ['.rdt', 'ความพร้อมของแต่ละเล่ม', 'บอกว่าบทใดพร้อมแล้ว และบทใดยังรอข้อมูลจริง'],
      ['.dl9 [data-act=present]', 'โหมดนำเสนอ', 'สไลด์เต็มจอจากข้อมูลในแผน กด Esc เพื่อปิด']
    ],
    model: [
      ['.mseg', '5 หัวข้อ', '3 โมเดล คณะที่ปรึกษา เส้นทางผู้บริหาร ตารางเชื่อมโยงรายวิชา และเกณฑ์ 7 ข้อ'],
      ['.mflow, .bd-n, .rb-s, .dt9.big', 'เนื้อหาของหัวข้อ', 'อ่านที่มาของแผน หรือกรอกชื่อที่ปรึกษาและคะแนนประเมินตนเองได้จากตรงนี้']
    ],
    memo: [
      ['.sg3', 'หลักฐานการอนุมัติ', 'เมื่อ ผอ. ลงนามแล้ว ถ่ายภาพหรือสแกนแล้วแนบที่นี่'],
      ['.doc-tools', 'ปุ่มเอกสาร', 'แก้ไขข้อความ → ดาวน์โหลด Word → เปิดใน Google Docs → พิมพ์ / PDF']
    ],
    evidence: [
      ['[data-act=evadd]', 'เพิ่มหลักฐาน', 'กดแล้วเลือกรูปหรือไฟล์ ใส่ชื่อ และเลือกเรื่อง'],
      ['.evf', 'มีหลักฐานแค่ไหนแล้ว', 'บอกจำนวนหลักฐานและงานที่ยืนยันแล้วของแต่ละเรื่อง แตะเพื่อดูเฉพาะเรื่องนั้น'],
      ['.evw', 'งานที่ยังขาดหลักฐาน', 'งานที่ติ๊กว่าทำแล้วแต่ยังไม่มีไฟล์ แนบได้จากตรงนี้ทันที']
    ]
  };
  STEPS.plan = STEPS.submit; STEPS.endreport = STEPS.report;
  let steps = [], i = 0, hole, pop;
  const $ = s => document.querySelector(s);
  function end() { hole && hole.remove(); pop && pop.remove(); hole = pop = null; document.removeEventListener('keydown', key); window.removeEventListener('resize', place); }
  function key(e) { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); }
  function target() { const sels = steps[i][0].split(','); for (const s of sels) { const el = $(s.trim()); if (el && el.offsetParent !== null) return el; } return null; }
  function place() {
    const el = target(); if (!el || !hole) return;
    const r = el.getBoundingClientRect(), pad = 6, vh = innerHeight, vw = innerWidth;
    const h = Math.min(r.height + pad * 2, vh * 0.6);
    Object.assign(hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: h + 'px' });
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let top = r.top + h + 14; if (top + ph > vh - 10) top = Math.max(10, r.top - ph - 14);
    if (top < 10 || top + ph > vh - 10) top = vh - ph - 16;
    const left = Math.min(Math.max(12, r.left), vw - pw - 12);
    Object.assign(pop.style, { top: top + 'px', left: left + 'px' });
  }
  function go(n) {
    if (n < 0) return; if (n >= steps.length) return end();
    i = n; const el = target(); if (!el) return go(n + 1);
    const er = el.getBoundingClientRect(), tall = er.height > innerHeight * 0.6; /* กรอบสูงกว่าจอ: ชิดบนใต้แถบบน เพื่อให้เห็นหัวกรอบ */
    window.scrollTo({ top: scrollY + er.top - (tall ? 90 : (innerHeight - er.height) / 2), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const s = steps[i];
    pop.innerHTML = `<button class="icon-btn vt-x" aria-label="ปิด">✕</button><h3>${s[1]}</h3><p>${s[2]}</p>
      <div class="vt-f"><span class="vt-dots">${steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>
      ${i ? '<button class="btn sec sm" data-vt="prev">ย้อนกลับ</button>' : ''}<button class="btn saf sm" data-vt="next">${i === steps.length - 1 ? 'เข้าใจแล้ว' : 'ถัดไป →'}</button></div>`;
    setTimeout(place, 360); setTimeout(place, 800); place();
    pop.querySelector('[data-vt=next]').focus();
  }
  function start(route) {
    end(); steps = (STEPS[route] || []).filter(s => s[0].split(',').some(x => $(x.trim())));
    if (!steps.length) { const t = document.getElementById('toast'); if (t) { t.textContent = 'หน้านี้ยังไม่มีการพาชม ลองดู “คู่มือการใช้งาน”'; t.className = 'toast show'; setTimeout(() => (t.className = 'toast'), 2400); } return; }
    hole = document.createElement('div'); hole.className = 'vt-hole';
    pop = document.createElement('div'); pop.className = 'vt-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'พาชมหน้านี้');
    pop.addEventListener('click', e => { if (e.target.closest('.vt-x')) end(); const b = e.target.closest('[data-vt]'); if (b) go(i + (b.dataset.vt === 'next' ? 1 : -1)); });
    document.body.append(hole, pop); document.addEventListener('keydown', key); window.addEventListener('resize', place);
    go(0);
  }
  window.VTour = { start, end, has: r => !!STEPS[r] };
  // เรียกจากปุ่ม “ช่วยเหลือ” ในแถบบน หรือจาก “เมนู” บนมือถือ
  addEventListener('hashchange', end);
})();
