/* ============================================================
   礼物定制层：开场页 + 文案替换 + 照片自动载入
   要改内容，只改下面 GIFT 里的文字和照片列表即可
   （构建脚本 build.ps1 会按 gift-config.json 自动重写本文件的 GIFT 配置）
   ============================================================ */
(function () {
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

  var photoTries = 0;
  function injectPhotos() {
    if (!GIFT.photos || !GIFT.photos.length) { return; }
    var input = document.getElementById('photos');
    var status = document.getElementById('photo-status');
    if (!input) { return; }
    if (status && status.textContent.indexOf('\u5df2\u5bfc\u5165') >= 0) { return; } // 已经有照片了
    if (photoTries > 10) { return; }
    photoTries++;

    Promise.all(GIFT.photos.map(function (src, i) {
      return fetch(src, { cache: 'force-cache' }).then(function (r) {
        if (!r.ok) { throw new Error(src); }
        return r.blob();
      }).then(function (b) {
        var name = src.split('/').pop() || ('photo-' + i + '.jpg');
        var type = b.type || (/\.png$/i.test(name) ? 'image/png' : 'image/jpeg');
        return new File([b], name, { type: type });
      });
    })).then(function (files) {
      var dt = new DataTransfer();
      files.forEach(function (f) { dt.items.add(f); });
      try { input.files = dt.files; } catch (e) { return; }
      input.dispatchEvent(new Event('change', { bubbles: true }));
      window.setTimeout(function () {
        var s = document.getElementById('photo-status');
        if (!s || s.textContent.indexOf('\u5df2\u5bfc\u5165') < 0) { injectPhotos(); }
      }, 900);
    }).catch(function () {
      window.setTimeout(injectPhotos, 700);
    });
  }

  function boot() {
    applyText();
    // 页面脚本可能会覆盖品牌文字，稍后再补一次
    window.setTimeout(applyText, 800);
    window.setTimeout(applyText, 2500);
    buildCover();
    // 等场景初始化完成后再灌照片
    var startInject = function () {
      window.setTimeout(injectPhotos, 600);
    };
    if (document.readyState === 'complete') { startInject(); }
    else { window.addEventListener('load', startInject); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
