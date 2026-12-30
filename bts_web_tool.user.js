// ==UserScript==
// @name         bts_web_tool
// @name:zh-CN   bts_web_tool
// @namespace    https://btsow.live/
// @version      2.4.7
// @updateURL    https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/bts_web_tool.user.js
// @downloadURL  https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/bts_web_tool.user.js
// @description  Cold layout for official BTSOW search sites (SPA and Classic). Send a search result or the detail page to the NAS Xunlei engine.
// @description:zh-CN  给 BTSOW 官方搜索站（SPA / Classic 两套 UI）套上性冷淡排版。搜索结果用下载图标把磁力发给 NAS 迅雷，详情页也可以发送。
// @match        *://btsow.garden/*
// @match        *://*.btsow.garden/*
// @match        *://btsow.yachts/*
// @match        *://*.btsow.yachts/*
// @match        *://btsow.lat/*
// @match        *://*.btsow.lat/*
// @match        *://btsow.com/*
// @match        *://*.btsow.com/*
// @match        *://btsow.live/*
// @match        *://*.btsow.live/*
// @match        *://bt1.btsow.me/*
// @match        *://*.bt1.btsow.me/*
// @match        *://bt2.btsow.me/*
// @match        *://*.bt2.btsow.me/*
// @match        *://*.btsow.me/*
// @match        *://so2.btsow.top/*
// @match        *://*.so2.btsow.top/*
// @match        *://*.btsow.top/*
// @match        *://btsow.top/*
// @require      https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/nas-xunlei-button.lib.js
// @require      https://raw.githubusercontent.com/Elijah-Neverdie/bts_web_tool/main/lib/btsow-cold.lib.js
// @run-at       document-start
// @noframes
// @connect      10.10.10.10
// @connect      10.144.0.1
// @connect      tellme.pw
// @connect      btsow.icu
// @connect      btsow.garden
// @connect      *.btsow.garden
// @connect      btsow.yachts
// @connect      *.btsow.yachts
// @connect      btsow.lat
// @connect      btsow.com
// @connect      btsow.live
// @connect      bt1.btsow.me
// @connect      bt2.btsow.me
// @connect      so2.btsow.top
// @connect      *.btsow.top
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
