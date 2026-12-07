// 배란일·가임기·임신 주수·출산예정일 계산 — 확인일 2026-12-07
// 배란일 = 다음 생리 예정일 − 14일, 가임기 = 배란일 5일 전 ~ 2~3일 뒤 (국민건강보험공단 건강iN 2019-05)
// 출산예정일 = 마지막 생리 시작일 + 280일(40주), 수정 기준 266일(38주) (MSD 매뉴얼, 2025-12 검토)
// 주기 보정: 28일이 아니면 배란이 (주기−28)일 밀린다고 보고 예정일도 같은 만큼 옮긴다(가정, 초음파가 우선)
// 분기: 초기 ~13주 6일, 중기 14주 ~ 27주 6일, 후기 28주~ (MSD). 만삭 37주, 42주 이후 과숙.
var DAY = 864e5;
function P(s) { var a = s.split('-').map(Number); return Date.UTC(a[0], a[1] - 1, a[2]); }
function F(t) { var x = new Date(t); return x.getUTCFullYear() + '-' + String(x.getUTCMonth() + 1).padStart(2, '0') + '-' + String(x.getUTCDate()).padStart(2, '0'); }
function add(s, n) { return F(P(s) + n * DAY); }
function okLen(len) { return len >= 21 && len <= 45 && Math.floor(len) === len; }
// 마지막 생리 시작일부터 n주기 예측
function cycles(lmp, len, n) {
  if (!okLen(len)) return null;
  var out = [];
  for (var i = 0; i < (n || 3); i++) {
    var start = add(lmp, i * len), next = add(start, len), ov = add(next, -14);
    out.push({ start: start, next: next, ovulation: ov, fertileFrom: add(ov, -5), fertileTo: add(ov, 3) });
  }
  return out;
}
function pregnancy(lmp, ref, len) {
  if (!okLen(len)) return null;
  var days = (P(ref) - P(lmp)) / DAY, adj = len - 28;
  if (days < 0) return null;
  var edd = add(lmp, 280 + adj), w = Math.floor(days / 7);
  return {
    days: days, week: w, day: days % 7,
    trimester: w < 14 ? '초기(1분기)' : w < 28 ? '중기(2분기)' : '후기(3분기)',
    edd: edd, eddNaegele: add(lmp, 280), dday: (P(edd) - P(ref)) / DAY,
    conception: add(lmp, len - 14), term: add(lmp, 259 + adj), post: add(lmp, 294 + adj)
  };
}
if (typeof module !== 'undefined') module.exports = { cycles: cycles, pregnancy: pregnancy };

// 검증: node preg.js
if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert'), c, p;
  // 건보공단 규칙: 28일 주기, 2027-01-01 시작 → 다음 01-29, 배란 01-15, 가임기 01-10~01-18
  c = cycles('2027-01-01', 28, 3);
  a.deepStrictEqual(c[0], { start: '2027-01-01', next: '2027-01-29', ovulation: '2027-01-15', fertileFrom: '2027-01-10', fertileTo: '2027-01-18' });
  a.strictEqual(c[1].start, '2027-01-29'); a.strictEqual(c[1].ovulation, '2027-02-12'); a.strictEqual(c[2].next, '2027-03-26');
  // 32일 주기는 다음 생리 2/2 − 14 = 1/19(시작일을 1일째로 19일째)
  a.strictEqual(cycles('2027-01-01', 32)[0].ovulation, '2027-01-19');
  a.strictEqual(cycles('2027-01-01', 20), null); a.strictEqual(cycles('2027-01-01', 46), null); a.strictEqual(cycles('2027-01-01', 28.5), null);
  // MSD 예시: 1월 1일 → 10월 8일
  p = pregnancy('2027-01-01', '2027-01-01', 28); a.strictEqual(p.edd, '2027-10-08'); a.strictEqual(p.week, 0); a.strictEqual(p.dday, 280);
  // 네겔레 손셈(−3개월+7일+1년)은 4/1 → 1/8이지만 +280일은 1/6, 달 길이 탓에 0~3일 차이
  a.strictEqual(pregnancy('2026-04-01', '2026-04-01', 28).edd, '2027-01-06');
  // 주수: 97일 = 13주 6일(초기), 98일 = 14주 0일(중기), 196일 = 28주(후기)
  p = pregnancy('2026-09-01', add('2026-09-01', 97), 28); a.strictEqual(p.week, 13); a.strictEqual(p.day, 6); a.strictEqual(p.trimester, '초기(1분기)');
  a.strictEqual(pregnancy('2026-09-01', add('2026-09-01', 98), 28).trimester, '중기(2분기)');
  a.strictEqual(pregnancy('2026-09-01', add('2026-09-01', 196), 28).trimester, '후기(3분기)');
  // 수정일 = 배란일, 수정일 + 266 = 예정일 (28일 주기)
  p = pregnancy('2026-09-01', '2026-12-07', 28); a.strictEqual(p.conception, '2026-09-15'); a.strictEqual(add(p.conception, 266), p.edd);
  a.strictEqual(p.week, 13); a.strictEqual(p.day, 6); a.strictEqual(p.term, '2027-05-18'); a.strictEqual(p.post, '2027-06-22');
  // 35일 주기는 예정일 7일 뒤로
  a.strictEqual(pregnancy('2026-09-01', '2026-12-07', 35).edd, add('2026-09-01', 287));
  a.strictEqual(pregnancy('2026-12-08', '2026-12-07', 28), null);
  console.log('ok 배란일·임신 주수 검증 통과');
}
