import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const base = process.env.TEST_FRONTEND_URL || "http://localhost:3001";
if (!["localhost", "127.0.0.1"].includes(new URL(base).hostname)) throw new Error("Usare soltanto il frontend locale.");
const target = await (await fetch("http://localhost:9224/json/new?about:blank", { method: "PUT" })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let sequence = 0;
const pending = new Map();
const browserErrors = [];
socket.onmessage = ({ data }) => {
  const message = JSON.parse(data);
  if (message.id) {
    const request = pending.get(message.id); if (!request) return; pending.delete(message.id);
    if (message.error) request.reject(new Error(JSON.stringify(message.error))); else request.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") browserErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
};
const call = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
  setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error(`CDP timeout: ${method}`)); } }, 30000).unref();
});
async function evaluate(expression) {
  const result = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function wait(expression, label) {
  const start = Date.now();
  while (Date.now() - start < 30000) { if (await evaluate(`!!(${expression})`)) return; await new Promise((resolve) => setTimeout(resolve, 150)); }
  throw new Error(`Attesa scaduta: ${label}\n${await evaluate("document.body.innerText.slice(-3500)")}`);
}
async function go(path) { await call("Page.navigate", { url: base + path }); await wait("document.readyState === 'complete'", path); }
async function click(text) {
  const clicked = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim().startsWith(${JSON.stringify(text)}));if(!b||b.disabled)return false;b.click();return true})()`);
  assert.ok(clicked, `Pulsante non disponibile: ${text}`);
}
function pass(text) { console.log(`PASS ${text}`); }
async function pick(label,option){await evaluate(`(()=>{const e=[...document.querySelectorAll('button[role=combobox]')].find(e=>e.firstElementChild.textContent===${JSON.stringify(label)});if(!e)throw Error('Menu non trovato');e.click()})()`);await wait("document.querySelector('[role=listbox]')",'menu');await evaluate(`(()=>{const e=[...document.querySelectorAll('[role=option]')].find(e=>e.textContent===${JSON.stringify(option)});if(!e)throw Error('Opzione non trovata');e.click()})()`);}
async function step(label){await evaluate(`(()=>{const e=[...document.querySelectorAll('[role=dialog] button')].find(e=>e.getAttribute('aria-label')===${JSON.stringify(label)});if(!e||e.disabled)throw Error('Contatore non disponibile');e.click()})()`);}
try {
 await call('Page.enable');await call('Runtime.enable');await call('Network.setCookie',{name:'queen-language',value:'it',url:base});await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await go('/');await wait("document.querySelector('[data-guest-selector] button') && Object.keys(document.querySelector('[data-guest-selector] button')).some(k=>k.startsWith('__reactProps'))",'ricerca idratata');
 await pick('Numero di stelle','5 stelle');await pick('Tipo di offerta','Solo soggiorno');
 await evaluate("document.querySelector('[data-guest-selector] button').click()");await wait("document.querySelector('[role=dialog]')",'ospiti');
 await step('Camere +');
 await wait("document.querySelectorAll('[role=dialog] section').length===2",'due camere');
 await wait("[...document.querySelectorAll('[role=dialog] button')].some(e=>e.getAttribute('aria-label')==='Bambini +'&&!e.disabled)",'regole età');
 await step('Bambini +');
 await click('Cerca');
 await wait("document.body.innerText.includes('Seleziona l’età di ogni bambino.')",'età obbligatoria');
 assert.ok(await evaluate("location.pathname==='/'"));
 await pick('Età bambino 1','6 anni');await click('Fatto');
 assert.ok(await evaluate("JSON.parse(document.querySelector('input[name=rooms]').value).length===2"));
 await click('Cerca');await wait("location.pathname==='/pacchetti'&&document.querySelector('article')",'risultati');
 assert.ok(await evaluate("new URLSearchParams(location.search).get('stars')==='5'"));
 const query=await evaluate("new URLSearchParams(location.search).get('rooms')");const rooms=JSON.parse(query);assert.equal(rooms.length,2);assert.deepEqual(rooms[0].children,[6]);assert.equal(rooms[1].adults,2);
 pass('stelle, due camere, adulti ed età bambino conservati nei risultati');
 const response=await fetch(base+'/api/packages?type=hotel_only&stars=5&rooms='+encodeURIComponent(query));const payload=await response.json();assert.equal(response.status,200);assert.ok(payload.data.length);assert.ok(payload.data.every(product=>product.hotel.stars===5));
 const wrong=await fetch(base+'/api/packages?stars=8');assert.equal(wrong.status,422);
 pass('filtro stelle effettivo e valore non valido rifiutato');
 await evaluate("[...document.querySelectorAll('article a')].find(e=>e.textContent==='Prenota').click()");await wait("document.querySelectorAll('[data-room-id]').length===2",'camere precompilate');
 assert.deepEqual(await evaluate("[...document.querySelectorAll('[data-room-id]')].map(e=>e.querySelectorAll('input[type=date]').length)"),[3,2]);
 assert.ok(await evaluate("[...document.querySelectorAll('[data-room-id] input[type=date]')].every(e=>e.value==='')"));
 assert.ok(await evaluate("document.body.innerText.includes('6 anni nella ricerca')"));
 pass('prenotazione: due camere e cinque persone, nessuna nascita inventata');
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await go('/');await wait("document.querySelector('[data-guest-selector] button')&&Object.keys(document.querySelector('[data-guest-selector] button')).some(k=>k.startsWith('__reactProps'))",'mobile idratato');
 await evaluate("document.querySelector('[data-guest-selector] button').click()");await wait("document.querySelector('[role=dialog]')",'pannello mobile');
 assert.ok(await evaluate("(()=>{const r=document.querySelector('[role=dialog]').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight+1})()"));
 assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
 await step('Camere +');await step('Camere +');await step('Camere +');
 assert.ok(await evaluate("[...document.querySelectorAll('[role=dialog] button')].find(e=>e.getAttribute('aria-label')==='Camere +').disabled"));
 await click('Fatto');
 await call('Network.setCookie',{name:'queen-language',value:'en',url:base});await go('/');await wait("document.documentElement.lang==='en'&&document.body.textContent.includes('Rooms and guests')",'inglese');
 await pick('Hotel stars','5 stars');
 await evaluate("document.querySelector('[data-guest-selector] button').click()");await wait("document.body.innerText.includes('Number of rooms and guests')",'pannello inglese');
 await wait("document.body.innerText.includes('Adults (18+)')",'regole età inglesi caricate');
 pass('mobile, limite quattro camere e selettori in inglese verificati');
 assert.deepEqual(browserErrors,[]);pass('nessun errore JavaScript; nessuna pratica o email creata');
} finally {await call('Page.close').catch(()=>{});socket.close();}
