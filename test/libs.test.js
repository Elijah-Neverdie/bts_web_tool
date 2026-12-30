const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const nasSource = fs.readFileSync(path.join(root, 'lib/nas-xunlei-button.lib.js'), 'utf8');
const coldSource = fs.readFileSync(path.join(root, 'lib/btsow-cold.lib.js'), 'utf8');
const userSource = fs.readFileSync(path.join(root, 'bts_web_tool.user.js'), 'utf8');

const HASH = '0123456789abcdef0123456789abcdef01234567';
const HASH_UPPER = HASH.toUpperCase();

function appHtml() {
  return '<!DOCTYPE html><html><head><link href="/res/css/bts.min.css" css-module="bts"></head><body><div id="bts-site-index"></div><script src="/res/js/bts.min.js?v=1"></script></body></html>';
}

function portalHtml(hosts) {
  const links = (hosts || ['https://btsow.lat', 'https://btsow.com']).map(function (href) {
    return '<a\n class="tm-link"\n href="' + href + '"\n>x</a>';
  }).join('');
  return '<a class="tm-brand" href="https://btsow.icu"></a><div class="tm-links">' + links + '</div><a href="https://btsow.lol">no</a>';
}

function icuHtml(hosts) {
  const links = (hosts || ['https://bt1.btsow.me', 'https://bt2.btsow.me']).map(function (href) {
    return '<a href="' + href + '">' + href + '</a>';
  }).join('');
  return '<html><body><h1>BTSOW</h1>' + links + '<a href="https://btsow.motorcycles">old</a></body></html>';
}

function shellHtml(inner) {
  const target = inner || 'https://so2.btsow.top';
  const b64 = Buffer.from(target).toString('base64');
  return '<!DOCTYPE html><html><head><script>window.__btsowShell = atob("' + b64 + '");</script></head><body><iframe src="' + target + '/"></iframe></body></html>';
}

function classicSearchHtml(hash) {
  const h = hash || HASH_UPPER;
  return [
    '<div class="data-list">',
    '<div class="row hidden-xs"><div class="col-sm-8 field">Torrent Description</div><div class="col-sm-2 field">Size</div><div class="col-sm-2 field">Convert Date</div></div>',
    '<div class="row">',
    '<a href="//so2.btsow.top/magnet/detail/hash/' + h + '" title="Classic Name">',
    '<div class="col-xs-12 col-sm-8 file"><em>Classic</em> Name</div>',
    '<div class="col-xs-12 size-date visible-xs-block">Size:1.25GB / Convert Date:2023-09-19</div>',
    '</a>',
    '<div class="col-sm-2 hidden-xs text-right size">1.25GB</div>',
    '<div class="col-sm-2 hidden-xs text-right date">2023-09-19</div>',
    '</div>',
    '</div>'
  ].join('');
}

function classicDetailHtml(hash) {
  const h = hash || HASH;
  return [
    '<div class="container detail">',
    '<a class="btn btn-default"><span class="glyphicon glyphicon-copy"></span> Copy to Clipboard</a>',
    '<a id="magnetOpen" href="magnet:?xt=urn:btih:' + h + '&dn=Classic" class="btn btn-primary">',
    '<span class="glyphicon glyphicon-save"></span> Open with BT Client</a>',
    '<div id="magnetLink">magnet:?xt=urn:btih:' + h + '&dn=Classic</div>',
    '</div>'
  ].join('');
}

function tokenHtml() {
  return '<html><script>function uiauth(value){return "tok-1"}</script></html>';
}

function folderPayload() {
  return { files: [{ name: '迅雷测试', id: 'fold-1', params: { RealPath: '/迅雷测试/' } }] };
}

function createDom(url, html) {
  const dom = new JSDOM(html || '<!DOCTYPE html><html><head></head><body></body></html>', {
    url: url || 'https://btsow.lat/',
    runScripts: 'dangerously'
  });
  const window = dom.window;
  const realSetTimeout = window.setTimeout.bind(window);
  window.setTimeout = function (fn, ms) {
    const id = realSetTimeout(fn, ms);
    if (id && typeof id.unref === 'function') id.unref();
    return id;
  };
  window.setInterval = function () { return 1; };
  window.clearInterval = function () {};
  window.alert = function () {};
  window.GM = {};
  const store = {};
  window.GM_getValue = function (key, fallback) {
    return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : (fallback === undefined ? '' : fallback);
  };
  window.GM_setValue = function (key, value) { store[key] = value; };
  window.__store = store;
  const requests = [];
  window.__requests = requests;
  window.__routes = [];
  window.GM_xmlhttpRequest = function (req) {
    requests.push(req);
    const route = window.__routes;
    let i;
    let matched = null;
    for (i = 0; i < route.length; i++) {
      if (route[i].match(req)) { matched = route[i]; break; }
    }
    const result = matched ? matched.reply(req) : null;
    let settled = false;
    function fire() {
      if (settled || req.aborted) return;
      settled = true;
      req.loaded = true;
      if (!matched) {
        if (req.onerror) req.onerror({ status: 0 });
        return;
      }
      if (result && result.via === 'error') {
        if (req.onerror) req.onerror(result);
        return;
      }
      if (req.onload) req.onload(result || { status: 200, responseText: '', finalUrl: req.url, responseHeaders: '' });
    }
    const handle = {
      abort: function () {
        req.aborted = true;
      }
    };
    if (result && result.hold) {
      req.release = fire;
      return handle;
    }
    fire();
    return handle;
  };
  function inject(source) {
    const script = window.document.createElement('script');
    script.textContent = source;
    window.document.documentElement.appendChild(script);
  }
  inject(nasSource);
  inject(coldSource);
  return window;
}

function route(match, reply) {
  return { match: match, reply: reply };
}

function includes(text) {
  return function (req) { return req.url.indexOf(text) !== -1; };
}

function ok(text, finalUrl, headers) {
  return { status: 200, responseText: text || '', finalUrl: finalUrl || '', responseHeaders: headers || '' };
}

function list(value) {
  return Array.prototype.slice.call(value || []);
}

test('userscript requires the libraries and the official domains', function () {
  assert.equal(userSource.includes('html.btsow-cold'), false);
  assert.equal(userSource.includes('drive/v1'), false);
  assert.equal(userSource.includes('GM_addValueChangeListener'), false);
  assert.equal(userSource.includes('==UserScript=='), true);
  assert.equal(nasSource.includes('==UserScript=='), false);
  assert.equal(coldSource.includes('==UserScript=='), false);
  assert.equal(nasSource.includes('GM_addValueChangeListener'), false);
  assert.equal(coldSource.includes('GM_addValueChangeListener'), false);
  assert.equal(nasSource.includes('el-tree-node'), false);
  ['btsow.garden', 'btsow.yachts', 'btsow.lat', 'btsow.com', 'btsow.live', 'bt1.btsow.me', 'bt2.btsow.me', 'so2.btsow.top', 'tellme.pw', 'btsow.icu', '10.10.10.10', '10.144.0.1', 'GM_xmlhttpRequest', 'GM_getValue', 'GM_setValue', 'nas-xunlei-button.lib.js', 'btsow-cold.lib.js'].forEach(function (needle) {
    assert.equal(userSource.includes(needle), true, needle);
  });
  assert.match(userSource, /@version\s+2\.4\.7/);
  assert.match(userSource, /@match\s+\*:\/\/btsow\.garden\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/\*\.btsow\.garden\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/btsow\.yachts\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/\*\.btsow\.yachts\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/bt1\.btsow\.me\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/\*\.bt1\.btsow\.me\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/so2\.btsow\.top\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/\*\.so2\.btsow\.top\/\*/);
  assert.match(userSource, /@connect\s+btsow\.garden/);
  assert.match(userSource, /@connect\s+\*\.btsow\.garden/);
  assert.match(userSource, /@connect\s+btsow\.yachts/);
  assert.match(userSource, /@connect\s+\*\.btsow\.yachts/);
  assert.match(userSource, /@connect\s+btsow\.icu/);
  assert.match(userSource, /@match\s+\*:\/\/btsow\.lat\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/btsow\.com\/\*/);
  assert.match(userSource, /@match\s+\*:\/\/btsow\.live\/\*/);
  assert.match(coldSource, /@match\s+\*:\/\/btsow\.garden\/\*/);
  assert.match(coldSource, /@match\s+\*:\/\/\*\.btsow\.garden\/\*/);
  assert.match(coldSource, /@match\s+\*:\/\/btsow\.yachts\/\*/);
  assert.match(coldSource, /@match\s+\*:\/\/\*\.btsow\.yachts\/\*/);
  assert.match(coldSource, /@match\s+\*:\/\/bt1\.btsow\.me\/\*/);
  assert.match(coldSource, /@connect\s+btsow\.garden/);
  assert.match(coldSource, /@connect\s+\*\.btsow\.garden/);
  assert.match(coldSource, /@connect\s+btsow\.yachts/);
  assert.match(coldSource, /@connect\s+\*\.btsow\.yachts/);
  assert.match(coldSource, /@connect\s+btsow\.icu/);
  assert.match(nasSource, /VERSION = '2\.2\.0'/);
  assert.match(coldSource, /VERSION = '2\.4\.7'/);
  assert.match(coldSource, /FALLBACK_HOSTS = \['btsow\.garden', 'btsow\.yachts', 'btsow\.lat', 'btsow\.com', 'btsow\.live', 'bt1\.btsow\.me', 'bt2\.btsow\.me', 'so2\.btsow\.top'\]/);
  assert.match(nasSource, /resolveAvailableBtsowOrigin|NasXunleiButton/);
  assert.match(coldSource, /resolveAvailableBtsowOrigin/);
  assert.match(coldSource, /bts\.min\.js/);
  assert.match(coldSource, /magnet\/detail\/hash\//);
  assert.match(coldSource, /magnetOpen/);
});

test('isHost covers built-in domains and not unofficial mirrors', function () {
  const window = createDom('https://example.com/');
  assert.equal(window.BtsowCold.isHost('btsow.garden'), true);
  assert.equal(window.BtsowCold.isHost('www.btsow.garden'), true);
  assert.equal(window.BtsowCold.isHost('cdn.btsow.garden'), true);
  assert.equal(window.BtsowCold.isHost('btsow.yachts'), true);
  assert.equal(window.BtsowCold.isHost('www.btsow.yachts'), true);
  assert.equal(window.BtsowCold.isHost('cdn.btsow.yachts'), true);
  assert.equal(window.BtsowCold.isHost('btsow.lat'), true);
  assert.equal(window.BtsowCold.isHost('www.btsow.lat'), true);
  assert.equal(window.BtsowCold.isHost('btsow.com'), true);
  assert.equal(window.BtsowCold.isHost('BTSOW.LIVE'), true);
  assert.equal(window.BtsowCold.isHost('bt1.btsow.me'), true);
  assert.equal(window.BtsowCold.isHost('bt2.btsow.me'), true);
  assert.equal(window.BtsowCold.isHost('so2.btsow.top'), true);
  assert.equal(window.BtsowCold.isHost('tellme.pw'), false);
  assert.equal(window.BtsowCold.isHost('btsow.icu'), false);
  assert.equal(window.BtsowCold.isHost('btsow.lol'), false);
  assert.equal(window.BtsowCold.isHost('notbtsow.lat'), false);
  assert.equal(window.BtsowCold.isHost('notbtsow.yachts'), false);
  assert.equal(window.BtsowCold.isHost('notbtsow.garden'), false);
  assert.equal(window.GM_getValue('btsow_official_hosts', ''), '');
  window.close();
});

test('first visit to btsow.garden and btsow.yachts starts the cold layout before the portal cache', function () {
  const garden = createDom('https://btsow.garden/search/btsow');
  assert.equal(garden.GM_getValue('btsow_official_hosts', ''), '');
  assert.equal(garden.startBtsow(), true);
  assert.equal(garden.document.documentElement.classList.contains('btsow-cold'), true);
  garden.close();

  const gardenSub = createDom('https://cdn.btsow.garden/');
  assert.equal(gardenSub.GM_getValue('btsow_official_hosts', ''), '');
  assert.equal(gardenSub.startBtsow(), true);
  assert.equal(gardenSub.document.documentElement.classList.contains('btsow-cold'), true);
  gardenSub.close();

  const page = createDom('https://btsow.yachts/search/btsow');
  assert.equal(page.GM_getValue('btsow_official_hosts', ''), '');
  assert.equal(page.startBtsow(), true);
  assert.equal(page.document.documentElement.classList.contains('btsow-cold'), true);
  page.close();

  const sub = createDom('https://cdn.btsow.yachts/');
  assert.equal(sub.GM_getValue('btsow_official_hosts', ''), '');
  assert.equal(sub.startBtsow(), true);
  assert.equal(sub.document.documentElement.classList.contains('btsow-cold'), true);
  sub.close();

  const mirror = createDom('https://btsow.icu/');
  assert.equal(mirror.startBtsow(), false);
  assert.equal(mirror.document.documentElement.classList.contains('btsow-cold'), false);
  mirror.close();
});

test('garden SPA origin can win the official probe', async function () {
  const window = createDom('https://missav.example/');
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return ok(portalHtml(['https://btsow.garden', 'https://btsow.com']), 'https://tellme.pw/btsow');
  }));
  window.__routes.push(route(includes('https://btsow.garden/'), function (req) {
    return ok(appHtml(), req.url);
  }));
  window.__routes.push(route(includes('https://btsow.yachts/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.lat/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.com/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.live/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://bt1.btsow.me/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://bt2.btsow.me/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://so2.btsow.top/'), function () { return { via: 'error' }; }));
  assert.equal(await window.resolveAvailableBtsowOrigin(), 'https://btsow.garden');
  assert.equal(await window.BtsowCold.searchUrl('DAL-013'), 'https://btsow.garden/search/DAL-013');
  window.close();
});

test('resolveAvailableBtsowOrigin prefers a portal host that serves the app', async function () {
  const window = createDom('https://missav.example/');
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return ok(portalHtml(['https://btsow.example', 'https://btsow.lat']), 'https://tellme.pw/btsow');
  }));
  window.__routes.push(route(includes('https://btsow.example/'), function (req) {
    return ok(appHtml(), req.url);
  }));
  window.__routes.push(route(includes('btsow.lat'), function () {
    return ok(portalHtml(), 'https://tellme.pw/btsow');
  }));
  const origin = await window.resolveAvailableBtsowOrigin();
  assert.equal(origin, 'https://btsow.example');
  assert.equal(window.BtsowCold.isHost('btsow.example'), true);
  assert.equal(window.BtsowCold.isHost('cdn.btsow.example'), true);
  assert.equal(window.BtsowCold.isHost('btsow.icu'), false);
  assert.equal(window.BtsowCold.isHost('btsow.lol'), false);
  const calls = window.__requests.map(function (req) { return req.url; });
  assert.equal(calls.some(function (url) { return url.indexOf('https://btsow.lat/') !== -1; }), true);
  assert.equal(calls.some(function (url) { return url.indexOf('btsow.icu') !== -1; }), true);
  assert.equal(calls.some(function (url) { return url.indexOf('btsow.lol') !== -1; }), false);
  assert.equal(JSON.parse(window.GM_getValue('btsow_origin')).origin, 'https://btsow.example');
  const before = window.__requests.length;
  assert.equal(await window.resolveAvailableBtsowOrigin(), 'https://btsow.example');
  assert.equal(window.__requests.length, before);
  window.__routes.length = 0;
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return ok(portalHtml(['https://btsow.lat']), 'https://tellme.pw/btsow');
  }));
  window.__routes.push(route(includes('https://btsow.lat/'), function (req) {
    return ok(appHtml(), req.url);
  }));
  assert.equal(await window.resolveAvailableBtsowOrigin({ failedOrigin: origin }), 'https://btsow.lat');
  assert.equal(await window.BtsowCold.searchUrl('DAL-013'), 'https://btsow.lat/search/DAL-013');
  window.close();
});

test('alias and portal redirects are not used as the search origin', async function () {
  const window = createDom('https://missav.example/');
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return ok(portalHtml(['https://btsow.lat', 'https://btsow.com']), 'https://tellme.pw/btsow');
  }));
  window.__routes.push(route(includes('https://btsow.lat/'), function () {
    return { via: 'error' };
  }));
  window.__routes.push(route(includes('https://btsow.com/'), function () {
    return ok(appHtml(), 'https://btsow.lat/');
  }));
  window.__routes.push(route(includes('https://btsow.live/'), function () {
    return ok('<div class="tm-page"></div>', 'https://tellme.pw/btsow');
  }));
  assert.equal(await window.BtsowCold.resolveAvailableBtsowOrigin(), 'https://btsow.lat');
  window.close();
});

test('manual redirects follow Location and reject tellme.pw', async function () {
  const window = createDom('https://missav.example/');
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return ok(portalHtml(['https://btsow.lat', 'https://btsow.com']), 'https://tellme.pw/btsow');
  }));
  window.__routes.push(route(includes('https://btsow.lat/'), function () {
    return { status: 302, responseText: '', finalUrl: '', responseHeaders: 'location: https://tellme.pw/btsow\n' };
  }));
  window.__routes.push(route(includes('https://btsow.com/'), function () {
    return { status: 302, responseText: '', finalUrl: '', responseHeaders: 'Location: https://search.example/landing\n' };
  }));
  window.__routes.push(route(includes('https://search.example/'), function (req) {
    return ok(appHtml(), req.url);
  }));
  assert.equal(await window.resolveAvailableBtsowOrigin(), 'https://search.example');
  window.close();
});

test('non-2xx onerror with a status still counts as a response', async function () {
  const window = createDom('https://missav.example/');
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return { via: 'error', status: 200, responseText: portalHtml(['https://btsow.lat']), finalUrl: 'https://tellme.pw/btsow', responseHeaders: '' };
  }));
  window.__routes.push(route(includes('https://btsow.lat/'), function (req) {
    return { via: 'error', status: 200, responseText: appHtml(), finalUrl: req.url, responseHeaders: '' };
  }));
  assert.equal(await window.resolveAvailableBtsowOrigin(), 'https://btsow.lat');
  window.close();
});

test('origin cache falls back to localStorage and prefers GM', async function () {
  const window = createDom('https://missav.example/');
  const fresh = JSON.stringify({ origin: 'https://btsow.lat', at: Date.now() });
  const hosts = JSON.stringify({ hosts: ['btsow.lat'], at: Date.now() });
  window.localStorage.setItem('via-missav-btsow_origin', fresh);
  window.localStorage.setItem('via-missav-btsow_official_hosts', hosts);
  window.GM_getValue = undefined;
  window.GM_setValue = undefined;
  assert.equal(await window.resolveAvailableBtsowOrigin(), 'https://btsow.lat');
  assert.equal(window.__requests.length, 0);

  const other = createDom('https://missav.example/other');
  other.localStorage.setItem('via-missav-btsow_origin', JSON.stringify({ origin: 'https://btsow.example', at: Date.now() }));
  other.GM_setValue('btsow_origin', JSON.stringify({ origin: 'https://btsow.lat', at: Date.now() }));
  other.GM_setValue('btsow_official_hosts', hosts);
  assert.equal(await other.resolveAvailableBtsowOrigin(), 'https://btsow.lat');
  assert.equal(other.__requests.length, 0);
  window.close();
  other.close();
});

test('search rows use an icon download button and no copy button', async function () {
  const html = [
    '<div class="data-list"><div class="data-row"><div>',
    '<a class="file" href="/magnet/detail/' + HASH_UPPER + '">Example Name</a>',
    '</div></div>',
    '<div class="data-row"><a class="mobile-row-link" href="/magnet/detail/' + HASH_UPPER + '"><span class="file">Mobile Name</span></a></div>',
    '</div>'
  ].join('');
  const window = createDom('https://btsow.lat/search/TEST', html);
  assert.equal(window.startBtsow(), true);
  await new Promise(function (resolve) { setTimeout(resolve, 0); });
  const rows = window.document.querySelectorAll('.data-row');
  const firstTitle = rows[0].querySelector('a.file');
  const firstNas = firstTitle.previousElementSibling;
  assert.equal(firstNas.classList.contains('nasxl-btn'), true);
  assert.equal(firstNas.classList.contains('nasxl-btn--row'), true);
  assert.equal(firstNas.classList.contains('nasxl-btn--icon'), true);
  assert.equal(firstNas.getAttribute('aria-label'), 'Download To Nas');
  assert.equal(firstNas.getAttribute('title'), 'Download To Nas');
  assert.ok(firstNas.querySelector('svg'));
  assert.equal(firstNas.textContent.replace(/\s+/g, ''), '');
  assert.equal(firstTitle.nextElementSibling, null);
  assert.equal(window.document.querySelector('.cold-copy'), null);
  assert.equal(window.document.body.textContent.indexOf('复制'), -1);
  assert.equal(window.document.body.textContent.indexOf('Download To Nas'), -1);
  assert.equal(window.document.documentElement.classList.contains('btsow-cold'), true);
  assert.ok(window.document.getElementById('btsow-cold-style'));

  const mobile = rows[1].querySelector('a.mobile-row-link');
  assert.equal(mobile.previousElementSibling.classList.contains('nasxl-btn--icon'), true);
  assert.equal(mobile.previousElementSibling.getAttribute('aria-label'), 'Download To Nas');
  assert.equal(mobile.contains(mobile.previousElementSibling), false);
  assert.equal(mobile.nextElementSibling, null);

  const before = window.__requests.filter(function (req) { return req.url.indexOf(':2345') !== -1; }).length;
  firstNas.click();
  await new Promise(function (resolve) { setTimeout(resolve, 0); });
  assert.ok(window.document.getElementById('nasxl-nas-dialog'));
  assert.equal(window.__requests.filter(function (req) { return req.url.indexOf(':2345') !== -1; }).length, before);

  const added = window.document.createElement('div');
  added.className = 'data-row';
  added.innerHTML = '<a class="file" href="/magnet/detail/' + HASH_UPPER + '">Second</a>';
  rows[0].parentNode.appendChild(added);
  await new Promise(function (resolve) { setTimeout(resolve, 120); });
  assert.equal(rows[0].querySelectorAll('.nasxl-btn').length, 1);
  assert.equal(added.querySelectorAll('.nasxl-btn').length, 1);
  window.close();
});

test('detail page still mounts Download To Nas beside the client button', function () {
  const html = '<main class="q-page"><div class="q-gutter-sm"><a class="q-btn bg-red" href="#bt">Open with BT Client</a></div></main><textarea class="magnet-link">magnet:?xt=urn:btih:' + HASH + '</textarea>';
  const window = createDom('https://www.btsow.com/magnet/detail/' + HASH, html);
  assert.equal(window.BtsowCold.start(), true);
  const client = window.document.querySelector('a.bg-red');
  const button = client.nextElementSibling;
  assert.equal(button.classList.contains('nasxl-btn'), true);
  assert.equal(button.classList.contains('nasxl-btn--row'), false);
  assert.equal(button.textContent, 'Download To Nas');
  window.BtsowCold.start({ mountNas: function () { throw new Error('second start ignored'); } });
  assert.equal(window.document.querySelectorAll('.nasxl-btn').length, 1);
  window.close();
});

test('hooks can replace or skip the NAS buttons', function () {
  const html = '<div class="data-row"><a class="file" href="/magnet/detail/' + HASH_UPPER + '">Name</a></div>';
  const skipped = createDom('https://btsow.lat/search/TEST', html);
  skipped.startBtsow({ mountRowNas: false });
  assert.equal(skipped.document.querySelector('.nasxl-btn'), null);
  assert.equal(skipped.document.querySelector('.cold-copy'), null);
  assert.equal(skipped.document.querySelector('button'), null);
  skipped.close();

  const custom = createDom('https://btsow.lat/search/TEST', html);
  custom.startBtsow({
    mountRowNas: function (title, getMagnet) {
      const node = custom.document.createElement('button');
      node.className = 'custom-nas';
      node.textContent = getMagnet();
      title.parentNode.insertBefore(node, title);
      return node;
    }
  });
  const node = custom.document.querySelector('.custom-nas');
  assert.ok(node);
  assert.equal(node.nextElementSibling.classList.contains('file'), true);
  assert.match(node.textContent, new RegExp(HASH_UPPER));
  custom.close();
});

test('classic search rows mount NAS icons from /magnet/detail/hash links', async function () {
  const window = createDom('https://so2.btsow.top/search/TEST', classicSearchHtml());
  assert.equal(window.startBtsow(), true);
  await new Promise(function (resolve) { setTimeout(resolve, 0); });
  const link = window.document.querySelector('a[href*="/magnet/detail/hash/"]');
  const nas = link.previousElementSibling;
  assert.equal(window.document.documentElement.classList.contains('btsow-cold'), true);
  assert.equal(nas.classList.contains('nasxl-btn--icon'), true);
  assert.match(window.BtsowCold.magnetFromAnchor(link), new RegExp('btih:' + HASH_UPPER, 'i'));
  assert.equal(window.document.querySelectorAll('.data-list > .row .nasxl-btn').length, 1);
  window.close();
});

test('classic detail page mounts Download To Nas beside #magnetOpen', function () {
  const window = createDom('https://so2.btsow.top/magnet/detail/hash/' + HASH_UPPER, classicDetailHtml());
  assert.equal(window.startBtsow(), true);
  const open = window.document.querySelector('#magnetOpen');
  const button = open.nextElementSibling;
  assert.equal(button.classList.contains('nasxl-btn'), true);
  assert.equal(button.textContent, 'Download To Nas');
  assert.equal(open.getAttribute('href').indexOf('magnet:?xt=urn:btih:' + HASH), 0);
  window.close();
});

test('bt1 shell pages drive the iframe search URL instead of top-level so2', function () {
  const window = createDom('https://bt1.btsow.me/search/ABP-123', shellHtml('https://so2.btsow.top'));
  assert.equal(window.startBtsow(), true);
  const iframe = window.document.querySelector('iframe');
  assert.ok(iframe);
  assert.equal(iframe.getAttribute('src'), 'https://so2.btsow.top/search?key=ABP-123&ap=1');
  window.close();
});

test('probe follows classic iframe shells to the real search origin', async function () {
  const window = createDom('https://missav.example/');
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return ok(portalHtml(['https://bt1.btsow.me']), 'https://tellme.pw/btsow');
  }));
  window.__routes.push(route(includes('btsow.icu'), function () {
    return ok(icuHtml(['https://bt1.btsow.me', 'https://bt2.btsow.me']), 'https://btsow.icu/');
  }));
  // Real bt1/bt2 only serve the iframe shell on "/", while /search/* is nginx 404.
  window.__routes.push(route(function (req) {
    return req.url.indexOf('https://bt1.btsow.me/search/') === 0;
  }, function () {
    return { status: 404, responseText: '404', finalUrl: '', responseHeaders: '' };
  }));
  window.__routes.push(route(function (req) {
    return req.url === 'https://bt1.btsow.me/' || req.url === 'https://bt1.btsow.me';
  }, function (req) {
    return ok(shellHtml('https://so2.btsow.top'), req.url);
  }));
  window.__routes.push(route(includes('https://bt2.btsow.me/'), function () {
    return { via: 'error' };
  }));
  window.__routes.push(route(includes('https://so2.btsow.top/'), function (req) {
    return ok(classicSearchHtml(), req.url);
  }));
  window.__routes.push(route(includes('https://btsow.garden/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.yachts/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.lat/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.com/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.live/'), function () { return { via: 'error' }; }));
  assert.equal(await window.BtsowCold.resolveAvailableBtsowOrigin({ force: true }), 'https://so2.btsow.top');
  assert.equal(await window.BtsowCold.searchUrl('ABP-123'), 'https://so2.btsow.top/search?key=ABP-123&ap=1');
  window.close();
});

function nasRoutes(extra) {
  const posts = [];
  const routes = [
    route(function (req) { return req.url.indexOf('/drive/') === -1 && req.url.indexOf('index.cgi') !== -1 && !(req.headers && (req.headers.Authorization || req.headers.authorization)); }, function () {
      return ok('probe');
    }),
    route(function (req) { return req.method === 'GET' && req.url.indexOf('index.cgi') !== -1 && req.url.indexOf('/drive/') === -1; }, function (req) {
      return ok(tokenHtml(), req.url);
    }),
    route(includes('device/info/watch'), function () { return ok(JSON.stringify({ target: 'device-1' })); }),
    route(includes('drive/v1/files'), function () { return ok(JSON.stringify(folderPayload())); }),
    route(includes('drive/v1/tasks'), function () { return ok(JSON.stringify({ tasks: [] })); }),
    route(includes('drive/v1/resource/list'), function () { return ok(JSON.stringify({ list_id: 'L1', list: { resources: [extra.root] } })); }),
    route(function (req) { return req.method === 'POST' && req.url.indexOf('drive/v1/task') !== -1 && req.url.indexOf('drive/v1/tasks') === -1; }, function (req) {
      posts.push(JSON.parse(req.data));
      return ok(JSON.stringify(extra.create || { task: { id: 't1', name: 'Demo' } }));
    })
  ];
  return { routes: routes, posts: posts };
}

function rootWith(files, options) {
  options = options || {};
  return {
    name: options.name || 'Demo',
    is_dir: options.is_dir !== false,
    file_count: options.file_count || files.length,
    dir: { resources: files }
  };
}

function file(name, bytes, index) {
  return { name: name, is_dir: false, file_size: String(bytes), file_index: index };
}

test('NAS submit uses the direct API, video rules, and hash dedup', async function () {
  const MB = 1024 * 1024;
  const window = createDom('https://btsow.lat/');
  window.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.10.10.10', user: 'me', pass: 'secret' }));
  const small = nasRoutes({
    root: rootWith([file('a.mp4', 10 * MB, 0), file('note.nfo', 80, 1), file('ad.txt', 40, 2)])
  });
  window.__routes.push.apply(window.__routes, small.routes);
  let result = await window.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH_UPPER + '&dn=Demo');
  assert.equal(result.status, 'ok');
  assert.match(result.line, /50MB/);
  assert.match(result.line, /1 个文件/);
  assert.equal(small.posts.length, 1);
  assert.equal(small.posts[0].params.sub_file_index, '0');
  assert.equal(small.posts[0].params.parent_folder_id, 'fold-1');
  assert.match(small.posts[0].params.url, new RegExp('btih:' + HASH_UPPER, 'i'));
  assert.equal(small.posts[0].space, 'device-1');

  const ratio = createDom('https://btsow.lat/ratio');
  ratio.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.10.10.10', user: 'me', pass: 'secret' }));
  const ratioRoutes = nasRoutes({ root: rootWith([file('a.mp4', 10 * MB, 0), file('pack.zip', 100 * MB, 1)]) });
  ratio.__routes.push.apply(ratio.__routes, ratioRoutes.routes);
  result = await ratio.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH);
  assert.equal(result.status, 'skipped');
  assert.match(result.message, /9\.1%/);
  assert.equal(ratioRoutes.posts.length, 0);

  const filtered = createDom('https://btsow.lat/filter');
  filtered.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.10.10.10', user: 'me', pass: 'secret' }));
  const filteredRoutes = nasRoutes({
    root: rootWith([file('movie.mkv', 200 * MB, 0), file('spot.mp4', 10 * MB, 1), file('extra.zip', 20 * MB, 2)])
  });
  filtered.__routes.push.apply(filtered.__routes, filteredRoutes.routes);
  result = await filtered.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH);
  assert.equal(result.status, 'ok');
  assert.match(result.line, /仅下载视频 1 个/);
  assert.match(result.line, /已排除 2 个/);
  assert.equal(filteredRoutes.posts[0].params.sub_file_index, '0');

  const single = createDom('https://btsow.lat/single');
  single.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.10.10.10', user: 'me', pass: 'secret' }));
  const singleRoutes = nasRoutes({
    root: { name: 'movie.mp4', is_dir: false, file_size: String(80 * MB), file_index: 0 }
  });
  single.__routes.push.apply(single.__routes, singleRoutes.routes);
  result = await single.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH);
  assert.equal(result.status, 'ok');
  assert.equal(singleRoutes.posts[0].params.sub_file_index, undefined);

  const exists = createDom('https://btsow.lat/exists');
  exists.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.10.10.10', user: 'me', pass: 'secret' }));
  const zero = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
  exists.__routes.push(route(function (req) { return req.method === 'GET' && req.url.indexOf('index.cgi') !== -1 && req.url.indexOf('/drive/') === -1; }, function (req) {
    return ok(tokenHtml(), req.url);
  }));
  exists.__routes.push(route(includes('device/info/watch'), function () { return ok(JSON.stringify({ target: 'device-1' })); }));
  exists.__routes.push(route(includes('drive/v1/files'), function () { return ok(JSON.stringify(folderPayload())); }));
  exists.__routes.push(route(includes('drive/v1/tasks'), function (req) {
    const page = req.url.indexOf('page_token=next') !== -1;
    if (!page) return ok(JSON.stringify({ tasks: [{ name: 'other', params: { info_hash: 'abc' } }], next_page_token: 'next' }));
    return ok(JSON.stringify({ tasks: [{ name: 'Already', phase: 'PHASE_TYPE_RUNNING', progress: 42, params: { info_hash: '0000000000000000000000000000000000000000' } }] }));
  }));
  result = await exists.NasXunleiButton.submit('magnet:?xt=urn:btih:' + zero);
  assert.equal(result.status, 'exists');
  assert.equal(result.progress, '42%');
  assert.match(result.message, /Already/);
  assert.equal(exists.__requests.some(function (req) { return req.url.indexOf('resource/list') !== -1; }), false);

  window.close();
  ratio.close();
  filtered.close();
  single.close();
  exists.close();
});

test('401 onerror is an auth failure and localStorage keeps nas_cfg', async function () {
  const window = createDom('https://btsow.lat/');
  window.localStorage.setItem('via-missav-nas_cfg', JSON.stringify({ ip: '10.144.0.1', user: 'stored', pass: 'pw' }));
  window.GM_getValue = undefined;
  window.GM_setValue = function () { throw new Error('gm down'); };
  const stored = window.NasXunleiButton.getConfig();
  assert.equal(stored.ip, '10.144.0.1');
  assert.deepEqual(list(stored.ips), ['10.144.0.1']);
  assert.equal(stored.user, 'stored');
  assert.equal(stored.pass, 'pw');
  window.__routes.push(route(function () { return true; }, function () {
    return { via: 'error', status: 401, responseText: 'denied', responseHeaders: '' };
  }));
  await assert.rejects(window.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH), function (err) {
    assert.equal(err.kind, 'auth');
    assert.match(err.message, /401/);
    return true;
  });
  window.close();
});

test('ctrl-click opens the NAS page only when GM_openInTab exists', async function () {
  const html = '<button id="slot"></button>';
  const window = createDom('https://btsow.lat/', html);
  window.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.10.10.10', user: 'me', pass: 'secret' }));
  const opened = [];
  window.GM_openInTab = function (url) { opened.push(url); };
  const button = new window.NasXunleiButton({
    position: { target: '#slot', where: 'afterend' },
    downloadLink: 'magnet:?xt=urn:btih:' + HASH
  }).mount();
  button.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
  await new Promise(function (resolve) { setTimeout(resolve, 0); });
  assert.deepEqual(opened, ['http://10.10.10.10:2345/webman/3rdparty/pan-xunlei-com/index.cgi/#/home']);
  assert.equal(window.__requests.some(function (req) { return req.url.indexOf('drive/v1/task') !== -1; }), false);

  const plain = createDom('https://btsow.lat/plain', html);
  plain.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.10.10.10', user: 'me', pass: 'secret' }));
  const posts = [];
  const wired = nasRoutes({ root: rootWith([file('a.mp4', 80 * 1024 * 1024, 0)]) });
  plain.__routes.push.apply(plain.__routes, wired.routes);
  plain.__routes.push(route(function (req) { return req.method === 'POST' && req.url.indexOf('drive/v1/task') !== -1; }, function (req) {
    posts.push(req.url);
    return ok(JSON.stringify({ task: { id: 't2' } }));
  }));
  const second = new plain.NasXunleiButton({
    position: { target: '#slot', where: 'afterend' },
    downloadLink: 'magnet:?xt=urn:btih:' + HASH
  }).mount();
  second.dispatchEvent(new plain.MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
  await new Promise(function (resolve) { setTimeout(resolve, 20); });
  assert.equal(wired.posts.length, 1);
  window.close();
  plain.close();
});

test('parallel probe returns the first usable origin, aborts the rest, and caches until failure', async function () {
  const window = createDom('https://missav.example/');
  function holdApp(req) {
    return Object.assign({ hold: true }, ok(appHtml(), req.url));
  }
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return Object.assign({ hold: true }, ok(portalHtml(['https://btsow.lat', 'https://btsow.com', 'https://btsow.example']), 'https://tellme.pw/btsow'));
  }));
  window.__routes.push(route(includes('https://btsow.garden/'), holdApp));
  window.__routes.push(route(includes('https://btsow.yachts/'), holdApp));
  window.__routes.push(route(includes('https://btsow.lat/'), holdApp));
  window.__routes.push(route(includes('https://btsow.com/'), holdApp));
  window.__routes.push(route(includes('https://btsow.live/'), function () {
    return Object.assign({ hold: true }, ok('<div class="tm-page"></div>', 'https://tellme.pw/btsow'));
  }));
  window.__routes.push(route(includes('https://btsow.example/'), holdApp));

  const pending = window.BtsowCold.searchUrl('SSIS-001');
  function byHost(host) {
    return window.__requests.filter(function (req) { return req.url.indexOf(host) !== -1; });
  }
  assert.ok(byHost('tellme.pw').length >= 1);
  assert.equal(byHost('https://btsow.garden/').length, 1);
  assert.equal(byHost('https://btsow.yachts/').length, 1);
  assert.equal(byHost('https://btsow.lat/').length, 1);
  assert.equal(byHost('https://btsow.com/').length, 1);
  assert.equal(byHost('https://btsow.live/').length, 1);
  assert.equal(byHost('btsow.example').length, 0);
  byHost('https://btsow.com/')[0].release();
  assert.equal(await pending, 'https://btsow.com/search/SSIS-001');
  assert.equal(byHost('https://btsow.garden/')[0].aborted, true);
  assert.equal(byHost('https://btsow.yachts/')[0].aborted, true);
  assert.equal(byHost('https://btsow.lat/')[0].aborted, true);
  assert.equal(byHost('https://btsow.live/')[0].aborted, true);
  assert.equal(byHost('https://btsow.garden/')[0].loaded, undefined);
  assert.equal(byHost('https://btsow.yachts/')[0].loaded, undefined);
  assert.equal(byHost('https://btsow.lat/')[0].loaded, undefined);
  assert.equal(byHost('https://btsow.live/')[0].loaded, undefined);
  assert.ok(!byHost('tellme.pw')[0].aborted);
  assert.equal(byHost('tellme.pw')[0].loaded, undefined);
  assert.equal(byHost('btsow.example').length, 0);

  const before = window.__requests.length;
  window.GM_setValue('btsow_origin', JSON.stringify({ origin: 'https://btsow.com', at: 1 }));
  window.GM_setValue('btsow_official_hosts', JSON.stringify({ hosts: ['btsow.com'], at: Date.now() }));
  assert.equal(await window.BtsowCold.searchUrl('SSIS-002'), 'https://btsow.com/search/SSIS-002');
  assert.equal(window.__requests.length, before);

  window.__routes.length = 0;
  window.__routes.push(route(includes('tellme.pw/btsow'), function () {
    return ok(portalHtml(['https://btsow.lat']), 'https://tellme.pw/btsow');
  }));
  window.__routes.push(route(includes('https://btsow.garden/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.yachts/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.com/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.live/'), function () { return { via: 'error' }; }));
  window.__routes.push(route(includes('https://btsow.lat/'), function (req) { return ok(appHtml(), req.url); }));
  assert.equal(await window.resolveAvailableBtsowOrigin({ failedOrigin: 'https://btsow.com' }), 'https://btsow.lat');
  assert.equal(await window.BtsowCold.searchUrl('SSIS-003'), 'https://btsow.lat/search/SSIS-003');
  window.close();
});

test('settings accept an ordered list with IPv6 and keep a legacy single IP', async function () {
  const window = createDom('https://btsow.lat/settings');
  window.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.144.0.1', user: 'me', pass: 'pw' }));
  window.NasXunleiButton.openSettings();
  const area = window.document.querySelector('[data-f="ips"]');
  assert.equal(area.value, '10.144.0.1');
  area.value = '10.1.1.1\n[2001:DB8::8]\nhttp://10.4.4.4:2345/webman\n10.1.1.1';
  window.document.querySelector('[data-f="user"]').value = 'me';
  window.document.querySelector('[data-f="pass"]').value = 'secret';
  window.document.querySelector('[data-a="save"]').click();
  await new Promise(function (resolve) { setTimeout(resolve, 0); });
  assert.equal(window.document.getElementById('nasxl-nas-dialog'), null);
  const cfg = window.NasXunleiButton.getConfig();
  const ips = ['10.1.1.1', '2001:db8::8', '10.4.4.4'];
  assert.deepEqual(list(cfg.ips), ips);
  assert.equal(cfg.ip, '10.1.1.1');
  assert.equal(cfg.user, 'me');
  assert.equal(cfg.pass, 'secret');
  const stored = JSON.parse(window.GM_getValue('nas_cfg'));
  assert.equal(stored.ip, '10.1.1.1');
  assert.deepEqual(stored.ips, ips);
  assert.deepEqual(JSON.parse(window.localStorage.getItem('via-missav-nas_cfg')).ips, ips);
  window.close();
});

test('NAS submit fails over in order, brackets IPv6, and stops after the first accept', async function () {
  const MB = 1024 * 1024;
  const down = '10.1.1.1';
  const ipv6 = '2001:db8::44';
  const later = '10.9.9.9';
  let sawLaterDuringFirst = false;
  const window = createDom('https://btsow.lat/failover');
  window.GM_setValue('nas_cfg', JSON.stringify({
    ip: down,
    ips: [down, ipv6, later],
    user: 'me',
    pass: 'secret'
  }));
  window.__routes.push(route(function (req) { return req.url.indexOf(down) !== -1; }, function () {
    sawLaterDuringFirst = window.__requests.some(function (req) {
      return req.url.indexOf(ipv6) !== -1 || req.url.indexOf(later) !== -1;
    });
    return { via: 'error' };
  }));
  window.__routes.push(route(function (req) { return req.url.indexOf(later) !== -1; }, function () {
    return ok('should-not-run');
  }));
  const wired = nasRoutes({ root: rootWith([file('a.mp4', 80 * MB, 0)]) });
  window.__routes.push.apply(window.__routes, wired.routes);
  const result = await window.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH);
  assert.equal(sawLaterDuringFirst, false);
  assert.equal(result.status, 'ok');
  assert.equal(wired.posts.length, 1);
  assert.equal(wired.posts[0].params.url.indexOf('btih:' + HASH) !== -1, true);
  const taskUrl = window.__requests.filter(function (req) {
    return req.method === 'POST' && req.url.indexOf('drive/v1/task') !== -1 && req.url.indexOf('drive/v1/tasks') === -1;
  }).map(function (req) { return req.url; });
  assert.equal(taskUrl.length, 1);
  assert.equal(taskUrl[0].indexOf('http://[' + ipv6 + ']:2345/'), 0);
  assert.equal(window.__requests.some(function (req) { return req.url.indexOf(later) !== -1; }), false);

  const stop = createDom('https://btsow.lat/stop');
  stop.GM_setValue('nas_cfg', JSON.stringify({
    ips: ['10.8.8.1', '10.8.8.2'],
    user: 'me',
    pass: 'secret'
  }));
  const stopped = nasRoutes({ root: rootWith([file('a.mp4', 80 * MB, 0)]) });
  stop.__routes.push.apply(stop.__routes, stopped.routes);
  const accepted = await stop.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH);
  assert.equal(accepted.status, 'ok');
  assert.equal(stopped.posts.length, 1);
  assert.equal(stop.__requests.every(function (req) { return req.url.indexOf('10.8.8.1') !== -1; }), true);
  assert.equal(stop.__requests.some(function (req) { return req.url.indexOf('10.8.8.2') !== -1; }), false);

  const legacy = createDom('https://btsow.lat/legacy');
  legacy.GM_setValue('nas_cfg', JSON.stringify({ ip: '10.144.0.1', user: 'me', pass: 'secret' }));
  const legacyRoutes = nasRoutes({ root: rootWith([file('a.mp4', 80 * MB, 0)]) });
  legacy.__routes.push.apply(legacy.__routes, legacyRoutes.routes);
  const legacyResult = await legacy.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH);
  assert.equal(legacyResult.status, 'ok');
  assert.equal(legacy.__requests.every(function (req) { return req.url.indexOf('10.144.0.1') !== -1; }), true);
  assert.equal(legacy.__requests.some(function (req) { return req.url.indexOf('10.10.10.10') !== -1; }), false);

  const ambiguous = createDom('https://btsow.lat/ambiguous');
  ambiguous.GM_setValue('nas_cfg', JSON.stringify({
    ips: ['10.6.6.1', '10.6.6.2'],
    user: 'me',
    pass: 'secret'
  }));
  const ambiguousRoutes = nasRoutes({ root: rootWith([file('a.mp4', 80 * MB, 0)]) });
  ambiguous.__routes.unshift(route(function (req) {
    return req.method === 'POST' && req.url.indexOf('drive/v1/task') !== -1 && req.url.indexOf('drive/v1/tasks') === -1;
  }, function () {
    return { via: 'error' };
  }));
  ambiguous.__routes.push.apply(ambiguous.__routes, ambiguousRoutes.routes);
  await assert.rejects(ambiguous.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH), function (err) {
    assert.match(err.message, /不再尝试下一个地址/);
    return true;
  });
  assert.equal(ambiguous.__requests.some(function (req) { return req.url.indexOf('10.6.6.2') !== -1; }), false);
  assert.equal(ambiguousRoutes.posts.length, 0);

  const defaults = createDom('https://btsow.lat/defaults');
  defaults.GM_setValue('nas_cfg', JSON.stringify({ user: 'me', pass: 'secret' }));
  let sawSecondDuringFirst = false;
  defaults.__routes.push(route(function (req) { return req.url.indexOf('10.10.10.10') !== -1; }, function () {
    sawSecondDuringFirst = defaults.__requests.some(function (req) { return req.url.indexOf('10.144.0.1') !== -1; });
    return { via: 'error' };
  }));
  const defaultRoutes = nasRoutes({ root: rootWith([file('a.mp4', 80 * MB, 0)]) });
  defaults.__routes.push.apply(defaults.__routes, defaultRoutes.routes);
  const defaultResult = await defaults.NasXunleiButton.submit('magnet:?xt=urn:btih:' + HASH);
  assert.equal(sawSecondDuringFirst, false);
  assert.equal(defaultResult.status, 'ok');
  assert.equal(defaultRoutes.posts.length, 1);
  assert.equal(defaults.__requests.some(function (req) {
    return req.method === 'POST' && req.url.indexOf('http://10.144.0.1:2345/') === 0 && req.url.indexOf('drive/v1/tasks') === -1 && req.url.indexOf('drive/v1/task') !== -1;
  }), true);

  window.close();
  stop.close();
  legacy.close();
  ambiguous.close();
  defaults.close();
});
