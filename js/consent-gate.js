/**
 * 個人情報の取り扱いへの同意（チェックボックス name="agree"）にチェックするまで、
 * フォームの送信ボタンを押せないようにする（Pマーク対応、2026-12）。
 *
 * - 未チェックの間はボタンを無効にし、ボタンの下に案内文を出す
 * - 各サイトの送信処理が「送信中は無効 → 失敗したら有効」と切り替えても、
 *   未チェックなら無効のままにする（ボタンの disabled 属性を監視）
 * - 同意の必須チェックは各サイトの API でも行っている。これは画面側の見た目と操作の補助
 *
 * 各LPに同じ内容のコピーを置いている。直すときは全LPをそろえる。
 */
(function () {
  'use strict';

  var HINT = '同意にチェックすると、送信できます。';
  var STYLE_ID = 'consent-gate-style';
  var count = 0;

  function addStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      // STUDIO 書き出しのサイトは属性セレクタで opacity を上書きするため !important にする
      '[data-consent-gate]:disabled{opacity:.45!important;cursor:not-allowed!important}' +
      '.consent-gate-hint{display:block;width:100%;margin:10px 0 0;font-size:12px;line-height:1.7;text-align:center!important}' +
      '.consent-gate-hint[hidden]{display:none!important}';
    document.head.appendChild(style);
  }

  function init(form) {
    var agree = form.querySelector('input[type="checkbox"][name="agree"]');
    var button = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
    if (!agree || !button || button.hasAttribute('data-consent-gate')) return;

    count += 1;
    var hint = document.createElement('p');
    hint.className = 'consent-gate-hint';
    hint.id = 'consent-gate-hint-' + count;
    hint.textContent = HINT;
    button.insertAdjacentElement('afterend', hint);
    button.setAttribute('data-consent-gate', '');
    var describedBy = button.getAttribute('aria-describedby');
    button.setAttribute('aria-describedby', (describedBy ? describedBy + ' ' : '') + hint.id);

    // true の間は、このスクリプトがボタンを無効にしている
    var locked = false;
    function sync() {
      if (!agree.checked) {
        hint.hidden = false;
        locked = true;
        if (!button.disabled) button.disabled = true;
      } else {
        hint.hidden = true;
        if (locked) {
          locked = false;
          button.disabled = false;
        }
      }
    }

    agree.addEventListener('change', sync);
    // 戻る操作・入力復元でチェック状態が変わった場合にも合わせる
    window.addEventListener('pageshow', sync);
    // 送信処理がボタンを有効に戻しても、未チェックなら無効のままにする
    if ('MutationObserver' in window) {
      new MutationObserver(function () {
        if (!agree.checked && !button.disabled) button.disabled = true;
      }).observe(button, { attributes: true, attributeFilter: ['disabled'] });
    }
    // Enter キーなどボタン以外からの送信も、未チェックなら止める
    form.addEventListener('submit', function (e) {
      if (agree.checked) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (typeof form.reportValidity === 'function') form.reportValidity();
    }, true);
    sync();
  }

  function start() {
    addStyle();
    Array.prototype.forEach.call(document.querySelectorAll('form'), init);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
