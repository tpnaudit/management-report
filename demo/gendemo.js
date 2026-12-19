#!/usr/bin/env node
/* gendemo.js — สร้างเว็บเดโม่ของ Management Report ด้วยบริษัทสมมติทั้งหมด (ไม่ใช้ข้อมูลลูกค้าจริงแม้แต่ตัวเลขเดียว)
   node demo/gendemo.js [โฟลเดอร์ปลายทาง]   (ค่าเริ่มต้น ../management-report-demo)
   - คัดลอกโค้ดแอปปัจจุบัน แล้วเปลี่ยนชื่อคู่ค้ารายใหญ่ในโค้ดเป็น "MT" (Modern Trade) ไม่ให้มีชื่อห้างจริง
   - ไม่มีรหัส: โหลดข้อมูลจาก demo-data.js ตรง ๆ · เก็บค่าในเบราว์เซอร์ด้วย key ของเดโม่เอง ไม่ชนกับเว็บจริงที่อยู่โดเมนเดียวกัน
   - สุ่มแบบกำหนด seed ได้ตัวเลขเดิมทุกครั้ง */
'use strict';
const fs = require('fs'), path = require('path');
const APP = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(APP, '..', 'management-report-demo'));
const KA = 'MT';   // ชื่อที่ใช้แทนคู่ค้ารายใหญ่ในเดโม่

/* ---------- สุ่มแบบมี seed ---------- */
let seed = 20261215;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const between = (a, b) => a + (b - a) * rnd();
const int = (a, b) => Math.floor(between(a, b + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const round2 = v => Math.round(v * 100) / 100;
const iso = (y, m, d, h) => new Date(Date.UTC(y, m - 1, d, (h || 12) - 7)).toISOString();
const addDays = (s, n) => new Date(new Date(s).getTime() + n * 864e5).toISOString();

/* ---------- บริษัทสมมติ: บริษัท ขนมดี ฟู้ดส์ จำกัด ขายขนมขบเคี้ยวเป็นถุง ---------- */
const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
const PRODUCTS = [
  { sku: 'KD50-ORG', name: 'ขนมดี มันฝรั่งแผ่น 50 ก. รสดั้งเดิม', cost: 9.6, mt: 16, web: 20, mtShare: 0.34, webShare: 0.16 },
  { sku: 'KD50-BBQ', name: 'ขนมดี มันฝรั่งแผ่น 50 ก. รสบาร์บีคิว', cost: 9.9, mt: 16, web: 20, mtShare: 0.28, webShare: 0.14 },
  { sku: 'KD50-SEA', name: 'ขนมดี มันฝรั่งแผ่น 50 ก. รสสาหร่าย', cost: 10.2, mt: 16, web: 20, mtShare: 0.14, webShare: 0.12 },
  { sku: 'KD120-ORG', name: 'ขนมดี มันฝรั่งแผ่น 120 ก. รสดั้งเดิม', cost: 21.5, mt: 35, web: 45, mtShare: 0.14, webShare: 0.2 },
  { sku: 'KD120-BBQ', name: 'ขนมดี มันฝรั่งแผ่น 120 ก. รสบาร์บีคิว', cost: 22.1, mt: 35, web: 45, mtShare: 0.1, webShare: 0.16 },
  { sku: 'KDBOX-6', name: 'ขนมดี ชุดของขวัญ 6 ถุง', cost: 92, mt: 0, web: 189, mtShare: 0, webShare: 0.22 }
];
const P = Object.fromEntries(PRODUCTS.map(p => [p.sku, p]));
const PROMO_SKUS = ['KD50-ORG', 'KD50-BBQ'];
// จำนวนถุงที่ส่งเข้า MT ต่อเดือน (ก.ย. มีโปร 1 แถม 1 จึงสั่งเพิ่มมาก)
const MT_BAGS = { '2026-06': 118000, '2026-07': 126000, '2026-08': 131000, '2026-09': 214000, '2026-10': 122000, '2026-11': 128000 };
// ช่องทางอื่น: ชื่อในโปรแกรมขาย → ช่องทางของรายงาน · เอกสารต่อเดือน · ยอดเฉลี่ยต่อใบ (บาท)
const OTHER = [
  { raw: 'Facebook ขนมดี', ch: 'FB', docs: 150, avg: 620 },
  { raw: 'Shopee', ch: 'SH', docs: 210, avg: 380 },
  { raw: 'LINE OA ขนมดี', ch: 'LINE', docs: 70, avg: 540 },
  { raw: 'ทีมขายร้านค้าส่ง', ch: 'Sale ทีมเหนือ', docs: 28, avg: 6200 },
  { raw: 'ทีมขายร้านค้าส่ง กทม.', ch: 'Sale ทีมกลาง', docs: 32, avg: 5400 },
  { raw: 'Walk in', ch: 'Others', docs: 14, avg: 350 }
];
const growth = { '2026-06': 0.92, '2026-07': 0.97, '2026-08': 1.0, '2026-09': 1.04, '2026-10': 1.1, '2026-11': 1.16 };
const WH = [['DC บางนา', 0.31], ['DC ลำลูกกา', 0.24], ['DC ขอนแก่น', 0.17], ['DC เชียงใหม่', 0.15], ['DC สุราษฎร์ธานี', 0.13]];
const TRUCK = { 'DC บางนา': 0.11, 'DC ลำลูกกา': 0.12, 'DC ขอนแก่น': 0.27, 'DC เชียงใหม่': 0.34, 'DC สุราษฎร์ธานี': 0.39 };

const parts = [], sold = {};   // sold[month][sku] = จำนวนตามใบขาย (ใช้ทำตารางต้นทุน)
const addSold = (m, sku, q) => { (sold[m] || (sold[m] = {}))[sku] = (sold[m][sku] || 0) + q; };
const part = (o, lines) => { const p = Object.assign({ used: true, info: '', hasMap: false }, o, { lines }); parts.push(p); return p; };

MONTHS.forEach((m, mi) => {
  const y = +m.slice(0, 4), mo = +m.slice(5), dim = new Date(y, mo, 0).getDate(), MM = String(mo).padStart(2, '0'), g = growth[m];
  const file = `ขนมดี All Report ${['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'][mi]} 2026.xlsx`;
  const sales = [], ret = [], ord = [], exps = [], cancelled = []; let vSales = 0, vRet = 0;
  /* ใบขาย MT: ใบละหลายพันถุง ส่งแยกคลัง เครดิต 60 วัน */
  let bagsLeft = MT_BAGS[m]; const nInv = mi === 3 ? 12 : 8;
  for (let i = 1; i <= nInv; i++) {
    const doc = `INV.${y}${MM}${String(i).padStart(3, '0')}`, day = Math.min(dim, Math.round(i * dim / (nInv + 1)) + int(-1, 1)), date = iso(y, mo, day);
    const bags = i === nInv ? bagsLeft : Math.round(MT_BAGS[m] / nInv * between(0.85, 1.15)); bagsLeft -= bags;
    const lines = PRODUCTS.filter(p => p.mt).map(p => { const promoBoost = mi === 3 && PROMO_SKUS.includes(p.sku) ? 1.45 : 1; return { p, qty: Math.max(0, Math.round(bags * p.mtShare * promoBoost / (mi === 3 ? 1.3 : 1) / 12) * 12) }; });
    const pre = lines.reduce((s, l) => s + l.qty * l.p.mt, 0), val = round2(pre * 1.07); vSales += val;
    lines.forEach((l, k) => { sales.push({ kind: 'sale', doc, date, month: m, first: k === 0, value: val, payDate: null, rawChannel: 'Modern Trade', customer: '', note: '', sku: l.p.sku, name: l.p.name, qty: l.qty, docQty: l.qty, price: l.p.mt, revenue: l.qty * l.p.mt }); addSold(m, l.p.sku, l.qty); });
    ord.push({ doc, name: `CJ-ค่าขนส่ง 10ล้อ ${pick(WH)[0]}`, amount: round2(between(8200, 11800)), payDate: addDays(date, 30) });
  }
  /* ช่องทางอื่น: ใบเล็ก จ่ายทันที ค่าส่งผูกใบขาย */
  let soNo = 1;
  OTHER.forEach(o => {
    const n = Math.round(o.docs * g * between(0.9, 1.1));
    for (let i = 0; i < n; i++) {
      const doc = `SO-${y}${MM}${String(soNo++).padStart(4, '0')}`, day = int(1, dim), date = iso(y, mo, day);
      const k = rnd() < 0.7 ? 1 : 2, chosen = []; while (chosen.length < k) { const p = (() => { let r = rnd(), acc = 0; for (const p of PRODUCTS) { acc += p.webShare; if (r <= acc) return p; } return PRODUCTS[0]; })(); if (!chosen.includes(p)) chosen.push(p); }
      const target = o.avg * between(0.5, 1.6), price = p => o.ch.startsWith('Sale') ? Math.round(p.web * 0.82) : p.web;
      const lines = chosen.map(p => ({ p, qty: Math.max(1, Math.round(target / k / price(p))), price: price(p) }));
      const pre = lines.reduce((s, l) => s + l.qty * l.price, 0), val = round2(o.ch === 'SH' || o.ch.startsWith('Sale') ? pre * 1.07 : pre);
      if (rnd() < 0.012) { cancelled.push({ doc, month: m, rawChannel: o.raw, preVat: pre }); continue; }
      vSales += val;
      lines.forEach((l, j) => { sales.push({ kind: 'sale', doc, date, month: m, first: j === 0, value: val, payDate: addDays(date, o.ch.startsWith('Sale') ? 15 : 1), rawChannel: o.raw, customer: '', note: '', sku: l.p.sku, name: l.p.name, qty: l.qty, docQty: l.qty, price: l.price, revenue: l.qty * l.price }); addSold(m, l.p.sku, l.qty); });
      if (!o.ch.startsWith('Sale') && o.ch !== 'Others') ord.push({ doc, name: o.ch === 'SH' ? 'SH-ค่าส่ง Shopee' : 'EXP-ค่าส่ง Flash', amount: round2(between(38, 65)), payDate: addDays(date, 2) });
    }
  });
  /* ใบลดหนี้: MT ของเสียหาย (ลดรายได้ ต้นทุนยังอยู่) และขาดส่ง 1 ใบ */
  for (let i = 1; i <= 3; i++) {
    const doc = `CN-${y}${MM}${String(i).padStart(3, '0')}`, date = iso(y, mo, int(5, dim)), p = P[pick(PROMO_SKUS)], q = 12 * int(1, 4), pre = q * p.mt, val = round2(pre * 1.07); vRet += val;
    ret.push({ kind: 'return', doc, date, month: m, first: true, value: val, payDate: date, rawChannel: 'Modern Trade', customer: '', note: i === 3 ? 'ขาดส่ง' : 'สินค้าเสียหาย ทำลายทิ้ง', sku: p.sku, name: p.name, qty: q, docQty: q, price: p.mt, revenue: pre });
    if (i === 3) addSold(m, p.sku, -q);
  }
  /* ค่าใช้จ่าย (ชื่อมีรหัสนำหน้าช่องทาง ตามหลักที่ให้ลูกค้าคีย์) */
  const mtPre = sales.filter(s => s.rawChannel === 'Modern Trade').reduce((s, l) => s + l.revenue, 0);
  const E = (name, category, amount, hint, payDay, prefix) => exps.push({ source: 'รายจ่ายอื่น', date: iso(y, mo, Math.min(dim, payDay || 28)), month: m, contact: '', name, category, prefix: prefix || name.split('-')[0], hint: hint || '', amount: round2(amount), payDate: iso(y, mo, Math.min(dim, payDay || 28)), payStatus: 'ชำระครบ' });
  E('CJ-ค่ากระจายสินค้า (DC fee)', 'ค่ากระจายสินค้า(DC Fee)', mtPre * 0.06, 'var');
  E('CJ-ค่างบสนับสนุน', 'ค่างบสนับสนุน', mtPre * 0.03, 'var');
  E('CJ-ค่าสนับสนุนสาขาใหม่', 'ค่าสนับสนุนสาขาใหม่', mtPre * 0.005, 'var');
  E('CJ-theme premium ส่วนลดหน้าร้าน', 'ค่าจัดโปรส่วนลดหน้าร้าน', mtPre * between(0.008, 0.016), 'var');
  WH.forEach(([w]) => E(`CJ-ค่าลงสินค้า ${w}`, 'ค่าจ้างลงสินค้า', between(900, 2600), 'var'));
  if (m === '2026-09') E('CJ-ค่าชดเชยโปร 1 แถม 1 รอบ 15–30/9', 'ค่าจัดโปรส่วนลดหน้าร้าน', 1186400, 'var', 30);
  if (m === '2026-11') E('CJ-ค่าปรับส่งสินค้าไม่ครบ', 'ค่าปรับชดเชย', 6400, 'var');
  E('FC-ค่าเช่าโกดัง', 'ค่าเช่าโกดัง', 65000, 'fix', 5);
  E('FC-เงินเดือนกรรมการ', 'เงินเดือนกรรมการ', 60000, 'fix', 28); E('FC-เงินเดือนกรรมการ', 'เงินเดือนกรรมการ', 60000, 'fix', 28);
  E('FC-เงินเดือนพนักงาน', 'เงินเดือน', 96000 + (mi >= 3 ? 14000 : 0), 'fix', 28);
  E('FC-ประกันสังคม', 'เงินสมทบประกันสังคม', 5250, 'fix', 15);
  E('FC-ค่าทำบัญชี', 'ค่าทำบัญชี', 9000, 'fix', 25);
  E('FC-ค่าโทรศัพท์ เบอร์ขนส่ง', 'ค่าโทรศัพท์', 650, 'fix', 20);
  E('FC-ค่าโทรศัพท์กรรมการ', 'ค่าโทรศัพท์', 1250, 'fix', 20);
  E('FC-ค่าน้ำ-ไฟ โกดัง', 'ค่าน้ำค่าไฟฟ้า', between(3200, 4100), 'fix', 22);
  E('FC-ค่าระบบขายออนไลน์', 'ค่าซอร์ฟแวร์', 1900, 'fix', 3);
  E('EXP-ค่าน้ำมันรถกระบะ ส่งร้านค้า', 'ค่าขนส่ง', between(13000, 19000), 'var', 30);
  E('EXP-ทางด่วน', 'ค่าใช้จ่ายในการเดินทาง', between(700, 1600), 'fix', 30);
  E('EXP-กล่องและเทป', 'ค่าบรรจุภัณฑ์', between(5200, 8800), 'var', 18);
  E('EXP-ค่าจ้างรายวัน ลงสินค้า', 'ค่าจ้างพนักงานรายวัน', between(7000, 11000), 'var', 30);
  E('EXP-ค่าซ่อมรถโฟคลิฟท์', 'ค่าซ่อมบำรุง', mi % 2 ? between(2500, 6000) : 0, 'fix', 12);
  if (mi === 1 || mi === 4) E('EXP-ค่าทำคลิปรีวิวสินค้า', 'ค่าใช้จ่ายการตลาด', 24000, 'fix', 10);
  E('FB01-meta ads', 'ค่าใช้จ่ายการตลาด', 38000 * g, 'var', 28);
  E('SH-ADS Shopee', 'ค่าใช้จ่ายการตลาด', 14500 * g, 'var', 28);
  E('SH-ค่าธรรมเนียม Shopee', 'ค่าธรรมเนียม/คอมมิชชั่น', sales.filter(s => s.rawChannel === 'Shopee').reduce((s, l) => s + l.revenue, 0) * 0.085, 'var', 28);
  E('LINE01-LINE OA ข้อความ', 'ค่าซอร์ฟแวร์', 1500, 'fix', 2);
  E('SA01-ค่าคอมทีมขาย ทีมเหนือ', 'ค่าคอมมิชชั่น', sales.filter(s => s.rawChannel === 'ทีมขายร้านค้าส่ง').reduce((s, l) => s + l.revenue, 0) * 0.03, 'var');
  E('SA02-ค่าคอมทีมขาย ทีมกลาง', 'ค่าคอมมิชชั่น', sales.filter(s => s.rawChannel === 'ทีมขายร้านค้าส่ง กทม.').reduce((s, l) => s + l.revenue, 0) * 0.03, 'var');
  E('TAX-ภาษีมูลค่าเพิ่ม ภพ.30', 'ภาษี', between(60000, 120000), '', 15);
  exps.forEach(e => { if (!e.amount) e.amount = 0; });
  const ex2 = exps.filter(e => e.amount > 0);

  part({ name: file + ' › รายการขาย แบบละเอียด', file, kind: 'sales', label: 'รายการขาย (รายบรรทัด)', learned: {}, valueByMonth: { [m]: vSales }, cancelled: cancelled.length, cancelledDocs: cancelled }, sales);
  part({ name: file + ' › รายการรับคืนสินค้าเข้า', file, kind: 'returns', label: 'รับคืนสินค้า', learned: {}, valueByMonth: { [m]: vRet }, cancelled: 0, cancelledDocs: [] }, ret);
  part({ name: file + ' › รายจ่ายอื่น แบบละเอียด', file, kind: 'expenses', label: 'รายจ่ายอื่น' }, ex2);
  part({ name: file + ' › รายการขาย รายการค่าใช้จ่าย', file, kind: 'orderExp', label: 'ค่าใช้จ่ายที่ผูกกับใบขาย' }, ord);
  part({ name: file + ' › ยอดขาย', file, kind: 'salesSummary', label: 'สรุปยอดขายรายเอกสาร', byMonth: { [m]: vSales - vRet } }, undefined);
  /* ใบซื้อ: สั่งผลิตต้นเดือน ค่าขนส่งเข้าคลังผูกใบซื้อ จ่ายเดือนถัดไป */
  const need = {}; PRODUCTS.forEach(p => { need[p.sku] = Math.round(((sold[m] || {})[p.sku] || 0) * between(0.95, 1.12) / 12) * 12; });
  const po = `PO-${y}${MM}001`, poDate = iso(y, mo, 3), items = PRODUCTS.map(p => ({ sku: p.sku, name: p.name, qty: need[p.sku], total: round2(need[p.sku] * p.cost * between(0.96, 1.02)) }));
  const poPre = round2(items.reduce((s, i) => s + i.total, 0));
  part({ name: file + ' › รายการซื้อ แบบละเอียด', file, kind: 'purchases', label: 'รายการซื้อสินค้า' }, [{ doc: po, date: poDate, month: m, contact: '', value: round2(poPre * 1.07), preVat: poPre, payDate: addDays(poDate, 30), payStatus: 'ชำระครบ', items }]);
  part({ name: file + ' › รายการซื้อ รายการค่าใช้จ่าย', file, kind: 'purchaseExp', label: 'ค่าใช้จ่ายนำเข้า (ผูกใบซื้อ)' }, [{ doc: po, name: 'ค่าขนส่งจากโรงงานเข้าคลัง', amount: round2(poPre * 0.035), payDate: addDays(poDate, 20) }]);
  parts.push({ name: file + ' › ใบซื้อ (ใช้ทำต้นทุน)', file, kind: '_buy', used: false, month: m, items, alloc: poPre * 0.035 });
});

/* ---------- ตารางต้นทุนถัวเฉลี่ยรายงวด (แบบที่สำนักงานทำ) ---------- */
const costLines = []; const open = {}; PRODUCTS.forEach(p => { open[p.sku] = { q: Math.round(((sold['2026-06'] || {})[p.sku] || 0) * 0.6), v: 0 }; open[p.sku].v = open[p.sku].q * p.cost; });
MONTHS.forEach(m => {
  const b = parts.find(x => x.kind === '_buy' && x.month === m), bsum = b.items.reduce((s, i) => s + i.total, 0);
  PRODUCTS.forEach(p => {
    const it = b.items.find(i => i.sku === p.sku), o = open[p.sku], alloc = bsum ? b.alloc * it.total / bsum : 0;
    const availQ = o.q + it.qty, availV = o.v + it.total + alloc, cost = availQ ? availV / availQ : p.cost;
    const inv = (sold[m] || {})[p.sku] || 0, leak = PROMO_SKUS.includes(p.sku) ? Math.round(inv * between(0.004, 0.012)) : 0, soldQ = Math.min(availQ, inv + leak), closeQ = availQ - soldQ;
    costLines.push({ month: m, sku: p.sku, cost, name: p.name, cum: false, label: '', openQty: o.q, openVal: o.v, buyQty: it.qty, buyVal: it.total, alloc, closeQty: closeQ, closeVal: closeQ * cost, soldQty: soldQ, cogs: soldQ * cost });
    open[p.sku] = { q: closeQ, v: closeQ * cost };
  });
});
for (let i = parts.length - 1; i >= 0; i--) if (parts[i].kind === '_buy') parts.splice(i, 1);
part({ name: 'Management Report สำนักงาน.xlsx › ต้นทุนราย SKU', file: 'Management Report สำนักงาน.xlsx', kind: 'costTable', label: 'ต้นทุนถัวเฉลี่ยรายงวด (สำนักงาน)' }, costLines);
/* ยอดขาย MT แยกคลัง และค่ารถต่อถุงของแต่ละคลัง */
const whLines = []; MONTHS.forEach(m => { const mt = parts.filter(x => x.kind === 'sales').flatMap(x => x.lines).filter(l => l.month === m && l.rawChannel === 'Modern Trade').reduce((s, l) => s + l.revenue, 0); WH.forEach(([w, sh]) => whLines.push({ month: m, wh: w, sales: Math.round(mt * sh * between(0.94, 1.06)) })); });
part({ name: 'ยอดขาย MT แยกคลัง.xlsx', file: 'ยอดขาย MT แยกคลัง.xlsx', kind: 'cjWarehouse', label: 'ยอดขาย CJ แยกคลัง (ลูกค้าสรุป)' }, whLines);
part({ name: 'ค่ารถไปคลัง MT.xlsx', file: 'ค่ารถไปคลัง MT.xlsx', kind: 'truckRates', label: 'อัตราค่ารถไปคลัง CJ (ลูกค้าสรุป)' }, Object.keys(TRUCK).map(w => ({ wh: w, type: '10 ล้อ', trip: Math.round(TRUCK[w] * 6000), perBag: TRUCK[w] })));
parts.forEach(p => { if (p.lines === undefined) delete p.lines; p.info = p.info || (p.lines ? `${p.lines.length} บรรทัด (ข้อมูลสมมติ)` : 'ข้อมูลสมมติ'); });

/* ---------- ค่าที่ตั้งไว้ของกิจการสมมติ ---------- */
const cfg = {
  channelMap: { 'Modern Trade': 'CJ', 'Facebook ขนมดี': 'FB', 'Shopee': 'SH', 'LINE OA ขนมดี': 'LINE', 'ทีมขายร้านค้าส่ง': 'Sale ทีมเหนือ', 'ทีมขายร้านค้าส่ง กทม.': 'Sale ทีมกลาง', 'Walk in': 'Others' },
  prefixMap: { CJ: 'CJ', FC: 'ส่วนกลาง', EXP: 'ส่วนกลาง', TAX: 'ไม่นับ', FB01: 'FB', SH: 'SH', LINE01: 'LINE', SA01: 'Sale ทีมเหนือ', SA02: 'Sale ทีมกลาง' },
  catNature: {}, cost: {}, tta: { cs: 3, ns: 0.5, dc: 6 },
  promo: { mode: 'accrual', rate: 2.2, skus: PROMO_SKUS.slice() },
  notes: {
    price: 'ตัวอย่าง: ราคาส่ง MT ถุง 50 ก. 16 บาท ขอปรับเป็น 17.50 บาท (ข้อมูลสมมติ)',
    fc: 'ตัวอย่างประมาณการ: เงินสดต้นงวดให้ใส่ยอดในบัญชีธนาคารจริง (ข้อมูลสมมติ)',
    channels: 'ค่าโฆษณาและค่าธรรมเนียมนับจากรายการที่มีรหัสช่องทางนำหน้า เช่น FB01-meta ads (ข้อมูลสมมติ)',
    warehouse: 'ค่ารถต่อถุงคิดจากรถ 10 ล้อเต็มคัน (ข้อมูลสมมติ)',
    productLabel: 'มันฝรั่งแผ่น 50 ก.', nameTrim: 'ขนมดี มันฝรั่งแผ่น ',
    channelWarn: {}
  },
  adjustments: [], promoRounds: [], cjCreditDays: 60, cashOpen: 2500000, cjNewPrice: 17.5, present: false, promoInst: 3, fc: {},
  channelRules: [], noCJ: ['น้ำมันรถกระบะ', 'ทางด่วน', 'เบอร์ขนส่ง', 'โทรศัพท์กรรมการ', 'ทำคลิป'], excludeWords: [], partialWords: [{ word: 'ประกันสังคม', pct: 50 }],
  monthSource: {}, purchaseMonth: {}, purchaseFeeSkus: [], catGroup: {}, rev: 1
};
const data = { v: 1, made: '2026-12-15T00:00:00.000Z', demo: true, cfg, files: parts };

/* ---------- ตรวจด้วย engine จริงก่อนเขียนไฟล์ ---------- */
global.window = global;
(0, eval)(fs.readFileSync(path.join(APP, 'engine.js'), 'utf8'));
const revive = JSON.parse(JSON.stringify(data), (k, v) => (k === 'date' || k === 'payDate') && typeof v === 'string' ? new Date(v) : v);
const model = Engine.build(revive.files, revive.cfg);
console.log('เดือน | รายได้ | ต้นทุน | กำไร(ประมาณการ) | กำไร(บิลจริง) | สัดส่วน MT | กำไรสุทธิ MT');
model.months.forEach(m => { const a = Engine.compute(model, revive.cfg, m, 'accrual'), b = Engine.compute(model, revive.cfg, m, 'actual'), c = a.channels.find(x => x.channel === 'CJ'); console.log([m, a.totals.revenue, a.totals.cogs, a.totals.op, b.totals.op].map(v => typeof v === 'number' ? Math.round(v).toLocaleString() : v).join(' | '), '|', (c.share * 100).toFixed(1) + '%', '|', Math.round(c.net).toLocaleString()); });
console.log('checks', JSON.stringify({ ch: model.checks.unmappedCh, pre: model.checks.unmappedPrefix, noCost: model.checks.noCost, orphan: model.checks.orphan }));

/* ---------- เขียนเว็บเดโม่ ---------- */
const swap = s => s.replace(/CJ/g, KA);
fs.mkdirSync(path.join(OUT, 'lib'), { recursive: true });
['xlsx.full.min.js', 'exceljs.min.js', 'exceljs.LICENSE.txt'].forEach(f => { const s = path.join(APP, 'lib', f); if (fs.existsSync(s)) fs.copyFileSync(s, path.join(OUT, 'lib', f)); });
['importer.js', 'engine.js', 'models.js', 'tips.js', 'export.js'].forEach(f => fs.writeFileSync(path.join(OUT, f), swap(fs.readFileSync(path.join(APP, f), 'utf8'))));
fs.copyFileSync(path.join(APP, 'app.css'), path.join(OUT, 'app.css'));
fs.appendFileSync(path.join(OUT, 'app.css'), '\n/* เดโม่ */\n.demo-badge{display:inline-block;margin-left:8px;padding:1px 9px;border-radius:999px;background:#fff3d6;color:#8a5a00;font-size:12px;font-weight:600;vertical-align:middle}\n');
let app = swap(fs.readFileSync(path.join(APP, 'app.js'), 'utf8'));
const must = (a, b) => { if (app.indexOf(a) < 0) throw new Error('หาไม่เจอใน app.js: ' + a.slice(0, 60)); app = app.split(a).join(b); };
must("'mr_cfg_v3'", "'mrdemo_cfg'"); must("'mr_cfg_web_'", "'mrdemo_cfg_web_'"); must("'mr_pin'", "'mrdemo_pin'");
must('try { d = await openEnc(pin); }', "try { d = JSON.parse(JSON.stringify(window.MR_DATA), (k, v) => (k === 'date' || k === 'payDate') && typeof v === 'string' ? new Date(v) : v); }");
must('else if (window.MR_ENC) startHosted();', 'else if (window.MR_DATA) unlock(\'\', true);');
fs.writeFileSync(path.join(OUT, 'app.js'), app);
let html = swap(fs.readFileSync(path.join(APP, 'index.html'), 'utf8'));
html = html.replace('<title>Management Report</title>', '<title>Management Report · Demo</title>')
  .replace('<div class="t">Management Report</div>', '<div class="t">Management Report <span class="demo-badge">Demo · บริษัทสมมติ</span></div>')
  .replace(/<script src="client-config\.js"[^>]*><\/script>\s*/, '')
  .replace(/<script src="data\.enc\.js"[^>]*><\/script>/, '<script src="demo-data.js"></script>');
if (html.indexOf('demo-data.js') < 0) throw new Error('ไม่เจอแท็ก data.enc.js ใน index.html');
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, 'demo-data.js'), '/* ข้อมูลสมมติทั้งหมด ไม่ใช่ข้อมูลของบริษัทใด สร้างด้วย gendemo.js */\nwindow.MR_DATA=' + swap(JSON.stringify(data)) + ';\n');
fs.writeFileSync(path.join(OUT, 'README.md'), '# Management Report · Demo\n\nเดโม่ Dashboard ผลดำเนินงานรายเดือน ข้อมูลของบริษัทสมมติ "ขนมดี ฟู้ดส์" ทั้งหมด ไม่ใช่ข้อมูลจริง\n\nสร้างด้วย `demo/gendemo.js` ใน repo management-report ห้ามแก้ไฟล์ในโฟลเดอร์นี้ตรง ๆ\n');
console.log('เขียนเดโม่แล้ว', OUT);
