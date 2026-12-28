/* ตั้งค่าการเชื่อมต่อ
 * - ปล่อย API_URL เป็น '' = โหมดสาธิต (ข้อมูลเก็บในเครื่องนี้เท่านั้น ใช้ทดลองหรือนำเสนอได้ทันที)
 * - ใส่ URL เว็บแอปจาก Apps Script (ลงท้าย /exec) = ใช้ Google Sheets เป็นฐานข้อมูลจริง
 * ไฟล์นี้ไม่มีรหัสลับ เผยแพร่บน GitHub ได้
 */
window.VIRIYA_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbzR1iKHWsSMAzvogU-3m0MG8OwBeEvmTt5ak7_6JeEr7qWktHExIkCLHX1YZbnhMuZV_w/exec',
  // true = เปิดเว็บแล้วใช้ได้เลย ไม่ต้องใส่ PIN (ข้อมูลยังลง Google Sheets จริง) ต้องตั้ง NO_PIN = true ใน Code.gs ด้วย
  // คำเตือน: ใครเปิดที่อยู่เว็บก็ดูและแก้ข้อมูลได้ เมื่อต้องการใช้ PIN ให้เปลี่ยนเป็น false ทั้งสองไฟล์
  NO_PIN: true
};
