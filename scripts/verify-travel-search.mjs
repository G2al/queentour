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
async function fill(selector,value){await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);}
async function shot(name){await evaluate("Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))");const result=await call('Page.captureScreenshot',{format:'png'});writeFileSync('C:/Users/giomm/AppData/Local/Temp/'+name,Buffer.from(result.data,'base64'));}
try {
 await call('Page.enable');await call('Runtime.enable');await call('Network.setCookie',{name:'queen-language',value:'it',url:base});await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await go('/');await wait("document.querySelector('input[role=combobox]') && Object.keys(document.querySelector('input[role=combobox]')).some(k=>k.startsWith('__reactProps'))",'home idratata');
 await shot('queen-travel-home.png');
 await fill('input[role=combobox]','hur');
 await wait("document.querySelector('[role=option]')?.textContent.includes('Hurghada')",'suggerimento destinazione');
 await evaluate("document.querySelector('[role=option]').click()");
 await wait("document.querySelector('input[name=destination]').value==='hurghada'",'destinazione selezionata');
 await evaluate("[...document.querySelectorAll('button[role=combobox]')].find(e=>['Tipo di offerta','Offer type'].includes(e.firstElementChild.textContent)).click()");
 await wait("[...document.querySelectorAll('[role=option]')].some(e=>e.textContent.includes('Solo soggiorno'))",'categorie');
 await evaluate("[...document.querySelectorAll('[role=option]')].find(e=>e.textContent.includes('Solo soggiorno')).click()");
 await evaluate("document.querySelectorAll('input[role=combobox]')[1].focus();document.querySelectorAll('input[role=combobox]')[1].click()");
 await wait("[...document.querySelectorAll('[role=option]')].some(e=>e.textContent.includes('Resort'))",'suggerimento hotel');
 await evaluate("[...document.querySelectorAll('[role=option]')].find(e=>e.textContent.includes('Resort')).click()");
 await evaluate("document.querySelector('input[type=checkbox]').click()");
 await fill('input[name=check_in]','2027-02-01');await fill('input[name=check_out]','2027-02-08');
 await click('Cerca');
 await wait("location.pathname==='/pacchetti'&&document.querySelector('article')",'risultati');
 assert.ok(await evaluate("location.search.includes('destination=hurghada')&&location.search.includes('type=hotel_only')&&location.search.includes('search=')"));
 await shot('queen-travel-results.png');
 await click('Visualizza le foto');await wait("document.querySelector('dialog[open]')",'galleria');
 await evaluate("document.querySelector('dialog[open] button').click()");
 await evaluate("[...document.querySelectorAll('article a')].filter(e=>e.textContent==='Prenota').at(0).click()");
 await wait("location.pathname.includes('/pacchetti/')&&document.querySelector('[data-room-id]')",'camera prenotazione');
 assert.ok(await evaluate("location.search.includes('room_type=') && document.querySelectorAll('input[type=date]')[0].value==='2027-02-01' && document.querySelectorAll('input[type=date]')[1].value==='2027-02-08'"));
 pass('destinazione → categoria → hotel → risultati → foto → camera prenotazione');
 await evaluate("setTimeout(()=>{const e=document.querySelector('select[aria-label=\"Lingua / Language\"]');e.value='en';e.dispatchEvent(new Event('change',{bubbles:true}));},50)");await wait("document.documentElement.lang==='en'",'cambio lingua reale');await go('/');
 await wait("document.documentElement.lang==='en'&&document.body.innerText.includes('Your next journey starts here.')",'homepage inglese');
 assert.ok(await evaluate("document.querySelector('input[role=combobox]').placeholder==='Where would you like to go?'"));
 await evaluate("[...document.querySelectorAll('button[role=combobox]')].find(e=>['Tipo di offerta','Offer type'].includes(e.firstElementChild.textContent)).click()");
 await wait("[...document.querySelectorAll('[role=option]')].some(e=>e.textContent.includes('Hotel only'))",'categorie inglesi');
 await evaluate("[...document.querySelectorAll('button[role=combobox]')].find(e=>['Tipo di offerta','Offer type'].includes(e.firstElementChild.textContent)).click()");
 await go('/pacchetti');await wait("document.body.innerText.includes('Book now')",'catalogo inglese');
 await shot('queen-travel-en.png');
 pass('inglese persistente fra homepage, ricerca e catalogo');
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await go('/');await wait("document.querySelector('input[role=combobox]')",'home mobile');
 assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
 await shot('queen-travel-mobile.png');await go('/pacchetti');await wait("document.querySelector('article')",'catalogo mobile');
 assert.ok(await evaluate("document.documentElement.scrollWidth<=innerWidth+1"));
 pass('390px: homepage e risultati senza overflow');
 await call('Emulation.setDeviceMetricsOverride',{width:1000,height:900,deviceScaleFactor:1,mobile:false});await go('/');await wait("document.querySelector('button[aria-controls=mobile-navigation]')",'menu tablet');assert.ok(await evaluate("document.querySelector('button[aria-controls=mobile-navigation]').getBoundingClientRect().width>0"));pass('tablet: navigazione sempre accessibile');assert.deepEqual(browserErrors,[]);pass('nessun errore JavaScript; nessuna prenotazione o email creata');
} finally {await call('Page.close').catch(()=>{});socket.close();}
