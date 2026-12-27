const CACHE='notice-mobile-v14-20261223-prepublish-plan';
const FILES=['./index.html','./manifest.webmanifest','./icon.png'];
const urls=FILES.map(name=>new URL(name,self.registration.scope).href);
async function refresh(cache,url){
 const response=await fetch(url,{cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error('unavailable');
 if(url===urls[0]){
  const html=await response.clone().text();
  if(!html.includes('function loadEditorDay(')||!html.includes('notice-board-connection-v1'))throw Error('invalid editor');
 }else if(url===urls[1]){
  if(!(await response.clone().json()).start_url)throw Error('invalid manifest');
 }else if(!response.headers.get('content-type')?.startsWith('image/'))throw Error('invalid icon');
 await cache.put(url,response.clone()).catch(()=>{});
 return response;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await refresh(cache,urls[0]);
 if(!await cache.match(urls[0]))throw Error('editor not cached');
 await Promise.allSettled(urls.slice(1).map(url=>refresh(cache,url)));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('notice-mobile-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url);
 url.search='';
 const key=url.href===self.registration.scope?urls[0]:url.href;
 if(!urls.includes(key))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{return await refresh(cache,key);}
  catch{return await cache.match(key)||Response.error();}
 })());
});
