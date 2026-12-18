/* ============================================================
   礼物定制层：开场页 + 文案替换 + 照片自动载入（兼容手机 / 微信浏览器）
   要改内容，只改下面 GIFT 里的文字和照片列表即可
   ============================================================ */
(function () {
  /* 老版 iOS / 部分微信内核没有 createImageBitmap，用 canvas 兜底，
     否则照片能取到但画不出来（树上就没有照片球） */
  var patchedBitmap = false;
  if (!window.createImageBitmap) {
    patchedBitmap = true;
    window.createImageBitmap = function (blob) {
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(blob);
        var img = new Image();
        img.onload = function () {
          try {
            var c = document.createElement('canvas');
            c.width = img.naturalWidth;
            c.height = img.naturalHeight;
            c.getContext('2d').drawImage(img, 0, 0);
            URL.revokeObjectURL(url);
            resolve(c);
          } catch (e) { URL.revokeObjectURL(url); reject(e); }
        };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode-fail')); };
        img.src = url;
      });
    };
  }

  var GIFT = {
    toName: 'WHJ',
    eyebrow: 'A CHRISTMAS FOR YOU',
    coverLine: '\u8fd9\u4e00\u5e74\u6512\u4e86\u597d\u591a\u77ac\u95f4\uff0c<br>\u60f3\u627e\u4e2a\u6f02\u4eae\u7684\u5730\u65b9\u653e\u8d77\u6765\u3002<br><em>\u70b9\u4e00\u4e0b\uff0c\u8ba9\u5b83\u4eae\u8d77\u6765\u3002</em>',
    openLabel: '\u8f7b\u89e6\u6253\u5f00',
    brandName: '\u62fe\u5149\u5723\u8bde',
    brandSub: 'A LITTLE CHRISTMAS MAGIC',
    edition: 'CHRISTMAS, IN YOUR HANDS',
    headline: '\u628a\u6211\u4eec\u7684\u8fd9\u4e00\u5e74\uff0c<br>\u85cf\u8fdb\u4e00\u6811\u661f\u5149\u3002',
    subtitle: '这一年所有想说的话，都放进了这棵树里。<br>你转一转，慢慢看。',
    signature: 'LYZ 做给 WHJ · 2026 圣诞',
    photos: ['photos/1.jpg','photos/2.jpg','photos/3.jpg','photos/4.jpg','photos/5.jpg','photos/6.jpg','photos/7.jpg']
  };

  function setHtml(sel, html) {
    var el = document.querySelector(sel);
    if (el && html) { el.innerHTML = html; }
  }

  function applyText() {
    var brand = document.querySelector('.topbar .brand span');
    if (brand && GIFT.brandName) {
      brand.innerHTML = GIFT.brandName + '<small>' + (GIFT.brandSub || '') + '</small>';
    }
    setHtml('.intro .edition', GIFT.edition);
    setHtml('.intro h1', GIFT.headline);
    setHtml('.intro p', GIFT.subtitle);
    var credit = document.getElementById('creator-credit');
    if (credit && GIFT.signature) { credit.textContent = GIFT.signature; }
  }

  function buildCover() {
    if (document.getElementById('gift-cover')) { return; }
    var cover = document.createElement('div');
    cover.id = 'gift-cover';
    cover.innerHTML =
      '<div class="gift-inner">' +
        '<div class="gift-eyebrow">' + (GIFT.eyebrow || '') + '</div>' +
        '<div class="gift-to">\u7ed9 ' + GIFT.toName + '</div>' +
        '<div class="gift-line">' + (GIFT.coverLine || '') + '</div>' +
        '<button type="button" class="gift-open">' + (GIFT.openLabel || '\u70b9\u5f00') + ' \u2726</button>' +
        '<div class="gift-sign">' + (GIFT.signature || '') + '</div>' +
      '</div>';
    document.body.appendChild(cover);
    document.body.style.overflow = 'hidden';
    cover.querySelector('.gift-open').addEventListener('click', function () {
      cover.classList.add('is-open');
      document.body.style.overflow = '';
      window.setTimeout(function () {
        if (cover && cover.parentNode) { cover.parentNode.removeChild(cover); }
      }, 1400);
    });
  }

  /* ---------------- 照片载入：多策略，兼容手机 ---------------- */
  var fetchTries = 0;
  var assignTries = 0;
  var fetchMax = 40;

  function statusText() {
    var s = document.getElementById('photo-status');
    return s ? (s.textContent || '') : '';
  }

  function photosDone() {
    return statusText().indexOf('\u5df2\u5bfc\u5165') >= 0;
  }

  function makeDataTransfer(files) {
    if (!window.DataTransfer) { return null; }
    try {
      var dt = new DataTransfer();
      for (var i = 0; i < files.length; i++) { dt.items.add(files[i]); }
      if (dt.files && dt.files.length) { return dt; }
    } catch (e) { /* 老浏览器不支持构造 DataTransfer */ }
    return null;
  }

  function arrayLike(files) {
    var arr = Array.prototype.slice.call(files);
    arr.item = function (i) { return this[i] || null; };
    return arr;
  }

  function assignFiles(input, files) {
    var dt = makeDataTransfer(files);
    if (dt) {
      try {
        input.files = dt.files;
        if (input.files && input.files.length) { return true; }
      } catch (e) { /* Safari 部分版本禁止直接赋值 */ }
    }
    var like = dt ? dt.files : arrayLike(files);
    try {
      Object.defineProperty(input, 'files', { value: like, configurable: true, writable: true });
      if (input.files && input.files.length) { return true; }
    } catch (e2) { /* 无法伪造 FileList */ }
    return false;
  }

  function fireDrop(files) {
    var dt = makeDataTransfer(files);
    if (!dt) { return; }
    var targets = [
      document.getElementById('photos'),
      document.querySelector('.upload-button'),
      document.querySelector('.intro'),
      document.body
    ];
    targets.forEach(function (t) {
      if (!t) { return; }
      try {
        t.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      } catch (e) {
        try {
          var ev = new Event('drop', { bubbles: true, cancelable: true });
          ev.dataTransfer = dt;
          t.dispatchEvent(ev);
        } catch (e2) {}
      }
    });
  }

  function showFallback() {
    if (document.getElementById('gift-photo-retry')) { return; }
    var s = document.getElementById('photo-status');
    if (!s || !s.parentNode) { return; }
    var btn = document.createElement('button');
    btn.id = 'gift-photo-retry';
    btn.type = 'button';
    btn.textContent = '\u70b9\u6211\u91cd\u65b0\u653e\u7167\u7247';
    btn.style.cssText = 'margin-top:10px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#f5e6c8;font-size:13px;cursor:pointer';
    btn.addEventListener('click', function () {
      fetchTries = 0;
      assignTries = 0;
      if (btn.parentNode) { btn.parentNode.removeChild(btn); }
      injectPhotos();
    });
    s.parentNode.insertBefore(btn, s.nextSibling);
  }

  /* 只在链接带 ?diag=1 时出现的自检面板，方便远程排错 */
  function showDiag() {
    if (document.getElementById('gift-diag')) { return; }
    var box = document.createElement('div');
    box.id = 'gift-diag';
    box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;max-width:92vw;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,.82);color:#9fe6c0;font:12px/1.5 monospace;white-space:pre-wrap;word-break:break-all';
    box.textContent = '自检中…';
    box.addEventListener('click', function () { box.remove(); });
    document.body.appendChild(box);
    fetch('photos/1.jpg', { cache: 'no-store' }).then(function (r) {
      box.textContent =
        'UA: ' + navigator.userAgent + '\n' +
        'DataTransfer: ' + (!!window.DataTransfer) + '\n' +
        'createImageBitmap 兜底: ' + patchedBitmap + '\n' +
        'photos/1.jpg: ' + r.status + ' ' + (r.headers.get('content-type') || '') + '\n' +
        '状态: ' + (statusText() || '(空)');
    }).catch(function (e) {
      box.textContent =
        'UA: ' + navigator.userAgent + '\n' +
        '取图失败: ' + e.message + '\n' +
        '状态: ' + (statusText() || '(空)');
    });
  }

  function fetchAll(list) {
    return Promise.all(list.map(function (src, i) {
      return fetch(src, { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) { throw new Error(src + ' ' + r.status); }
        return r.blob();
      }).then(function (b) {
        var name = src.split('/').pop() || ('photo-' + (i + 1) + '.jpg');
        var type = b.type || (/\.png$/i.test(name) ? 'image/png' : 'image/jpeg');
        try {
          return new File([b], name, { type: type, lastModified: Date.now() });
        } catch (e) {
          try { b.name = name; } catch (e2) {}
          return b;
        }
      });
    }));
  }

  function waitDone(cb, limit) {
    var n = 0;
    var tick = function () {
      if (photosDone()) { return; }
      n++;
      if (n > limit) { cb(); return; }
      window.setTimeout(tick, 400);
    };
    window.setTimeout(tick, 400);
  }

  function injectPhotos() {
    if (!GIFT.photos || !GIFT.photos.length) { return; }
    if (photosDone()) { return; }
    var input = document.getElementById('photos');
    if (!input) { return; }
    if (fetchTries > fetchMax) { showFallback(); return; }
    fetchTries++;

    fetchAll(GIFT.photos).then(function (files) {
      var assigned = false;
      if (assignTries < 3) {
        assignTries++;
        assigned = assignFiles(input, files);
        if (assigned) {
          try { input.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
        } else {
          fireDrop(files);
        }
      }
      waitDone(function () {
        if (photosDone()) { return; }
        if (assignTries < 3) { window.setTimeout(injectPhotos, 500); }
        else { showFallback(); }
      }, 8);
    }).catch(function () {
      window.setTimeout(injectPhotos, 800);
    });
  }

  function boot() {
    applyText();
    window.setTimeout(applyText, 800);
    window.setTimeout(applyText, 2500);
    buildCover();
    var startInject = function () {
      window.setTimeout(injectPhotos, 600);
      window.setTimeout(injectPhotos, 3500);
    };
    if (document.readyState === 'complete') { startInject(); }
    else { window.addEventListener('load', startInject); }
    if (/[?&]diag=1/.test(location.search)) {
      window.setTimeout(showDiag, 8000);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
