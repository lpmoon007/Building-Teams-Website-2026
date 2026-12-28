/* Scroll-triggered lead-magnet slide-in.
   Shows a topic-matched kit offer once a visitor scrolls ~35% down a page
   (set to match observed median scroll depth, so most engaged visitors see it).
   Self-suppresses on pages that already have an inline #get-the-kit form,
   on Contact and the State of Team Building report, and for 30 days after
   a visitor dismisses or clicks it. */
(function () {
  var KEY = 'bt_lm_dismissed';
  try {
    var d = localStorage.getItem(KEY);
    if (d && (Date.now() - parseInt(d, 10) < 30 * 864e5)) return; // dismissed < 30 days ago
  } catch (e) {}

  if (document.getElementById('get-the-kit') || document.getElementById('kit')) return; // inline form already on page
  var path = location.pathname;
  if (/\/(contact|thank-you|privacy|terms|state-of-team-building)\/?$/.test(path)) return;

  var KITS = {
    exec:    { k: 'Free self-assessment', t: 'Leadership Team Health Check', p: 'Where does your leadership team really stand? A 5-minute read.', href: '/executive-team-building/#get-the-kit' },
    prog:    { k: 'Free download', t: 'The 30-Day Make-It-Stick Plan', p: 'Turn one team event into lasting change.', href: '/programs/#get-the-kit' },
    retreat: { k: 'Free download', t: 'The Complete Corporate Retreat Kit', p: 'Everything you need to run a leadership offsite.', href: '/corporate-retreat-planning/#kit' },
    event:   { k: 'Free download', t: 'The Event Planning Kit', p: 'Get your team event approved and off the ground.', href: '/corporate-team-building-events/#get-the-kit' },
    fac:     { k: 'Free download', t: "The Facilitator's Kit", p: 'Our 77-page facilitator manual plus 3 quick guides, free.', href: '/resources/facilitator-kit/#get-the-kit' }
  };
  // KITS.exec is parked: /executive-team-building/ 301s to belegendary.org and the
  // Health Check page does not exist on this site. Leadership pages get the event kit.
  var kit = /execut|team-lfs|leadership|coaching/.test(path) ? KITS.event
          : /program|measur|make-it-stick|tuckman/.test(path) ? KITS.prog
          : /retreat|offsite/.test(path) ? KITS.retreat
          : /facilitat|icebreak|activit|game|quote|question|marshmallow|egg-drop|two-truths|problem-solving|morale|team-building-ideas/.test(path) ? KITS.fac
          : KITS.event;

  var shown = false;
  function persist() { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} }

  function build() {
    if (shown) return; shown = true;
    var el = document.createElement('div');
    el.className = 'lm-slide';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Free resource');
    el.innerHTML =
      '<button class="lm-slide-x" aria-label="Dismiss">\u00d7</button>' +
      '<div class="k"></div><div class="t"></div><p></p>' +
      '<a class="btn" href="' + kit.href + '">Get it free \u2192</a>';
    el.querySelector('.k').textContent = kit.k;
    el.querySelector('.t').textContent = kit.t;
    el.querySelector('p').textContent = kit.p;
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('in'); }); });
    if (typeof gtag === 'function') gtag('event', 'lead_magnet_promo_view', { promo: kit.t, page_path: path });

    function close(p) {
      el.classList.remove('in');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
      if (p) persist();
      document.removeEventListener('keydown', onKey);
    }
    function onKey(ev) { if (ev.key === 'Escape') close(true); }
    el.querySelector('.lm-slide-x').addEventListener('click', function () { close(true); });
    el.querySelector('.btn').addEventListener('click', function () {
      if (typeof gtag === 'function') gtag('event', 'select_promotion', { promo: kit.t, page_path: path });
      persist();
    });
    document.addEventListener('keydown', onKey);
  }

  function onScroll() {
    var st = window.pageYOffset || document.documentElement.scrollTop;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0 && (st / h) > 0.35) { build(); window.removeEventListener('scroll', onScroll); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  // Short pages that never reach 35% scroll: show after a delay.
  setTimeout(function () {
    if (!shown && document.documentElement.scrollHeight <= window.innerHeight * 1.3) build();
  }, 30000);
})();

/* Inline booking modal.
   Any link whose href ends in "#book" opens the HubSpot scheduler in an
   overlay on the current page instead of navigating away, so the
   meetings-na2.hubspot.com subdomain never appears in the address bar.
   The /contact/ page has the scheduler embedded inline (id="book"), so
   there we let the native anchor scroll to it and skip the modal.
   With JS off, the links still resolve to /contact/#book as a fallback. */
(function () {
  if (document.getElementById('book')) return;   // inline embed present (Contact) — scroll natively
  var SRC = 'https://meetings-na2.hubspot.com/jcarter28?embed=true';
  var built = false, modal;

  function loadEmbed() {
    var s = document.createElement('script');
    s.src = 'https://static.hsappstatic.net/MeetingsEmbed/ex/MeetingsEmbedCode.js';
    s.type = 'text/javascript';
    document.body.appendChild(s);
  }

  function open() {
    if (!built) {
      built = true;
      modal = document.createElement('div');
      modal.className = 'book-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Book a call');
      modal.innerHTML =
        '<div class="book-modal-box">' +
          '<button class="book-modal-x" aria-label="Close">×</button>' +
          '<div class="meetings-iframe-container" data-src="' + SRC + '"></div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (ev) {
        if (ev.target === modal) close();
      });
      modal.querySelector('.book-modal-x').addEventListener('click', close);
      loadEmbed();
    }
    modal.classList.add('in');
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
  }

  function close() {
    if (modal) modal.classList.remove('in');
    document.documentElement.style.overflow = '';
    document.removeEventListener('keydown', onKey);
  }
  function onKey(ev) { if (ev.key === 'Escape') close(); }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    if (/#book$/.test(a.getAttribute('href') || '')) {
      ev.preventDefault();
      open();
    }
  });
})();

/* Mobile nav accordion: tap a top-level category to expand/collapse its items.
   Only active in the mobile drawer (<=1150px); desktop keeps hover dropdowns. */
;(function(){
  var mq = window.matchMedia('(max-width:1150px)');
  document.addEventListener('click', function(e){
    var trig = e.target.closest && e.target.closest('.nav-dd-trigger');
    if(!trig || !mq.matches) return;
    e.preventDefault();
    var dd = trig.parentNode;
    var open = dd.classList.toggle('open');
    trig.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
})();
