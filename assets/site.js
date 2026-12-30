(function () {
  'use strict';
  var d = document;

  // Home ledger: choose a category on the side and its law shows beside it.
  // On a narrow screen the same list starts closed and opens one category at a time.
  d.querySelectorAll('[data-picker]').forEach(function (root) {
    var buttons = Array.prototype.slice.call(root.querySelectorAll('.pk'));
    function wide() { return getComputedStyle(root).gridTemplateColumns.split(' ').length > 1; }
    function panel(b) { return d.getElementById(b.getAttribute('aria-controls')); }
    function show(index, toggle) {
      buttons.forEach(function (b, i) {
        var open = i === index && !(toggle && b.getAttribute('aria-expanded') === 'true');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel(b).hidden = !open;
      });
    }
    buttons.forEach(function (b, i) {
      b.addEventListener('click', function () {
        if (wide()) { show(i); return; }
        show(i, true);
        // Closing the category above moves this one up; keep it on screen.
        if (b.getAttribute('aria-expanded') === 'true') b.scrollIntoView({ block: 'nearest' });
      });
      b.addEventListener('keydown', function (e) {
        var to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        var next = buttons[(to + buttons.length) % buttons.length];
        next.focus();
        if (wide()) show(buttons.indexOf(next));
      });
    });
    show(wide() ? 0 : -1);
    root.setAttribute('data-ready', '');
    window.addEventListener('resize', function () {
      if (wide() && !buttons.some(function (b) { return b.getAttribute('aria-expanded') === 'true'; })) show(0);
    });
  });

  // Law X-ray: where Egypt's text has a counterpart in two laws, one comparison is shown at a time.
  d.querySelectorAll('[data-xr]').forEach(function (body) {
    var bar = body.querySelector('.xr-pick');
    if (!bar) return;
    var picks = Array.prototype.slice.call(bar.querySelectorAll('button'));
    var blocks = Array.prototype.slice.call(body.querySelectorAll('.xr-cmp'));
    function choose(k) {
      picks.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
      blocks.forEach(function (x) { x.hidden = x.getAttribute('data-k') !== k; });
    }
    picks.forEach(function (b) { b.addEventListener('click', function () { choose(b.getAttribute('data-k')); }); });
    bar.hidden = false;
    choose(picks[0].getAttribute('data-k'));
  });
  // A link to one definition or provision of Law X-ray opens it.
  function openTarget() {
    var target = location.hash.length > 1 && d.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
  window.addEventListener('hashchange', openTarget);
  openTarget();

  // Copy a citation, share a page.
  d.querySelectorAll('[data-copy]').forEach(function (b) {
    var source = d.getElementById(b.getAttribute('data-copy'));
    if (!source || !navigator.clipboard) return;
    var label = b.querySelector('span');
    var idle = label.textContent;
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(source.textContent.replace(/\s+/g, ' ').trim()).then(function () {
        label.textContent = b.getAttribute('data-done');
        b.classList.add('done');
        setTimeout(function () { label.textContent = idle; b.classList.remove('done'); }, 1800);
      });
    });
  });
  var canonical = d.querySelector('link[rel="canonical"]');
  d.querySelectorAll('[data-share]').forEach(function (b) {
    if (!navigator.share) return;
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.share({ title: d.title, url: canonical ? canonical.href : location.href }).catch(function () {});
    });
  });

  // A photographed document: a tap opens the whole sheet over the page, a second brings it up to be read.
  // Without this script the same link opens the photograph itself.
  var text = d.querySelector('.paper-text');
  if (text && window.HTMLDialogElement) {
    var sheet, close, photo;
    text.addEventListener('click', function (e) {
      var link = e.target.closest('[data-sheet]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (!sheet) {
        sheet = d.createElement('dialog');
        sheet.className = 'sheet';
        close = d.createElement('button');
        close.type = 'button';
        close.textContent = text.getAttribute('data-close');
        close.addEventListener('click', function () { sheet.close(); });
        // The Back button of the phone closes the sheet and stays on the page.
        sheet.addEventListener('close', function () { if (history.state && history.state.sheet) history.back(); });
        window.addEventListener('popstate', function () { if (sheet.open) sheet.close(); });
        photo = d.createElement('img');
        photo.addEventListener('click', function (ev) {
          var box = photo.getBoundingClientRect();
          var x = (ev.clientX - box.left) / box.width;
          var y = (ev.clientY - box.top) / box.height;
          if (sheet.classList.toggle('near')) {
            // Keep the place that was tapped in the middle of the screen.
            box = photo.getBoundingClientRect();
            sheet.scrollBy({ left: box.left + x * box.width - sheet.clientWidth / 2, top: box.top + y * box.height - sheet.clientHeight / 2, behavior: 'instant' });
          }
        });
        var frame = d.createElement('div');
        frame.appendChild(photo);
        sheet.appendChild(close);
        sheet.appendChild(frame);
        d.body.appendChild(sheet);
      }
      var small = link.querySelector('img') || link.closest('figure').querySelector('.shot img');
      sheet.classList.remove('near');
      photo.src = small.currentSrc || small.src;
      photo.alt = small.alt;
      sheet.setAttribute('aria-label', small.alt);
      sheet.showModal();
      sheet.scrollTo(0, 0);
      try { history.pushState({ sheet: true }, ''); } catch (err) { /* a saved copy of the page has no history of its own */ }
    });
  }

  // Old links to a record on the register page open the record's own page.
  if (d.querySelector('main.register') && /^#ACB-\d{4}-\d{3}$/.test(location.hash)) {
    location.replace(location.pathname + location.hash.slice(1) + '/');
  }

  // Pages are saved for reading offline. The browser offers to install the site in its own way.
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
  }
})();
