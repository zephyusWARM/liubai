'use strict';
// 漫遊發現：第一次打開這一頁才下載名單。
{
 const el=id=>document.getElementById(id);
 const link=(url,text)=>{const a=document.createElement('a');a.href=safeUrl(url);a.target='_blank';a.rel='noopener noreferrer';a.textContent=text;return a};
 const row=(...parts)=>{const li=document.createElement('li');li.append(...parts);return li};
 const muted=t=>{const s=document.createElement('span');s.className='muted';s.textContent=t;return s};
 const shown=u=>u.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'');
 const load=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json()};
 let sites=[],recent=[],limit=40,started=false;
 const showSites=(list,status)=>{el('wander-status').textContent=status;el('wander-list').replaceChildren(...list.map(u=>row(link(u,shown(u)))))};
 const draw=()=>{const pick=new Set();while(pick.size<Math.min(10,sites.length))pick.add(sites[Math.floor(Math.random()*sites.length)]);el('wander-search').value='';showSites([...pick],`從 ${sites.length.toLocaleString()} 個網站隨機抽出 ${pick.size} 個`)};
 const search=()=>{const q=el('wander-search').value.trim().toLowerCase();if(!q)return draw();const hit=sites.filter(u=>shown(u).toLowerCase().includes(q));showSites(hit.slice(0,60),hit.length?`${hit.length.toLocaleString()} 個網址符合${hit.length>60?'，先列 60 個':''}`:'沒有符合的網址。換個關鍵字試試。')};
 const showRecent=()=>{el('recent-list').replaceChildren(...recent.slice(0,limit).map(r=>row(link(r.url,r.title),muted(`${r.source} · ${r.date}`))));el('recent-more').hidden=recent.length<=limit};
 const start=()=>{if(started)return;started=true;
  load('smallweb.json').then(d=>{sites=d.sites;el('wander-draw').onclick=draw;el('wander-search').oninput=search;draw()}).catch(()=>{el('wander-status').textContent='網站名單暫時無法載入，請重新整理。'});
  load('recent.json').then(d=>{recent=d.items;el('recent-note').textContent=`從書架來源的公開訂閱源整理，${d.generated} 更新；成功讀到 ${d.feedsOk} / ${d.feedsTotal} 個。只列標題與連結，未經核讀。`;el('recent-more').onclick=()=>{limit+=40;showRecent()};showRecent()}).catch(()=>{el('recent-note').textContent='近期新作暫時無法載入。'});
 };
 document.addEventListener('viewchange',e=>{if(e.detail==='discover')start()});
 if(location.hash==='#discover')start();
}
