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

  /* ---------- 2. 아카이브 필터 ---------- */
  function initArchiveFilter() {
    var wrap = $('[data-archive]');
    if (!wrap) return;

    var items = $$('.acard', wrap);
    var typeBtns = $$('[data-filter-type]', wrap);
    var regionBtns = $$('[data-filter-region]', wrap);
    var statusEl = $('[data-filter-status]', wrap);
    var emptyEl = $('[data-filter-empty]', wrap);
    var state = { type: 'all', region: 'all' };

    function apply() {
      var shown = 0;
      items.forEach(function (item) {
        var okType = state.type === 'all' || item.getAttribute('data-type') === state.type;
        var okRegion = state.region === 'all' || item.getAttribute('data-region') === state.region;
        var match = okType && okRegion;
        item.hidden = !match;
        if (match) shown += 1;
      });
      typeBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter-type') === state.type ? 'true' : 'false');
      });
      regionBtns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-filter-region') === state.region ? 'true' : 'false');
      });
      if (statusEl) {
        var isAll = state.type === 'all' && state.region === 'all';
        statusEl.innerHTML = isAll
          ? '<strong>전체 ' + items.length + '건</strong>'
          : '<strong>조건에 맞는 기록 ' + shown + '건</strong> · 전체 ' + items.length + '건';
      }
      if (emptyEl) emptyEl.hidden = shown !== 0;
    }

    typeBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.type = b.getAttribute('data-filter-type');
        apply();
      });
    });
    regionBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.region = b.getAttribute('data-filter-region');
        apply();
      });
    });

    apply();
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
