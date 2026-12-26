/* =====================================================================
   명운당 웹툰 스토리 빌더 (webtoon.js)
   - 2D 한복 입은 남녀 웹툰 캐릭터 (로컬 SVG, 표정 4종: 놀람·애틋함·결심·미소)
   - 만세력 계산 결과(일간·오행·궁합·재회확률·합충·골든타임)에 따라
     컷·대사·표정·효과가 전부 달라지는 세로 스크롤 웹툰을 생성합니다.
   ===================================================================== */
(function (global) {
  'use strict';
  const M = global.Manseoryeok;

  /* ------------------------------------------------------------------
     1) 캐릭터 SVG
     ------------------------------------------------------------------ */
  const EXPR_KO = { surprise: '놀람', tender: '애틋함', resolve: '결심', smile: '미소' };

  function features(expr, g) {
    const dark = '#2a1c24';
    const browColor = g === 'w' ? '#3a2a3c' : '#221a2b';
    const lash = g === 'w' ? 4.8 : 4.2;
    const browW = g === 'w' ? 3.2 : 4.1;
    const eyeL = 127, eyeR = 173, eyeY = 162;
    let s = '';
    if (expr === 'smile') {
      s += `<ellipse cx="109" cy="185" rx="13" ry="7" fill="#ec8c8c" opacity=".42"/><ellipse cx="191" cy="185" rx="13" ry="7" fill="#ec8c8c" opacity=".42"/>`;
      s += `<path d="M112 165 Q127 150 142 165" fill="none" stroke="${dark}" stroke-width="${lash}" stroke-linecap="round"/>`;
      s += `<path d="M158 165 Q173 150 188 165" fill="none" stroke="${dark}" stroke-width="${lash}" stroke-linecap="round"/>`;
      s += `<path d="M110 139 Q126 131 142 137" fill="none" stroke="${browColor}" stroke-width="${browW}" stroke-linecap="round"/>`;
      s += `<path d="M158 137 Q174 131 190 139" fill="none" stroke="${browColor}" stroke-width="${browW}" stroke-linecap="round"/>`;
      s += `<path d="M137 196 Q150 218 163 196 Q150 204 137 196 Z" fill="#b23a52"/>`;
      s += `<path d="M137 196 Q150 202 163 196" fill="none" stroke="#7d2238" stroke-width="2" stroke-linecap="round"/>`;
    } else if (expr === 'surprise') {
      s += `<path d="M110 134 Q126 123 142 132" fill="none" stroke="${browColor}" stroke-width="${browW}" stroke-linecap="round"/>`;
      s += `<path d="M158 132 Q174 123 190 134" fill="none" stroke="${browColor}" stroke-width="${browW}" stroke-linecap="round"/>`;
      s += `<ellipse cx="${eyeL}" cy="${eyeY}" rx="12.5" ry="14.5" fill="#ffffff" stroke="${dark}" stroke-width="2.8"/>`;
      s += `<ellipse cx="${eyeR}" cy="${eyeY}" rx="12.5" ry="14.5" fill="#ffffff" stroke="${dark}" stroke-width="2.8"/>`;
      s += `<circle cx="${eyeL + 1}" cy="${eyeY + 2}" r="7.6" fill="#3a2a3c"/><circle cx="${eyeR - 1}" cy="${eyeY + 2}" r="7.6" fill="#3a2a3c"/>`;
      s += `<circle cx="${eyeL - 2}" cy="${eyeY - 1}" r="2.7" fill="#fff"/><circle cx="${eyeR - 4}" cy="${eyeY - 1}" r="2.7" fill="#fff"/>`;
      s += `<ellipse cx="150" cy="201" rx="7.5" ry="9.5" fill="#8e2f3f"/>`;
      s += `<ellipse cx="111" cy="187" rx="10" ry="5" fill="#ec8c8c" opacity=".22"/><ellipse cx="189" cy="187" rx="10" ry="5" fill="#ec8c8c" opacity=".22"/>`;
      s += `<path d="M205 128 C205 136 199 140 199 145 C199 150 205 152 208 149 C212 145 211 138 205 128 Z" fill="#bfe6ff" opacity=".92"/>`;
      s += `<path d="M88 116 l-7 -9 M97 108 l-3 -11 M212 116 l7 -9" stroke="${dark}" stroke-width="3" stroke-linecap="round" opacity=".55"/>`;
    } else if (expr === 'tender') {
      s += `<ellipse cx="109" cy="186" rx="13" ry="7" fill="#ec8c8c" opacity=".38"/><ellipse cx="191" cy="186" rx="13" ry="7" fill="#ec8c8c" opacity=".38"/>`;
      s += `<path d="M110 148 Q126 137 142 136" fill="none" stroke="${browColor}" stroke-width="${browW}" stroke-linecap="round"/>`;
      s += `<path d="M158 136 Q174 137 190 148" fill="none" stroke="${browColor}" stroke-width="${browW}" stroke-linecap="round"/>`;
      s += `<path d="M113 163 Q127 153 141 164 Q127 177 113 163 Z" fill="#fff" stroke="${dark}" stroke-width="2.2"/>`;
      s += `<path d="M159 164 Q173 153 187 163 Q173 177 159 164 Z" fill="#fff" stroke="${dark}" stroke-width="2.2"/>`;
      s += `<circle cx="127" cy="166" r="6.8" fill="#42304a"/><circle cx="173" cy="166" r="6.8" fill="#42304a"/>`;
      s += `<circle cx="124.6" cy="163.6" r="2.3" fill="#fff"/><circle cx="170.6" cy="163.6" r="2.3" fill="#fff"/>`;
      s += `<path d="M112 163 Q127 150 142 164" fill="none" stroke="${dark}" stroke-width="${lash}" stroke-linecap="round"/>`;
      s += `<path d="M158 164 Q173 150 188 163" fill="none" stroke="${dark}" stroke-width="${lash}" stroke-linecap="round"/>`;
      s += `<ellipse cx="137" cy="173" rx="2.6" ry="4.2" fill="#c9ecff" opacity=".9"/><ellipse cx="163" cy="173" rx="2.6" ry="4.2" fill="#c9ecff" opacity=".9"/>`;
      s += `<path d="M141 200 Q150 207 159 199" fill="none" stroke="#8e2f3f" stroke-width="3.6" stroke-linecap="round"/>`;
    } else { /* resolve */
      s += `<path d="M109 137 L142 149" fill="none" stroke="${browColor}" stroke-width="${browW + 0.4}" stroke-linecap="round"/>`;
      s += `<path d="M158 149 L191 137" fill="none" stroke="${browColor}" stroke-width="${browW + 0.4}" stroke-linecap="round"/>`;
      s += `<path d="M113 161 L142 159 Q139 174 127 175 Q116 174 113 161 Z" fill="#fff" stroke="${dark}" stroke-width="2.4"/>`;
      s += `<path d="M158 159 L187 161 Q184 174 173 175 Q161 174 158 159 Z" fill="#fff" stroke="${dark}" stroke-width="2.4"/>`;
      s += `<circle cx="128" cy="166" r="6.6" fill="#3a2a3c"/><circle cx="172" cy="166" r="6.6" fill="#3a2a3c"/>`;
      s += `<circle cx="125.6" cy="163.4" r="2.4" fill="#ffe9b0"/><circle cx="169.6" cy="163.4" r="2.4" fill="#ffe9b0"/>`;
      s += `<path d="M111 161 L143 158" fill="none" stroke="${dark}" stroke-width="${lash + 0.4}" stroke-linecap="round"/>`;
      s += `<path d="M157 158 L189 161" fill="none" stroke="${dark}" stroke-width="${lash + 0.4}" stroke-linecap="round"/>`;
      s += `<path d="M140 201 L160 200" fill="none" stroke="#8e2f3f" stroke-width="4" stroke-linecap="round"/>`;
      s += `<path d="M160 200 Q164 199 166 196" fill="none" stroke="#8e2f3f" stroke-width="3.4" stroke-linecap="round"/>`;
    }
    // nose
    s += `<path d="M149 177 Q151.5 181 155 178" fill="none" stroke="#d8a48c" stroke-width="2.4" stroke-linecap="round"/>`;
    return s;
  }

  function hanbokWoman(expr) {
    return `
<svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="한복 입은 여자 웹툰 캐릭터 (${EXPR_KO[expr] || ''})">
  <defs>
    <linearGradient id="w-skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fde9db"/><stop offset="1" stop-color="#f7d7c3"/>
    </linearGradient>
    <linearGradient id="w-jeo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#33407a"/><stop offset="1" stop-color="#232c58"/>
    </linearGradient>
    <linearGradient id="w-chima" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#b52c47"/><stop offset="1" stop-color="#7f1b32"/>
    </linearGradient>
    <linearGradient id="w-hair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3a2a48"/><stop offset="1" stop-color="#1c1426"/>
    </linearGradient>
  </defs>

  <!-- 뒷머리 -->
  <path d="M70 176 C56 112 90 50 150 50 C210 50 244 112 230 176 C238 236 238 288 224 338 L196 338 C208 286 208 240 202 206 L98 206 C92 240 92 286 104 338 L76 338 C62 288 62 236 70 176 Z" fill="url(#w-hair)"/>

  <!-- 치마 -->
  <path d="M94 318 L206 318 L244 380 L56 380 Z" fill="url(#w-chima)"/>
  <path d="M118 322 L104 380 M150 322 L150 380 M182 322 L196 380" stroke="#5f1325" stroke-width="3" opacity=".45" stroke-linecap="round"/>
  <path d="M100 346 Q150 358 200 346 L202 356 Q150 368 98 356 Z" fill="#d9b25f" opacity=".28"/>

  <!-- 저고리 소매 -->
  <path d="M66 294 C46 300 28 322 18 380 L62 380 L60 334 Z" fill="#232c58"/>
  <path d="M234 294 C254 300 272 322 282 380 L238 380 L240 334 Z" fill="#232c58"/>
  <path d="M24 362 Q40 340 58 334 M276 362 Q260 340 242 334" stroke="#d9b25f" stroke-width="2.6" opacity=".65" fill="none" stroke-linecap="round"/>

  <!-- 저고리 몸판 -->
  <path d="M150 250 C112 250 80 264 64 296 L60 334 C92 342 122 344 150 344 C178 344 208 342 240 334 L236 296 C220 264 188 250 150 250 Z" fill="url(#w-jeo)"/>
  <path d="M60 334 C92 342 122 344 150 344 C178 344 208 342 240 334" stroke="#d9b25f" stroke-width="2.6" fill="none" opacity=".85"/>

  <!-- 목 -->
  <path d="M135 214 L165 214 L168 262 Q150 272 132 262 Z" fill="#f1c8b3"/>

  <!-- 깃(동정) -->
  <path d="M124 250 L150 300 L176 250 L166 250 L150 282 L134 250 Z" fill="#f8f2e6" stroke="#e0d3ba" stroke-width="1.4"/>
  <path d="M150 292 L152 332 L162 332 L160 292 Z" fill="#f8f2e6" stroke="#e0d3ba" stroke-width="1.4"/>

  <!-- 고름 -->
  <path d="M160 322 C168 338 170 352 166 370 L154 370 C158 352 156 336 152 322 Z" fill="#c9a24b"/>
  <path d="M158 322 C150 334 144 344 140 356 L132 352 C138 340 144 330 150 320 Z" fill="#e2c785"/>
  <circle cx="156" cy="319" r="6.5" fill="#e2c785" stroke="#a88434" stroke-width="1.5"/>

  <!-- 귀 -->
  <ellipse cx="92" cy="168" rx="8" ry="12" fill="#f5d2bf"/>
  <ellipse cx="208" cy="168" rx="8" ry="12" fill="#f5d2bf"/>

  <!-- 얼굴 -->
  <path d="M92 152 C92 100 118 78 150 78 C182 78 208 100 208 152 C208 200 184 232 150 232 C116 232 92 200 92 152 Z" fill="url(#w-skin)"/>

  ${features(expr, 'w')}

  <!-- 앞머리 -->
  <path d="M88 154 C86 96 114 62 150 62 C186 62 214 96 212 154 C208 132 200 116 188 106 C178 122 166 129 150 129 C134 129 122 122 112 106 C100 116 92 132 88 154 Z" fill="url(#w-hair)"/>
  <path d="M88 140 C80 182 82 232 92 272 C86 232 86 186 96 150 Z" fill="#241a30"/>
  <path d="M212 140 C220 182 218 232 208 272 C214 232 214 186 204 150 Z" fill="#241a30"/>
  <path d="M108 92 Q130 72 158 72" fill="none" stroke="#7a6490" stroke-width="3" opacity=".55" stroke-linecap="round"/>

  <!-- 비녀 꽃 장식 -->
  <g>
    <line x1="186" y1="104" x2="234" y2="82" stroke="#d9b25f" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="236" cy="81" r="5" fill="#e2c785"/>
    <circle cx="200" cy="98" r="7" fill="#c23a55"/>
    <circle cx="210" cy="90" r="5" fill="#e2c785"/>
    <circle cx="196" cy="90" r="4" fill="#e2c785"/>
    <path d="M200 104 C198 116 204 124 198 136" stroke="#c23a55" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  </g>
</svg>`;
  }

  function hanbokMan(expr) {
    return `
<svg viewBox="0 0 300 380" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="한복 입은 남자 웹툰 캐릭터 (${EXPR_KO[expr] || ''})">
  <defs>
    <linearGradient id="m-skin" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fbe4d3"/><stop offset="1" stop-color="#f0cdb7"/>
    </linearGradient>
    <linearGradient id="m-robe" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b3a74"/><stop offset="1" stop-color="#18214a"/>
    </linearGradient>
    <linearGradient id="m-hair" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#342b48"/><stop offset="1" stop-color="#14101f"/>
    </linearGradient>
  </defs>

  <!-- 상투 받침 -->
  <path d="M138 64 Q150 48 162 64 L160 74 Q150 64 140 74 Z" fill="#231b31"/>
  <circle cx="150" cy="46" r="18" fill="#1c1629"/>
  <line x1="134" y1="45" x2="166" y2="45" stroke="#d9b25f" stroke-width="5" stroke-linecap="round"/>
  <circle cx="168" cy="45" r="4.2" fill="#e2c785"/>

  <!-- 뒷머리 -->
  <path d="M84 170 C78 108 108 56 150 56 C192 56 222 108 216 170 C222 214 222 252 212 292 L192 292 C200 250 200 218 196 196 L104 196 C100 218 100 250 108 292 L88 292 C78 252 78 214 84 170 Z" fill="url(#m-hair)"/>

  <!-- 두루마기 -->
  <path d="M150 248 C106 248 66 266 48 308 C40 328 38 352 38 380 L262 380 C262 352 260 328 252 308 C234 266 194 248 150 248 Z" fill="url(#m-robe)"/>
  <path d="M54 300 C44 318 40 344 40 380 M246 300 C256 318 260 344 260 380" stroke="#0f1533" stroke-width="3.2" opacity=".55" fill="none"/>
  <path d="M62 352 Q150 368 238 352" stroke="#0f1533" stroke-width="3" opacity=".45" fill="none"/>

  <!-- 목 -->
  <path d="M135 212 L165 212 L168 260 Q150 270 132 260 Z" fill="#e9c2ab"/>

  <!-- 옷깃(한삼) -->
  <path d="M120 250 L150 310 L180 250 L169 250 L150 284 L131 250 Z" fill="#f4ecdc" stroke="#dccfb4" stroke-width="1.4"/>
  <path d="M112 250 L150 318 L140 322 L100 252 Z" fill="#35478a" stroke="#d9b25f" stroke-width="1.6"/>
  <path d="M188 250 L150 318 L160 322 L200 252 Z" fill="#35478a" stroke="#d9b25f" stroke-width="1.6"/>

  <!-- 세조대 -->
  <path d="M62 344 Q150 358 238 344 L240 356 Q150 372 60 356 Z" fill="#c9a24b"/>
  <path d="M150 352 L150 380" stroke="#8f6f2a" stroke-width="2.4" opacity=".6"/>
  <circle cx="150" cy="352" r="6" fill="#e2c785" stroke="#8f6f2a" stroke-width="1.4"/>

  <!-- 귀 -->
  <ellipse cx="93" cy="168" rx="8" ry="12" fill="#f2cdb7"/>
  <ellipse cx="207" cy="168" rx="8" ry="12" fill="#f2cdb7"/>

  <!-- 얼굴 -->
  <path d="M93 152 C93 102 118 77 150 77 C182 77 207 102 207 152 C207 198 185 236 150 238 C115 236 93 198 93 152 Z" fill="url(#m-skin)"/>

  ${features(expr, 'm')}

  <!-- 앞머리 + 망건 -->
  <path d="M90 156 C88 100 114 60 150 60 C186 60 212 100 210 156 C205 130 194 112 178 103 C160 118 134 122 106 112 C99 122 94 136 90 156 Z" fill="url(#m-hair)"/>
  <path d="M96 116 C112 84 188 84 204 116 L204 127 C188 98 112 98 96 127 Z" fill="#1a1633" stroke="#c9a24b" stroke-width="2"/>
  <path d="M112 100 Q132 84 158 84" fill="none" stroke="#7a6a9c" stroke-width="3" opacity=".5" stroke-linecap="round"/>
  <path d="M93 150 C88 188 90 226 98 258 C93 224 93 190 100 156 Z" fill="#231b31"/>
  <path d="M207 150 C212 188 210 226 202 258 C207 224 207 190 200 156 Z" fill="#231b31"/>
</svg>`;
  }

  function renderChar(gender, expr, opts) {
    opts = opts || {};
    const cls = 'wt-char' + (opts.className ? ' ' + opts.className : '');
    if (gender === '여자') {
      return `<div class="${cls} wt-char--photo" data-gender="w" data-expr="${expr || 'smile'}"><img src="assets/guide-woman.jpg" alt="명운당 안내자"></div>`;
    }
    const flip = opts.flip ? ' style="transform:scaleX(-1)"' : '';
    const inner = hanbokMan(expr || 'smile');
    return `<div class="${cls}" data-gender="m" data-expr="${expr || 'smile'}"${flip}>${inner}</div>`;
  }

  /* ------------------------------------------------------------------
     2) 효과선·감정 이펙트 (SVG, 결정적 난수)
     ------------------------------------------------------------------ */
  function seeded(seed) {
    let s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function sparklePath(cx, cy, r, fill, op) {
    return `<path d="M${cx} ${cy - r} Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy} Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r} Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy} Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r} Z" fill="${fill}" opacity="${op || 0.9}"/>`;
  }
  function heartPath(cx, cy, s, fill, op) {
    return `<path d="M${cx} ${cy + s * 0.9} C${cx - s * 1.4} ${cy - s * 0.1} ${cx - s * 0.7} ${cy - s * 1.1} ${cx} ${cy - s * 0.35} C${cx + s * 0.7} ${cy - s * 1.1} ${cx + s * 1.4} ${cy - s * 0.1} ${cx} ${cy + s * 0.9} Z" fill="${fill}" opacity="${op || 0.85}"/>`;
  }

  function effectSvg(type, seed) {
    const rnd = seeded(seed || 7);
    let inner = '';
    if (type === 'flash') {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2 + rnd() * 0.12;
        const cx = 200, cy = 150;
        const r1 = 150 + rnd() * 30, r2 = 330;
        inner += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1 * 0.8).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2 * 0.8).toFixed(1)}" stroke="#f4df9f" stroke-width="${(1.2 + rnd() * 2.2).toFixed(1)}" opacity=".5"/>`;
      }
    } else if (type === 'shock') {
      inner += `<text x="26" y="62" font-size="40" font-weight="900" fill="#ffe08a" font-family="'Noto Sans KR',sans-serif">!!</text>`;
      inner += `<path d="M340 30 l26 30 M366 30 l-26 30 M320 70 l20 22 M340 70 l-20 22" stroke="#ffe08a" stroke-width="4" stroke-linecap="round" opacity=".85"/>`;
    } else if (type === 'hearts') {
      for (let i = 0; i < 7; i++) {
        inner += heartPath(40 + rnd() * 320, 40 + rnd() * 150, 8 + rnd() * 10, i % 2 ? '#f08aa0' : '#e2677e', 0.55 + rnd() * 0.35);
      }
    } else if (type === 'rain') {
      for (let i = 0; i < 34; i++) {
        const x = rnd() * 420, y = rnd() * 260;
        inner += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - 12).toFixed(1)}" y2="${(y + 26).toFixed(1)}" stroke="#9fc4ff" stroke-width="1.8" opacity="${(0.25 + rnd() * 0.4).toFixed(2)}" stroke-linecap="round"/>`;
      }
    } else if (type === 'sparkle') {
      for (let i = 0; i < 12; i++) {
        const x = 20 + rnd() * 360, y = 16 + rnd() * 210, r = 6 + rnd() * 13;
        inner += sparklePath(x, y, r, i % 3 === 0 ? '#f6e3a6' : '#fff6dc', 0.55 + rnd() * 0.4);
      }
    } else if (type === 'petals') {
      for (let i = 0; i < 14; i++) {
        const x = rnd() * 400, y = rnd() * 250, rot = rnd() * 360;
        inner += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(5 + rnd() * 4).toFixed(1)}" ry="${(2.4 + rnd() * 2).toFixed(1)}" fill="#f3a7b8" opacity="${(0.4 + rnd() * 0.4).toFixed(2)}" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
    } else if (type === 'fire') {
      for (let i = 0; i < 9; i++) {
        const x = 30 + rnd() * 340, y = 230 + rnd() * 30, s = 10 + rnd() * 12;
        inner += `<path d="M${x} ${y} C${x - s * 0.6} ${y - s} ${x + s * 0.2} ${y - s * 1.5} ${x + s * 0.1} ${y - s * 2.2} C${x + s * 1.2} ${y - s * 1.4} ${x + s * 0.9} ${y - s * 0.5} ${x} ${y} Z" fill="${i % 2 ? '#ff9d4d' : '#ffd27a'}" opacity=".55"/>`;
      }
    } else if (type === 'crack') {
      inner += `<path d="M10 40 L70 62 L52 92 L112 108 L96 140 M390 30 L330 58 L348 86 L292 104" fill="none" stroke="#ff8a73" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" opacity=".8"/>`;
      inner += `<path d="M20 230 L74 216 L62 190 M380 236 L330 220 L342 196" fill="none" stroke="#ff8a73" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" opacity=".7"/>`;
    } else if (type === 'leaves') {
      for (let i = 0; i < 12; i++) {
        const x = rnd() * 400, y = rnd() * 250, rot = rnd() * 360;
        inner += `<path d="M${x} ${y} q12 -10 24 0 q-12 10 -24 0 Z" fill="#7fc08a" opacity="${(0.4 + rnd() * 0.4).toFixed(2)}" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
    }
    return `<svg class="wt-fx-svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
  }

  /* ------------------------------------------------------------------
     3) 해석 텍스트 데이터
     ------------------------------------------------------------------ */
  const DAY_STEM_INFO = [
    { line: '일간은 甲(갑목) — 하늘로 곧게 뻗은 큰 나무예요. 자존심이 강하고, 혼자 버티는 데 익숙한 분이시네요.' },
    { line: '일간은 乙(을목) — 바람에 휘어도 꺾이지 않는 덩굴이에요. 부드러워 보여도 속은 참 단단하시네요.' },
    { line: '일간은 丙(병화) — 환하게 빛나는 태양이에요. 마음이 따뜻하고 표현이 솔직한 분이세요.' },
    { line: '일간은 丁(정화) — 은은한 촛불 같은 불꽃이에요. 섬세하고 한 번 마음이 가면 오래 간직하세요.' },
    { line: '일간은 戊(무토) — 묵직한 큰 산이에요. 속마음을 쉽게 드러내진 않지만, 한 번 정한 마음은 깊어요.' },
    { line: '일간은 己(기토) — 포근한 논밭이에요. 상대를 챙겨주는 걸 좋아하고 혼자 속앓이를 많이 하시네요.' },
    { line: '일간은 庚(경금) — 단단한 쇠예요. 결단이 빠르고 솔직담백한 매력을 지니셨어요.' },
    { line: '일간은 辛(신금) — 정교하게 다듬어진 보석이에요. 섬세하고 자신만의 기준이 뚜렷하세요.' },
    { line: '일간은 壬(임수) — 넓고 깊은 바다예요. 생각이 깊고 흐름을 잘 읽는 분이시네요.' },
    { line: '일간은 癸(계수) — 고요한 이슬비예요. 여리고 다정한 만큼 마음속에 생각이 참 많으시겠어요.' }
  ];
  const LACK_LINES = {
    0: '뿌리(목) 기운이 조금 약해요. 시작은 잘하시는데 중간에 지치기 쉬우세요.',
    1: '불(화) 기운이 조금 부족해요. 속으로 삭이기보다 마음을 표현해 주시면 좋아요.',
    2: '흙(토) 기운이 조금 부족해요. 마음의 중심이 흔들릴 때가 잦으실 수 있어요.',
    3: '쇠(금) 기운이 조금 부족해요. 정리해야 할 마음에도 쉽게 미련이 남는 편이에요.',
    4: '물(수) 기운이 조금 부족해요. 혼자 삼키는 말이 많으셨을 거예요.'
  };
  const DOM_LINES = {
    0: '목 기운이 풍성해요. 하고 싶은 것도 많고 추진력이 좋으세요.',
    1: '불 기운이 풍성해요. 열정적인 만큼 감정선도 섬세하게 오르내려요.',
    2: '토 기운이 풍성해요. 묵직하고 믿음직스럽지만 생각이 깊어져 망설일 때가 있어요.',
    3: '금 기운이 풍성해요. 깔끔하고 단단한 대신 스스로를 다그치는 면도 있어요.',
    4: '수 기운이 풍성해요. 생각이 깊은 만큼 상대의 말에 상처도 깊게 받으실 수 있어요.'
  };
  const LACK_FX = { 0: 'leaves', 1: 'fire', 2: 'sparkle', 3: 'flash', 4: 'rain' };
  const THEME_BY_ELEM = { 0: 'wood', 1: 'fire', 2: 'earth', 3: 'metal', 4: 'water' };

  // 조사(은/는, 이/가) 도우미 — 한글 발음 받침 기준
  function josa(word, pair) { // pair: '은는' | '이가' | '을를'
    const last = word.charAt(word.length - 1);
    const code = last.charCodeAt(0) - 0xAC00;
    const hasBatchim = code >= 0 && code <= 11171 && (code % 28) !== 0;
    if (pair === '은는') return word + (hasBatchim ? '은' : '는');
    if (pair === '이가') return word + (hasBatchim ? '이' : '가');
    return word + (hasBatchim ? '을' : '를');
  }
  function bKo(idx) { return M.BRANCHES_KO[idx] + '(' + M.BRANCHES[idx] + ')'; }
  function elemKo(idx) { return M.ELEM_KO[idx] + '(' + M.ELEM_HANJA[idx] + ')'; }
  function elemJosa(idx, pair) {
    const ko = M.ELEM_KO[idx];
    return ko + '(' + M.ELEM_HANJA[idx] + ')' + josa(ko, pair).slice(ko.length);
  }

  function stemRelLine(s, o, rel, who) {
    const sh = M.STEMS[s.dayStem], oh = M.STEMS[o.dayStem];
    const sko = M.STEMS_KO[s.dayStem] + M.ELEM_KO[M.STEM_ELEM[s.dayStem]];
    const oko = M.STEMS_KO[o.dayStem] + M.ELEM_KO[M.STEM_ELEM[o.dayStem]];
    if (rel.type === '천간합') return `그 사람 일간은 ${oh}(${oko}). ${who}의 ${sh}랑 ${oh}는 천간합이에요 — 자석처럼 끌리는 한 쌍이라, 인연의 끈이 참 강해요.`;
    if (rel.type === '상생') return `그 사람 일간은 ${oh}(${oko}). ${who}의 ${sh}(${sko})랑은 서로 살려주는 상생이라, 부족한 점을 채워주는 사이예요.`;
    if (rel.type === '상극') return `그 사람 일간은 ${oh}(${oko}). ${who}의 ${sh}(${sko})랑은 ${rel.label}… 솔직하게 말씀드릴게요. 서로 누르는 기운이라 좋아서 끌려도 마음이 다치기 쉬웠을 거예요.`;
    return `그 사람 일간은 ${oh}(${oko}). ${who}의 ${sh}랑 같은 기운(비화)이에요. 닮아서 편안하지만, 둘 다 양보가 어렵다면 한쪽이 먼저 지칠 수 있어요.`;
  }
  function jijiLine(s, o, dr) {
    const b1 = M.BRANCHES[s.dayBranch], b2 = M.BRANCHES[o.dayBranch];
    if (!dr) return `일지는 ${b1}·${b2} — 직접 엮이진 않았지만, 오히려 계산 없이 끌리는 인연이에요.`;
    if (dr.type === '육합') return `일지 ${b1}·${b2} 육합이에요. 인연의 끈이 아직 이어져 있다는 따뜻한 신호예요.`;
    if (dr.type === '반합') return `일지 ${dr.detail} — 다시 모이면 서로에게 힘이 되는 자리예요.`;
    if (dr.type === '충') return `일지 ${b1}·${b2}가 충이에요. 끌리면서도 툭툭 부딪히기 쉬워서, 그래서 더 쉽게 못 잊으셨을 거예요.`;
    if (dr.type === '형') return `일지 ${b1}·${b2} ${dr.label}이에요. 서로 애가 타고 예민해졌던 순간들이 많았을 거예요.`;
    if (dr.type === '파') return `일지 ${b1}·${b2}가 파예요. 마음은 있는데 믿음이 살짝 흔들리기 쉬운 사이예요.`;
    if (dr.type === '해') return `일지 ${b1}·${b2}가 해예요. 작은 말에도 은근히 서운함이 쌓이기 쉬워요.`;
    return `일지가 ${b1}·${b2}로 같은 기운이에요. 닮아서 편한 대신 변화가 적어 답답할 때도 있어요.`;
  }

  function selfInternalRelation(summary) {
    const p = summary.chart.pillars;
    const keys = ['month', 'year', 'hour'].filter(function (k) { return !!p[k]; });
    let best = null;
    keys.forEach(function (k) {
      const r = M.branchRelation(p.day.branch, p[k].branch);
      if (r && (!best || Math.abs(r.score) > Math.abs(best.score))) best = r;
    });
    return best;
  }

  function bandBubble(compat, call) {
    if (!compat) return '';
    const prefix = call ? call + ', ' : '';
    if (compat.grade === 'destiny') return `${prefix}이건 다시 이어질 기운이 참 강한 인연이에요. 재회 확률 ${compat.prob}%… 저도 보면서 미소가 지어지네요.`;
    if (compat.grade === 'warm') return `궁합 ${compat.total}점, 재회 확률 ${compat.prob}%예요. 가능성은 충분하지만, 다가가는 순서가 참 중요해요.`;
    if (compat.grade === 'flicker') return `궁합 ${compat.total}점, 재회 확률 ${compat.prob}%예요. 인연이 완전히 끊어진 건 아니에요. 조금만 기다리며 때를 살펴봐요.`;
    return `솔직하게 말씀드릴게요. 궁합 ${compat.total}점, 재회 확률 ${compat.prob}%로 지금은 문이 잠시 닫혀 있는 흐름이에요.`;
  }

  function monthLabel(mo) { return `${mo.y}년 ${mo.m}월(${mo.ganji}월)`; }

  function goldenBubble(golden, hasOther, who) {
    const b0 = golden.best[0], b1 = golden.best[1];
    const lead = hasOther ? `${who}께서 먼저 연락해 보시면 좋은 때` : '다음 인연이 문을 두드리는 때';
    let first;
    if (b0.reasons.length) first = `${lead}는 ${monthLabel(b0)} — ${b0.reasons[0]}. 이때 기운이 가장 따뜻하게 열려요.`;
    else if (b0.score <= 0) first = `다음 몇 달은 잠시 마음을 아끼시는 게 좋아요. 그래도 굳이 꼽자면 ${monthLabel(b0)}에 문이 살짝 열려요.`;
    else first = `${lead}는 ${monthLabel(b0)}예요. 기운이 ${who} 편으로 부드럽게 돌아서는 달이에요.`;
    const second = b1 ? `두 번째 좋은 시기는 ${monthLabel(b1)}${b1.reasons.length ? ' — ' + b1.reasons[0] : ''}예요.` : '';
    return [first, second];
  }

  function computeSoloIndex(result) {
    const el = result.self.elements;
    const b = result.golden.best[0];
    const spread = el.percent[el.dominant] - el.percent[el.lack];
    return Math.max(30, Math.min(93, Math.round(70 - spread * 0.6 + b.score * 1.2)));
  }

  /* ------------------------------------------------------------------
     4) 만세력 명식 카드 HTML
     ------------------------------------------------------------------ */
  const PILLAR_META = [
    { key: 'hour', name: '시주 時' }, { key: 'day', name: '일주 日' },
    { key: 'month', name: '월주 月' }, { key: 'year', name: '년주 年' }
  ];

  function pillarCells(summary) {
    const p = summary.chart.pillars;
    return PILLAR_META.map(function (meta) {
      const isDay = meta.key === 'day';
      if (!p[meta.key]) {
        return `<div class="ms-pillar is-unknown"><div class="ms-p-name">${meta.name}</div>
          <div class="ms-cell"><span class="ms-god">—</span><span class="ms-hanja">?</span><span class="ms-ko">시간 모름</span></div>
          <div class="ms-cell"><span class="ms-god">—</span><span class="ms-hanja">?</span><span class="ms-ko">시주 생략</span></div></div>`;
      }
      const st = p[meta.key].stem, br = p[meta.key].branch;
      const stEl = M.STEM_ELEM[st], brEl = M.BRANCH_ELEM[br];
      const god = summary.tenGods[meta.key] || '—';
      const bgod = summary.branchMainGods[meta.key] || '—';
      return `<div class="ms-pillar${isDay ? ' is-day' : ''}">
        <div class="ms-p-name">${meta.name}${isDay ? ' <em>일간</em>' : ''}</div>
        <div class="ms-cell" style="--ec:${M.ELEM_COLORS[stEl]}">
          <span class="ms-god">${isDay ? '나' : god}</span>
          <span class="ms-hanja">${M.STEMS[st]}</span>
          <span class="ms-ko">${M.STEMS_KO[st]}${M.ELEM_KO[stEl]}</span>
        </div>
        <div class="ms-cell" style="--ec:${M.ELEM_COLORS[brEl]}">
          <span class="ms-god">${bgod}</span>
          <span class="ms-hanja">${M.BRANCHES[br]}</span>
          <span class="ms-ko">${M.BRANCHES_KO[br]}${M.ELEM_KO[brEl]}</span>
        </div>
      </div>`;
    }).join('');
  }

  function elementBars(summary) {
    const el = summary.elements;
    return [0, 1, 2, 3, 4].map(function (i) {
      const v = el.percent[i];
      const isDom = i === el.dominant, isLack = i === el.lack;
      return `<div class="ms-bar-row${isDom ? ' is-dom' : ''}${isLack ? ' is-lack' : ''}">
        <span class="ms-bar-label">${M.ELEM_HANJA[i]}<em>${M.ELEM_KO[i]}</em></span>
        <span class="ms-bar-track"><span class="ms-bar-fill" style="width:${v}%;background:${M.ELEM_COLORS[i]}"></span></span>
        <span class="ms-bar-val">${v}%</span>
      </div>`;
    }).join('');
  }

  function renderMeta(sub) {
    const el = sub.elements;
    const st = sub.dayStem;
    return `<div class="ms-tags">
      <span class="ms-tag ms-tag--main">일간 ${M.STEMS[st]}${M.ELEM_HANJA[M.STEM_ELEM[st]]}</span>
      <span class="ms-tag">${sub.dayPolarity}</span>
      <span class="ms-tag">${sub.zodiac}띠</span>
      <span class="ms-tag">강한 기운 ${M.ELEM_KO[el.dominant]}</span>
      <span class="ms-tag">부족한 기운 ${M.ELEM_KO[el.lack]}</span>
    </div>`;
  }

  function renderChartCard(selfSum, otherSum, compat) {
    const chart = selfSum.chart;
    const timeNote = chart.hourUnknown
      ? '출생시간을 몰라 시주는 생략했어요. 3주(년·월·일)로 풀이합니다.'
      : (chart.yajaApplied ? '23시 이후 출생은 야자시(夜子時) 기준으로 다음 날 일진을 적용했어요.' : '절기(태양황경) 기준 년·월주, JDN 일진으로 계산했어요.');
    const lunarNote = chart.lunarNote ? `<p class="ms-note">${chart.lunarNote}</p>` : '';
    let html = `<div class="ms-card" id="msCard">
      <div class="ms-card-head">
        <div>
          <p class="ms-kicker">MYEONGSEONG · 사주 명식</p>
          <h3 class="ms-title">내 사주 원국</h3>
        </div>
        ${renderMeta(selfSum)}
      </div>
      <div class="ms-pillars">${pillarCells(selfSum)}</div>
      <div class="ms-elem">
        <p class="ms-elem-title">오행(五行) 기운 분포</p>
        ${elementBars(selfSum)}
      </div>
      <p class="ms-note">${timeNote}${chart.yajaApplied && chart.hourUnknown ? '' : ''}</p>
      ${lunarNote}
    </div>`;

    if (otherSum && compat) {
      const o = otherSum;
      html += `<div class="ms-card ms-card--pair" id="msPairCard">
        <div class="ms-card-head">
          <div>
            <p class="ms-kicker">COMPATIBILITY · 2인 궁합</p>
            <h3 class="ms-title">그 사람과의 사주</h3>
          </div>
          <div class="ms-tags">
            <span class="ms-tag ms-tag--main">상대 일간 ${M.STEMS[o.dayStem]}${M.ELEM_HANJA[M.STEM_ELEM[o.dayStem]]}</span>
            <span class="ms-tag">${o.dayPolarity}</span>
            <span class="ms-tag">${o.zodiac}띠</span>
          </div>
        </div>
        <div class="ms-pillars ms-pillars--small">${pillarCells(o)}</div>
        <div class="ms-compat">
          <div class="ms-score-wrap">
            <div class="ms-donut" style="--v:${compat.total};--c:${compat.total >= 66 ? '#e2c785' : (compat.total >= 50 ? '#c98d4b' : '#b7402f')}">
              <span class="ms-donut-num">${compat.total}</span><span class="ms-donut-unit">점</span>
            </div>
            <p class="ms-score-label">${compat.gradeLabel}</p>
          </div>
          <div class="ms-compat-list">
            <div class="ms-compat-row"><span>천간</span><b>${M.STEMS[selfSum.dayStem]}·${M.STEMS[o.dayStem]} ${compat.stemRel.label}</b></div>
            <div class="ms-compat-row"><span>일지</span><b>${compat.dayRelation ? compat.dayRelation.detail : M.BRANCHES[selfSum.dayBranch] + '·' + M.BRANCHES[o.dayBranch] + ' 무관'}</b></div>
            <div class="ms-compat-row"><span>재회 확률</span><b>${compat.prob}%</b></div>
            <div class="ms-compat-row"><span>오행 보완</span><b>${compat.comp > 0 ? '+' + compat.comp : '없음'}</b></div>
          </div>
        </div>
      </div>`;
    }
    return html;
  }

  /* ------------------------------------------------------------------
     5) 웹툰 스토리 생성
     ------------------------------------------------------------------ */
  function buildStory(result) {
    const self = result.self, other = result.other || null, compat = result.compat || null;
    const golden = result.golden;
    const selfG = self.chart.gender === '여자' ? '여자' : '남자';
    const partnerG = other ? (other.chart.gender === '여자' ? '여자' : '남자') : (selfG === '여자' ? '남자' : '여자');
    const selfSide = selfG === '여자' ? '여' : '남';
    const otherSide = partnerG === '여자' ? '여' : '남';
    const ds = self.dayStem, el = self.elements;
    const stemInfo = DAY_STEM_INFO[ds];
    const stemHan = M.STEMS[ds];
    const stemElemHan = M.ELEM_HANJA[M.STEM_ELEM[ds]];

    const rawName = (result.inputs && result.inputs.name) ? result.inputs.name.trim() : '';
    const rawExName = (result.inputs && result.inputs.exName) ? result.inputs.exName.trim() : '';
    const callName = rawName ? `${rawName}님` : '';
    const whoName = callName || '당신';
    const exCall = rawExName ? `${rawExName}님` : '그 사람';
    const cuts = [];

    /* --- 1화: 오프닝 (이름으로 상냥하게 호명) --- */
    cuts.push({
      narration: (other ? `제1화 · 사주에 남은 ${exCall}` : '제1화 · 아직 남은 이름'), theme: 'night', fx: ['sparkle', 'petals'], seed: 11,
      chars: [
        { g: selfG, expr: 'tender', slide: 'left' },
        { g: partnerG, expr: 'smile', slide: 'right', main: true }
      ],
      bubbles: [
        { who: '운명의 안내자', text: callName ? `${callName}, 아직도 ${exCall} 생각나세요?` : `혹시 아직도 ${exCall} 생각나세요?`, big: true }
      ]
    });

    /* --- 2화: 일간 공개 --- */
    const opener2 = other
      ? `${whoName} 사주를 보니까… 그냥 끝난 인연이 아닌 것 같아요.`
      : `${whoName} 사주를 보니까… 아직 마음에 남아 있는 인연이 있으신가 봐요.`;
    cuts.push({
      narration: `제2화 · ${whoName}의 일간이 건네는 말`, theme: 'hanji', fx: ['sparkle'], seed: 23,
      chars: [
        { g: selfG, expr: 'surprise', slide: 'left' },
        { g: partnerG, expr: 'resolve', slide: 'right', main: true }
      ],
      stat: `일간 <b>${stemHan}${stemElemHan}</b> · ${self.dayPolarity} · ${self.zodiac}띠`,
      bubbles: [
        { who: '운명의 안내자', text: opener2, big: true },
        { who: '운명의 안내자', text: `${whoName}의 ${stemInfo.line}` }
      ]
    });

    /* --- 3화: 오행 진단 --- */
    cuts.push({
      narration: `제3화 · ${whoName} 안에 담긴 기운`, theme: THEME_BY_ELEM[el.lack], fx: [LACK_FX[el.lack]], seed: 37,
      chars: [{ g: selfG, expr: 'tender', slide: 'center', main: true }],
      stat: `${M.ELEM_HANJA[el.dominant]} ${el.percent[el.dominant]}% · ${M.ELEM_HANJA[el.lack]} ${el.percent[el.lack]}%`,
      bubbles: [
        { who: '운명의 안내자', text: `${whoName} 사주엔 ${elemKo(el.dominant)} 기운이 ${el.percent[el.dominant]}%로 가장 강해요. ${DOM_LINES[el.dominant]}` },
        { who: '운명의 안내자', text: `반대로 ${elemJosa(el.lack, '은는')} ${el.percent[el.lack]}%뿐이에요. ${LACK_LINES[el.lack]}` }
      ]
    });

    /* --- 4화: 상대 공개 or 다음 인연 --- */
    if (other && compat) {
      const positive = compat.stemRel.type !== '상극' && compat.stemRel.type !== '비화' && (!compat.dayRelation || compat.dayRelation.score > -8);
      cuts.push({
        narration: `제4화 · ${exCall}의 사주`, theme: 'plum', fx: [positive ? 'hearts' : 'crack'], seed: 41,
        chars: [
          { g: selfG, expr: positive ? 'surprise' : 'resolve', slide: 'left' },
          { g: partnerG, expr: positive ? 'tender' : 'resolve', slide: 'right', main: true }
        ],
        stat: `천간 ${compat.stemRel.type} · 일지 ${compat.dayRelation ? compat.dayRelation.label : '무관'}`,
        bubbles: [
          { who: '운명의 안내자', text: stemRelLine(self, other, compat.stemRel, whoName) },
          { who: '운명의 안내자', text: jijiLine(self, other, compat.dayRelation) }
        ]
      });
    } else {
      cuts.push({
        narration: '제4화 · 상대는 아직 안 적혀도', theme: 'plum', fx: ['sparkle'], seed: 41,
        chars: [
          { g: selfG, expr: 'surprise', slide: 'left' },
          { g: partnerG, expr: 'tender', slide: 'right', main: true }
        ],
        stat: `일주 ${M.STEMS[ds]}${M.BRANCHES[self.dayBranch]}`,
        bubbles: [
          { who: '운명의 안내자', text: '그 사람 생년월일을 아직 모르셔도 괜찮아요. 본인 사주만 봐도 다음 인연의 문이 어디인지 보여요.' },
          { who: '운명의 안내자', text: `${whoName}의 일주는 ${M.STEMS[ds]}${M.BRANCHES[self.dayBranch]} — ${M.STEMS_KO[ds]}${M.ELEM_KO[M.STEM_ELEM[ds]]} 일간에 ${M.BRANCHES_KO[self.dayBranch]}${M.ELEM_KO[M.BRANCH_ELEM[self.dayBranch]]} 일지예요. 이 결을 따뜻하게 채워줄 분이 다음 문 앞에 있어요.` }
        ]
      });
    }

    /* --- 5화: 점수/확률 게이지 --- */
    if (compat) {
      const g = compat.grade;
      cuts.push({
        narration: '제5화 · 숫자로 보는 인연', theme: 'gauge', fx: [g === 'destiny' || g === 'warm' ? 'flash' : 'rain'], seed: 53,
        chars: [
          { g: selfG, expr: g === 'destiny' || g === 'warm' ? 'surprise' : 'tender', slide: 'left' },
          { g: partnerG, expr: g === 'destiny' ? 'smile' : (g === 'warm' ? 'resolve' : (g === 'closed' ? 'resolve' : 'tender')), slide: 'right', main: true }
        ],
        gauge: { score: compat.total, prob: compat.prob, label: compat.gradeLabel },
        bubbles: [{ who: '운명의 안내자', text: bandBubble(compat, callName), big: true }]
      });

      /* --- 6화: 걸림돌과 강한 끈 --- */
      const rels = compat.relations;
      const chung = rels.find(function (r) { return r.type === '충'; });
      const strongPos = rels.find(function (r) { return r.score >= 10; });
      const negs = rels.filter(function (r) { return r.score <= -4; });
      const b6 = [];
      if (chung) b6.push(`가장 큰 걸림돌은 ${chung.detail}이에요. 좋으면 깊이 끌리는데, 한 번 부딪히면 서로 마음이 아플 수 있어요.`);
      else if (negs.length) b6.push(`조심할 부분은 ${negs[0].detail}이에요. 마음이 좋아도 자꾸 여기서 엇갈릴 수 있어요.`);
      else b6.push('두 사람 사이에 큰 충은 없어요. 오히려 너무 편해서 서로 방심하기 쉬운 점이 포인트예요.');
      if (strongPos && strongPos.type !== '비화') b6.push(`반대로 가장 강한 끈은 ${strongPos.detail}이에요. ${strongPos.type === '육합' || strongPos.type === '반합' ? '이게 있어서 아직 마음이 쉽게 놓이지 않는 거예요.' : '다시 모이면 힘이 커지는 자리예요.'}`);
      else if (compat.compNotes.length) b6.push(`기운으로 보면 ${compat.compNotes[0]} — 서로 다른 결이라 더 끌리신 거예요.`);
      else b6.push('오행으로도 서로 닮은 구석이 많아요. 부족한 부분은 말로 따뜻하게 표현해 주시면 좋아요.');
      cuts.push({
        narration: '제6화 · 끊을 수 없는 것, 끊어야 할 것', theme: 'storm', fx: [chung ? 'crack' : (strongPos ? 'hearts' : 'rain')], seed: 67,
        chars: [
          { g: selfG, expr: 'resolve', slide: 'left' },
          { g: partnerG, expr: 'tender', slide: 'right', main: true }
        ],
        bubbles: b6.map(function (t) { return { who: '운명의 안내자', text: t }; })
      });
    } else {
      const soloIdx = computeSoloIndex(result);
      cuts.push({
        narration: '제5화 · 숫자로 보는 인연', theme: 'gauge', fx: ['flash'], seed: 53,
        chars: [{ g: selfG, expr: 'tender', slide: 'center', main: true }],
        gauge: { score: soloIdx, prob: soloIdx, label: '다음 인연 지수', solo: true },
        bubbles: [{ who: '운명의 안내자', text: `상대 생년월일을 넣으시면 2인 궁합까지 봐드릴게요. 지금은 ${whoName} 사주만으로 본 다음 인연 지수가 ${soloIdx}점이에요.` }]
      });
      const r = selfInternalRelation(self);
      cuts.push({
        narration: '제6화 · 끊을 수 없는 것, 끊어야 할 것', theme: 'storm', fx: [r && r.score < 0 ? 'crack' : 'sparkle'], seed: 67,
        chars: [{ g: selfG, expr: 'resolve', slide: 'center', main: true }],
        bubbles: [
          { who: '운명의 안내자', text: r ? `${whoName} 사주 안에 이미 ${josa(r.detail, '이가')} 있어요. 그래서 인연이 들어올 때도 비슷한 패턴이 반복되기 쉬워요.` : `${whoName} 사주 안에 뾰족한 충은 없어요. 다만 감정이 잔잔해지기 쉬워 가끔 설렘이 필요해요.` },
          { who: '운명의 안내자', text: `그 사람 생년월일을 아신다면 ${M.ELEM_KO[self.elements.lack]} 부족을 누가 채워주는지까지 더 정확히 짚어드릴 수 있어요.` }
        ]
      });
    }

    /* --- 7화: 골든타임 --- */
    const gb = goldenBubble(golden, !!other, whoName);
    cuts.push({
      narration: '제7화 · 골든타임', theme: 'dawn', fx: ['sparkle', 'petals'], seed: 71,
      chars: [
        { g: selfG, expr: 'resolve', slide: 'left' },
        { g: partnerG, expr: 'smile', slide: 'right', main: true }
      ],
      stat: `골든타임 <b>${monthLabel(golden.best[0])}</b>`,
      bubbles: gb.filter(Boolean).map(function (t) { return { who: '운명의 안내자', text: t }; })
    });

    /* --- 8화: 클리프행어 CTA --- */
    cuts.push({
      narration: '제8화 · 그리고, 진짜 이야기', theme: 'night-gold', fx: ['sparkle', 'flash'], seed: 89,
      chars: [
        { g: selfG, expr: 'tender', slide: 'left' },
        { g: partnerG, expr: 'smile', slide: 'right', main: true }
      ],
      bubbles: [
        { who: '운명의 안내자', text: `솔직히 여기까지가 빙산의 일각이에요. 언제 먼저 연락하면 좋을지, ${exCall} 속마음이 지금 어디까지 왔는지… ${whoName} 사주로 풀린 진짜 이야기는 뒤에 더 많이 남아 있어요. 궁금하시면 나머지 페이지도 살짝 열어 보실래요?`, big: true }
      ],
      cta: true
    });

    const g0 = golden.best[0];
    const title = other
      ? (rawExName ? `사주에 남은 ${rawExName}님` : '사주에 남은 그 이름')
      : '아직 오지 않은 그 이름';
    const subtitle = other
      ? `${M.STEMS[ds]}${M.ELEM_HANJA[M.STEM_ELEM[ds]]} 일간 × ${M.STEMS[other.dayStem]}${M.ELEM_HANJA[M.STEM_ELEM[other.dayStem]]} 일간 — 궁합 ${compat.total}점 · 재회 확률 ${compat.prob}%`
      : `${M.STEMS[ds]}${M.ELEM_HANJA[M.STEM_ELEM[ds]]} 일간 · ${self.zodiac}띠 — 골든타임 ${monthLabel(g0)}`;
    const chips = other
      ? [`궁합 ${compat.total}점`, `재회 확률 ${compat.prob}%`, compat.gradeLabel, `골든타임 ${monthLabel(g0)}`]
      : [`일간 ${M.STEMS[ds]}${M.ELEM_HANJA[M.STEM_ELEM[ds]]}`, `${self.zodiac}띠`, `다음 인연 지수 ${computeSoloIndex(result)}점`, `골든타임 ${monthLabel(g0)}`];

    return { title: title, subtitle: subtitle, chips: chips, cuts: cuts, episode: 1 };
  }

  /* ------------------------------------------------------------------
     6) 웹툰 HTML 렌더
     ------------------------------------------------------------------ */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function gaugeHtml(g) {
    if (!g) return '';
    const rows = g.solo
      ? [{ label: '다음 인연 지수', v: g.score, max: 100, unit: '점' }]
      : [{ label: '궁합 점수', v: g.score, max: 100, unit: '점' }, { label: '재회 확률', v: g.prob, max: 100, unit: '%' }];
    return `<div class="wt-gauge" aria-label="인연 점수 게이지">
      ${rows.map(function (r) {
        return `<div class="wt-gauge-row">
          <div class="wt-gauge-head"><span>${r.label}</span><b><span class="wt-count" data-to="${r.v}">0</span>${r.unit}</b></div>
          <div class="wt-gauge-bar"><span class="wt-gauge-fill" style="--w:${r.v}%"></span></div>
        </div>`;
      }).join('')}
      <p class="wt-gauge-label">${esc(g.label)}</p>
    </div>`;
  }

  const CUT_PHOTOS = [
    'assets/guide-explain.jpg',  // 1컷 오프닝: 손 내밀며 말 걸기
    'assets/guide-think.jpg',    // 2컷 만세력: 턱 괴고 깊이 읽기
    'assets/guide-card.jpg',     // 3컷 오행/기운: 타로 카드 들기
    'assets/guide-think.jpg',    // 4컷 상대 속마음: 깊이 생각
    'assets/guide-surprise.jpg', // 5컷 합충/반전: 깜짝 놀람
    'assets/guide-explain.jpg',  // 6컷 재회 조언: 친절한 설명
    'assets/guide-card.jpg',     // 7컷 골든타임: 카드 제시
    'assets/guide-smile.jpg',    // 8컷 마무리: 따뜻하게 웃는 표정
  ];
  function renderWebtoon(result) {
    const story = buildStory(result);
    const cutsHtml = story.cuts.map(function (c, idx) {
      const cutNum = (idx % 8) + 1;
      const photo = CUT_PHOTOS[cutNum - 1];
      const charsHtml = `<div class="wt-char wt-char--cinema wt-motion-${cutNum}" data-cut="${cutNum}"><img src="${photo}" alt="명운당 안내자"></div>`;
      const bubbles = c.bubbles.map(function (b, bi) {
        return `<div class="wt-bubble${b.big ? ' is-big' : ''}" style="--bd:${bi * 0.12 + 0.1}s">
          <span class="wt-who">${esc(b.who)}</span>
          <p class="wt-say">${esc(b.text)}</p>
        </div>`;
      }).join('');
      const fxHtml = (c.fx || []).map(function (f) { return effectSvg(f, c.seed + f.length); }).join('');
      const cta = c.cta ? `<div class="wt-cta-card">
          <p class="wt-cta-kicker">20-PAGE REPORT · 나머지 이야기</p>
          <h4 class="wt-cta-title">${esc((result.inputs && result.inputs.name) ? result.inputs.name.trim() + '님' : '당신')}의 진짜 이야기, 20쪽에 담아 두었어요</h4>
          <ul class="wt-cta-list">
            <li>사주 원국표 · 오행 차트 · 십신으로 보는 나의 성격</li>
            <li>두 사람의 궁합 · 합충 · 재회 흐름과 골든타임</li>
            <li>2027년 월별 흐름 · 대운 · 언제 어떻게 다가갈지</li>
          </ul>
          <a href="#applyForm" class="wt-cta-btn" id="wtApplyBtn" data-wt-apply="1">나머지 이야기 보러 가기 →</a>
          <button type="button" class="wt-cta-sub" data-wt-recheck="1">다른 생년월일로 다시 보기</button>
          <p class="wt-cta-note">궁금한 점은 카카오톡이나 이메일로 편하게 물어보세요. 사주에 맞춰 차근차근 안내해 드릴게요.</p>
        </div>` : '';
      return `<section class="wt-cut wt-theme--${c.theme}${idx === story.cuts.length - 1 ? ' is-final' : ''}" data-cut="${idx + 1}">
        <div class="wt-art">
          ${fxHtml ? `<div class="wt-fx" aria-hidden="true">${fxHtml}</div>` : ''}
          <span class="wt-narr">${esc(c.narration)}</span>
          ${c.stat ? `<div class="wt-stat">${c.stat}</div>` : ''}
          <div class="wt-stage wt-stage--${c.chars.length === 1 ? 'solo' : 'pair'}">${charsHtml}</div>
        </div>
        <div class="wt-dialog">${gaugeHtml(c.gauge)}${bubbles}${cta}</div>
      </section>`;
    }).join('');

    return `<div class="wt-episode" id="wtEpisode">
      <div class="wt-cover">
        <p class="wt-cover-kicker">MYEONGDANG STORY · 제${story.episode}화</p>
        <h3 class="wt-cover-title">${esc(story.title)}</h3>
        <p class="wt-cover-sub">${esc(story.subtitle)}</p>
        <div class="wt-cover-chips">${story.chips.map(function (c) { return `<span>${esc(c)}</span>`; }).join('')}</div>
      </div>
      ${cutsHtml}
      <div class="wt-to-be-continued">
        <span>TO BE CONTINUED</span>
        <p>아래로 내려가 진짜 이야기를 확인하세요 ↓</p>
      </div>
    </div>`;
  }

  /* ------------------------------------------------------------------
     7) SVG 파일 저장용(정적 에셋용 문자열) — 8종(남녀 × 표정 4)
     ------------------------------------------------------------------ */
  const CHARACTER_SVGS = {
    'woman-surprise': hanbokWoman('surprise'), 'woman-tender': hanbokWoman('tender'),
    'woman-resolve': hanbokWoman('resolve'), 'woman-smile': hanbokWoman('smile'),
    'man-surprise': hanbokMan('surprise'), 'man-tender': hanbokMan('tender'),
    'man-resolve': hanbokMan('resolve'), 'man-smile': hanbokMan('smile')
  };

  global.MyeongunWebtoon = {
    renderChartCard: renderChartCard,
    renderWebtoon: renderWebtoon,
    buildStory: buildStory,
    renderChar: renderChar,
    effectSvg: effectSvg,
    CHARACTER_SVGS: CHARACTER_SVGS,
    EXPR_KO: EXPR_KO,
    _hanbokWoman: hanbokWoman, _hanbokMan: hanbokMan
  };
})(typeof window !== 'undefined' ? window : globalThis);
