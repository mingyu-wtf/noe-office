/* 노에 사단 오피스 대시보드 */
(() => {
  'use strict';

  const stage = document.getElementById('stage');
  const overlay = document.getElementById('overlay');
  const statsEl = document.getElementById('stats');
  const filtersEl = document.getElementById('filters');
  const rosterEl = document.getElementById('roster');
  const rosterCount = document.getElementById('rosterCount');
  const updatedLabel = document.getElementById('updatedLabel');
  const footUpdated = document.getElementById('footUpdated');
  const sheet = document.getElementById('sheet');
  const sheetBody = document.getElementById('sheetBody');
  const backdrop = document.getElementById('backdrop');
  const toast = document.getElementById('toast');

  let DATA = null;
  let STATUS = {};
  let filter = 'all';
  let lastFocus = null;
  let svgSeq = 0;

  /* ── 색 도구 ─────────────────────────── */
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const shade = (hex, amt) => {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    else { r *= (1 + amt); g *= (1 + amt); b *= (1 + amt); }
    return '#' + [r, g, b].map(v => clamp(v).toString(16).padStart(2, '0')).join('');
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ── 피클 스타일 캐릭터 SVG ───────────── */
  function characterSVG(p) {
    const c = p.color || {};
    const body = c.body || '#8fd3c7';
    const ear = c.ear || shade(body, .5);
    const lip = c.lip || shade(body, -.5);
    const eye = c.eye || '#ffffff';
    const id = 'ch' + (++svgSeq);
    const light = shade(body, .28);
    const dark = shade(body, -.32);

    const nub = (cx) => `
      <circle cx="${cx}" cy="14.5" r="7.2" fill="${ear}"/>
      <circle cx="${cx}" cy="14.5" r="3.3" fill="${shade(ear, -.18)}" opacity=".55"/>`;

    const eyes = p.robot ? `
      <rect x="18.5" y="25" width="27" height="12.5" rx="6.2" fill="#1a2130" opacity=".96"/>
      <rect x="20.5" y="26.8" width="23" height="4" rx="2" fill="#ffffff" opacity=".10"/>
      <circle cx="26" cy="31.4" r="2.5" fill="#6ff2df"/>
      <circle cx="38" cy="31.4" r="2.5" fill="#6ff2df"/>
      <circle cx="26" cy="31.4" r="4.6" fill="#6ff2df" opacity=".18"/>
      <circle cx="38" cy="31.4" r="4.6" fill="#6ff2df" opacity=".18"/>` : `
      <ellipse cx="24.6" cy="31.6" rx="5.5" ry="6.1" fill="${eye}"/>
      <ellipse cx="39.4" cy="31.6" rx="5.5" ry="6.1" fill="${eye}"/>
      <circle cx="25.3" cy="32.3" r="2.55" fill="#2a2333"/>
      <circle cx="40.1" cy="32.3" r="2.55" fill="#2a2333"/>
      <circle cx="24.2" cy="30.6" r="1.05" fill="#ffffff"/>
      <circle cx="39" cy="30.6" r="1.05" fill="#ffffff"/>`;

    const mouth = p.robot ? `
      <rect x="28.6" y="41.4" width="6.8" height="2.4" rx="1.2" fill="${shade(lip, -.1)}" opacity=".9"/>` : `
      <ellipse cx="32" cy="39.6" rx="4.1" ry="2.35" fill="${lip}"/>
      <path d="M29.6 39.4q2.4 1.5 4.8 0" fill="none" stroke="${shade(lip, -.45)}" stroke-width=".9" stroke-linecap="round" opacity=".65"/>`;

    const blush = p.robot ? '' : `
      <ellipse cx="17.6" cy="38.6" rx="4.1" ry="2.5" fill="#ff7d9a" opacity=".30"/>
      <ellipse cx="46.4" cy="38.6" rx="4.1" ry="2.5" fill="#ff7d9a" opacity=".30"/>`;

    const antenna = p.robot ? `
      <line x1="32" y1="10" x2="32" y2="4" stroke="${ear}" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="32" cy="3.2" r="2.4" fill="#6ff2df"/>` : '';

    return `
<svg viewBox="0 0 64 76" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="${id}bg" x1="26%" y1="4%" x2="74%" y2="98%">
      <stop offset="0" stop-color="${light}"/>
      <stop offset="52%" stop-color="${body}"/>
      <stop offset="100%" stop-color="${dark}"/>
    </linearGradient>
    <linearGradient id="${id}ear" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0" stop-color="${shade(ear, .18)}"/>
      <stop offset="100%" stop-color="${shade(ear, -.18)}"/>
    </linearGradient>
  </defs>
  <ellipse cx="32" cy="70.5" rx="14.5" ry="3.4" fill="#000" opacity=".26"/>
  ${antenna}
  <g>${nub(15.4)}${nub(48.6)}</g>
  <path d="M32 8.6c12.6 0 20.4 8.9 20.4 23.3 0 16.2-8.1 28.6-20.4 28.6S11.6 48.1 11.6 31.9C11.6 17.5 19.4 8.6 32 8.6Z"
        fill="url(#${id}bg)" stroke="${shade(body, -.45)}" stroke-opacity=".35" stroke-width=".8"/>
  <ellipse cx="23.4" cy="17.6" rx="8.4" ry="4.4" fill="#ffffff" opacity=".22" transform="rotate(-24 23.4 17.6)"/>
  <path d="M32 60.2c-8.4 0-15-4.7-18-12.4 4.4 5.2 10.7 8.1 18 8.1s13.6-2.9 18-8.1c-3 7.7-9.6 12.4-18 12.4Z" fill="#000" opacity=".10"/>
  ${blush}
  ${eyes}
  ${mouth}
</svg>`;
  }

  /* ── 상태 ────────────────────────────── */
  const counts = (people) => people.reduce((acc, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1;
    return acc;
  }, {});

  /* ── 요약 바 ─────────────────────────── */
  function renderStats() {
    const c = counts(DATA.people);
    const present = DATA.people.filter(p => p.status !== 'vacant').length;
    const seats = DATA.meta.seats;
    const pills = [
      { c: STATUS.meeting.color, label: '회의 중', value: c.meeting || 0 },
      { c: STATUS.working.color, label: '업무 중', value: c.working || 0 },
      { c: STATUS.rest.color, label: '휴식', value: c.rest || 0 }
    ].map(s => `
      <span class="stat">
        <span class="dot" style="--c:${s.c}"></span>
        <span class="k">${s.label}</span><b>${s.value}</b>
      </span>`).join('');

    statsEl.innerHTML = `
      ${pills}
      <span class="stat"><span class="e">👥</span><span class="k">출근</span><b>${present}명</b></span>
      <span class="stat"><span class="e">🪑</span><span class="k">좌석</span><b>${seats.total}석</b><span class="k">· 인턴석 ${seats.intern}</span></span>`;
  }

  /* ── 필터 ────────────────────────────── */
  function renderFilters() {
    const c = counts(DATA.people);
    const items = [
      { key: 'all', label: '전체', n: DATA.people.length },
      { key: 'working', label: STATUS.working.label, n: c.working || 0, color: STATUS.working.color },
      { key: 'meeting', label: STATUS.meeting.label, n: c.meeting || 0, color: STATUS.meeting.color },
      { key: 'rest', label: STATUS.rest.label, n: c.rest || 0, color: STATUS.rest.color }
    ];
    filtersEl.innerHTML = items.map(it => `
      <button class="filter-btn" type="button" data-filter="${it.key}" aria-pressed="${it.key === filter}">
        ${it.color ? `<span class="dot" style="--c:${it.color};width:6px;height:6px"></span>` : ''}
        ${it.label}<span class="c">${it.n}</span>
      </button>`).join('');

    filtersEl.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => setFilter(btn.dataset.filter));
    });
  }

  function setFilter(key) {
    filter = key;
    stage.dataset.filter = key;
    filtersEl.querySelectorAll('.filter-btn').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.filter === key)));

    document.querySelectorAll('.person').forEach(el => {
      el.classList.toggle('match', key !== 'all' && el.dataset.status === key);
    });
    document.querySelectorAll('.roster-card').forEach(el => {
      el.classList.toggle('dim', key !== 'all' && el.dataset.status !== key);
    });
  }

  /* ── 오피스 맵 ───────────────────────── */
  function renderStage() {
    const frag = document.createDocumentFragment();

    DATA.rooms.forEach(r => {
      const el = document.createElement('div');
      el.className = 'room-label';
      el.style.setProperty('--x', r.x);
      el.style.setProperty('--y', r.y);
      el.innerHTML = `<span class="e" aria-hidden="true">${r.emoji}</span>${esc(r.name)}`;
      frag.appendChild(el);
    });

    DATA.people.forEach((p, i) => {
      const st = STATUS[p.status] || { label: p.status, color: '#999' };
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'person';
      btn.dataset.id = p.id;
      btn.dataset.status = p.status;
      btn.style.setProperty('--x', p.x);
      btn.style.setProperty('--y', p.y);
      btn.style.setProperty('--c', st.color);
      btn.style.setProperty('--sc', st.color);
      btn.style.setProperty('--d', (-(i * 0.37) % 4.8).toFixed(2) + 's');
      btn.setAttribute('aria-label', `${p.name} ${st.label} — 상세 보기`);
      btn.innerHTML = `
        <span class="person-float">
          <span class="tip">${esc(p.name)} · ${esc(st.label)}</span>
          ${p.crown ? '<span class="crown" aria-hidden="true">👑</span>' : ''}
          <span class="avatar">${characterSVG(p)}</span>
          <span class="badge">${esc(p.badge)}</span>
        </span>`;
      btn.addEventListener('click', () => openSheet(p.id));
      frag.appendChild(btn);
    });

    overlay.innerHTML = '';
    overlay.appendChild(frag);
  }

  /* ── 팀 명단 ─────────────────────────── */
  function renderRoster() {
    rosterCount.textContent = `${DATA.people.length}자리`;
    rosterEl.innerHTML = DATA.people.map(p => {
      const st = STATUS[p.status] || { label: p.status, color: '#999' };
      return `
      <button class="roster-card${p.status === 'vacant' ? ' is-vacant' : ''}" type="button"
              data-id="${p.id}" data-status="${p.status}" style="--c:${st.color}">
        <span class="mini">${characterSVG(p)}</span>
        <span class="roster-info">
          <span class="roster-name">${esc(p.name)}</span>
          <span class="roster-meta"><span class="dot"></span>${esc(st.label)} · ${esc(p.place)}</span>
        </span>
      </button>`;
    }).join('');

    rosterEl.querySelectorAll('.roster-card').forEach(card => {
      card.addEventListener('click', () => openSheet(card.dataset.id));
    });
  }

  /* ── 상세 카드 ───────────────────────── */
  function openSheet(id) {
    const p = DATA.people.find(x => x.id === id);
    if (!p) return;
    const st = STATUS[p.status] || { label: p.status, color: '#999' };
    lastFocus = document.activeElement;

    sheetBody.innerHTML = `
      <div class="sheet-head">
        <div class="sheet-avatar">${characterSVG(p)}</div>
        <div class="sheet-head-txt">
          <h2 class="sheet-name" id="sheetName">${p.crown ? '<span aria-hidden="true">👑</span>' : ''}${esc(p.name)}</h2>
          <p class="sheet-role">${esc(p.role)}</p>
          <span class="status-chip" style="--c:${st.color};background:${st.color}26;color:${st.color}">
            <span class="dot"></span>${esc(st.label)}
          </span>
        </div>
      </div>

      <div class="meta-row">
        <span class="metric place">📍 ${esc(p.place)}</span>
        ${(p.metrics || []).map(m => `<span class="metric">${esc(m)}</span>`).join('')}
      </div>

      <div class="block" style="--acc:${st.color}">
        <h3>지금 진행 중</h3>
        <ul class="now">${(p.now || []).map(t => `<li><span class="b"></span><span>${esc(t)}</span></li>`).join('')}</ul>
      </div>

      <div class="block next" style="--acc:${st.color}">
        <h3>다음 할 일</h3>
        <ul>${(p.next || []).map(t => `<li><span class="b"></span><span>${esc(t)}</span></li>`).join('')}</ul>
      </div>

      <div class="block">
        <h3>바로 지시하기</h3>
        <div class="cmd">
          <pre id="cmdText">${esc(p.command)}</pre>
          <button class="copy-btn" type="button" id="copyBtn">📋 명령어 복사</button>
        </div>
        <p class="cmd-note">피클 채팅에 붙여넣으면 그대로 지시돼요.</p>
      </div>`;

    sheetBody.querySelector('#copyBtn').addEventListener('click', (e) => copyCommand(p.command, e.currentTarget));

    backdrop.hidden = false;
    requestAnimationFrame(() => {
      backdrop.classList.add('show');
      sheet.classList.add('open');
      sheet.setAttribute('aria-hidden', 'false');
    });
    document.body.style.overflow = 'hidden';
    document.querySelectorAll('.person').forEach(el => el.classList.toggle('active', el.dataset.id === id));
    setTimeout(() => sheetBody.querySelector('#copyBtn')?.focus({ preventScroll: true }), 260);
  }

  function closeSheet() {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    backdrop.classList.remove('show');
    document.body.style.overflow = '';
    document.querySelectorAll('.person.active').forEach(el => el.classList.remove('active'));
    setTimeout(() => { if (!sheet.classList.contains('open')) backdrop.hidden = true; }, 300);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* ── 복사 ────────────────────────────── */
  async function copyCommand(text, btn) {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-1000px;left:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
    }
    if (ok) {
      if (btn) {
        const label = btn.textContent;
        btn.classList.add('copied');
        btn.textContent = '✓ 복사했어요';
        setTimeout(() => { btn.classList.remove('copied'); btn.textContent = label; }, 1800);
      }
      showToast('명령어를 복사했어요 · 피클 채팅에 붙여넣기');
    } else {
      showToast('복사가 막혔어요 · 명령어를 길게 눌러 선택해 주세요');
    }
  }

  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  /* ── 시간 ────────────────────────────── */
  function fmtTime(iso, tz, withDate) {
    const d = new Date(iso);
    if (withDate) {
      return new Intl.DateTimeFormat('ko-KR', {
        timeZone: tz, month: 'long', day: 'numeric', weekday: 'short',
        hour: 'numeric', minute: '2-digit', hour12: true
      }).format(d);
    }
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true
    }).format(d);
  }

  /* ── 시작 ────────────────────────────── */
  async function init() {
    try {
      const res = await fetch('data.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      DATA = await res.json();
    } catch (err) {
      document.getElementById('stageLoading').textContent = '데이터를 불러오지 못했어요 · 새로고침해 주세요';
      console.error(err);
      return;
    }

    STATUS = DATA.statuses;
    document.getElementById('brandTitle').textContent = DATA.meta.title;
    document.getElementById('brandSub').textContent =
      `${DATA.meta.subtitle} · ${fmtTime(DATA.meta.updatedAt, DATA.meta.timezone, true)}`;
    document.title = `${DATA.meta.title} · ${DATA.meta.subtitle}`;

    const t = fmtTime(DATA.meta.updatedAt, DATA.meta.timezone, false);
    updatedLabel.textContent = `마지막 업데이트 ${t}`;
    footUpdated.textContent = `기준 시각 ${t} (KST)`;

    renderStats();
    renderFilters();
    renderStage();
    renderRoster();

    document.getElementById('stageLoading').hidden = true;
    stage.dataset.filter = 'all';
  }

  document.getElementById('sheetClose').addEventListener('click', closeSheet);
  backdrop.addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheet.classList.contains('open')) closeSheet();
  });

  init();
})();
