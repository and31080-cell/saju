/* =====================================================================
   명운당 만세력 엔진 (manseoryeok.js)
   - 양력 1900~2030: 절기(태양황경) 기반 년주·월주, JDN 기반 정확한 일진,
     오행(5개) 점수, 십신, 지장간, 띠, 10천간 궁합 매트릭스, 합·충·형·파·해
   - 외부 라이브러리 없이 브라우저에서 그대로 동작합니다.
   ===================================================================== */
(function (global) {
  'use strict';

  /* ---------- 기본 상수 ---------- */
  const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const STEMS_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  const BRANCHES_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  const ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  // 0=木 1=火 2=土 3=金 4=水
  const ELEM_KO = ['목', '화', '토', '금', '수'];
  const ELEM_HANJA = ['木', '火', '土', '金', '水'];
  const ELEM_COLORS = ['#57a773', '#e0603f', '#d4ad57', '#d7dde8', '#5b8de0'];
  const STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];

  // 지지별 지장간(정기·중기·여기 순)
  const HIDDEN = [
    [9],        // 子 癸
    [5, 9, 7],  // 丑 己 癸 辛
    [0, 2, 4],  // 寅 甲 丙 戊
    [1],        // 卯 乙
    [4, 1, 9],  // 辰 戊 乙 癸
    [2, 4, 6],  // 巳 丙 戊 庚
    [3, 5],     // 午 丁 己
    [5, 3, 1],  // 未 己 丁 乙
    [6, 8, 4],  // 申 庚 壬 戊
    [7],        // 酉 辛
    [4, 7, 3],  // 戌 戊 辛 丁
    [8, 0]      // 亥 壬 甲
  ];
  const HIDDEN_WEIGHTS = [1.2, 0.35, 0.2];
  const STEMS_WEIGHT = 1.0;

  const BRANCH_ELEM = HIDDEN.map(h => STEM_ELEM[h[0]]);
  const BRANCH_ANIMAL = ZODIAC;

  /* ---------- 음양 / 천간·지지 오행 ---------- */
  function isYangStem(i) { return i % 2 === 0; }

  /* ---------- 태양 황경 (절기 계산용, Meeus 간이식) ---------- */
  function rad(deg) { return deg * Math.PI / 180; }
  function norm180(x) { x = ((x % 360) + 360) % 360; return x > 180 ? x - 360 : x; }
  function solarLongitude(jd) {
    const T = (jd - 2451545.0) / 36525;
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(rad(M))
      + (0.019993 - 0.000101 * T) * Math.sin(rad(2 * M))
      + 0.000289 * Math.sin(rad(3 * M));
    const omega = 125.04 - 1934.136 * T;
    const lambda = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(omega));
    return ((lambda % 360) + 360) % 360;
  }
  const DAY_MS = 86400000;
  function jdFromMs(ms) { return ms / DAY_MS + 2440587.5; }

  // 절기 12개(입춘~소한). month/day는 근사 기준일(KST).
  const TERMS = [
    { name: '입춘', deg: 315, month: 2, day: 4, branch: 2 },   // 寅월 시작
    { name: '경칩', deg: 345, month: 3, day: 6, branch: 3 },   // 卯
    { name: '청명', deg: 15, month: 4, day: 5, branch: 4 },    // 辰
    { name: '입하', deg: 45, month: 5, day: 6, branch: 5 },    // 巳
    { name: '망종', deg: 75, month: 6, day: 6, branch: 6 },    // 午
    { name: '소서', deg: 105, month: 7, day: 7, branch: 7 },   // 未
    { name: '입추', deg: 135, month: 8, day: 8, branch: 8 },   // 申
    { name: '백로', deg: 165, month: 9, day: 8, branch: 9 },   // 酉
    { name: '한로', deg: 195, month: 10, day: 8, branch: 10 }, // 戌
    { name: '입동', deg: 225, month: 11, day: 7, branch: 11 }, // 亥
    { name: '대설', deg: 255, month: 12, day: 7, branch: 0 },  // 子
    { name: '소한', deg: 285, month: 1, day: 6, branch: 1 }    // 丑
  ];

  // 특정 연도의 절기 시각(UTC ms)을 구합니다. (소한은 해당 연도 1월)
  function findTermMs(year, deg, approxMonth, approxDay) {
    const center = Date.UTC(year, approxMonth - 1, approxDay, 0, 0, 0);
    let lo = center - 5 * DAY_MS, hi = center + 5 * DAY_MS;
    const f = function (t) { return norm180(solarLongitude(jdFromMs(t)) - deg); };
    // f(lo) < 0 < f(hi) 가 되도록 보정
    let guard = 0;
    while (f(lo) > 0 && guard++ < 10) lo -= 3 * DAY_MS;
    guard = 0;
    while (f(hi) < 0 && guard++ < 10) hi += 3 * DAY_MS;
    for (let i = 0; i < 52; i++) {
      const mid = (lo + hi) / 2;
      if (f(mid) < 0) lo = mid; else hi = mid;
    }
    return Math.round((lo + hi) / 2);
  }

  const termCache = {};
  // 1년치 절기 경계 목록: 전년도 대설 → ... → 해당 연도 대설 (KST 기준 ms)
  function getYearTermList(year) {
    if (termCache[year]) return termCache[year];
    const list = [];
    // 전년도 대설(子월 시작) ~ 당년 소한·입춘... ~ 당년 대설
    const prevDec = findTermMs(year - 1, 255, 12, 7);
    list.push({ name: '대설', branch: 0, ms: prevDec, sajuYearBase: year - 1 });
    TERMS.forEach(function (t, idx) {
      if (t.name === '소한') {
        list.push({ name: '소한', branch: 1, ms: findTermMs(year, 285, 1, 6), sajuYearBase: year });
      } else if (t.name === '대설') {
        list.push({ name: '대설', branch: 0, ms: findTermMs(year, 255, 12, 7), sajuYearBase: year });
      } else {
        list.push({ name: t.name, branch: t.branch, ms: findTermMs(year, t.deg, t.month, t.day), sajuYearBase: year });
      }
    });
    // 정렬: 전년 대설(1월 이전) → 소한 → 입춘 ...
    list.sort(function (a, b) { return a.ms - b.ms; });
    termCache[year] = list;
    return list;
  }

  /* ---------- JDN (정확한 일진) ---------- */
  function jdnFromGregorian(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const y2 = y + 4800 - a;
    const m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4)
      - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }
  function dayPillarFromJDN(jdn) {
    const cycle = ((jdn + 49) % 60 + 60) % 60; // 2000-01-01(戊午, cycle 54) 검증식
    return { stem: cycle % 10, branch: cycle % 12, cycle: cycle };
  }

  /* ---------- 음력 → 양력 (Intl 중국력 역탐색, 실패 시 null) ---------- */
  let lunarFmt = null;
  try {
    lunarFmt = new Intl.DateTimeFormat('en-u-ca-chinese', {
      year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'Asia/Seoul'
    });
  } catch (e) { lunarFmt = null; }

  function lunarPartsAt(ms) {
    if (!lunarFmt) return null;
    try {
      const parts = lunarFmt.formatToParts(new Date(ms));
      let monthStr = '', day = 0, relatedYear = 0;
      parts.forEach(function (p) {
        if (p.type === 'month') monthStr = p.value;
        else if (p.type === 'day') day = parseInt(p.value, 10);
        else if (p.type === 'relatedYear') relatedYear = parseInt(p.value.replace(/[^0-9]/g, ''), 10);
      });
      if (!monthStr || !day) return null;
      const leap = /bis|b$|i$/i.test(monthStr);
      const month = parseInt(monthStr.replace(/[^0-9]/g, ''), 10);
      return { month: month, day: day, leap: leap, relatedYear: relatedYear || null };
    } catch (e) { return null; }
  }

  // 음력 (y, m, d, leap) → 양력 {y, m, d}. 해당 연도 1/1 ~ 다음 해 3월 초까지 탐색.
  function lunarToSolar(y, m, d, leap) {
    if (!lunarFmt) return null;
    const start = Date.UTC(y, 0, 1, 3, 0, 0); // KST 12:00
    const end = Date.UTC(y + 1, 2, 20, 3, 0, 0);
    for (let ms = start; ms <= end; ms += DAY_MS) {
      const p = lunarPartsAt(ms);
      if (!p) return null;
      if (p.month === m && p.day === d && (leap ? p.leap : true)) {
        if (leap && !p.leap) continue;
        // 윤달 요청이 아니면 첫 번째(평달)를 우선 반환
        const dt = new Date(ms + 9 * 3600000); // KST 환산
        return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
      }
    }
    return null;
  }

  /* ---------- 십신 ---------- */
  const TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  function tenGod(dayStem, targetStem) {
    const dElem = STEM_ELEM[dayStem], tElem = STEM_ELEM[targetStem];
    const samePol = isYangStem(dayStem) === isYangStem(targetStem);
    if (dElem === tElem) return samePol ? '비견' : '겁재';
    if ((dElem + 1) % 5 === tElem) return samePol ? '식신' : '상관';  // 내가 생하는 오행
    if ((dElem + 2) % 5 === tElem) return samePol ? '편재' : '정재';  // 내가 극하는 오행
    if ((tElem + 2) % 5 === dElem) return samePol ? '편관' : '정관';  // 나를 극하는 오행
    return samePol ? '편인' : '정인';                                 // 나를 생하는 오행
  }

  /* ---------- 절기로 월주·년주 계산 ---------- */
  // KST 벽시계(y,m,d,h,mi) → 사주 년도/월지
  function yearMonthPillar(y, m, d, h, mi) {
    const wallMs = Date.UTC(y, m - 1, d, h || 0, mi || 0, 0); // KST 벽시계를 UTC 필드로 담음
    const utcMs = wallMs - 9 * 3600000; // 실제 UTC
    // 절기 목록: y 연도 기준 목록과, y-1 연도 기준 목록(1월 초 = 전년 대설~소한 구간 포함)
    let terms = getYearTermList(y);
    // 1월 1일 ~ 소한 이전은 전년도 12월 대설에 속함 → 목록 첫 항목(전년 대설)이 처리
    let found = null;
    for (let i = terms.length - 1; i >= 0; i--) {
      if (utcMs >= terms[i].ms) { found = terms[i]; break; }
    }
    if (!found) {
      const prev = getYearTermList(y - 1);
      found = prev[prev.length - 1];
    }
    const monthBranch = found.branch;
    // 입춘 이전이면 사주 년도는 전년
    const ipchun = terms.find(t => t.name === '입춘');
    const sajuYear = utcMs < ipchun.ms ? y - 1 : y;
    const yearStem = ((sajuYear - 4) % 10 + 10) % 10;
    const yearBranch = ((sajuYear - 4) % 12 + 12) % 12;
    // 월간: 오호둔 — 甲己년 丙寅 시작
    const monthIdx = (monthBranch - 2 + 12) % 12; // 寅=0
    const monthStem = (yearStem * 2 + 2 + monthIdx) % 10;
    return {
      sajuYear: sajuYear,
      year: { stem: yearStem, branch: yearBranch },
      month: { stem: monthStem, branch: monthBranch },
      monthTermName: found.name
    };
  }

  /* ---------- 10천간 궁합 매트릭스 ---------- */
  const HAP_PAIRS = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]]; // 甲己 乙庚 丙辛 丁壬 戊癸
  function isCheonGanHap(i, j) {
    return HAP_PAIRS.some(function (p) { return (p[0] === i && p[1] === j) || (p[1] === i && p[0] === j); });
  }
  function stemCompat(i, j) {
    if (isCheonGanHap(i, j)) return 92;
    const ei = STEM_ELEM[i], ej = STEM_ELEM[j];
    const samePol = isYangStem(i) === isYangStem(j);
    if (ei === ej) return samePol ? 60 : 68;                 // 비화 (비견/겁재)
    if ((ei + 1) % 5 === ej || (ej + 1) % 5 === ei) return samePol ? 76 : 82; // 상생
    return samePol ? 36 : 44;                                // 상극
  }
  function stemRelation(i, j) {
    if (isCheonGanHap(i, j)) return { type: '천간합', score: 92, label: '천간합' };
    const ei = STEM_ELEM[i], ej = STEM_ELEM[j];
    const samePol = isYangStem(i) === isYangStem(j);
    if (ei === ej) return { type: '비화', score: samePol ? 60 : 68, label: samePol ? '같은 기운(비견)' : '같은 기운(겁재)' };
    if ((ei + 1) % 5 === ej) return { type: '상생', score: samePol ? 76 : 82, label: ELEM_HANJA[ei] + '生' + ELEM_HANJA[ej] + ' ' + ELEM_KO[ei] + '생' + ELEM_KO[ej] + ' 상생' };
    if ((ej + 1) % 5 === ei) return { type: '상생', score: samePol ? 76 : 82, label: ELEM_HANJA[ej] + '生' + ELEM_HANJA[ei] + ' ' + ELEM_KO[ej] + '생' + ELEM_KO[ei] + ' 상생' };
    if ((ei + 2) % 5 === ej) return { type: '상극', score: samePol ? 36 : 44, label: ELEM_HANJA[ei] + '克' + ELEM_HANJA[ej] + ' ' + ELEM_KO[ei] + '극' + ELEM_KO[ej] + ' 상극' };
    return { type: '상극', score: samePol ? 36 : 44, label: ELEM_HANJA[ej] + '克' + ELEM_HANJA[ei] + ' ' + ELEM_KO[ej] + '극' + ELEM_KO[ei] + ' 상극' };
  }
  const STEM_MATRIX = (function () {
    const m = [];
    for (let i = 0; i < 10; i++) { m.push([]); for (let j = 0; j < 10; j++) m[i].push(stemCompat(i, j)); }
    return m;
  })();

  /* ---------- 지지 관계 (육합·삼합·충·형·파·해) ---------- */
  const YUKHAP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  const SAMHAP_GROUP = { 8: 0, 0: 0, 4: 0, 2: 1, 6: 1, 10: 1, 5: 2, 9: 2, 1: 2, 11: 3, 3: 3, 7: 3 };
  const SAMHAP_NAME = ['신자진 수국', '인오술 화국', '사유축 금국', '해묘미 목국'];
  const HYUNG_SETS = [[2, 5, 8], [1, 10, 7]];
  const JAHYUNG = [4, 6, 9, 11];
  const PA = { 0: 9, 9: 0, 3: 6, 6: 3, 4: 1, 1: 4, 7: 10, 10: 7, 2: 11, 11: 2, 5: 8, 8: 5 };
  const HAE = { 0: 7, 7: 0, 1: 6, 6: 1, 2: 5, 5: 2, 3: 4, 4: 3, 8: 11, 11: 8, 9: 10, 10: 9 };

  function branchRelation(a, b) {
    if (a === b) {
      if (JAHYUNG.indexOf(a) !== -1) return { type: '형', score: -6, label: '자형', detail: BRANCHES[a] + '亥 자형' };
      return { type: '비화', score: 2, label: '같은 기운', detail: BRANCHES[a] + '이 같은 기운' };
    }
    if (YUKHAP[a] === b) return { type: '육합', score: 14, label: '육합', detail: BRANCHES[a] + '·' + BRANCHES[b] + ' 육합' };
    if ((a + 6) % 12 === b) return { type: '충', score: -14, label: '충', detail: BRANCHES[a] + '·' + BRANCHES[b] + ' 충' };
    if (SAMHAP_GROUP[a] === SAMHAP_GROUP[b]) return { type: '반합', score: 10, label: '삼합', detail: BRANCHES[a] + '·' + BRANCHES[b] + ' ' + SAMHAP_NAME[SAMHAP_GROUP[a]] + '의 반합' };
    for (let k = 0; k < HYUNG_SETS.length; k++) {
      const s = HYUNG_SETS[k];
      if (s.indexOf(a) !== -1 && s.indexOf(b) !== -1) return { type: '형', score: -8, label: '형', detail: BRANCHES[a] + '·' + BRANCHES[b] + ' 형' };
    }
    if (a === 0 && b === 3 || a === 3 && b === 0) return { type: '형', score: -7, label: '상형', detail: '子·卯 상형' };
    if (PA[a] === b) return { type: '파', score: -6, label: '파', detail: BRANCHES[a] + '·' + BRANCHES[b] + ' 파' };
    if (HAE[a] === b) return { type: '해', score: -4, label: '해', detail: BRANCHES[a] + '·' + BRANCHES[b] + ' 해' };
    return null;
  }

  /* ---------- 생년월일시 → 사주 4주 ---------- */
  function parseDateStr(s) {
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
    if (!m) return null;
    const y = parseInt(m[1], 10), mo = parseInt(m[2], 10), d = parseInt(m[3], 10);
    if (y < 1800 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return { y: y, m: mo, d: d };
  }
  function parseTimeStr(s) {
    if (!s) return null;
    const m = /^(\d{2}):(\d{2})$/.exec(s.trim());
    if (!m) return null;
    const h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (h < 0 || h > 23 || mi < 0 || mi > 59) return null;
    return { h: h, mi: mi };
  }
  function validateSolarDate(y, m, d) {
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  /**
   * 사주 4주 계산
   * @param {Object} input {calendar:'양력'|'음력', birth:'YYYY-MM-DD', time:'HH:MM'|'', hourKnown:boolean, gender:'남자'|'여자', midnightRule?:'yaja'|'joja'}
   */
  function calcPillars(input) {
    const birth = parseDateStr(input.birth);
    if (!birth) throw new Error('생년월일 형식이 올바르지 않습니다.');
    let solar = { y: birth.y, m: birth.m, d: birth.d };
    let lunarNote = '';
    if (input.calendar === '음력') {
      const conv = lunarToSolar(birth.y, birth.m, birth.d, false);
      if (conv) { solar = conv; lunarNote = '음력 ' + birth.y + '.' + birth.m + '.' + birth.d + ' → 양력 ' + conv.y + '.' + conv.m + '.' + conv.d; }
      else { lunarNote = '음력 변환을 지원하지 않는 환경이라 입력 날짜를 양력으로 계산했습니다.'; }
    }
    if (!validateSolarDate(solar.y, solar.m, solar.d)) throw new Error('존재하지 않는 날짜입니다.');
    if (solar.y < 1900 || solar.y > 2030) throw new Error('1900년~2030년 사이 생년월일만 계산할 수 있습니다.');

    const hourKnown = !!(input.hourKnown && input.time);
    const tp = hourKnown ? parseTimeStr(input.time) : null;
    const h = tp ? tp.h : 12, mi = tp ? tp.mi : 0;

    const ym = yearMonthPillar(solar.y, solar.m, solar.d, h, mi);

    // 일주: 야자시(23:00 이후는 다음 날 일진) 기준
    let jdn = jdnFromGregorian(solar.y, solar.m, solar.d);
    let yajaApplied = false;
    if (hourKnown && tp && tp.h >= 23) { jdn += 1; yajaApplied = true; }
    const day = dayPillarFromJDN(jdn);

    // 시주: 오수둔 — 甲己일 甲子시 시작
    let hour = null;
    if (hourKnown && tp) {
      const hb = Math.floor(((tp.h + 1) % 24) / 2); // 23,00→子(0), 01,02→丑(1)...
      const hs = (day.stem * 2 + hb) % 10;
      hour = { stem: hs, branch: hb };
    }

    const pillars = {
      year: ym.year, month: ym.month, day: day, hour: hour
    };
    return {
      solar: solar, birth: birth, calendar: input.calendar || '양력', lunarNote: lunarNote,
      hourKnown: hourKnown, time: hourKnown ? input.time : '', hourUnknown: !hourKnown,
      gender: input.gender || '',
      sajuYear: ym.sajuYear, monthTermName: ym.monthTermName, yajaApplied: yajaApplied,
      pillars: pillars
    };
  }

  /* ---------- 오행 점수 ---------- */
  function calcElements(chart) {
    const p = chart.pillars;
    const raw = [0, 0, 0, 0, 0];
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      if (!p[k]) return;
      raw[STEM_ELEM[p[k].stem]] += STEMS_WEIGHT;
      const hid = HIDDEN[p[k].branch];
      hid.forEach(function (hs, idx) {
        raw[STEM_ELEM[hs]] += HIDDEN_WEIGHTS[idx] || 0.1;
      });
    });
    const totalRaw = raw.reduce(function (a, b) { return a + b; }, 0);
    const rounded = raw.map(function (v) { return Math.round(v / totalRaw * 100); });
    // 반올림 합 100 보정
    let diff = 100 - rounded.reduce(function (a, b) { return a + b; }, 0);
    if (diff !== 0) {
      let idxMax = 0; for (let i = 1; i < 5; i++) if (rounded[i] > rounded[idxMax]) idxMax = i;
      rounded[idxMax] += diff;
    }
    const order = rounded.map(function (v, i) { return { i: i, v: v }; }).sort(function (a, b) { return b.v - a.v; });
    const orderRaw = raw.map(function (v, i) { return { i: i, v: v }; }).sort(function (a, b) { return b.v - a.v; });
    return {
      raw: raw, percent: rounded,
      dominant: orderRaw[0].i, second: orderRaw[1].i,
      lack: orderRaw[4].i, weak: orderRaw[3].i, strongest: orderRaw[0].i
    };
  }

  /* ---------- 차트 요약 ---------- */
  function summarize(chart) {
    const el = calcElements(chart);
    const p = chart.pillars;
    const gods = {};
    ['year', 'month', 'hour'].forEach(function (k) {
      if (p[k]) gods[k] = tenGod(p.day.stem, p[k].stem);
    });
    gods.day = '일간';
    const branchMainGods = {};
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      if (p[k]) branchMainGods[k] = tenGod(p.day.stem, HIDDEN[p[k].branch][0]);
    });
    return {
      chart: chart,
      elements: el,
      tenGods: gods,
      branchMainGods: branchMainGods,
      dayStem: p.day.stem,
      dayBranch: p.day.branch,
      dayElement: STEM_ELEM[p.day.stem],
      dayPolarity: isYangStem(p.day.stem) ? '양(陽)' : '음(陰)',
      zodiac: ZODIAC[p.year.branch],
      pillarList: ['year', 'month', 'day', 'hour'].filter(function (k) { return !!p[k]; }).map(function (k) {
        return { key: k, stem: p[k].stem, branch: p[k].branch };
      })
    };
  }

  /* ---------- 도우미 ---------- */
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function ganji(o) { return STEMS[o.stem] + BRANCHES[o.branch]; }
  function ganjiKo(o) { return STEMS_KO[o.stem] + BRANCHES_KO[o.branch]; }

  /* ---------- 2인 궁합 ---------- */
  function compatPair(selfSum, otherSum) {
    const s = selfSum.chart.pillars, o = otherSum.chart.pillars;
    const ds1 = selfSum.dayStem, ds2 = otherSum.dayStem;
    const b1 = selfSum.dayBranch, b2 = otherSum.dayBranch;
    const stemRel = stemRelation(ds1, ds2);
    const stemScore = STEM_MATRIX[ds1][ds2];

    const keys1 = ['year', 'month', 'day', 'hour'].filter(function (k) { return !!s[k]; });
    const keys2 = ['year', 'month', 'day'].filter(function (k) { return !!o[k]; });
    const rels = [];
    // 기둥별 가중치: 일지-일지가 핵심, 년·월 충이 과하게 지배하지 않도록 조정
    const PAIR_W = {
      'day-day': 2.0, 'day-month': 0.8, 'day-year': 0.8,
      'month-day': 0.8, 'year-day': 0.8, 'month-month': 0.8,
      'year-year': 0.6, 'month-year': 0.4, 'year-month': 0.4
    };
    keys1.forEach(function (k1) {
      keys2.forEach(function (k2) {
        const r = branchRelation(s[k1].branch, o[k2].branch);
        if (r) {
          const weight = PAIR_W[k1 + '-' + k2] != null ? PAIR_W[k1 + '-' + k2] : 0.5;
          rels.push({
            type: r.type, label: r.label, detail: r.detail, score: r.score, weight: weight,
            pillarPair: k1 + '-' + k2,
            branchPair: BRANCHES[s[k1].branch] + '·' + BRANCHES[o[k2].branch]
          });
        }
      });
    });
    // 대표 지지 관계: 일지-일지 > 가중치 높은 순
    rels.sort(function (a, b) { return (b.score * b.weight) - (a.score * a.weight); });
    const topRel = rels.length ? rels[0] : null;
    const dayRel = rels.find(function (r) { return r.pillarPair === 'day-day'; }) || null;

    let jijiAdj = 0;
    rels.forEach(function (r) { jijiAdj += r.score * r.weight; });
    jijiAdj = clamp(jijiAdj, -20, 20);

    const eSelf = selfSum.elements, eOther = otherSum.elements;
    let comp = 0;
    const compNotes = [];
    if (eOther.dominant === eSelf.lack) { comp += 7; compNotes.push('상대 ' + ELEM_KO[eOther.dominant] + ' 기운이 내 사주에 부족한 ' + ELEM_KO[eSelf.lack] + '을 채워줌'); }
    else if (eOther.second === eSelf.lack) { comp += 3; compNotes.push('상대 ' + ELEM_KO[eOther.second] + ' 기운이 내 부족한 ' + ELEM_KO[eSelf.lack] + '을 보완'); }
    if (eSelf.dominant === eOther.lack) { comp += 7; compNotes.push('내 ' + ELEM_KO[eSelf.dominant] + ' 기운이 상대에게 부족한 ' + ELEM_KO[eOther.lack] + '을 채워줌'); }
    else if (eSelf.second === eOther.lack) { comp += 3; compNotes.push('내 ' + ELEM_KO[eSelf.second] + ' 기운이 상대의 부족한 ' + ELEM_KO[eOther.lack] + '을 보완'); }
    comp = Math.min(comp, 12);

    const hasYuk = rels.some(function (r) { return r.type === '육합'; });
    const hasChung = rels.some(function (r) { return r.type === '충'; });
    const total = clamp(Math.round(stemScore * 0.55 + 22 + jijiAdj * 1.4 + comp), 15, 97);
    const prob = clamp(Math.round(total * 0.86 + (hasYuk ? 6 : 0) - (hasChung ? 6 : 0) + (stemRel.type === '천간합' ? 5 : 0)), 15, 96);

    let grade, gradeLabel;
    if (total >= 82) { grade = 'destiny'; gradeLabel = '천생연분급 인연'; }
    else if (total >= 66) { grade = 'warm'; gradeLabel = '다시 이어질 수 있는 인연'; }
    else if (total >= 50) { grade = 'flicker'; gradeLabel = '때를 기다리는 인연'; }
    else { grade = 'closed'; gradeLabel = '지금은 문이 닫힌 인연'; }

    return {
      stemScore: stemScore, stemRel: stemRel,
      relations: rels, topRelation: topRel, dayRelation: dayRel,
      jijiAdj: jijiAdj, comp: comp, compNotes: compNotes,
      hasYukhap: hasYuk, hasChung: hasChung,
      total: total, prob: prob, grade: grade, gradeLabel: gradeLabel
    };
  }

  /* ---------- 앞으로의 월운(월건) & 골든타임 ---------- */
  function upcomingMonthPillars(refDate, count) {
    const out = [];
    let y = refDate.getFullYear(), m = refDate.getMonth() + 1;
    const startKey = y * 100 + m;
    let guard = 0;
    while (out.length < count && guard++ < 30) {
      m += 1; if (m > 12) { m = 1; y += 1; }
      // 15일 정오의 월주
      const ym = yearMonthPillar(y, m, 15, 12, 0);
      out.push({ y: y, m: m, stem: ym.month.stem, branch: ym.month.branch, termName: ym.monthTermName });
    }
    return out;
  }

  function goldenTimes(selfSum, otherSum, refDate) {
    // 지지 한글 표기 + 조사
    const bKo = function (idx) { return BRANCHES_KO[idx] + '(' + BRANCHES[idx] + ')'; };
    const bJosa = function (idx, pair) {
      const ko = BRANCHES_KO[idx];
      const code = ko.charCodeAt(ko.length - 1) - 0xAC00;
      const hasB = code >= 0 && code <= 11171 && (code % 28) !== 0;
      return hasB ? pair[0] : pair[1];
    };
    const months = upcomingMonthPillars(refDate || new Date(), 7);
    const sDay = { stem: selfSum.dayStem, branch: selfSum.dayBranch };
    const oDay = otherSum ? { stem: otherSum.dayStem, branch: otherSum.dayBranch } : null;
    const scored = months.map(function (mo) {
      let score = 0;
      const reasons = [];
      // 월지 - 내 일지
      const r1 = branchRelation(mo.branch, sDay.branch);
      if (r1) {
        score += r1.score * (selfWeight(otherSum));
        if (r1.score >= 10) reasons.push('월지 ' + bKo(mo.branch) + bJosa(mo.branch, ['이', '가']) + ' 당신 일지 ' + bKo(sDay.branch) + '와 ' + r1.label + '을 이뤄');
        else if (r1.score <= -8) reasons.push('월지 ' + bKo(mo.branch) + '이 당신 일지와 ' + r1.label + '로 부딪혀');
      }
      // 월간 - 내 일간
      const sr1 = STEM_MATRIX[mo.stem][sDay.stem];
      score += (sr1 - 55) / 10;
      // 상대
      if (oDay) {
        const r2 = branchRelation(mo.branch, oDay.branch);
        if (r2) {
          score += r2.score * 0.8;
          if (r2.score >= 10) reasons.push('그 사람 일지 ' + bKo(oDay.branch) + '와도 ' + r2.label + '이 걸려');
          else if (r2.score <= -8) reasons.push('그 사람 일지와는 ' + r2.label + '가 생겨');
        }
        const sr2 = STEM_MATRIX[mo.stem][oDay.stem];
        score += (sr2 - 55) / 12;
      }
      return { y: mo.y, m: mo.m, stem: mo.stem, branch: mo.branch, ganji: ganji(mo), ganjiKo: ganjiKo(mo), score: Math.round(score * 10) / 10, reasons: reasons };
    });
    const best = scored.slice().sort(function (a, b) { return b.score - a.score; });
    return { months: scored, best: best.slice(0, 2) };
  }
  function selfWeight(otherSum) { return otherSum ? 1 : 1.2; }

  /* ---------- 공개 API ---------- */
  const API = {
    STEMS: STEMS, STEMS_KO: STEMS_KO, BRANCHES: BRANCHES, BRANCHES_KO: BRANCHES_KO,
    ZODIAC: ZODIAC, ELEM_KO: ELEM_KO, ELEM_HANJA: ELEM_HANJA, ELEM_COLORS: ELEM_COLORS,
    STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM, HIDDEN: HIDDEN,
    TEN_GODS: TEN_GODS, STEM_MATRIX: STEM_MATRIX,
    tenGod: tenGod, stemRelation: stemRelation, branchRelation: branchRelation,
    calcPillars: calcPillars, calcElements: calcElements, summarize: summarize,
    compatPair: compatPair, goldenTimes: goldenTimes, upcomingMonthPillars: upcomingMonthPillars,
    lunarToSolar: lunarToSolar,
    helpers: { ganji: ganji, ganjiKo: ganjiKo, jdnFromGregorian: jdnFromGregorian, dayPillarFromJDN: dayPillarFromJDN, yearMonthPillar: yearMonthPillar, getYearTermList: getYearTermList }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.Manseoryeok = API;
})(typeof window !== 'undefined' ? window : globalThis);
