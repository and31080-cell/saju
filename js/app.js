/* =====================================================================
   명운당 命運堂 — app.js
   만세력·웹툰 체험, 날짜·시간 선택, 약관 모달, 신청 폼 검증,
   Firebase(Firestore) 신청 저장, 관리자 패널, 홈페이지 문구 관리
   ===================================================================== */
(function () {
  'use strict';

  const M = window.Manseoryeok;
  const WB = window.MyeongunWebtoon;

  /* ---------- 설정 상수 (나중에 값이 정해지면 여기만 바꾸면 됩니다) ---------- */
  const SITE_CONFIG = {
    brandName: '명운당',
    contactEmail: 'and31080@naver.com',      // 기존 index.html의 알림 수신 이메일 그대로 유지
    // 상품 가격(원). null이면 "상담 후 안내"로 표시됩니다. 숫자를 넣으면 "129,000원"처럼 자동 표시됩니다.
    prices: { basic: 6900, reunion: 6900, report20: 6900 },
    formspreeEndpoint: 'https://formspree.io/f/mvkokrjv', // 기존 값 유지
    notifyEmail: 'and31080@naver.com',                    // 기존 값 유지
    adminPasswordHash: '5246272819cf9d3f50bdf7d03ac84ed65e5604ae8b4cd831e027813a258e03fc' // 기존 값 유지
  };

  const PLANS = {
    basic: { label: '기본 사주풀이', note: '신청 후 카카오톡·이메일로 가격과 입금 방법을 안내드립니다', interests: [] },
    reunion: { label: '재회·궁합 심층 풀이', note: '신청 후 카카오톡·이메일로 가격과 입금 방법을 안내드립니다', interests: ['재회운', '궁합'] },
    report20: { label: '20p 상세 사주·재회 리포트', note: '신청 후 카카오톡·이메일로 가격과 입금 방법을 안내드립니다', interests: ['재회운', '궁합'] }
  };

  let checkResult = null; // 마지막 만세력 체험 결과
  let selectedPlan = 'report20';

  /* ---------- helpers ---------- */
  const $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function showError(el, html) { if (!el) return; el.innerHTML = html; el.classList.add('show'); el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function hideError(el) { if (!el) return; el.classList.remove('show'); el.innerHTML = ''; }

  /* ---------- ambient stars ---------- */
  (function () {
    const sky = $('sky');
    if (!sky) return;
    for (let i = 0; i < 40; i++) {
      const s = document.createElement('div');
      s.className = 'star';
      const size = Math.random() * 2 + 1;
      s.style.width = size + 'px'; s.style.height = size + 'px';
      s.style.left = Math.random() * 100 + '%';
      s.style.top = Math.random() * 70 + '%';
      s.style.animationDelay = (Math.random() * 4) + 's';
      sky.appendChild(s);
    }
  })();

  /* ---------- scroll reveal ---------- */
  let revealIO = null;
  function observeReveals(root) {
    const targets = (root || document).querySelectorAll('.pillar, .reason-card, .step, .reunion-point, .wt-cut');
    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (t) { t.classList.add('show', 'is-in'); });
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry, i) {
          if (!entry.isIntersecting) return;
          const t = entry.target;
          setTimeout(function () { t.classList.add('show'); if (t.classList.contains('wt-cut')) t.classList.add('is-in'); }, Math.min(i * 70, 280));
          if (t.classList.contains('wt-cut')) startGaugeCount(t);
          revealIO.unobserve(t);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    }
    targets.forEach(function (t) { revealIO.observe(t); });
  }
  function startGaugeCount(cut) {
    if (!cut || cut.dataset.counted === '1') return;
    cut.dataset.counted = '1';
    cut.querySelectorAll('.wt-count').forEach(function (el) {
      const to = parseInt(el.getAttribute('data-to'), 10) || 0;
      const dur = 900, t0 = performance.now();
      function tick(now) {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * eased);
        if (p < 1) requestAnimationFrame(tick); else el.textContent = to;
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- 재회 영상 ---------- */
  (function () {
    const vid = $('reunionVideo');
    if (!vid) return;
    function markPlaying() { vid.classList.add('is-playing'); }
    vid.addEventListener('playing', markPlaying);
    if (!vid.paused && vid.readyState > 2) markPlaying();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            const p = vid.play();
            if (p && typeof p.catch === 'function') p.catch(function () {});
          }
        });
      }, { threshold: 0.2 });
      io.observe(vid);
    }
  })();

  /* ---------- 날짜·시간 선택 모달 ---------- */
  const CURRENT_YEAR = new Date().getFullYear();
  let calendarTarget = null; // { hiddenId, displayId }
  let calSelectedYear, calSelectedMonth, calSelectedDay;
  let timeTarget = { hiddenId: 'f-time', displayId: 'timeDisplay' };

  function initPickerSelects() {
    const yearSel = $('calYear');
    for (let y = 2030; y >= 1900; y--) {
      const opt = document.createElement('option'); opt.value = y; opt.textContent = y + '년'; yearSel.appendChild(opt);
    }
    const monthSel = $('calMonth');
    for (let m = 1; m <= 12; m++) {
      const opt = document.createElement('option'); opt.value = m; opt.textContent = m + '월'; monthSel.appendChild(opt);
    }
    const hourSel = $('timeHour');
    for (let h = 0; h <= 23; h++) {
      const opt = document.createElement('option'); opt.value = h; opt.textContent = String(h).padStart(2, '0'); hourSel.appendChild(opt);
    }
    const minSel = $('timeMinute');
    for (let mm = 0; mm <= 59; mm++) {
      const opt = document.createElement('option'); opt.value = mm; opt.textContent = String(mm).padStart(2, '0'); minSel.appendChild(opt);
    }
    yearSel.addEventListener('change', function () { calSelectedYear = parseInt(yearSel.value, 10); renderCalGrid(); });
    monthSel.addEventListener('change', function () { calSelectedMonth = parseInt(monthSel.value, 10); renderCalGrid(); });
  }

  function openCalendar(hiddenId, displayId) {
    calendarTarget = { hiddenId: hiddenId, displayId: displayId };
    const existing = $(hiddenId).value;
    const base = existing ? new Date(existing + 'T00:00:00') : new Date(CURRENT_YEAR - 30, 0, 1);
    calSelectedYear = existing ? base.getFullYear() : CURRENT_YEAR - 30;
    calSelectedMonth = existing ? base.getMonth() + 1 : 1;
    calSelectedDay = existing ? base.getDate() : null;
    $('calYear').value = calSelectedYear;
    $('calMonth').value = calSelectedMonth;
    renderCalGrid();
    $('calendarOverlay').style.display = 'flex';
  }
  function closeCalendar() { $('calendarOverlay').style.display = 'none'; calendarTarget = null; }
  function renderCalGrid() {
    const grid = $('calGrid'); grid.innerHTML = '';
    const firstDay = new Date(calSelectedYear, calSelectedMonth - 1, 1).getDay();
    const daysInMonth = new Date(calSelectedYear, calSelectedMonth, 0).getDate();
    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement('div'); empty.className = 'cal-day empty'; grid.appendChild(empty);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const btn = document.createElement('div');
      btn.className = 'cal-day' + (d === calSelectedDay ? ' selected' : '');
      btn.textContent = d;
      btn.setAttribute('role', 'button');
      btn.setAttribute('tabindex', '0');
      btn.onclick = function () { selectCalDay(d); };
      btn.onkeydown = function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); selectCalDay(d); } };
      grid.appendChild(btn);
    }
  }
  function setNumericFieldsFromIso(hiddenId, isoValue) {
    const yEl = $(hiddenId + '-y'), mEl = $(hiddenId + '-m'), dEl = $(hiddenId + '-d');
    if (!yEl || !mEl || !dEl) return;
    if (!isoValue) { yEl.value = ''; mEl.value = ''; dEl.value = ''; return; }
    const parts = isoValue.split('-');
    if (parts.length !== 3) return;
    yEl.value = parts[0];
    mEl.value = parts[1];
    dEl.value = parts[2];
  }
  function bindDateNumericInputs(hiddenId, displayId) {
    const yEl = $(hiddenId + '-y'), mEl = $(hiddenId + '-m'), dEl = $(hiddenId + '-d');
    if (!yEl || !mEl || !dEl) return;
    function syncHidden() {
      const y = yEl.value.replace(/\D/g, '');
      const m = mEl.value.replace(/\D/g, '');
      const d = dEl.value.replace(/\D/g, '');
      if (yEl.value !== y) yEl.value = y;
      if (mEl.value !== m) mEl.value = m;
      if (dEl.value !== d) dEl.value = d;
      if (y.length === 4 && m.length >= 1 && d.length >= 1) {
        const yi = parseInt(y, 10), mi = parseInt(m, 10), di = parseInt(d, 10);
        const dt = new Date(yi, mi - 1, di);
        if (yi >= 1900 && yi <= 2030 && dt.getFullYear() === yi && dt.getMonth() === mi - 1 && dt.getDate() === di) {
          const mm = String(mi).padStart(2, '0');
          const dd = String(di).padStart(2, '0');
          $(hiddenId).value = y + '-' + mm + '-' + dd;
          const displayEl = $(displayId);
          if (displayEl) { displayEl.textContent = yi + '년 ' + mi + '월 ' + di + '일'; displayEl.classList.remove('picker-placeholder'); }
          return;
        }
      }
      if (!y && !m && !d) $(hiddenId).value = '';
    }
    yEl.addEventListener('input', function () {
      syncHidden();
      if (yEl.value.length === 4) mEl.focus();
    });
    mEl.addEventListener('input', function () {
      syncHidden();
      if (mEl.value.length === 2) dEl.focus();
    });
    dEl.addEventListener('input', syncHidden);
    mEl.addEventListener('blur', function () { if (mEl.value.length === 1) { mEl.value = '0' + mEl.value; syncHidden(); } });
    dEl.addEventListener('blur', function () { if (dEl.value.length === 1) { dEl.value = '0' + dEl.value; syncHidden(); } });
  }
  function selectCalDay(d) {
    if (!calendarTarget) return;
    calSelectedDay = d;
    const mm = String(calSelectedMonth).padStart(2, '0');
    const dd = String(d).padStart(2, '0');
    const isoValue = calSelectedYear + '-' + mm + '-' + dd;
    $(calendarTarget.hiddenId).value = isoValue;
    setNumericFieldsFromIso(calendarTarget.hiddenId, isoValue);
    const displayEl = $(calendarTarget.displayId);
    if (displayEl) {
      displayEl.textContent = calSelectedYear + '년 ' + calSelectedMonth + '월 ' + d + '일';
      displayEl.classList.remove('picker-placeholder');
    }
    closeCalendar();
  }

  function openTimeModal(hiddenId, displayId) {
    timeTarget = { hiddenId: hiddenId || 'f-time', displayId: displayId || 'timeDisplay' };
    const existing = $(timeTarget.hiddenId).value;
    const parts = existing ? existing.split(':').map(Number) : [12, 0];
    $('timeHour').value = parts[0]; $('timeMinute').value = parts[1];
    $('timeOverlay').style.display = 'flex';
  }
  function closeTimeModal() { $('timeOverlay').style.display = 'none'; }
  function confirmTime() {
    const h = String($('timeHour').value).padStart(2, '0');
    const m = String($('timeMinute').value).padStart(2, '0');
    $(timeTarget.hiddenId).value = h + ':' + m;
    const displayEl = $(timeTarget.displayId);
    displayEl.textContent = h + '시 ' + m + '분';
    displayEl.classList.remove('picker-placeholder');
    closeTimeModal();
  }

  // HTML 인라인 onclick에서 호출하는 함수들은 window에 노출
  window.openCalendar = openCalendar;
  window.closeCalendar = closeCalendar;
  window.openTimeModal = openTimeModal;
  window.closeTimeModal = closeTimeModal;
  window.confirmTime = confirmTime;

  /* ---------- 만세력 체험 ---------- */
  function handleCheckSubmit(e) {
    if (e) e.preventDefault();
    const errEl = $('checkError');
    hideError(errEl);
    const g = (document.querySelector('input[name="e-gender"]:checked') || {}).value || '';
    if (!g) { showError(errEl, '성별을 선택해주세요. 사주 계산에 꼭 필요해요.'); return; }
    const birth = $('e-birth').value;
    if (!birth) { showError(errEl, '내 생년월일을 선택해주세요.'); return; }
    const cal = (document.querySelector('input[name="e-calendar"]:checked') || {}).value || '양력';
    const tUnknown = $('e-time-unknown').checked;
    const time = tUnknown ? '' : $('e-time').value;
    if (!tUnknown && !time) { showError(errEl, '태어난 시간을 선택하시거나, 모르시면 <b>"시간 모름"</b>에 체크해주세요.'); return; }

    const userName = ($('e-name') ? $('e-name').value.trim() : '');
    const exName = ($('e-ex-name') ? $('e-ex-name').value.trim() : '');
    const exBirth = $('e-ex-birth').value;
    const exGenderSel = (document.querySelector('input[name="e-ex-gender"]:checked') || {}).value || '';
    const exGender = exGenderSel || (g === '남자' ? '여자' : '남자');

    let selfSum, otherSum = null, compat = null;
    try {
      selfSum = M.summarize(M.calcPillars({ calendar: cal, birth: birth, time: time, hourKnown: !tUnknown, gender: g }));
      if (exBirth) {
        otherSum = M.summarize(M.calcPillars({ calendar: '양력', birth: exBirth, time: '', hourKnown: false, gender: exGender }));
        compat = M.compatPair(selfSum, otherSum);
      }
    } catch (err) {
      showError(errEl, esc(err && err.message ? err.message : '생년월일을 다시 확인해주세요.'));
      return;
    }
    const golden = M.goldenTimes(selfSum, otherSum, new Date());
    checkResult = { self: selfSum, other: otherSum, compat: compat, golden: golden, inputs: { name: userName, exName: exName, gender: g, calendar: cal, birth: birth, time: time, hourUnknown: tUnknown, exBirth: exBirth, exGender: exGender } };

    const msResult = $('msResult');
    $('msChartMount').innerHTML = WB.renderChartCard(selfSum, otherSum, compat);
    $('wtMount').innerHTML = WB.renderWebtoon(checkResult);
    msResult.classList.remove('is-empty');
    msResult.classList.add('ms-reveal');
    observeReveals(msResult);
    // 화면에 바로 보이는 컷은 지연 없이 표시
    setTimeout(function () {
      msResult.querySelectorAll('.wt-cut').forEach(function (c) {
        const r = c.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) { c.classList.add('is-in'); startGaugeCount(c); }
      });
    }, 80);
    setTimeout(function () { msResult.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }

  /* ---------- 체험 결과 → 신청서 자동 채움 ---------- */
  function setRadioByValue(name, value) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (r) { if (r.value === value) r.checked = true; });
  }
  function prefillFromCheck() {
    if (!checkResult || !checkResult.inputs) return;
    const inp = checkResult.inputs;
    if (inp.name && $('f-name') && !$('f-name').value.trim()) $('f-name').value = inp.name;
    if (inp.exName && $('f-ex-name') && !$('f-ex-name').value.trim()) $('f-ex-name').value = inp.exName;
    if (inp.gender) setRadioByValue('gender', inp.gender);
    if (inp.calendar) setRadioByValue('calendar', inp.calendar);
    if (inp.birth) {
      $('f-birth').value = inp.birth;
      setNumericFieldsFromIso('f-birth', inp.birth);
      const parts = inp.birth.split('-').map(Number);
      const dEl = $('birthDisplay'); if (dEl) { dEl.textContent = parts[0] + '년 ' + parts[1] + '월 ' + parts[2] + '일'; dEl.classList.remove('picker-placeholder'); }
    }
    if (inp.hourUnknown) {
      $('f-time-unknown').checked = true;
      $('f-time').value = '';
      $('timeTrigger').classList.add('disabled');
    } else if (inp.time) {
      $('f-time-unknown').checked = false;
      $('timeTrigger').classList.remove('disabled');
      $('f-time').value = inp.time;
      const tEl = $('timeDisplay'); tEl.textContent = inp.time.slice(0, 2) + '시 ' + inp.time.slice(3, 5) + '분'; tEl.classList.remove('picker-placeholder');
    }
    if (inp.exBirth) {
      $('f-ex-birth').value = inp.exBirth;
      setNumericFieldsFromIso('f-ex-birth', inp.exBirth);
      const parts = inp.exBirth.split('-').map(Number);
      const dEl = $('exBirthDisplay'); if (dEl) { dEl.textContent = parts[0] + '년 ' + parts[1] + '월 ' + parts[2] + '일'; dEl.classList.remove('picker-placeholder'); }
      setRadioByValue('exGender', inp.exGender || '');
      $('int-reunion').checked = true;
      $('int-match').checked = true;
      syncReunionFields();
    } else {
      // 재회운 선택은 사용자 몫으로 두되, 궁합만 자동 체크하지 않음
    }
  }

  /* ---------- 약관 모달 ---------- */
  const LEGAL_TITLES = { terms: '이용약관', privacy: '개인정보 처리방침', refund: '환불 및 서비스 안내' };
  let lastFocusEl = null;
  function switchLegal(type) {
    if (!LEGAL_TITLES[type]) type = 'terms';
    document.querySelectorAll('.legal-tab').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-legal-tab') === type); });
    document.querySelectorAll('.legal-content').forEach(function (c) { c.hidden = c.getAttribute('data-legal-content') !== type; });
    $('legalTitle').textContent = LEGAL_TITLES[type];
    $('legalBody').scrollTop = 0;
  }
  function openLegal(type) {
    lastFocusEl = document.activeElement;
    switchLegal(type || 'terms');
    $('legalOverlay').classList.add('open');
    document.body.style.overflow = 'hidden';
    const closeBtn = document.querySelector('.legal-close');
    if (closeBtn) closeBtn.focus();
  }
  function closeLegal() {
    $('legalOverlay').classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocusEl && lastFocusEl.focus) lastFocusEl.focus();
  }

  /* ---------- 신청 폼 ---------- */
  function syncReunionFields() {
    const on = $('int-reunion').checked;
    $('reunionFields').style.display = on ? 'block' : 'none';
  }
  function selectPlan(plan, markInterests) {
    if (!PLANS[plan]) return;
    selectedPlan = plan;
    $('f-plan').value = plan;
    $('selectedPlanLabel').textContent = PLANS[plan].label;
    $('selectedPlanNote').textContent = PLANS[plan].note;
    const prices = SITE_CONFIG.prices[plan];
    if (prices != null) $('selectedPlanNote').textContent = '가격 ' + Number(prices).toLocaleString('ko-KR') + '원 · ' + PLANS[plan].note;
    if (markInterests) {
      PLANS[plan].interests.forEach(function (v) {
        document.querySelectorAll('input[name="interest"]').forEach(function (c) { if (c.value === v) c.checked = true; });
      });
    }
    syncReunionFields();
  }

  function syncAgreeAll() {
    const all = $('f-agree') && $('f-agree-terms') && $('f-agree-refund') && $('f-agree-marketing');
    if (!all) return;
    $('f-agree-all').checked = $('f-agree').checked && $('f-agree-terms').checked && $('f-agree-refund').checked && $('f-agree-marketing').checked;
  }
  function applyAgreeAll(checked) {
    ['f-agree', 'f-agree-terms', 'f-agree-refund', 'f-agree-marketing'].forEach(function (id) { $(id).checked = checked; });
  }

  function buildLead() {
    const nameVal = $('f-name').value.trim();
    const interests = Array.from(document.querySelectorAll('input[name=interest]:checked')).map(function (i) { return i.value; });
    const timeUnknown = $('f-time-unknown').checked;
    const lead = {
      submittedAt: new Date().toLocaleString('ko-KR'),
      name: nameVal,
      gender: (document.querySelector('input[name=gender]:checked') || {}).value || '',
      calendar: (document.querySelector('input[name=calendar]:checked') || {}).value || '',
      birth: $('f-birth').value,
      time: timeUnknown ? '모름' : ($('f-time').value || '미입력'),
      kakao: $('f-kakao').value.trim(),
      email: $('f-email').value.trim(),
      plan: selectedPlan,
      planLabel: (PLANS[selectedPlan] || {}).label || '',
      interests: interests,
      reunionWish: $('int-reunion').checked,
      exName: $('int-reunion').checked && $('f-ex-name') ? $('f-ex-name').value.trim() : '',
      exGender: $('int-reunion').checked ? ((document.querySelector('input[name=exGender]:checked') || {}).value || '') : '',
      exBirth: $('int-reunion').checked ? $('f-ex-birth').value : '',
      breakup: $('int-reunion').checked ? $('f-breakup').value.trim() : '',
      situation: $('int-reunion').checked ? $('f-situation').value.trim() : '',
      agreePrivacy: $('f-agree').checked,
      agreeTerms: $('f-agree-terms').checked,
      agreeRefund: $('f-agree-refund').checked,
      agreeMarketing: $('f-agree-marketing').checked
    };
    if (checkResult) {
      const s = checkResult.self;
      lead.manseoryeok = {
        myPillars: s.pillarList.map(function (p) { return M.STEMS[p.stem] + M.BRANCHES[p.branch]; }).join(' '),
        dayStem: M.STEMS[s.dayStem] + '(' + M.STEMS_KO[s.dayStem] + M.ELEM_KO[M.STEM_ELEM[s.dayStem]] + ')',
        elements: s.elements.percent.join('/'),
        hasOther: !!checkResult.compat,
        compatScore: checkResult.compat ? checkResult.compat.total : null,
        reunionProb: checkResult.compat ? checkResult.compat.prob : null,
        golden: checkResult.golden && checkResult.golden.best[0] ? (checkResult.golden.best[0].y + '년 ' + checkResult.golden.best[0].m + '월') : ''
      };
    } else {
      lead.manseoryeok = null;
    }
    return lead;
  }

  async function handleLeadSubmit(e) {
    e.preventDefault();
    const errEl = $('leadError');
    hideError(errEl);

    const nameVal = $('f-name').value.trim();
    if (!/^[가-힣]{2,}$/.test(nameVal.replace(/\s/g, ''))) {
      showError(errEl, '이름은 한글로 2글자 이상 입력해주세요 (영어, 숫자 사용 불가).');
      $('f-name').focus(); return;
    }
    if (!(document.querySelector('input[name=gender]:checked'))) {
      showError(errEl, '성별을 선택해주세요.'); return;
    }
    if (!$('f-birth').value) {
      showError(errEl, '생년월일을 선택해주세요.'); return;
    }
    const kakao = $('f-kakao').value.trim();
    const email = $('f-email').value.trim();
    if (!kakao && !email) {
      showError(errEl, '<b>이메일 주소 또는 카카오톡 ID 중 최소 1개</b>는 꼭 남겨주셔야 해요. 결과 안내와 20p 리포트를 보내드릴 곳이 필요합니다.');
      $('f-email').focus(); return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      showError(errEl, '이메일 주소 형식이 올바르지 않아요. 예: example@email.com'); $('f-email').focus(); return;
    }
    const interests = Array.from(document.querySelectorAll('input[name=interest]:checked')).map(function (i) { return i.value; });
    if (interests.length === 0) {
      showError(errEl, '받고 싶은 상담을 하나 이상 선택해주세요.'); return;
    }
    const missing = [];
    if (!$('f-agree').checked) missing.push('개인정보 수집·이용 동의');
    if (!$('f-agree-terms').checked) missing.push('이용약관 동의');
    if (!$('f-agree-refund').checked) missing.push('환불 및 서비스 안내 확인');
    if (missing.length) {
      showError(errEl, '약관 동의를 완료해주세요: <b>' + missing.join('</b>, <b>') + '</b>');
      $('consentBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    const submitBtn = $('submitBtn');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = '접수 중...'; }

    const lead = buildLead();
    function restoreBtn() { if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = '사주풀이 신청하기'; } }

    if (!window.__leadsDB) {
      console.error('Firestore 미연결');
      showError(errEl, '신청서 저장 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
      restoreBtn(); return;
    }
    try {
      await window.__leadsDB.addLead(lead);
    } catch (err) {
      console.error('Firestore 저장 실패:', err);
      showError(errEl, '신청서 저장 중 문제가 발생했어요. 잠시 후 다시 시도해주세요.');
      restoreBtn(); return;
    }

    // 이메일 알림 (실패해도 접수에는 영향 없음)
    if (SITE_CONFIG.formspreeEndpoint && SITE_CONFIG.formspreeEndpoint.indexOf('YOUR_FORM_ID') === -1) {
      fetch(SITE_CONFIG.formspreeEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(Object.assign({}, lead, { interests: interests.join(', '), _to: SITE_CONFIG.notifyEmail }))
      }).catch(function (err) { console.error('메일 전송 실패:', err); });
    }

    $('leadForm').style.display = 'none';
    const via = email && kakao ? '카카오톡 또는 이메일' : (email ? '이메일(' + esc(email) + ')' : '카카오톡(' + esc(kakao) + ')');
    $('successDesc').innerHTML = via + '(으)로 24시간 이내에 가격·입금 방법과 풀이 결과를 안내드리겠습니다.<br>입금이 확인되면 풀이를 시작합니다.';
    $('successBox').style.display = 'block';
    $('successBox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  /* ---------- 카카오톡 링크 ---------- */
  window.guardKakaoLink = function (el) {
    const href = el.getAttribute('href');
    if (!href || href === '#') {
      alert('아직 카카오톡 링크가 등록되지 않았습니다. 관리자 모드 > 홈페이지 문구 관리 > 푸터에서 등록해주세요.');
      return false;
    }
    return true;
  };

  /* ---------- 관리자 ---------- */
  async function sha256Hex(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }
  function openAdminGate() { $('adminOverlay').style.display = 'flex'; }
  window.checkAdminPw = async function () {
    const val = $('adminPw').value;
    const hash = await sha256Hex(val);
    if (hash === SITE_CONFIG.adminPasswordHash) {
      $('adminOverlay').style.display = 'none';
      $('adminPanel').style.display = 'block';
      switchAdminTab('leads');
      renderAdminTable();
      loadSiteSettingsForm();
    } else {
      alert('비밀번호가 올바르지 않습니다');
    }
  };
  window.switchAdminTab = function (tab) {
    const isLeads = tab === 'leads';
    $('tabLeadsBtn').classList.toggle('active', isLeads);
    $('tabSettingsBtn').classList.toggle('active', !isLeads);
    $('adminTabLeads').style.display = isLeads ? 'block' : 'none';
    $('adminTabSettings').style.display = isLeads ? 'none' : 'block';
    $('leadsActions').style.display = isLeads ? 'flex' : 'none';
    $('settingsActions').style.display = isLeads ? 'none' : 'flex';
    $('adminPanelTitle').textContent = isLeads ? '사주풀이 신청 내역' : '홈페이지 문구 관리';
  };
  function escapeHTML(str) { const div = document.createElement('div'); div.textContent = str; return div.innerHTML; }

  const TEXT_FIELDS = [
    { group: '상단 메뉴', fields: [
      { key: 'navCtaBtn', id: 'navCtaBtn', label: '상단 우측 버튼 문구' }
    ] },
    { group: '메인 화면 (히어로)', fields: [
      { key: 'heroEyebrow', id: 'heroEyebrow', label: '상단 작은 라벨' },
      { key: 'heroTitle', id: 'heroTitle', label: '메인 제목 (Enter로 줄바꿈, 마지막 줄은 금색으로 강조됩니다)', hasBr: true, accentLastLine: true, rows: 3 },
      { key: 'heroSub', id: 'heroSub', label: '제목 아래 설명 문구', rows: 2 },
      { key: 'heroBtn', id: 'heroBtn', label: '신청 버튼 문구' },
      { key: 'heroNote', id: 'heroNote', label: '버튼 아래 작은 안내 문구' },
      { key: 'chartLabel', id: 'chartLabel', label: '사주 예시 상단 라벨' },
      { key: 'chartCaption', id: 'chartCaption', label: '사주 예시 하단 설명' }
    ] },
    { group: '재회운 특화 상담', fields: [
      { key: 'reunionEyebrow', id: 'reunionEyebrow', label: '상단 라벨' },
      { key: 'reunionTitle', id: 'reunionTitle', label: '제목 (Enter로 줄바꿈)', hasBr: true, rows: 2 },
      { key: 'reunionDesc', id: 'reunionDesc', label: '설명 문구', rows: 3 },
      { key: 'reunionP1Title', id: 'reunionP1Title', label: '포인트 01 제목' },
      { key: 'reunionP1Desc', id: 'reunionP1Desc', label: '포인트 01 설명', rows: 2 },
      { key: 'reunionP2Title', id: 'reunionP2Title', label: '포인트 02 제목' },
      { key: 'reunionP2Desc', id: 'reunionP2Desc', label: '포인트 02 설명', rows: 2 },
      { key: 'reunionP3Title', id: 'reunionP3Title', label: '포인트 03 제목' },
      { key: 'reunionP3Desc', id: 'reunionP3Desc', label: '포인트 03 설명', rows: 2 },
      { key: 'reunionNote', id: 'reunionNote', label: '하단 안내 문구', rows: 2 }
    ] },
    { group: '왜 사주를 봐야 할까요', fields: [
      { key: 'reasonsTitle', id: 'reasonsTitle', label: '섹션 제목' },
      { key: 'reasonsDesc', id: 'reasonsDesc', label: '섹션 설명' },
      { key: 'reason1Title', id: 'reason1Title', label: '카드 1 제목' },
      { key: 'reason1Desc', id: 'reason1Desc', label: '카드 1 설명', rows: 2 },
      { key: 'reason2Title', id: 'reason2Title', label: '카드 2 제목' },
      { key: 'reason2Desc', id: 'reason2Desc', label: '카드 2 설명', rows: 2 },
      { key: 'reason3Title', id: 'reason3Title', label: '카드 3 제목' },
      { key: 'reason3Desc', id: 'reason3Desc', label: '카드 3 설명', rows: 2 }
    ] },
    { group: '신청부터 상담까지', fields: [
      { key: 'processEyebrow', id: 'processEyebrow', label: '상단 라벨' },
      { key: 'processTitle', id: 'processTitle', label: '섹션 제목' },
      { key: 'step1Title', id: 'step1Title', label: '단계 1 제목' },
      { key: 'step1Desc', id: 'step1Desc', label: '단계 1 설명', rows: 2 },
      { key: 'step2Title', id: 'step2Title', label: '단계 2 제목' },
      { key: 'step2Desc', id: 'step2Desc', label: '단계 2 설명', rows: 2 },
      { key: 'step3Title', id: 'step3Title', label: '단계 3 제목' },
      { key: 'step3Desc', id: 'step3Desc', label: '단계 3 설명', rows: 2 }
    ] },
    { group: '신청서 영역', fields: [
      { key: 'formEyebrow', id: 'formEyebrow', label: '상단 라벨' },
      { key: 'formTitle', id: 'formTitle', label: '섹션 제목' },
      { key: 'formDesc', id: 'formDesc', label: '섹션 설명' },
      { key: 'agreeText', id: 'agreeText', label: '개인정보 수집·이용 동의 문구', rows: 3 },
      { key: 'submitBtn', id: 'submitBtn', label: '제출 버튼 문구' },
      { key: 'formFootNote', id: 'formFootNote', label: '제출 버튼 아래 안내 문구' }
    ] },
    { group: '신청 완료 안내', fields: [
      { key: 'successTitle', id: 'successTitle', label: '완료 제목' },
      { key: 'successDesc', id: 'successDesc', label: '완료 설명 (Enter로 줄바꿈)', hasBr: true, rows: 2 }
    ] },
    { group: '푸터', fields: [
      { key: 'footerNotice', id: 'footerNotice', label: '상단 안내 문구' },
      { key: 'footBizInfo', id: 'footBizInfo', label: '사업자 정보 문구', rows: 3 },
      { key: 'kakaoLink', type: 'url', targets: ['footKakaoLink', 'kakaoFloatBtn'], label: '카카오톡 링크 (채널/오픈채팅 URL, 우측 하단 버튼과 푸터 링크에 함께 적용됩니다)' }
    ] }
  ];

  function getFieldCurrentText(field) {
    if (field.type === 'url') {
      const el = $(field.targets[0]);
      const href = el ? el.getAttribute('href') : '';
      return (!href || href === '#') ? '' : href;
    }
    const el = $(field.id);
    if (!el) return '';
    if (field.hasBr) return el.innerText.trim();
    return (el.tagName === 'INPUT' ? el.value : el.textContent).trim();
  }
  function setFieldText(field, value) {
    if (field.type === 'url') {
      field.targets.forEach(function (id) { const el = $(id); if (el) el.setAttribute('href', value); });
      return;
    }
    const el = $(field.id);
    if (!el) return;
    if (field.hasBr) {
      const lines = value.split('\n');
      if (field.accentLastLine) {
        const last = lines.pop();
        const head = lines.map(escapeHTML).join('<br>');
        el.innerHTML = (head ? head + '<br>' : '') + '<span class="accent">' + escapeHTML(last) + '</span>';
      } else {
        el.innerHTML = lines.map(escapeHTML).join('<br>');
      }
    } else if (el.tagName === 'INPUT') {
      el.value = value;
    } else {
      el.textContent = value;
    }
  }
  function normalizeLegacySettings(settings) {
    settings = settings || {};
    if ((settings.footBizInfo == null || settings.footBizInfo === '') && settings.bizInfo) settings.footBizInfo = settings.bizInfo;
    return settings;
  }
  function applySiteSettings(settings) {
    if (!settings) return;
    settings = normalizeLegacySettings(settings);
    TEXT_FIELDS.forEach(function (grp) {
      grp.fields.forEach(function (field) {
        if (settings[field.key] != null && settings[field.key] !== '') setFieldText(field, settings[field.key]);
      });
    });
  }
  function renderSettingsForm(currentSettings) {
    currentSettings = normalizeLegacySettings(currentSettings);
    const wrap = $('settingsFieldsWrap'); if (!wrap) return;
    wrap.innerHTML = '';
    TEXT_FIELDS.forEach(function (grp, gi) {
      const details = document.createElement('details'); details.className = 'settings-group';
      if (gi === 0) details.open = true;
      const summary = document.createElement('summary'); summary.textContent = grp.group; details.appendChild(summary);
      const body = document.createElement('div'); body.className = 'settings-body';
      grp.fields.forEach(function (field) {
        const fieldWrap = document.createElement('div'); fieldWrap.className = 'settings-field';
        const label = document.createElement('label'); label.setAttribute('for', 'setting-' + field.key); label.textContent = field.label;
        fieldWrap.appendChild(label);
        const value = (currentSettings[field.key] != null) ? currentSettings[field.key] : getFieldCurrentText(field);
        let input;
        if (field.rows) { input = document.createElement('textarea'); input.rows = field.rows; }
        else { input = document.createElement('input'); input.type = 'text'; }
        input.id = 'setting-' + field.key; input.value = value;
        fieldWrap.appendChild(input); body.appendChild(fieldWrap);
      });
      details.appendChild(body); wrap.appendChild(details);
    });
  }
  async function loadSiteSettingsForm() {
    const wrap = $('settingsFieldsWrap'); if (wrap) wrap.innerHTML = '<div class="empty-state">불러오는 중...</div>';
    try {
      const settings = window.__siteSettings ? await window.__siteSettings.get() : {};
      renderSettingsForm(settings);
    } catch (err) { console.error('설정 불러오기 실패:', err); renderSettingsForm({}); }
  }
  window.saveSiteSettings = async function () {
    const data = {};
    TEXT_FIELDS.forEach(function (grp) { grp.fields.forEach(function (field) { const input = $('setting-' + field.key); if (input) data[field.key] = input.value; }); });
    try {
      if (!window.__siteSettings) throw new Error('Firestore 미연결');
      await window.__siteSettings.save(data);
      applySiteSettings(data);
      alert('저장되었습니다');
    } catch (err) { console.error('설정 저장 실패:', err); alert('저장 중 문제가 발생했습니다.'); }
  };
  window.closeAdmin = function () { $('adminPanel').style.display = 'none'; location.hash = ''; };
  async function getLeads() { return await window.__leadsDB.getLeads(); }
  async function renderAdminTable() {
    const wrap = $('adminTableWrap');
    wrap.innerHTML = '<div class="empty-state">불러오는 중...</div>';
    let leads;
    try { leads = await getLeads(); }
    catch (err) {
      console.error('Firestore 조회 실패:', err);
      const reason = (err && err.code) ? err.code : (err && err.message) || '알 수 없는 오류';
      wrap.innerHTML = '<div class="empty-state">목록을 불러오지 못했습니다.<br>(' + escapeHTML(String(reason)) + ')<br>Firestore 콘솔에서 leads 컬렉션 읽기 권한을 확인해주세요.</div>';
      return;
    }
    if (leads.length === 0) { wrap.innerHTML = '<div class="empty-state">아직 접수된 신청서가 없습니다</div>'; return; }
    let html = '<div class="admin-table-scroll"><table><thead><tr><th>신청일시</th><th>이름</th><th>상품</th><th>성별</th><th>양/음력</th><th>생년월일</th><th>시간</th><th>카카오톡</th><th>이메일</th><th>관심 상담</th><th>만세력 요약</th><th>상대방 성별</th><th>상대방 생년월일</th><th>헤어진 시기</th><th>상황 설명</th><th></th></tr></thead><tbody>';
    leads.forEach(function (l) {
      const ms = l.manseoryeok ? (l.manseoryeok.myPillars + ' / ' + l.manseoryeok.dayStem + (l.manseoryeok.compatScore != null ? ' / 궁합 ' + l.manseoryeok.compatScore + '점·재회 ' + l.manseoryeok.reunionProb + '%' : '')) : '-';
      html += '<tr>' +
        '<td>' + esc(l.submittedAt) + '</td>' +
        '<td>' + esc(l.name) + '</td>' +
        '<td>' + esc(l.planLabel || l.plan || '-') + '</td>' +
        '<td>' + esc(l.gender) + '</td>' +
        '<td>' + esc(l.calendar) + '</td>' +
        '<td>' + esc(l.birth) + '</td>' +
        '<td>' + esc(l.time) + '</td>' +
        '<td>' + esc(l.kakao || '-') + '</td>' +
        '<td>' + esc(l.email || '-') + '</td>' +
        '<td>' + esc((l.interests && l.interests.join(', ')) || '-') + '</td>' +
        '<td>' + esc(ms) + '</td>' +
        '<td>' + esc(l.exGender || '-') + '</td>' +
        '<td>' + esc(l.exBirth || '-') + '</td>' +
        '<td>' + esc(l.breakup || '-') + '</td>' +
        '<td>' + esc(l.situation || '-') + '</td>' +
        '<td class="del" onclick="deleteLead(\'' + esc(l.id) + '\')">삭제</td>' +
        '</tr>';
    });
    html += '</tbody></table></div>';
    wrap.innerHTML = html;
  }
  window.deleteLead = async function (id) {
    try { await window.__leadsDB.deleteLead(id); }
    catch (err) { console.error('삭제 실패:', err); alert('삭제 중 문제가 발생했습니다.'); return; }
    renderAdminTable();
  };
  window.clearAll = async function () {
    if (confirm('모든 신청 내역을 삭제할까요? 이 작업은 되돌릴 수 없습니다.')) {
      try { await window.__leadsDB.clearAll(); }
      catch (err) { console.error('전체 삭제 실패:', err); alert('삭제 중 문제가 발생했습니다.'); return; }
      renderAdminTable();
    }
  };
  window.exportCSV = async function () {
    let leads;
    try { leads = await getLeads(); }
    catch (err) { console.error('Firestore 조회 실패:', err); alert('목록을 불러오지 못했습니다.'); return; }
    if (leads.length === 0) { alert('다운로드할 데이터가 없습니다'); return; }
    const headers = ['신청일시', '이름', '상품', '성별', '양음력', '생년월일', '시간', '카카오톡', '이메일', '관심상담', '만세력요약', '상대방성별', '상대방생년월일', '헤어진시기', '상황설명', '개인정보동의', '약관동의', '환불안내확인', '광고성수신동의'];
    const csvField = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    const rows = leads.map(function (l) {
      const ms = l.manseoryeok ? (l.manseoryeok.myPillars + ' / ' + l.manseoryeok.dayStem + (l.manseoryeok.compatScore != null ? ' / 궁합 ' + l.manseoryeok.compatScore + '점·재회 ' + l.manseoryeok.reunionProb + '%' : '')) : '';
      return [l.submittedAt, l.name, l.planLabel || l.plan || '', l.gender, l.calendar, l.birth, l.time, l.kakao || '', l.email || '', (l.interests || []).join('/'), ms, l.exGender || '', l.exBirth || '', l.breakup || '', l.situation || '', l.agreePrivacy ? 'Y' : 'N', l.agreeTerms ? 'Y' : 'N', l.agreeRefund ? 'Y' : 'N', l.agreeMarketing ? 'Y' : 'N'].map(csvField).join(',');
    });
    const csv = '\uFEFF' + [headers.map(csvField).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = '명운당_신청내역.csv'; a.click();
    URL.revokeObjectURL(url);
  };
  function checkHash() {
    if (location.hash === '#admin') {
      if ($('adminPanel').style.display === 'block') return;
      openAdminGate();
    }
  }

  /* ---------- 초기화 ---------- */
  function init() {
    initPickerSelects();

    // picker triggers
    const bindTrigger = function (id, fn) {
      const el = $(id); if (!el) return;
      el.addEventListener('click', fn);
      el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } });
    };
    bindTrigger('eBirthTrigger', function () { openCalendar('e-birth', 'eBirthDisplay'); });
    bindTrigger('eExBirthTrigger', function () { openCalendar('e-ex-birth', 'eExBirthDisplay'); });
    bindTrigger('eTimeTrigger', function () { openTimeModal('e-time', 'eTimeDisplay'); });
    bindTrigger('birthTrigger', function () { openCalendar('f-birth', 'birthDisplay'); });
    bindTrigger('exBirthTrigger', function () { openCalendar('f-ex-birth', 'exBirthDisplay'); });
    bindTrigger('timeTrigger', function () { openTimeModal('f-time', 'timeDisplay'); });
    bindDateNumericInputs('e-birth', 'eBirthDisplay');
    bindDateNumericInputs('e-ex-birth', 'eExBirthDisplay');
    bindDateNumericInputs('f-birth', 'birthDisplay');
    bindDateNumericInputs('f-ex-birth', 'exBirthDisplay');

    // time unknown toggles
    $('e-time-unknown').addEventListener('change', function () {
      const on = this.checked;
      $('eTimeTrigger').classList.toggle('disabled', on);
      if (on) {
        $('e-time').value = '';
        const d = $('eTimeDisplay'); d.textContent = '시간을 선택해주세요'; d.classList.add('picker-placeholder');
      }
    });
    $('f-time-unknown').addEventListener('change', function () {
      const on = this.checked;
      $('timeTrigger').classList.toggle('disabled', on);
      if (on) {
        $('f-time').value = '';
        const d = $('timeDisplay'); d.textContent = '시간을 선택해주세요'; d.classList.add('picker-placeholder');
      }
    });

    $('checkForm').addEventListener('submit', handleCheckSubmit);

    // 이름 한글만
    const nameInput = $('f-name');
    nameInput.addEventListener('input', function () { nameInput.value = nameInput.value.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣ\s]/g, ''); });

    // 관심 상담 → 재회운 상세 필드
    $('int-reunion').addEventListener('change', syncReunionFields);
    const situationInput = $('f-situation');
    situationInput.addEventListener('input', function () { $('situationCount').textContent = situationInput.value.length + ' / 1,500자'; });

    // 동의 체크박스
    $('f-agree-all').addEventListener('change', function () { applyAgreeAll(this.checked); });
    ['f-agree', 'f-agree-terms', 'f-agree-refund', 'f-agree-marketing'].forEach(function (id) {
      $(id).addEventListener('change', syncAgreeAll);
    });

    $('leadForm').addEventListener('submit', handleLeadSubmit);

    // 위임 클릭: 약관 모달 / 상품 선택 / 웹툰 CTA
    document.addEventListener('click', function (ev) {
      const legalBtn = ev.target.closest('[data-legal-open]');
      if (legalBtn) { ev.preventDefault(); ev.stopPropagation(); openLegal(legalBtn.getAttribute('data-legal-open')); return; }
      const legalTab = ev.target.closest('[data-legal-tab]');
      if (legalTab) { switchLegal(legalTab.getAttribute('data-legal-tab')); return; }
      if (ev.target.closest('[data-legal-close]')) { closeLegal(); return; }
      if (ev.target === $('legalOverlay')) { closeLegal(); return; }

      const planBtn = ev.target.closest('[data-plan]');
      if (planBtn) { selectPlan(planBtn.getAttribute('data-plan'), true); return; }

      if (ev.target.closest('[data-wt-apply]')) {
        selectPlan('report20');
        prefillFromCheck();
        // 신청 폼으로 이동은 앵커 기본 동작(#applyForm)에 맡김
        return;
      }
      if (ev.target.closest('[data-wt-recheck]')) {
        $('checkForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    });

    // modal overlays: 바깥 클릭 / ESC
    $('calendarOverlay').addEventListener('click', function (ev) { if (ev.target === this) closeCalendar(); });
    $('timeOverlay').addEventListener('click', function (ev) { if (ev.target === this) closeTimeModal(); });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if ($('legalOverlay').classList.contains('open')) { closeLegal(); return; }
      if ($('calendarOverlay').style.display === 'flex') closeCalendar();
      if ($('timeOverlay').style.display === 'flex') closeTimeModal();
    });

    // 초기 reveal
    observeReveals(document);
    // SITE_CONFIG.prices에 숫자를 넣어 두면 가격 카드에도 자동 반영
    Object.keys(PLANS).forEach(function (key) {
      const p = SITE_CONFIG.prices[key];
      const el = document.querySelector('[data-plan-card="' + key + '"] .plan-price b');
      if (p != null && el) el.textContent = Number(p).toLocaleString('ko-KR') + '원';
    });
    syncReunionFields();
    selectPlan('report20');

    // admin hash
    window.addEventListener('hashchange', checkHash);
    checkHash();

    // 저장된 홈페이지 문구 반영
    (async function () {
      try {
        if (window.__siteSettings) {
          const settings = await window.__siteSettings.get();
          applySiteSettings(settings);
        }
      } catch (err) { console.error('사이트 설정 불러오기 실패:', err); }
    })();
  }

  window.addEventListener('DOMContentLoaded', init);

  // 공개(검증용)
  window.__myeongundang = { SITE_CONFIG: SITE_CONFIG, PLANS: PLANS, getResult: function () { return checkResult; }, openLegal: openLegal, closeLegal: closeLegal };
})();
