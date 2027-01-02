/* =========================================================
   FORARTS 포아츠 · 공통 스크립트 (v2)
   - 모바일 메뉴
   - 아카이브 클라이언트 필터 (유형 × 지역)
   - 기사 이미지 뷰어 (비율 전환 + 라이트박스)
   - 뉴스레터 구독 폼 (Apps Script 웹앱 제출 + 완료 안내)
   - 접수 완료 안내 배너 (?submitted=1)
   - 상세 페이지 링크 복사 + 토스트
   ========================================================= */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- 1. 모바일 메뉴 ---------- */
  function initMobileMenu() {
    var toggle = $('.nav-toggle');
    var menu = $('#mobile-menu');
    if (!toggle || !menu) return;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.hidden = !open;
    }

    toggle.addEventListener('click', function () {
      setOpen(menu.hidden);
    });
    $$('a', menu).forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 960 && !menu.hidden) setOpen(false);
    });
    setOpen(false);
  }

  /* ---------- 2. 아카이브 필터 (유형 × 권역 × 시·군 × 상태) ---------- */
  function initArchiveFilter() {
    var wrap = $('[data-archive]');
    if (!wrap) return;

    var items = $$('.acard', wrap);
    var typeBtns = $$('[data-filter-type]', wrap);
    var regionBtns = $$('[data-filter-region]', wrap);
    var stateBtns = $$('[data-filter-state]', wrap);
    var cityRow = $('[data-filter-city-row]', wrap);
    var cityChips = cityRow ? $('.filter-chips', cityRow) : null;
    var cityBtns = cityRow ? $$('[data-filter-city]', cityRow) : [];
    var statusEl = $('[data-filter-status]', wrap);
    var emptyEl = $('[data-filter-empty]', wrap);
    var emptyText = $('[data-empty-text]', wrap);
    var state = { type: 'all', region: 'all', city: 'all', status: 'all' };

    var CITY_LABELS = {
      changwon: ['창원', 'Changwon'], jinju: ['진주', 'Jinju'], tongyeong: ['통영', 'Tongyeong'], geoje: ['거제', 'Geoje'],
      gimhae: ['김해', 'Gimhae'], yangsan: ['양산', 'Yangsan'], sancheong: ['산청', 'Sancheong'], miryang: ['밀양', 'Miryang'],
      sacheon: ['사천', 'Sacheon'], namhae: ['남해', 'Namhae'], hadong: ['하동', 'Hadong'], hamyang: ['함양', 'Hamyang'],
      geochang: ['거창', 'Geochang'], hapcheon: ['합천', 'Hapcheon'], uiryeong: ['의령', 'Uiryeong'], haman: ['함안', 'Haman'],
      changnyeong: ['창녕', 'Changnyeong'], goseong: ['고성', 'Goseong']
    };

    function labelOf(btn) {
      if (!btn) return '';
      var node = btn.firstChild;
      while (node && node.nodeType !== 3) node = node.nextSibling;
      var text = node ? node.textContent : btn.textContent;
      return text.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    }

    function findBtn(btns, attr, val) {
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].getAttribute(attr) === val) return btns[i];
      }
      return null;
    }

    var defaultStatus = 'all';
    var activeIncludes = ['current', 'upcoming'];
    if (stateBtns.length) {
      var pressedBtn = null;
      stateBtns.forEach(function (b) {
        if (b.getAttribute('aria-pressed') === 'true') pressedBtn = b;
      });
      defaultStatus = (pressedBtn || stateBtns[0]).getAttribute('data-filter-state');
      var activeBtn = findBtn(stateBtns, 'data-filter-state', 'active');
      if (activeBtn && activeBtn.getAttribute('data-state-includes')) {
        activeIncludes = activeBtn.getAttribute('data-state-includes').split(',').map(function (s) {
          return s.replace(/^\s+|\s+$/g, '');
        });
      }
    }
    state.status = defaultStatus;

    function itemStatus(item) {
      var s = item.getAttribute('data-status');
      if (s) return s;
      return item.classList && item.classList.contains('is-ended') ? 'ended' : 'current';
    }

    function matchesStatus(item, key) {
      if (key === 'all') return true;
      var s = itemStatus(item);
      if (key === 'active') return activeIncludes.indexOf(s) !== -1;
      return s === key;
    }

    function matchesType(item) {
      return state.type === 'all' || item.getAttribute('data-type') === state.type;
    }

    function matchesRegion(item) {
      return state.region === 'all' || item.getAttribute('data-region') === state.region;
    }

    function isGyeongnamCity(code) {
      return !!(code && code !== 'gyeongnam' && CITY_LABELS[code]);
    }

    function matchesCity(item) {
      if (!cityBtns.length || state.city === 'all') return true;
      var c = item.getAttribute('data-city');
      if (state.city === 'gyeongnam') return isGyeongnamCity(c);
      return c === state.city;
    }

    // data-city에 새 시·군 값이 들어오면 칩을 자동으로 만들어 준다.
    if (cityChips) {
      var knownCities = {};
      cityBtns.forEach(function (b) { knownCities[b.getAttribute('data-filter-city')] = true; });
      var extraCities = [];
      items.forEach(function (item) {
        var c = item.getAttribute('data-city');
        if (c && c !== 'gyeongnam' && !knownCities[c]) {
          knownCities[c] = true;
          extraCities.push(c);
        }
      });
      extraCities.forEach(function (code) {
        var labels = CITY_LABELS[code] || [code, ''];
        var btn = document.createElement('button');
        btn.className = 'chip is-zero';
        btn.type = 'button';
        btn.setAttribute('data-filter-city', code);
        btn.setAttribute('aria-pressed', 'false');
        btn.appendChild(document.createTextNode(labels[0] + ' '));
        if (labels[1]) {
          var en = document.createElement('span');
          en.textContent = labels[1];
          btn.appendChild(en);
          btn.appendChild(document.createTextNode(' '));
        }
        var n = document.createElement('b');
        n.className = 'chip-n';
        n.textContent = '0';
        btn.appendChild(n);
        cityChips.appendChild(btn);
        cityBtns.push(btn);
      });
    }

    function setCount(btn, n) {
      var c = $('.chip-n', btn);
      if (c) c.textContent = String(n);
      if (btn.classList) btn.classList.toggle('is-zero', n === 0);
    }

    function syncUrl() {
      if (!stateBtns.length && !cityBtns.length) return;
      if (!window.history || !window.history.replaceState || typeof URLSearchParams === 'undefined') return;
      try {
        var params = new URLSearchParams(window.location.search);
        params['delete']('region');
        params['delete']('city');
        params['delete']('status');
        if (state.region !== 'all') params.set('region', state.region);
        if (state.city !== 'all') params.set('city', state.city);
        if (stateBtns.length && state.status !== 'all' && state.status !== defaultStatus) params.set('status', state.status);
        var qs = params.toString();
        window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash);
      } catch (err) { /* URL 갱신 실패는 무시 */ }
    }

    function readUrl() {
      if (!stateBtns.length && !cityBtns.length) return;
      if (typeof URLSearchParams === 'undefined') return;
      var params;
      try { params = new URLSearchParams(window.location.search); } catch (err) { return; }
      var r = params.get('region');
      state.region = r && findBtn(regionBtns, 'data-filter-region', r) ? r : 'all';
      var c = params.get('city');
      if (c && cityBtns.length && findBtn(cityBtns, 'data-filter-city', c)) {
        if (state.region === 'all' || state.region === 'gyeongsang') {
          state.city = c;
          if (c !== 'all' && state.region === 'all') state.region = 'gyeongsang';
        }
      }
      var st = params.get('status');
      if (st && stateBtns.length && findBtn(stateBtns, 'data-filter-state', st)) state.status = st;
    }

    function apply() {
      var showCities = cityBtns.length > 0 && (state.region === 'all' || state.region === 'gyeongsang');
      if (!showCities) state.city = 'all';
      if (cityRow) cityRow.hidden = !showCities;

      var shown = 0;
      items.forEach(function (item) {
        var match = matchesType(item) && matchesRegion(item) && matchesCity(item) && matchesStatus(item, state.status);
        item.hidden = !match;
        if (match) shown += 1;
      });

      typeBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter-type') === state.type ? 'true' : 'false');
      });
      regionBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter-region') === state.region ? 'true' : 'false');
      });
      cityBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter-city') === state.city ? 'true' : 'false');
      });
      stateBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter-state') === state.status ? 'true' : 'false');
      });

      // 상태 칩 건수: 현재 지역·시·군까지 반영해 그 상태로 바꾸면 보일 건수
      stateBtns.forEach(function (b) {
        var key = b.getAttribute('data-filter-state');
        var n = 0;
        items.forEach(function (item) {
          if (matchesType(item) && matchesRegion(item) && matchesCity(item) && matchesStatus(item, key)) n += 1;
        });
        setCount(b, n);
      });

      // 시·군 칩 건수: 경남 18개 시·군 카드만 대상으로 현재 상태 탭 기준(지역·시·군 선택은 제외)
      cityBtns.forEach(function (b) {
        var key = b.getAttribute('data-filter-city');
        var n = 0;
        items.forEach(function (item) {
          if (!matchesType(item)) return;
          if (item.getAttribute('data-region') !== 'gyeongsang') return;
          if (!isGyeongnamCity(item.getAttribute('data-city'))) return;
          if (state.status !== 'all' && !matchesStatus(item, state.status)) return;
          if (key === 'all' || key === 'gyeongnam' || item.getAttribute('data-city') === key) n += 1;
        });
        setCount(b, n);
      });

      if (statusEl) {
        var advanced = stateBtns.length > 0 || cityBtns.length > 0;
        if (!advanced) {
          var isAll = state.type === 'all' && state.region === 'all';
          statusEl.innerHTML = isAll
            ? '<strong>전체 ' + items.length + '건</strong>'
            : '<strong>조건에 맞는 기록 ' + shown + '건</strong> · 전체 ' + items.length + '건';
        } else {
          var scope = '';
          if (cityBtns.length && state.city !== 'all') {
            scope = labelOf(findBtn(cityBtns, 'data-filter-city', state.city));
          } else if (state.region !== 'all') {
            scope = labelOf(findBtn(regionBtns, 'data-filter-region', state.region));
          }
          var stBtn = stateBtns.length ? findBtn(stateBtns, 'data-filter-state', state.status) : null;
          var stLabel = stBtn ? labelOf(stBtn) : '';
          var head = (scope ? scope + ' · ' : '') + (stLabel ? stLabel + ' ' : '') + shown + '건';
          statusEl.innerHTML = '<strong>' + head + '</strong>' + (shown !== items.length ? ' · 전체 ' + items.length + '건' : '');
        }
      }

      if (emptyEl) {
        var isEmpty = shown === 0;
        emptyEl.hidden = !isEmpty;
        if (isEmpty && emptyText) {
          var label = '';
          if (cityBtns.length && state.city !== 'all') {
            label = labelOf(findBtn(cityBtns, 'data-filter-city', state.city));
          } else if (state.region !== 'all') {
            label = labelOf(findBtn(regionBtns, 'data-filter-region', state.region));
          }
          var anyInScope = false;
          items.forEach(function (item) {
            if (!matchesType(item) || !matchesRegion(item) || !matchesCity(item)) return;
            anyInScope = true;
          });
          var noun = emptyEl.getAttribute('data-empty-noun') || '전시가';
          var stateBtn = stateBtns.length && state.status !== 'all' ? findBtn(stateBtns, 'data-filter-state', state.status) : null;
          var stateWord = stateBtn ? (stateBtn.getAttribute('data-empty-label') || labelOf(stateBtn)) : '';
          if (!label) {
            emptyText.textContent = stateWord ? stateWord + ' ' + noun + ' 아직 없습니다.' : '아직 등록된 ' + noun + ' 없습니다.';
          } else if (anyInScope && stateWord) {
            emptyText.textContent = label + '에는 아직 ' + stateWord + ' ' + noun + ' 없습니다.';
          } else {
            emptyText.textContent = '아직 등록된 ' + label + ' ' + noun + ' 없습니다.';
          }
        }
      }

      syncUrl();
    }

    function setupScroller(el) {
      var chips = $('.filter-chips', el);
      if (!chips) return;
      function update() {
        var overflow = chips.scrollWidth - chips.clientWidth > 2;
        el.classList.toggle('is-overflow', overflow);
        el.classList.toggle('is-end', overflow && chips.scrollLeft + chips.clientWidth >= chips.scrollWidth - 2);
      }
      chips.addEventListener('scroll', update);
      window.addEventListener('resize', update);
      update();
    }

    readUrl();

    typeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.type = b.getAttribute('data-filter-type');
        apply();
      });
    });
    regionBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.region = b.getAttribute('data-filter-region');
        state.city = 'all';
        apply();
      });
    });
    cityBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-filter-city');
        state.city = c;
        if (state.region === 'all') state.region = 'gyeongsang';
        apply();
      });
    });
    stateBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.status = b.getAttribute('data-filter-state');
        apply();
      });
    });

    apply();
    $$('.filter-scroll', wrap).forEach(setupScroller);
  }

  /* ---------- 3. 기사 이미지 뷰어 ---------- */
  function initViewer() {
    var viewer = $('[data-viewer]');
    if (!viewer) return;

    var stage = $('[data-viewer-stage]', viewer);
    var thumbs = $$('[data-viewer-thumb]', viewer);
    var zoomBtn = $('[data-viewer-zoom]', viewer);
    var lightbox = $('#plate-lightbox');
    var lightboxStage = $('[data-lightbox-stage]', lightbox || document);
    var lightboxCaption = $('[data-lightbox-caption]', lightbox || document);

    function setActive(thumb) {
      if (!stage || !thumb) return;
      var ratio = thumb.getAttribute('data-ratio');
      var no = thumb.getAttribute('data-no');
      var title = thumb.getAttribute('data-title');
      var sub = thumb.getAttribute('data-sub');
      var cap = thumb.getAttribute('data-caption');

      stage.className = 'plate plate--' + ratio;
      var noEl = $('.plate__no', stage);
      var ratioEl = $('.plate__ratio', stage);
      var titleEl = $('.plate__title', stage);
      var subEl = $('.plate__sub', stage);
      var capEl = $('[data-viewer-caption]', viewer);
      if (noEl) noEl.textContent = no;
      if (ratioEl) ratioEl.textContent = ratio.replace('x', ':');
      if (titleEl) titleEl.textContent = title;
      if (subEl) subEl.textContent = sub;
      if (capEl) capEl.innerHTML = cap;

      thumbs.forEach(function (t) {
        t.setAttribute('aria-pressed', t === thumb ? 'true' : 'false');
      });
    }

    thumbs.forEach(function (t) {
      t.addEventListener('click', function () { setActive(t); });
    });

    function openLightbox() {
      if (!lightbox || !lightboxStage || !stage) return;
      lightboxStage.className = stage.className;
      lightboxStage.innerHTML = stage.innerHTML;
      var active = $('[data-viewer-thumb][aria-pressed="true"]', viewer);
      if (lightboxCaption && active) {
        lightboxCaption.innerHTML = active.getAttribute('data-caption') || '';
      }
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      var closeBtn = $('.lightbox-close', lightbox);
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.hidden = true;
      document.body.style.overflow = '';
      if (zoomBtn) zoomBtn.focus();
    }

    if (zoomBtn) zoomBtn.addEventListener('click', openLightbox);
    if (lightbox) {
      lightbox.addEventListener('click', function (e) {
        if (e.target === lightbox) closeLightbox();
      });
      var closeBtn = $('.lightbox-close', lightbox);
      if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
      });
    }

    var initial = $('[data-viewer-thumb][aria-pressed="true"]', viewer) || thumbs[0];
    if (initial) setActive(initial);
  }

  /* ---------- 4. 뉴스레터 구독 폼 (Google Apps Script 웹앱 → Google 시트 누적) ----------
     form을 fetch(mode:'no-cors')로 웹앱에 보내고, 결과에 따라 완료/실패 문구를 보여준다.
     자바스크립트가 동작하지 않으면 form의 action으로 곧바로 POST되어 웹앱의 안내 페이지가 뜬다. ---------- */
  function initNewsletterForm() {
    var forms = $$('form[data-nl-form]');
    if (!forms.length) return;

    var SUCCESS_TEXT = '구독 신청이 완료됐습니다. 주 2회 뉴스레터로 찾아뵙겠습니다.';
    var ERROR_TEXT = '구독 신청을 보내지 못했습니다. 잠시 후 다시 시도하시거나 press@forarts.kr로 구독을 요청해 주세요.';

    forms.forEach(function (form) {
      var button = form.querySelector('button[type="submit"]');
      var status = document.getElementById('newsletter-status') || (form.parentNode && form.parentNode.querySelector('[data-nl-status]'));
      var label = button ? button.textContent : '';

      function setStatus(message, isError) {
        if (!status) return;
        status.textContent = message;
        status.classList.toggle('nl-success--error', !!isError);
        status.hidden = false;
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (form.getAttribute('data-sending') === '1') return;

        var emailInput = form.querySelector('input[name="email"]');
        if (emailInput && !emailInput.checkValidity()) {
          emailInput.reportValidity();
          return;
        }

        var viaInput = form.querySelector('input[name="via"]');
        var sourceInput = form.querySelector('input[name="source"]');
        if (viaInput) viaInput.value = 'js';
        if (sourceInput) sourceInput.value = window.location.host + window.location.pathname;

        form.setAttribute('data-sending', '1');
        if (button) { button.disabled = true; button.textContent = '신청 중...'; }
        if (status) status.hidden = true;

        fetch(form.action, { method: 'POST', body: new FormData(form), mode: 'no-cors', keepalive: true })
          .then(function () {
            setStatus(SUCCESS_TEXT, false);
            form.reset();
          })
          .catch(function () {
            setStatus(ERROR_TEXT, true);
          })
          .then(function () {
            form.removeAttribute('data-sending');
            if (button) { button.disabled = false; button.textContent = label; }
          });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initSiteDate();
    initMobileMenu();
    initArchiveFilter();
    initViewer();
    initNewsletterForm();
    initSubmitNotice();
    initCopyLink();
  });

  /* ---------- 7. 헤더 날짜·계절 자동 표시 (한국 시간 Asia/Seoul 기준) ---------- */
  function initSiteDate() {
    var seasonEls = $$('[data-site-season]');
    var dateEls = $$('[data-site-date]');
    if (!seasonEls.length && !dateEls.length) return;
    if (typeof Intl === 'undefined' || !Intl.DateTimeFormat) return;

    var parts;
    try {
      var formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'short'
      });
      parts = formatter.formatToParts(new Date());
    } catch (err) {
      return;
    }

    var map = {};
    parts.forEach(function (part) { map[part.type] = part.value; });
    var year = map.year;
    var month = parseInt(map.month, 10);
    var weekdayKo = {
      Sun: '일요일', Mon: '월요일', Tue: '화요일', Wed: '수요일',
      Thu: '목요일', Fri: '금요일', Sat: '토요일'
    }[map.weekday] || '';
    if (!year || !month || !map.day) return;

    var season;
    if (month >= 3 && month <= 5) season = 'Spring';
    else if (month >= 6 && month <= 8) season = 'Summer';
    else if (month >= 9 && month <= 11) season = 'Autumn';
    else season = 'Winter';

    var seasonText = season + ' ' + year;
    var dateText = year + '. ' + map.month + '. ' + map.day + '. ' + weekdayKo;

    seasonEls.forEach(function (el) { el.textContent = seasonText; });
    dateEls.forEach(function (el) { el.textContent = dateText; });
  }

  /* ---------- 5. 접수 완료 안내 배너 (?submitted=1) ---------- */
  function initSubmitNotice() {
    var notice = document.getElementById('submit-success');
    if (!notice) return;
    var params = new URLSearchParams(window.location.search);
    if (params.get('submitted') !== '1') return;
    notice.hidden = false;
    // [로컬 시안 2027-01-01] 접수 완료 뒤 유료 전환 박스도 함께 표시
    var upsell = document.getElementById('paid-upsell');
    if (upsell) upsell.hidden = false;
    var formSection = document.getElementById('form');
    if (formSection) {
      var align = function () { formSection.scrollIntoView({ block: 'start' }); };
      if (document.readyState === 'complete') align();
      else window.addEventListener('load', align);
    }
  }

  /* ---------- 6. 상세 페이지 링크 복사 (data-copy-link + #toast) ---------- */
  function initCopyLink() {
    var buttons = $$('[data-copy-link]');
    if (!buttons.length) return;

    var toast = document.getElementById('toast');
    var toastTimer = null;

    function showToast(message) {
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add('is-visible');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () {
        toast.classList.remove('is-visible');
      }, 2200);
    }

    function fallbackCopy(text) {
      return new Promise(function (resolve, reject) {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.top = '-1000px';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        document.body.removeChild(area);
        if (ok) resolve(); else reject(new Error('copy failed'));
      });
    }

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
      }
      return fallbackCopy(text);
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var url = btn.getAttribute('data-copy-link') || window.location.href;
        copyText(url).then(function () {
          showToast('링크가 복사됐어요!');
          btn.classList.add('is-copied');
          window.setTimeout(function () { btn.classList.remove('is-copied'); }, 1600);
        }).catch(function () {
          showToast('링크를 복사하지 못했어요. 주소창의 주소를 복사해 주세요.');
        });
      });
    });
  }
})();
