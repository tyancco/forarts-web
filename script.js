/* =========================================================
   FORARTS 포아츠 · 공통 스크립트 (v2)
   - 모바일 메뉴
   - 아카이브 클라이언트 필터 (유형 × 지역)
   - 기사 도판 뷰어 (비율 전환 + 라이트박스)
   - 안내 폼 토스트(뉴스레터 등 data-demo-form 전용)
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

  /* ---------- 2. 토스트 ---------- */
  var toastTimer = null;
  function showToast(message) {
    var el = document.getElementById('app-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.remove('is-visible');
    void el.offsetWidth;
    el.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove('is-visible');
    }, 5200);
  }

  /* ---------- 3. 아카이브 필터 ---------- */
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

  /* ---------- 4. 기사 도판 뷰어 ---------- */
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

  /* ---------- 5. 데모 폼 (뉴스레터 등 [data-demo-form] 전용) ----------
     submit.html의 접수 양식에는 data-demo-form을 붙이지 않으므로
     실제 FormSubmit POST로 전송된다. ---------- */
  function initDemoForms() {
    $$('[data-demo-form]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var msg = form.getAttribute('data-demo-message') || '시연용 폼입니다. 지금은 press@forarts.kr 메일로 접수해 주세요.';
        showToast(msg);
        if (form.hasAttribute('data-reset')) form.reset();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initMobileMenu();
    initArchiveFilter();
    initViewer();
    initDemoForms();
    initSubmitNotice();
  });

  /* ---------- 6. 접수 완료 안내 배너 (?submitted=1) ---------- */
  function initSubmitNotice() {
    var notice = document.getElementById('submit-success');
    if (!notice) return;
    var params = new URLSearchParams(window.location.search);
    if (params.get('submitted') !== '1') return;
    notice.hidden = false;
    var formSection = document.getElementById('form');
    if (formSection) {
      var align = function () { formSection.scrollIntoView({ block: 'start' }); };
      if (document.readyState === 'complete') align();
      else window.addEventListener('load', align);
    }
  }
})();
