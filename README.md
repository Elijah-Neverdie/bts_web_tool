# bts_web_tool

给 BTSOW 官方搜索站用的 Violentmonkey / Tampermonkey 脚本，版本 **2.1.0**。

安装地址：

https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/bts_web_tool.user.js

页面会改成性冷淡排版，搜索结果可以复制磁力，也可以直接 **Download To Nas**。详情页在 “Open with BT Client” 右侧仍有同一个按钮。下载走 NAS 迅雷（cnk3x/xunlei，端口 2345）的 HTTP 接口，不再打开后台迅雷网页当工人。

Via 脚本不要 `@require` 这个 `.user.js`。只要下面两个库。

## 官方域名

防走失页是 https://tellme.pw/btsow 。脚本启动后会读取里面的 `.tm-links`，把列出的主机当成 BTSOW 搜索站。2026-12-07 这一页只有：

- https://btsow.lat （正在提供搜索；首页和 `/search/...` 都是带 `/res/js/bts.min.js` 的应用）
- https://btsow.com （会跳到 https://btsow.lat/ ，搜索路径不会留下来）

https://btsow.live/ 目前会跳到防走失页，所以它是目录，不是搜索源。脚本仍然匹配它，以免以后重新拿来做搜索站。不会匹配防走失页本身，也不会加入 tellme.pw 上没有的第三方镜像。

`@match` 覆盖这三个域名和它们的子域名。之后防走失页如果多了一个新域名，`BtsowCold.isHost()` 会在刷新列表后认出来；油猴脚本要在那个域名上自动运行，还得给 `@match` 加一行。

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
  className: 'nasxl-btn--row', // 可选，追加在 nasxl-btn 后面
  position: { target: elementOrSelector, where: 'afterend' }, // 可不传
  downloadLink: 'magnet:?xt=urn:btih:...' // 或 function () { return magnet; }
}).mount();

NasXunleiButton.openSettings();
NasXunleiButton.getConfig(); // { ip, user, pass }
NasXunleiButton.submit(magnet); // Promise<{ status, message, progress, task, line }>
```

不传 `position` 时，`mount()` 只创建按钮，调用方自己插入。`status` 是 `ok`、`exists` 或 `skipped`。

账号存在 GM 键 `nas_cfg`（`{"ip","user","pass"}`）。GM 读不到时用 localStorage 键 `via-missav-nas_cfg`，保存时两边都写。IP 留空会在 `10.10.10.10` 和 `10.144.0.1` 里选延迟更低的。下载目录固定是「迅雷测试」。

只下载视频：`txt` / `url` / `nfo` / `lnk` 视为迅雷默认不勾选。视频体积不到默认勾选总大小的 45% 就跳过。视频都小于 50MB 时下载默认勾选的全部文件。否则去掉非视频，以及不足最大视频 10% 的小片。提交前按磁力 btih 查重，已有任务就显示当前进度。

Via 会把 401 这类非 2xx 放进 `onerror`。请求只要带了状态码，就按响应处理，不当成网络失败。

点击下载。右键或长按打开设置。Ctrl / Command + 点击在有 `GM_openInTab` 时打开 NAS 迅雷网页。

### BTSOW 排版和可用域名

https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/btsow-cold.lib.js

```js
// @require  https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/btsow-cold.lib.js
// @grant    GM_xmlhttpRequest
// @grant    GM_getValue
// @grant    GM_setValue
// @connect  tellme.pw
// @connect  btsow.lat
// @connect  btsow.com
// @connect  btsow.live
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

`resolveAvailableBtsowOrigin()` 的顺序：

1. GM 键 `btsow_origin` 还在 12 小时内就直接用。没有 GM 时读 localStorage 键 `via-missav-btsow_origin`。
2. 否则请求 https://tellme.pw/btsow ，解析 `.tm-links` 里的链接，再按这个列表加上内置的 `btsow.lat`、`btsow.com`、`btsow.live` 逐个探测 `https://主机/search/btsow`。
3. 页面里要有 `bts.min.js`（或 `bts-site-index`），并且最终主机不是 `tellme.pw`。脚本会读 `finalUrl` / `responseURL`。如果引擎不跟随跳转，就看 `Location` 再探测下一跳。`btsow.com` 这种别名会得到跳转之后真正的源站，而不是别名本身。
4. 把选中的源站写回缓存。
5. 以后打开失败时调用 `resolveAvailableBtsowOrigin({ failedOrigin: origin })`，丢掉这个缓存并重新探测。

官方主机列表单独存在 GM 键 `btsow_official_hosts`（localStorage 键 `via-missav-btsow_official_hosts`）。`isHost()` 对内置三个域名、它们的子域名，以及列表里的主机都返回 true。`tellme.pw` 返回 false。

搜索结果标题左侧是 “Download To Nas”，右侧仍是 “复制”。行内按钮用冷排版里的小尺寸，点击只提交该行磁力。

## Via 里打开搜索

MissAV 的 “BTSOW” 按钮不要再写死 `https://btsow.live/search/` + 番号。番号页和 BTSOW 页可以共用这两个库：

```js
BtsowCold.searchUrl(code).then(function (url) {
  // 打开 url
}, function () {
  // 没有可用搜索站
});

// 打开后如果落在防走失页或不是搜索应用：
resolveAvailableBtsowOrigin({ failedOrigin: origin }).then(function (next) {
  // 用 next + '/search/' + encodeURIComponent(code) 再开一次
});
```

NAS 设置继续用 `nas_cfg`。MissAV 磁力列表上的按钮用 `new NasXunleiButton({ downloadLink: magnet }).mount()`，再插到自己的位置。
