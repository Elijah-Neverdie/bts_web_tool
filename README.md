# bts_web_tool

给 BTSOW 官方搜索站用的 Violentmonkey / Tampermonkey 脚本，版本 **2.4.7**。

安装地址：

https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/bts_web_tool.user.js

页面会改成性冷淡排版，同时支持两套官方 UI：

- **SPA（Quasar）**：`btsow.garden` / `yachts` / `lat` / `com` / `live` 等，页面有 `bts.min.js`
- **Classic（Bootstrap）**：`bt1.btsow.me` / `bt2.btsow.me` 是 iframe 外壳，真实应用在 `so2.btsow.top`（以及同类 `*.btsow.top`）。打开外壳时会跳到 iframe 里的源站再套样式和按钮

搜索结果左侧是一个下载图标，点一下就把该行磁力发给 NAS 迅雷，不打开详情页。搜索结果上没有复制按钮。详情页在 “Open with BT Client” 右侧仍是文字按钮 “Download To Nas”。下载走 NAS 迅雷（cnk3x/xunlei，端口 2345）的 HTTP 接口，不再打开后台迅雷网页当工人。

Via 脚本不要 `@require` 这个 `.user.js`。只要下面两个库。

## 官方域名

防走失页是 https://tellme.pw/btsow ，并同时参考 https://btsow.icu/ 。内置候选：

- SPA：`btsow.garden`、`btsow.yachts`、`btsow.lat`、`btsow.com`、`btsow.live`
- Classic：`bt1.btsow.me`、`bt2.btsow.me`、`so2.btsow.top`

探测一开始就并行进行，不必先等防走失页。探测到 iframe 外壳时，会继续探测外壳里的真实源站。可用的源站必须真的在提供搜索应用（SPA：`bts.min.js` / `bts-site-index`；Classic：`magnet/detail/hash`、`#magnetOpen` 或 `$APP_VIEW_URL`），并且最终主机不是 `tellme.pw` / `btsow.icu`。第一个确认可用的源站胜出，其余探测会中止。成功的源站会缓存下来，一直用到它真的失败；失败后再丢掉缓存，重新并行探测。不再按 12 小时过期。

`@match` 覆盖上述域名和它们的子域名（含 `*.btsow.me`、`*.btsow.top`）。第一次打开这些域名就会套上性冷淡排版，不必先等防走失页写进缓存。之后防走失页如果多了一个新域名，`BtsowCold.isHost()` 会在刷新列表后认出来；油猴脚本要在那个域名上自动运行，还得给 `@match` 加一行。

## 库

两个文件都是普通 JavaScript，不是用户脚本。

### NAS 迅雷按钮

https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/nas-xunlei-button.lib.js

宿主需要：

```js
// @require  https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/nas-xunlei-button.lib.js
// @grant    GM_xmlhttpRequest
// @grant    GM_getValue
// @grant    GM_setValue
// @grant    GM_openInTab
// @connect  10.10.10.10
// @connect  10.144.0.1
// @connect  *
```

`GM_openInTab` 可以不给。没有它时，Ctrl / Command + 点击会改成直接下载，而不是报错。

```js
var btn = new NasXunleiButton({
  name: 'Download To Nas',
  color: '#1c1b19',
  size: 'medium', // small | medium | large，或 { minHeight, fontSize, padding, margin }
  icon: true, // 可选。只显示下载图标，aria-label 和 title 仍是 name
  className: 'nasxl-btn--row', // 可选，追加在 nasxl-btn 后面
  position: { target: elementOrSelector, where: 'afterend' }, // 可不传
  downloadLink: 'magnet:?xt=urn:btih:...' // 或 function () { return magnet; }
}).mount();

NasXunleiButton.openSettings();
NasXunleiButton.getConfig(); // { ip, ips, user, pass }
NasXunleiButton.submit(magnet); // Promise<{ status, message, progress, task, line }>
```

不传 `position` 时，`mount()` 只创建按钮，调用方自己插入。`status` 是 `ok`、`exists` 或 `skipped`。

账号存在 GM 键 `nas_cfg`。GM 读不到时用 localStorage 键 `via-missav-nas_cfg`，保存时两边都写。新结构是 `{"ip","ips","user","pass"}`。`ips` 是按顺序尝试的地址列表，可以包含 IPv4 和 IPv6；请求 IPv6 时主机会写成 `[地址]`。`ip` 一直是列表的第一项，旧代码只读 `ip` 仍然能用。以前只存了 `{"ip","user","pass"}` 时，会把它当成只有一项的列表。

列表留空时，提交会按 `10.10.10.10`、`10.144.0.1` 的顺序试。默认值里没有公网 IPv6。脚本不能 ICMP ping，每个地址先对 2345 端口做一次短的 HTTP 连通性检查，通了再提交。一个地址不通就试下一个。某个地址已经接受这次提交（包括任务已存在，或按视频规则跳过）就停，不会把同一个磁力再排到下一个地址。创建请求已经发出但连接中断时也不再试下一个，避免重复排队。

下载目录固定是「迅雷测试」。

只下载视频：`txt` / `url` / `nfo` / `lnk` 视为迅雷默认不勾选。视频体积不到默认勾选总大小的 45% 就跳过。视频都小于 50MB 时下载默认勾选的全部文件。否则去掉非视频，以及不足最大视频 10% 的小片。提交前按磁力 btih 查重，已有任务就显示当前进度。

Via 会把 401 这类非 2xx 放进 `onerror`。请求只要带了状态码，就按响应处理，不当成网络失败。

点击下载。右键或长按打开设置。设置里每行一个地址，顺序就是故障转移的顺序。Ctrl / Command + 点击在有 `GM_openInTab` 时打开第一个已填地址的 NAS 迅雷网页。

### BTSOW 排版和可用域名

https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/btsow-cold.lib.js

```js
// @require  https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/btsow-cold.lib.js
// @grant    GM_xmlhttpRequest
// @grant    GM_getValue
// @grant    GM_setValue
// @connect  tellme.pw
// @connect  btsow.icu
// @connect  btsow.garden
// @connect  *.btsow.garden
// @connect  btsow.yachts
// @connect  *.btsow.yachts
// @connect  btsow.lat
// @connect  btsow.com
// @connect  btsow.live
// @connect  bt1.btsow.me
// @connect  bt2.btsow.me
// @connect  so2.btsow.top
// @connect  *.btsow.top
// @connect  *
```

```js
startBtsow();
// 或
BtsowCold.start({
  mountNas: function (anchor) { /* 详情页按钮；返回 false 稍后再试；传 false 关闭 */ },
  mountRowNas: function (title, getMagnet) { /* 搜索结果标题左侧；getMagnet() 返回该行磁力 */ }
});

BtsowCold.isHost(location.hostname);
BtsowCold.refreshOfficialHosts(); // Promise<string[]>，约 10 分钟内复用
BtsowCold.magnetFromAnchor(anchor);

resolveAvailableBtsowOrigin();
resolveAvailableBtsowOrigin({ force: true });
resolveAvailableBtsowOrigin({ failedOrigin: 'https://btsow.lat' });

BtsowCold.searchUrl('DAL-013'); // Promise，例如 https://btsow.lat/search/DAL-013
```

`resolveAvailableBtsowOrigin()` 和 `BtsowCold.searchUrl(code)` 走同一条路径：

1. GM 键 `btsow_origin` 里已经有成功过的源站就直接用，不看它存了多久。没有 GM 时读 localStorage 键 `via-missav-btsow_origin`。
2. 否则立刻并行探测内置的 SPA / Classic 候选，以及缓存里的官方主机。不等防走失页。
3. 同时请求 https://tellme.pw/btsow 与 https://btsow.icu/ 。新出现的官方主机会加入这一次竞速，但不会让已经成功的结果继续等。探测到 iframe 外壳时继续追真实源站。
4. 页面里要有 `bts.min.js`（或 `bts-site-index`），并且最终主机不是 `tellme.pw`。脚本会读 `finalUrl` / `responseURL`。如果引擎不跟随跳转，就看 `Location` 再探测下一跳。`btsow.com` 这种别名会得到跳转之后真正的源站。第一个确认可用的源站胜出，其余探测中止。
5. 把胜出的源站写回缓存。调用方发现它打不开时再传 `{ failedOrigin: origin }`，丢掉缓存并重新并行探测。

官方主机列表单独存在 GM 键 `btsow_official_hosts`（localStorage 键 `via-missav-btsow_official_hosts`）。`isHost()` 对内置 SPA 域名、Classic 主机、它们的子域名，以及列表里的主机都返回 true。`tellme.pw` 返回 false。

搜索结果标题左侧是下载图标，可访问名称和提示都是 “Download To Nas”。点击只提交该行磁力。没有复制按钮。

## Via 里打开搜索

MissAV 的 “BTSOW” 按钮不要再写死 `https://btsow.live/search/` + 番号。番号页和 BTSOW 页可以共用这两个库：

```js
BtsowCold.searchUrl(code).then(function (url) {
  // 打开 url。有缓存时直接用上次成功的源站。
}, function () {
  // 没有可用搜索站
});

// 打开后如果落在防走失页或不是搜索应用：
resolveAvailableBtsowOrigin({ failedOrigin: origin }).then(function (next) {
  // 用 next + '/search/' + encodeURIComponent(code) 再开一次
});
```

NAS 设置继续用 `nas_cfg` / `via-missav-nas_cfg`。只写了 `ip` 的旧配置仍然有效。MissAV 磁力列表上的按钮用 `new NasXunleiButton({ downloadLink: magnet }).mount()`，再插到自己的位置。Via 没有 `GM_addValueChangeListener`，这两个库都不依赖它。
