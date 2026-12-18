/* models.js — โมเดล "ถ้าไม่มี CJ" และตารางเทียบค่าใช้จ่ายรายเดือน (ต่อจาก engine.js) */
(function (g) {
  'use strict';
  const E = g.Engine, sum = (a, f) => a.reduce((s, x) => s + f(x), 0);

  /* ---------- ถ้าไม่มี CJ ---------- */
  // ตัดยอดขาย ต้นทุน และค่าใช้จ่ายตรงของ CJ ออก ส่วนกลางยังอยู่ครบ เว้นแต่กรอกว่าลดได้
  // o.save = ค่าใช้จ่ายส่วนกลางที่ลดได้ต่อเดือน (บาท), o.grow = ช่องทางอื่นขายเพิ่ม (%)
  function noCJ(model, cfg, month, mode, o) {
    o = o || {};
    const r = E.compute(model, cfg, month, mode), t = r.totals, b = E.breakeven(model, cfg, month, mode);
    const cj = r.channels.find(c => c.channel === 'CJ') || { revenue: 0, qty: 0, cogs: 0, direct: 0, contrib: 0, alloc: 0, net: 0, share: 0 };
    const direct = sum(r.channels, c => c.direct), save = Math.min(Math.max(0, +o.save || 0), Math.max(0, r.shared)), growPct = +o.grow || 0;
    const cjFix = sum(r.expenses.filter(e => e.channel === 'CJ' && e.nature === 'fix'), e => e.amount);
    const revN = t.revenue - cj.revenue, fix = t.fixExp - cjFix - save;
    const rate = b.cmrN;   // ขายช่องทางอื่น 1 บาท เหลือไปจ่ายค่าใช้จ่ายประจำกี่บาท (อัตราเดียวกับหน้าจุดคุ้มทุน)
    const growRev = revN * growPct / 100, growGain = growRev * rate;
    const now = { revenue: t.revenue, cogs: t.cogs, gp: t.gp, direct, shared: r.shared, op: t.op };
    const base = { revenue: revN, cogs: t.cogs - cj.cogs, direct: direct - cj.direct, shared: r.shared };
    base.gp = base.revenue - base.cogs; base.op = base.gp - base.direct - base.shared;
    const plan = { op: base.op + save + growGain };
    const need = target => rate > 0 ? Math.max(0, (target + fix) / rate) : null;
    const beRev = need(0), sameRev = need(t.op);
    return { month, now, base, plan, cj, save, rate, revN, diff: base.op - t.op,
      beMore: beRev == null ? null : Math.max(0, beRev - revN), sameMore: sameRev == null ? null : Math.max(0, sameRev - revN) };
  }

  /* ---------- เทียบค่าใช้จ่ายรายเดือน ---------- */
  const TH = '(?:ม\\.ค|ก\\.พ|มี\\.ค|เม\\.ย|พ\\.ค|มิ\\.ย|ก\\.ค|ส\\.ค|ก\\.ย|ต\\.ค|พ\\.ย|ธ\\.ค)\\.?';
  const FULL = 'มกราคม|กุมภาพันธ์|มีนาคม|เมษายน|พฤษภาคม|มิถุนายน|กรกฎาคม|สิงหาคม|กันยายน|ตุลาคม|พฤศจิกายน|ธันวาคม';
  const INST = /\(?\s*(?:งวด(?:ที่)?\s*)?(\d{1,2})\s*\/\s*(\d{1,2})\s*\)?\s*$/;
  const RE_M = new RegExp('(?:(?<!เงิน)เดือน\\s*)?' + TH + '\\s*\\d{0,4}', 'g'), RE_F = new RegExp('(?:(?<!เงิน)เดือน\\s*)?(?:' + FULL + ')\\s*\\d{0,4}', 'g');
  // งวดผ่อน เช่น "ตู้ออฟฟิศ(8/10)" หรือ "งวด6/7" (ต้องมีวงเล็บหรือคำว่างวด กันสับสนกับวันที่)
  function instOf(n) {
    if (!/\(\s*\d{1,2}\s*\/\s*\d{1,2}\s*\)\s*$|งวด(?:ที่)?\s*\d{1,2}\s*\/\s*\d{1,2}\s*$/.test(n)) return null;
    const m = n.match(INST); return m && +m[1] <= +m[2] ? { no: +m[1], of: +m[2] } : null;
  }
  // ชื่อกลางของรายการ: ตัดรหัสนำหน้า เดือน ปี วันที่ รอบ เลขที่ใบขน และเลขงวด ให้รายการเดียวกันของแต่ละเดือนมาอยู่บรรทัดเดียวกัน
  function keyName(n) {
    let s = String(n || '').replace(/ \(นับ [\d.]+% จาก [\d,.]+\)$/, '').replace(/^[A-Z]{2,4}\d{0,2}\s*-\s*/, '').trim();
    if (instOf(s)) s = s.replace(INST, '');
    s = s.replace(/SA?\d{2,}(?:[-+]\d+[A-Z]?)*/g, '').replace(/(ค่าตัก)\s*(?:DC\d|KK|BW)/g, '$1')
      .replace(/รอบ\s*\d+\/\d+\s*-\s*\d+\/\d+/g, '').replace(/\d+\s*[-\/]\s*\d+\/\d+(?:\/\d+)?/g, '').replace(/\d{1,2}\/\d{1,2}(?:\/\d{2,4})?/g, '')
      .replace(RE_M, '').replace(RE_F, '').replace(/เดือน\s*\d{1,2}\s*[.\/]\s*\d{2,4}/g, '').replace(/\s+/g, ' ').replace(/[\s\-·]+$/, '').trim();
    return s || String(n || '(ไม่มีชื่อ)');
  }
  // ต่างกัน 1 ตัวอักษร (พิมพ์ผิด) และตัวที่ต่างไม่ใช่ตัวเลขหรือตัวอังกฤษ ถือเป็นรายการเดียวกัน
  function typo(a, b) {
    if (a.length < 10 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, x = a.length, y = b.length; while (i < x && i < y && a[i] === b[i]) i++;
    while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; }
    return x - i <= 1 && y - i <= 1 && !/[0-9A-Za-z]/.test(a.slice(i, x) + b.slice(i, y));
  }
  const G_IMPORT = 'ค่านำเข้าสินค้า (รวมอยู่ในต้นทุนสินค้า)';

  function expenseMatrix(model, cfg, month) {
    const months = model.months.slice(), rows = {}, byCh = {};
    const put = (m, channel, main, sub, name, amount) => {
      if (!months.includes(m)) return;
      let k = keyName(name); const ck = channel + '|' + main, keys = byCh[ck] || (byCh[ck] = []);
      if (!keys.includes(k)) { const same = keys.find(x => typo(x, k)); if (same) k = same; else keys.push(k); }
      const id = ck + '|' + k, r = rows[id] || (rows[id] = { channel, main, sub, name: k, m: {} }), c = r.m[m] || (r.m[m] = { amt: 0, n: 0, names: [], inst: [] });
      c.amt += amount; c.n++; if (c.names.length < 8 && !c.names.includes(name)) c.names.push(name);
      const it = instOf(String(name)); if (it) { c.inst.push(it.no); r.of = it.of; }
    };
    // ใช้ยอดที่คีย์จริงเต็มจำนวน รวมภาษีและสินทรัพย์ที่ไม่นับในกำไรขาดทุน เพราะจุดประสงค์คือดูว่าคีย์ครบไหม
    model.expenses.slice().sort((a, b) => a.month < b.month ? -1 : a.month > b.month ? 1 : 0).forEach(e => put(e.month, e.channel, e.main, e.sub, e.name, e.fullAmount != null ? e.fullAmount : e.amount));
    const docM = {}; model.purchases.forEach(p => { docM[p.doc] = p.month; });
    (model.purchaseExp || []).forEach(p => put(docM[p.doc], E.SHARED, G_IMPORT, 'ค่านำเข้าผูกใบซื้อ', p.name, p.amount));

    const hasFile = m => model.has(m).expenses, prior = months.filter(m => m < month && hasFile(m)).slice(-3), n = prior.length;
    const list = Object.values(rows);
    list.forEach(r => {
      const now = r.m[month], past = prior.map(m => r.m[m]).filter(Boolean), p = past.length, avg = p ? sum(past, c => c.amt) / p : 0;
      const set = (f, w) => { r.flag = f; r.why = w; };
      r.avg = avg; r.last = past[p - 1] || null; r.lastMonth = prior.filter(m => r.m[m]).pop() || ''; set('', '');
      if (!n || !hasFile(month)) return;
      const seen = Math.max(0, ...past.map(c => Math.max(0, ...c.inst)));
      if (seen && !now) { if (seen < r.of) set('miss', `ผ่อนถึงงวด ${seen}/${r.of} แล้ว ยังไม่มีงวด ${seen + 1}/${r.of}`); return; }
      if (seen && now.inst.length) { const lo = Math.min(...now.inst); if (lo > seen + 1) set('miss', `ข้ามจากงวด ${seen}/${r.of} ไป ${lo}/${r.of}`); return; }
      if (!now) { if (p === n && n >= 2) set('miss', `มีทุกเดือนใน ${n} เดือนก่อนหน้า แต่เดือนนี้ไม่มี`); else if (p >= 2) set('ask', `มี ${p} ใน ${n} เดือนก่อนหน้า แต่เดือนนี้ไม่มี`); return; }
      if (!p) { set('new', `ไม่มีใน ${n} เดือนก่อนหน้า`); return; }
      if (p >= 2 && now.amt < avg * 0.5 && avg - now.amt > 1000) set('low', `ต่ำกว่าค่าเฉลี่ย ${Math.round((1 - now.amt / avg) * 100)}%`);
      else if (p >= 2 && avg > 0 && now.amt > avg * 2 && now.amt - avg > 1000) set('high', `เป็น ${(now.amt / avg).toFixed(1)} เท่าของค่าเฉลี่ย`);
    });
    const tot = r => sum(months, m => r.m[m] ? r.m[m].amt : 0);
    list.sort((a, b) => tot(b) - tot(a));
    const groups = [G_IMPORT].concat(E.GROUPS).map(main => {
      const rs = list.filter(r => r.main === main), subs = {}; rs.forEach(r => (subs[r.sub] || (subs[r.sub] = [])).push(r));
      return { main, rows: rs, subs: Object.keys(subs).map(s => ({ sub: s, rows: subs[s] })).sort((a, b) => sum(b.rows, tot) - sum(a.rows, tot)) };
    }).filter(x => x.rows.length);
    const pick = f => list.filter(r => r.flag === f).sort((a, b) => b.avg - a.avg);
    return { months, prior, groups, rows: list, hasFile, total: m => sum(list, r => r.m[m] ? r.m[m].amt : 0), check: pick('miss').concat(pick('ask'), pick('low')) };
  }

  /* ---------- จัดกลุ่มค่าใช้จ่าย: รวมรายการที่คีย์คนละชื่อแต่เป็นเรื่องเดียวกัน ---------- */
  // แก้หรือเพิ่มกติกาจัดกลุ่มได้ที่นี่ที่เดียว คืนค่า [กลุ่มใหญ่, เรื่อง]
  const BIG = ['นำเข้าสินค้า', 'โกดังและบรรจุภัณฑ์', 'ค่าใช้จ่าย CJ', 'การตลาดและโฆษณา', 'ขนส่งและขายช่องทางอื่น', 'พนักงาน', 'รถและการเดินทาง', 'สำนักงานและบริการ', 'อุปกรณ์และทรัพย์สิน', 'ภาษีนำส่งสรรพากร'];
  function topicOf(r) {
    const n = r.name, c = r.sub, h = re => re.test(n), g = (i, t) => [BIG[i], t];
    if (c === 'ค่านำเข้าผูกใบซื้อ') return g(0, h(/ภาษี/) ? 'ภาษีนำเข้า' : h(/ยก/) ? 'ค่ายกสินค้าขึ้นลงตู้' : 'ค่าบริการชิปปิ้ง');
    if (c === 'ภาษี') return h(/นำเข้า/) ? g(0, 'ภาษีนำเข้า') : g(9, h(/ภพ|มูลค่าเพิ่ม/) ? 'ภพ.30 และ ภพ.36' : 'ภงด.3 และ ภงด.53');
    if (c === 'ซื้อสินทรัพย์') return g(8, 'ซื้อและผ่อนทรัพย์สิน');
    if (h(/กล้องวงจรปิด|ซีลถุง|เครื่องเย็บ/)) return g(8, 'กล้องวงจรปิดและเครื่องมือโกดัง');
    if (h(/^ค่าน้ำ-ไฟ/)) return g(1, 'ค่าน้ำค่าไฟ');
    if (c === 'ค่าเช่าและค่าใช้จ่ายโกดัง') return g(1, h(/ค่าเช่าโกดัง|^ค่าโกดัง/) ? 'ค่าเช่าโกดัง' : 'ของใช้โกดัง');
    if (c === 'ค่าทดสอบคุณภาพสินค้า') return g(1, 'ค่าตรวจแลปสินค้า');
    if (c === 'ค่าบรรจุภัณฑ์') return g(1, 'ค่าบรรจุภัณฑ์');
    if (c === 'ค่าโปรและส่วนลดของคู่ค้า') return g(2, h(/theme/i) ? 'Theme Premium' : 'ค่าชดเชยโปรและส่วนลด');
    if (c === 'ค่าขนส่งและกระจายสินค้าให้ CJ') return g(2, h(/กระจาย/) ? 'ค่ากระจายสินค้า (DC fee + น้ำมันเพิ่ม)' : h(/ค่าตัก/) ? 'ค่าตักลงสินค้าที่คลัง CJ' : 'ค่ารถขนส่งไป CJ');
    if (c === 'ค่าสนับสนุนตามสัญญาคู่ค้า') return g(2, 'งบสนับสนุนตามสัญญา');
    if (c === 'ค่าปรับและค่าชดเชย' && r.channel === 'CJ') return g(2, 'ค่าปรับและชดเชย CJ');
    if (h(/ออกบูท/)) return g(2, 'ค่าออกบูท CJ');
    if (h(/ค่าปรับจราจร/)) return g(6, 'ทางด่วนและเดินทาง');
    if (c === 'การตลาดและโฆษณา') {
      const ad = /(^|\s)ads?(\s|$)/i;   // ชื่อแบรนด์หลังคำว่า ads ใช้แยกเรื่องเอง เช่น "meta ads A" กับ "ADS A" เป็นเรื่องเดียวกัน
      if (h(ad)) { const b = n.replace(ad, ' ').replace(/meta|facebook|\bfb\b/ig, '').replace(/\s+/g, ' ').trim().toLowerCase(); return g(3, 'โฆษณา ' + (b ? b[0].toUpperCase() + b.slice(1) : 'Meta')); }
      if (h(/^meta/i)) return g(3, 'โฆษณา Meta');
      return g(3, h(/คลิป|ไลฟ์|content|คอนเทนท์|ทำภาพ/i) ? 'ทำคลิป ไลฟ์ และคอนเทนต์' : 'ของแจกและสื่อหน้าร้าน');
    }
    if (c === 'ค่าขนส่งถึงลูกค้าช่องทางอื่น' || n === 'ค่าขนส่ง') return g(4, 'ค่าขนส่งถึงลูกค้า');
    if (c === 'ค่าคอมมิชชั่นและค่าธรรมเนียมการขาย') return g(4, h(/shopee/i) ? 'ค่าธรรมเนียม Shopee' : 'ค่าคอมมิชชั่นและค่าธรรมเนียมขาย');
    if (c === 'เงินเดือนกรรมการ') return g(5, 'เงินเดือนกรรมการ');
    if (c === 'เงินเดือนและค่าจ้าง') return g(5, h(/^เงินเดือน|เบิก/) ? 'เงินเดือนพนักงาน (รวมเบิกล่วงหน้า)' : h(/ข้าว|ของกิน|วันเกิด|ซื้อน้ำ/) ? 'สวัสดิการและอบรม' : 'ค่าจ้างรายวัน ค่ายก และเบี้ยเลี้ยง');
    if (/ประกันสังคม/.test(c)) return g(5, 'ประกันสังคม');
    if (c === 'สวัสดิการและอบรม') return g(5, c);
    if (c === 'ผ่อนชำระรถและเครื่องจักร') return g(6, h(/กระบะ/) ? 'ผ่อนรถกระบะ' : 'ผ่อนและประกันโฟคลิฟท์');
    if (c === 'ค่าขนส่งสินค้า (ส่วนกลาง)' || (c === 'ค่าเดินทาง' && h(/น้ำมัน|แก๊ส/))) return g(6, 'น้ำมันรถและโฟคลิฟท์');
    if (c === 'ค่าซ่อมแซมและยานพาหนะ') return g(6, 'ซ่อม ประกัน และภาษีรถ');
    if (c === 'ค่าเดินทาง') return g(6, 'ทางด่วนและเดินทาง');
    return g(7, c || 'อื่น ๆ');
  }
  const LIM = { hi: 2, lo: 0.5, min: 1000 };   // เกณฑ์เตือน: เกินกี่เท่า / เหลือต่ำกว่าเท่าไร / ต่างกันอย่างน้อยกี่บาท
  // X = ผลจาก expenseMatrix คืนกลุ่มใหญ่ > เรื่อง > รายการ พร้อมสถานะเดือนที่ดู (st) และเดือนที่ผิดปกติ (odd)
  function expenseGroups(X, month) {
    const ms = X.months.filter(X.hasFile), by = {};
    X.rows.forEach(r => { const [big, topic] = topicOf(r), k = big + '|' + topic, t = by[k] || (by[k] = { big, topic, rows: [], m: {} }); t.rows.push(r); X.months.forEach(m => { if (r.m[m]) t.m[m] = (t.m[m] || 0) + r.m[m].amt; }); });
    const list = Object.values(by);
    list.forEach(t => {
      const v = m => t.m[m] || 0, pos = ms.map(v).filter(x => x > 0).sort((a, b) => a - b), n = pos.length, now = v(month), pv = X.prior.map(v).filter(x => x > 0), avg = pv.length ? sum(pv, x => x) / pv.length : 0;
      const odd = (x, b) => x > b * LIM.hi && x - b >= LIM.min ? 'สูง' : x < b * LIM.lo && b - x >= LIM.min ? 'ต่ำ' : '';
      t.norm = n ? (pos[(n - 1) >> 1] + pos[n >> 1]) / 2 : 0; t.avg = avg;
      t.odd = n < 3 ? [] : ms.map((m, i) => { const x = v(m), w = x <= 0 ? (t.norm >= LIM.min && ms.slice(0, i).some(p => v(p) > 0) ? 'ไม่มี' : '') : odd(x, t.norm); return w ? { m, w } : null; }).filter(Boolean);
      const s = !X.hasFile(month) || !X.prior.length ? '' : t.rows.some(r => r.flag === 'miss' && /งวด/.test(r.why)) ? 'ขาดงวด' : now <= 0 ? (pv.length >= 2 && avg >= LIM.min ? 'ไม่มียอด' : '') : !pv.length ? 'ใหม่' : odd(now, avg) ? odd(now, avg) + 'ผิดปกติ' : 'ปกติ';
      t.st = s; t.look = !['', 'ปกติ', 'ใหม่'].includes(s);
      // รายการย่อยที่ถูกเตือน แต่ยอดรวมของเรื่องปกติ มักแค่เปลี่ยนชื่อหรือคีย์รวมกัน
      t.rows.forEach(r => { r.big = t.big; r.topic = t.topic; r.note = !r.flag ? '' : /งวด/.test(r.why) ? 'ต้องตรวจ: งวดผ่อนขาด' : s === 'ปกติ' ? 'ยอดรวมของเรื่องนี้ปกติ อาจเปลี่ยนชื่อหรือคีย์รวมกัน' : s ? 'ต้องตรวจ: ยอดรวมเรื่องนี้ ' + s : ''; });
    });
    const tot = t => sum(X.months, m => t.m[m] || 0);
    return BIG.map(big => ({ big, topics: list.filter(t => t.big === big).sort((a, b) => tot(b) - tot(a)) })).filter(g => g.topics.length);
  }

  Object.assign(E, { noCJ, expenseMatrix, expenseGroups, keyName });
})(window);
