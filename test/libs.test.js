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
    const respond = function () {
      if (!matched) {
        if (req.onerror) req.onerror({ status: 0 });
        return;
      }
      const result = matched.reply(req);
      if (result && result.via === 'error') {
        if (req.onerror) req.onerror(result);
        return;
      }
      if (req.onload) req.onload(result || { status: 200, responseText: '', finalUrl: req.url, responseHeaders: '' });
    };
    respond();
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
  ['btsow.lat', 'btsow.com', 'btsow.live', 'tellme.pw', '10.10.10.10', '10.144.0.1', 'GM_xmlhttpRequest', 'GM_getValue', 'GM_setValue', 'nas-xunlei-button.lib.js', 'btsow-cold.lib.js'].forEach(function (needle) {
    assert.equal(userSource.includes(needle), true, needle);
  });
  assert.match(userSource, /@version\s+2\.1\.0/);
  assert.match(nasSource, /resolveAvailableBtsowOrigin|NasXunleiButton/);
  assert.match(coldSource, /resolveAvailableBtsowOrigin/);
  assert.match(coldSource, /bts\.min\.js/);
});

test('isHost covers built-in domains and not unofficial mirrors', function () {
  const window = createDom('https://example.com/');
  assert.equal(window.BtsowCold.isHost('btsow.lat'), true);
  assert.equal(window.BtsowCold.isHost('www.btsow.lat'), true);
  assert.equal(window.BtsowCold.isHost('btsow.com'), true);
  assert.equal(window.BtsowCold.isHost('BTSOW.LIVE'), true);
  assert.equal(window.BtsowCold.isHost('tellme.pw'), false);
  assert.equal(window.BtsowCold.isHost('btsow.icu'), false);
  assert.equal(window.BtsowCold.isHost('btsow.lol'), false);
  assert.equal(window.BtsowCold.isHost('notbtsow.lat'), false);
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
  assert.equal(calls.some(function (url) { return url.indexOf('btsow.lat') !== -1; }), false);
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

test('search rows put Download To Nas on the left and keep copy', async function () {
  const html = [
    '<div class="data-list"><div class="data-row"><div>',
    '<a class="file" href="/magnet/detail/' + HASH_UPPER + '">Example Name</a>',
    '</div></div>',
    '<div class="data-row"><a class="mobile-row-link" href="/magnet/detail/' + HASH_UPPER + '"><span class="file">Mobile Name</span></a></div>',
    '</div>'
  ].join('');
  const window = createDom('https://btsow.lat/search/TEST', html);
  let copied = '';
  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: { writeText: function (text) { copied = text; return Promise.resolve(); } }
  });
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
  assert.equal(window.startBtsow(), true);
  await new Promise(function (resolve) { setTimeout(resolve, 0); });
  const rows = window.document.querySelectorAll('.data-row');
  const firstTitle = rows[0].querySelector('a.file');
  const firstNas = firstTitle.previousElementSibling;
  const firstCopy = firstTitle.nextElementSibling;
  assert.equal(firstNas.classList.contains('nasxl-btn'), true);
  assert.equal(firstNas.classList.contains('nasxl-btn--row'), true);
  assert.equal(firstNas.textContent, 'Download To Nas');
  assert.equal(firstCopy.className, 'cold-copy');
  assert.equal(window.document.documentElement.classList.contains('btsow-cold'), true);
  assert.ok(window.document.getElementById('btsow-cold-style'));
  firstCopy.click();
  await new Promise(function (resolve) { setTimeout(resolve, 0); });
  assert.equal(copied, 'magnet:?xt=urn:btih:' + HASH_UPPER + '&dn=Example%20Name');

  const mobile = rows[1].querySelector('a.mobile-row-link');
  assert.equal(mobile.previousElementSibling.classList.contains('nasxl-btn--row'), true);
  assert.equal(mobile.contains(mobile.previousElementSibling), false);
  assert.equal(mobile.nextElementSibling.className, 'cold-copy');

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
  assert.ok(skipped.document.querySelector('.cold-copy'));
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
