/* Академия как PWA: прослойка вместо Telegram.WebApp.
   Подключается загрузчиком (index.html) сразу после встроенного telegram-web-app.js и до кода мини-аппа.
   Код мини-аппа не меняется: он видит «Telegram» с initData = "pwa.<токен>",
   а n8n (узел «Вход» в km-api и km-photo) узнаёт человека по этому токену. */
(function () {
  var KEY = 'km_pwa_t';
  var t = null;
  try { t = localStorage.getItem(KEY); } catch (e) {}
  if (!t) { // не вошёл: на страницу входа, код мини-аппа не запускаем
    document.write('<plaintext style="display:none">'); // остаток страницы не разбираем, код мини-аппа не запустится
    location.replace('login.html');
    return;
  }

  function logout() {
    try { localStorage.removeItem(KEY); localStorage.removeItem('km_pwa_name'); } catch (e) {}
    location.replace('login.html');
  }
  window.kmPwaLogout = logout;

  var noop = function () {};
  var btn = function () { return { show: noop, hide: noop, onClick: noop, offClick: noop, setText: noop, setParams: noop, enable: noop, disable: noop, showProgress: noop, hideProgress: noop, isVisible: false }; };
  var VER = '7.0'; // ниже 9.0: мини-апп не ищет DeviceStorage и берёт localStorage (на своём домене он работает)

  window.Telegram = window.Telegram || {};
  window.Telegram.WebApp = {
    initData: 'pwa.' + t,
    initDataUnsafe: {},
    version: VER,
    platform: 'pwa',
    colorScheme: 'light',
    themeParams: {},
    isExpanded: true,
    isVersionAtLeast: function (v) { return parseFloat(v) <= parseFloat(VER); },
    ready: noop, expand: noop, close: noop, disableVerticalSwipes: noop,
    setHeaderColor: noop, setBackgroundColor: noop, setBottomBarColor: noop,
    onEvent: noop, offEvent: noop,
    showAlert: function (m, cb) { alert(m); if (cb) cb(); },
    showConfirm: function (m, cb) { var r = confirm(m); if (cb) cb(r); },
    openLink: function (u) { window.open(u, '_blank', 'noopener'); },
    openTelegramLink: function (u) { window.open(u, '_blank', 'noopener'); },
    MainButton: btn(), SecondaryButton: btn(), BackButton: btn(),
    HapticFeedback: {
      impactOccurred: function () { try { navigator.vibrate && navigator.vibrate(8); } catch (e) {} },
      notificationOccurred: function () { try { navigator.vibrate && navigator.vibrate(15); } catch (e) {} },
      selectionChanged: noop
    }
  };

  var N8N = 'https://n8n.cmportal.ru';
  // сервер ответил «сессия недействительна» (пароль перевыпущен, срок вышел): на вход
  var of = window.fetch;
  window.fetch = function (u, o) {
    // запасной вариант: относительные адреса вебхуков ведём в n8n
    if (typeof u === 'string' && u.indexOf(location.origin + '/webhook/') === 0) u = N8N + u.slice(location.origin.length);
    else if (typeof u === 'string' && u.indexOf('/webhook/') === 0) u = N8N + u;
    return of.call(this, u, o).then(function (r) {
      if (String(u).indexOf('/webhook/km-') >= 0) {
        r.clone().json().then(function (j) { if (j && j.pwa === 'relogin') logout(); }).catch(noop);
      }
      return r;
    });
  };

  // офлайн-кэш и установка
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(noop); });
  }
})();
