'use strict'
const VER='2450fc1155fa0af8'
const PREFIX='quantgreen-reader-'
const CACHE=PREFIX+VER
const BASE=new URL('./',self.location.href)
const INDEX=BASE.href
const extra=['icon.png','icon-512.png','manifest.webmanifest'].map(s=>new URL(s,BASE).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
  if(BASE.pathname!=='/quantgreen/')throw Error('Unexpected scope')
  const r=await fetch(INDEX,{cache:'reload',credentials:'omit'})
  if(!r.ok||!(await r.clone().text()).includes('<meta name="quantgreen-version" content="'+VER+'">'))throw Error('New version unavailable')
  const c=await caches.open(CACHE)
  await c.put(INDEX,r)
  await Promise.all(extra.map(async url=>{
    try{const asset=await fetch(url,{cache:'reload',credentials:'omit'});if(asset.ok)await c.put(url,asset)}catch(_){}
  }))
  await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const old=(await caches.keys()).filter(k=>k.startsWith(PREFIX)&&k!==CACHE)
  await Promise.all(old.map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if(e.request.method!=='GET'||u.origin!==BASE.origin||!u.pathname.startsWith(BASE.pathname))return
  const path=u.pathname.slice(BASE.pathname.length)
  const key=path===''||path==='index.html'?INDEX:u.origin+u.pathname
  if(key!==INDEX&&!extra.includes(key))return
  e.respondWith((async()=>{
    const c=await caches.open(CACHE)
    const saved=await c.match(key)
    if(saved)return saved
    const r=await fetch(e.request)
    if(r.ok&&(key!==INDEX||(await r.clone().text()).includes('<meta name="quantgreen-version" content="'+VER+'">')))await c.put(key,r.clone())
    return r
  })())
})
