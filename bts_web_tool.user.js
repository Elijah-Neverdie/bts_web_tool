// ==UserScript==
// @name         bts_web_tool
// @name:zh-CN   bts_web_tool
// @namespace    https://btsow.live/
// @version      2.1.0
// @updateURL    https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/bts_web_tool.user.js
// @downloadURL  https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/bts_web_tool.user.js
// @description  Cold layout for official BTSOW search sites. Copy magnets, and send a search result or the detail page to the NAS Xunlei engine.
// @description:zh-CN  给 BTSOW 官方搜索站套上性冷淡排版。可以复制磁力，也可以从搜索结果或详情页把磁力发给 NAS 迅雷。
// @match        *://btsow.lat/*
// @match        *://*.btsow.lat/*
// @match        *://btsow.com/*
// @match        *://*.btsow.com/*
// @match        *://btsow.live/*
// @match        *://*.btsow.live/*
// @require      https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/nas-xunlei-button.lib.js
// @require      https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/btsow-cold.lib.js
// @run-at       document-start
// @noframes
// @connect      10.10.10.10
// @connect      10.144.0.1
// @connect      tellme.pw
// @connect      btsow.lat
// @connect      btsow.com
// @connect      btsow.live
// @connect      *
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_openInTab
// ==/UserScript==

(function () {
  'use strict';
  if (window.top !== window) return;
  if (typeof startBtsow === 'function') startBtsow();
})();
