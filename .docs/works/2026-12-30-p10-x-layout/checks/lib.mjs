import { chromium } from 'playwright-core';
import fs from 'node:fs';
export const DIR = '/private/tmp/claude-502/s/343004394686/scratchpad/verify';
export const FE = 'http://localhost:3000', BE = 'http://localhost:4000';
export const EMAIL = { long: 'u0000000064@example.com', little: 'u0000000787@example.com', admin: 'demo-admin@example.com' };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function login(who) {
  const r = await fetch(`${BE}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: EMAIL[who], password: 'password' }) });
  if (r.status !== 200) throw new Error(`login ${who} ${r.status}`);
  return r.headers.getSetCookie().find((c) => c.startsWith('breadit_session=')).split(';')[0].split('=').slice(1).join('=');
}
export const cookies = () => JSON.parse(fs.readFileSync(`${DIR}/cookies.json`, 'utf8'));
export const seed = () => JSON.parse(fs.readFileSync(`${DIR}/seed.json`, 'utf8'));
export async function call(cookie, method, path, body) {
  const fd = body instanceof FormData;
  const r = await fetch(BE + path, { method, headers: { cookie: `breadit_session=${cookie}`, ...(body && !fd ? { 'content-type': 'application/json' } : {}) }, body: body ? (fd ? body : JSON.stringify(body)) : undefined });
  const t = await r.text(); if (r.status >= 400) console.log('!!', method, path, r.status, t.slice(0, 160));
  try { return JSON.parse(t); } catch { return t; }
}
export const launch = () => chromium.launch({ channel: 'chrome', headless: !process.env.WINDOWS });
export async function ctx(b, who, o = {}) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o });
  if (who) await c.addCookies([{ name: 'breadit_session', value: cookies()[who], domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax' }]);
  return c;
}
export function watch(p) { const l = []; p.on('console', (m) => { if (m.type() === 'error') l.push(m.text().slice(0, 260)); }); p.on('pageerror', (e) => { l.push('PAGEERROR ' + String(e).slice(0, 260)); if (!/#418/.test(String(e))) console.log('STACK', p.url(), String(e.stack).slice(0, 700)); }); return l; }
export const settle = async (p, ms = 350) => { await p.waitForLoadState('load'); await sleep(ms); };
let bad = 0; export const failed = () => bad;
export function check(id, name, ok, info = '') { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${name}${info !== '' ? ' | ' + info : ''}`); }
export const over = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
export const box = (p, sel) => p.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; }, sel);
// Share of an element that a person can really see: inside the window and inside every clipping parent.
export const seen = (p, sel, text) => p.evaluate(([s, tx]) => { const e = [...document.querySelectorAll(s)].find((x) => x.getBoundingClientRect().width > 0 && (!tx || x.textContent.trim() === tx)); if (!e) return -1; const r = e.getBoundingClientRect(); let L = Math.max(0, r.left), T = Math.max(0, r.top), R = Math.min(document.documentElement.clientWidth, r.right), B = Math.min(innerHeight, r.bottom); for (let q = e.parentElement; q; q = q.parentElement) { const c = getComputedStyle(q); if (c.overflowX !== 'visible' || c.overflowY !== 'visible') { const k = q.getBoundingClientRect(); L = Math.max(L, k.left); R = Math.min(R, k.right); T = Math.max(T, k.top); B = Math.min(B, k.bottom); } } const a = Math.max(0, R - L) * Math.max(0, B - T); return Math.round((100 * a) / (r.width * r.height)); }, [sel, text]);
