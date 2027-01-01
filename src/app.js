'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>{try{const x=new URL(u);return /^https?:$/.test(x.protocol)?x.href:'#'}catch{return '#'}};
const external=(u,t,cls='')=>`<a class="${cls}" href="${esc(safeUrl(u))}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
function factCheckNotes(a){
 const notes=Array.isArray(a.fact_checks)?a.fact_checks:[];
 if(!notes.length)return '';
 return '<details class="verification"><summary>查證旁註</summary>'+notes.map(n=>'<p>'+esc(n.claim)+'</p><p>'+esc(n.correction)+'</p><p>'+external(n.url,n.source_label)+'</p><p class="muted">'+esc(n.scope)+' · 核對日期：'+esc(n.checked_on)+'</p>').join('')+'</details>';
}
// Reader-only exercise notes are embedded metadata, never an extra request.
let experimentNotes=[];
try{const notes=JSON.parse($('#experiment-data')?.textContent||'[]');if(Array.isArray(notes))experimentNotes=notes}catch{}
function experimentForWork(a){return experimentNotes.find(n=>n.collection_work_id===a.id&&n.source_url===a.url)||null}
function experimentForDay(a){return experimentNotes.find(n=>n.source_url===a.url&&(!n.collection_work_id||allCollectionWorks().some(w=>w.id===n.collection_work_id&&w.url===n.source_url)))||null}
function experimentNote(n){
 if(!n)return '';
 const index=experimentNotes.indexOf(n);if(index<0)return '';
 return '<details class="experiment-note"><summary>閱讀旁記：'+esc(n.editorial_summary.heading)+'</summary><p>'+esc(n.editorial_summary.text)+'</p><p><span class="experiment-label">這次算出什麼</span>'+esc(n.actual_result)+'</p><p class="experiment-limit">'+esc(n.limits[0])+'</p><p class="experiment-status">算式／機制／模型練習 · 非實證重現'+(' · '+({qualified:'來源所列文字版本已保存、核讀',candidate:'來源為待確認候選',external:'來源未收入作品收藏',legacy_catalogue:'歷史目錄配對，保存資格未核對'}[n.admission_status]||'來源保存資格未確認'))+'</p><details class="experiment-assumptions"><summary>採用的假定與反例</summary><p>'+esc(n.assumptions)+'</p><p>'+esc(n.limits[1])+'</p></details><p class="experiment-link"><a href="research-notes.html#exercise-'+(index+1)+'">這則練習的完整札記與原作連結</a></p></details>';
}
const nonNative=l=>{const n={ja:'日文',fr:'法文',de:'德文',es:'西班牙文',ru:'俄文',pt:'葡萄牙文',pl:'波蘭文',ko:'韓文'}[l];return n?n+'原文，可用瀏覽器翻譯 · ':''};
const languageTag=l=>({English:'en','繁體中文':'zh-Hant'}[l]||(/^(en|es|fr|ja|pt|de|ru|pl|zh-Hant|zh-Hans)$/.test(l)?l:'und'));
const dayN=s=>Math.floor(Date.parse(s+'T00:00:00Z')/86400000), dayS=n=>new Date(n*86400000).toISOString().slice(0,10);
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
let data,queue,selected=today(),marks={};const storageKey='quiet-reader-feedback-v1';let storageOK=true;
let blindReading=true;const blindKey='quiet-reader-blind-v1';try{blindReading=localStorage.getItem(blindKey)!=='off'}catch{}
$('#blind-reading').checked=blindReading;$('#blind-reading').onchange=e=>{blindReading=!!e.target.checked;try{localStorage.setItem(blindKey,blindReading?'on':'off')}catch{}if(data)renderDay()};
try{marks=JSON.parse(localStorage.getItem(storageKey)||'{}');if(!marks||Array.isArray(marks)||typeof marks!=='object')marks={}}catch{storageOK=false;marks={}}
function focusReading(element){if(typeof element?.focus==='function'){element.setAttribute('tabindex','-1');element.focus({preventScroll:true})}}
function turnDay(){renderDay()}
function showView(id,moveFocus=false){if(!['today','library','collection','paths','optional','discover','about'].includes(id))id='today';document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==id);document.querySelectorAll('.nav').forEach(x=>{x.classList.toggle('active',x.dataset.view===id);x.setAttribute('aria-current',x.dataset.view===id?'page':'false')});history.replaceState(null,'','#'+id);document.dispatchEvent(new CustomEvent('viewchange',{detail:id}));if(moveFocus){const section=$('#'+id);focusReading(section?.querySelector?.('h1')||section);if(typeof window!=='undefined')window.scrollTo({top:0,behavior:'instant'})}}
document.querySelectorAll('.nav').forEach(x=>x.addEventListener('click',()=>showView(x.dataset.view,true)));$('.brand').onclick=()=>showView('today',true);

function cardCredits(a){
 const lines=[];
 if(a.contributors?.length)lines.push('製作署名：'+a.contributors.map(c=>(workRoles[c.role]||c.role)+'：'+c.name).join('；'));
 const repeatedAuthors=!a.verification_scope&&a.authors?.length&&a.contributors?.length&&a.contributors.every(c=>c.role==='author')&&JSON.stringify(a.contributors.map(c=>c.name))===JSON.stringify(a.authors);
 if(a.authors?.length&&!repeatedAuthors)lines.push('文章署名：'+a.authors.join('、'));
 if(a.coauthors?.length)lines.push('共同作者：'+a.coauthors.join('、'));
 if(a.research_credit)lines.push('研究／實作貢獻：'+(Array.isArray(a.research_credit)?a.research_credit.join('、'):a.research_credit));
 if(a.authorship_note)lines.push(a.authorship_note);
 if(a.editor_credit||a.editorial_credit)lines.push('編輯：'+(a.editor_credit||a.editorial_credit));
 if(a.date_note)lines.push(a.date_note);
 if(a.reading_minutes_basis)lines.push(a.reading_minutes_basis);
 if(a.reading_minutes_note)lines.push(a.reading_minutes_note);
 if(a.numeric_note)lines.push(a.numeric_note);
 return lines.map(t=>'<p>'+esc(t)+'</p>').join('');
}
function qualificationNote(a){
 if(!a.verification_status)return '';
 if(a.verification_status==='reviewed_2027')return '<div class="qualification-note"><p>2027 新選 · 已讀全文，並由另一位評審獨立複讀 · '+esc(a.verification_checked_on)+'</p><details><summary>閱讀範圍與最強反駁</summary><p>'+esc(a.vetted_scope_note)+'</p>'+(a.objection?'<p>最強反駁：'+esc(a.objection)+'</p>':'')+'</details></div>';
 const verified=a.verification_status==='retained_text_scope_verified';
 const label=verified?(a.admission_status==='calendar_only'?'日選文字範圍已核對（不計收藏數）':'所列文字版本已保存、核讀'):(a.verification_status==='retention_version_pending'?'候選：原選文保存版本仍待核對':a.verification_status==='retention_scope_pending'?'候選：串文保存／閱讀範圍仍待補齊':a.verification_status==='retention_pending'?'候選：保存／閱讀範圍仍待補齊':'原文保存狀態未確認');
 return '<div class="qualification-note"><p>'+esc(label)+' · 狀態核對 '+esc(a.verification_checked_on)+'</p><details><summary>目前核對範圍與限制</summary><p>'+esc(a.vetted_scope_note)+'</p></details></div>';
}
function allCollectionWorks(){return [...(data?.collection?.entries||[]),...(data?.collection?.candidates||[])]}
function currentQualifiedFallback(a){
 if(a.id!=='tech-20'||a.url!=='https://danluu.com/corrections/'||a.admission_status!=='candidate')return '';
 const w=data.collection?.entries.find(w=>w.id==='article-42a51e67582b'&&w.title==='書裡沒有寫到的故事--七千元的房間'&&w.url==='https://matters.town/a/nmgljqjcpgq9'&&w.admission_status==='qualified'&&w.verification_status==='retained_text_scope_verified');
 return w?'<p><button class="secondary" data-daily-work="'+esc(w.id)+'">核讀備選：'+esc(w.title)+'</button></p>':'';
}
function sharedCommentaryLink(a){
 const w=data.collection?.entries.find(w=>w.id===a.commentary_work_id&&w.url===a.url&&w.title===a.title&&w.admission_status==='qualified');
 return w?'<p>本篇沿用作品收藏中已列出的導引、限制與讀後問題。</p><button class="secondary" data-commentary-work="'+esc(w.id)+'">查看既有導引與限制</button>':'<p>既有導引暫時無法載入。</p>';
}
function renderDay(){
 $('#reading-date').max=today();$('#reading-date').value=selected;$('#prev').disabled=dayN(selected)<=dayN(data.startDate);$('#next').disabled=dayN(selected)>=dayN(today());
 const a=queue.find(x=>x.reading_date===selected);
 $('#day-status').textContent=selected+(a?' · '+a.title:' · 這一天沒有預選文章');
 if(!a){$('#daily-content').innerHTML=`<div class="empty"><h1>這一天，先留白。</h1><p class="muted">${selected>queue.at(-1).reading_date?'這份預選清單已讀到最後。沒有自動抓取的新文章，也不會假裝是新選文。':'這天沒有排文章。新一季從 '+esc(data.seasonStart)+' 開始。'}</p><button class="secondary" id="browse-instead">去作者書架慢慢找</button></div>`;$('#browse-instead').onclick=()=>showView('library',true);return}
 const s=a.sourceId===null?{}:data.sources.find(x=>x.id===a.sourceId)||data.sources.find(x=>x.articles.some(t=>t.url===a.url))||data.sources.find(x=>x.name===a.author)||{};
 const rawGuide=a.guide||a.guides||'';const guide=Array.isArray(rawGuide)?[...rawGuide]:String(rawGuide).split(/(?<=。)/).map(x=>x.trim()).filter(Boolean);if(!guide.some(Boolean))guide.push('導讀待補');
 const caveat=a.caveat||s.caveat;
 const creditsOnly=(!a.verification_scope||a.commentary_work_id)?'<details class="verification"><summary>署名、版本與存取紀錄</summary>'+(blindReading?'<p>揭曉署名後，可查看作者與完整製作名單。</p>':cardCredits(a))+'<p>存取檢查：'+esc(a.access_checked_at||data.reviewDate)+'；以原站現況為準。</p></details>':'';
 $('#daily-content').innerHTML=`<article class="article-card"><div class="article-main"><div class="meta"><span>${esc(a.topic||s.topics?.[0]||'思考與方法')}</span><span class="dot">·</span><span>${esc(a.language||s.language||'English')}</span></div><h1 class="article-title" lang="${languageTag(a.language||s.language)}">${esc(a.title)}</h1><p class="author">${blindReading?'作者暫時留白':esc(a.author||s.name)} <span class="muted">/ ${esc(a.published_date||a.date||'原刊日期未註明')}</span></p>${currentQualifiedFallback(a)}${a.content_notes?.length?'<p class="content-note">內容提醒：'+esc(a.content_notes.join('、'))+'</p>':''}${a.commentary_work_id?'':'<p class="summary">'+esc(a.summary||a.reason||a.why_read||s.why)+'</p>'}${external(a.url,a.original_url&&a.original_url!==a.url?'閱讀所列版本':'閱讀原文','read-link')}<p class="access">原作／所列閱讀版本 · ${nonNative(a.language)}開啟新分頁 · ${esc(a.access_label||a.accessNote||(a.requires_login?'免費，可能需登入':a.access==='free'?'審閱時可免費閱讀':a.access==='paywall'?'原站可能需訂閱':'部分網站可能需登入或訂閱'))}${a.reading_minutes_estimate?' · 預估 '+esc(a.reading_minutes_estimate)+(/分鐘|minute/i.test(a.reading_minutes_estimate)?'':' 分鐘'):''}</p>${Array.isArray(a.continuation_urls)&&a.continuation_urls.length?'<div class="continuations"><span>接續原文串文：</span>'+a.continuation_urls.filter(u=>safeUrl(u)!=='#').map((u,i)=>external(u,'續篇 '+(i+1)+'')).join(' ')+'</div>':''}${qualificationNote(a)}</div><aside class="article-notes" aria-label="閱讀導引">${a.commentary_work_id?sharedCommentaryLink(a):`<p class="section-label">讀的時候，留意這些</p><ul class="guide">${guide.filter(Boolean).slice(0,3).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${experimentNote(experimentForDay(a))}<div class="caveat"><p class="section-label">保留一點距離</p>${esc(caveat||'作者的觀點仍需放回其適用情境，不必照單全收。')}${a.verification==='partial'?'<p>審閱範圍：部分內容核讀，非全文逐段驗證。</p>':''}</div>${factCheckNotes(a)}${a.selection_gain?'<details class="verification"><summary>為什麼調整這一天？</summary><p>'+esc(a.selection_gain)+'</p><p>'+esc(a.selection_reason)+'</p><p>原選文卡片與調整紀錄保留於「專題選讀」；這是日曆角色比較，不是作者排名。</p></details>':''}${a.verification_scope?'<details class="verification"><summary>核讀與存取紀錄</summary><p>'+esc(a.verification_scope)+'</p>'+(blindReading?'<p>揭曉署名後，可查看作者與完整製作名單。</p>':cardCredits(a))+'<p>'+esc(a.verification_context||'')+'</p><p>存取檢查：'+esc(a.access_checked_at||data.reviewDate)+' · '+esc(a.access_label||'以原站現況為準')+'。網站登入與付費條件可能改變。</p></details>':''}`}${creditsOnly}</aside></article>${a.commentary_work_id?'':'<div class="reflection"><p><small>留給自己的問題</small>'+esc(a.question||a.reflection||'這篇文章改變了我的哪個假設？什麼證據會讓我改變回來？')+'</p></div>'}<div class="feedback"><span>留下小小的記號</span><button data-mark="read">讀過了</button><button data-mark="liked">值得再讀</button><button data-mark="skip">先放著</button><small id="storage-status">只儲存在這個瀏覽器，不會自動跨裝置同步</small></div>`;
 document.querySelectorAll('[data-commentary-work]').forEach(b=>b.onclick=()=>openPathWork(b.dataset.commentaryWork));
 document.querySelectorAll('[data-daily-work]').forEach(b=>b.onclick=()=>openPathWork(b.dataset.dailyWork));
 const key=a.url;
 document.querySelectorAll('[data-mark]').forEach(b=>{b.setAttribute('aria-pressed',String(!!marks[key]?.[b.dataset.mark]));b.onclick=()=>{marks[key]??={};marks[key][b.dataset.mark]=!marks[key][b.dataset.mark];b.setAttribute('aria-pressed',String(marks[key][b.dataset.mark]));try{localStorage.setItem(storageKey,JSON.stringify(marks))}catch{storageOK=false;$('#storage-status').textContent='瀏覽器無法儲存；記號只保留至本頁關閉。'}}});if(!storageOK)$('#storage-status').textContent='瀏覽器無法儲存；記號只保留至本頁關閉。';
}

function renderOptional(){
 $('#optional-description').textContent=`${data.optionalArticles?.length||0} 張原選文卡片與調整紀錄保留在這裡；原文保存資格另列於每張卡。調整的是日曆的視角與比重，不是作者的整體評級；原作者仍留在書架。調整理由是當時的紀錄；文內提到的其他日期安排，可能已在後來調整。`;
 $('#optional-articles').innerHTML=(data.optionalArticles||[]).map(a=>`<article class="optional-card"><p class="tags">${esc(a.author)} · 原日曆 ${esc(a.moved_from_date)}</p><h2 lang="${languageTag(a.language)}">${external(a.url,a.title)}</h2>${qualificationNote(a)}<p class="muted">${esc(a.published_date)} · ${esc(a.access_label||'以原站現況為準')}${a.reading_minutes_estimate?' · 預估 '+esc(a.reading_minutes_estimate)+(/分鐘|minute/i.test(a.reading_minutes_estimate)?'':' 分鐘'):''}</p><p>${esc(a.why_read)}</p><p class="optional-reason">保留的價值：${esc(a.optional_reason)}</p>${a.commentary_work_id?sharedCommentaryLink(a):''}<details><summary>完整閱讀導引與調整理由</summary>${cardCredits(a)}<h3>讀的時候</h3><p>${esc(Array.isArray(a.guide)?a.guide.join(' '):a.guide)}</p><h3>保留一點距離</h3><p>${esc(a.caveat)}</p><h3>留給自己的問題</h3><p>${esc(a.question)}</p><h3>日曆增加了什麼</h3><p>${esc(a.replacement_gain)}</p><p>${esc(a.replacement_reason)}</p><p class="muted">${esc(a.verification_scope||'')} 存取檢查：${esc(a.access_checked_at||data.reviewDate)}。${esc(a.access_label||'')}</p>${external(a.url,'閱讀原文／所列版本')}</details></article>`).join('')||'<p>目前沒有移入專題選讀的文章。</p>';
 document.querySelectorAll('[data-commentary-work]').forEach(b=>b.onclick=()=>openPathWork(b.dataset.commentaryWork));
}
const baselineOrigins=new Set(['business','design','science','tech','zh']);
function sourceCounts(sources){
 const c={total:sources.length,added:0,baselineCore:0,globalSelected:0,globalCore:0,social:0,optional:0};
 for(const s of sources){if(s.origin==='user_list'||s.origin==='discovered'){c.added++;continue}if(!baselineOrigins.has(s.origin)&&!['social_selected','global_selected'].includes(s.origin))throw Error('Unknown source origin');if(s.optional){if(!baselineOrigins.has(s.origin))throw Error('Selected source cannot be a reserve');c.optional++}else if(s.origin==='social_selected')c.social++;else if(s.origin==='global_selected')c.globalSelected++;else c.baselineCore++}
 c.globalCore=c.baselineCore+c.globalSelected;return c;
}
const discoveryLabels={native_discussion_to_institutional_original:'原生討論 → 機構署名原作',global_web_original_sources:'全球原創來源',social_discovery_chain_as_documented:'已記錄的社群發現鏈',named_social_recommendation_then_original_archive:'社群具名推薦後查閱原作',indirect_social_citation_branch:'經社群引用間接延伸',direct_social_author:'直接閱讀作者社群',direct_social_recommendation:'社群直接推薦',linked_reference_chain:'沿引用連結延伸',indirect_publisher_hops:'經出版者間接延伸'};
function sourceArticleWork(a){return allCollectionWorks().find(w=>w.id===a.collection_work_id&&w.distinct_work_id===a.distinct_work_id&&w.url===a.url&&w.admission_status==='qualified')||null}
function recordedContinuations(a){
 const urls=Array.isArray(a.continuation_urls)?a.continuation_urls.filter(u=>typeof u==='string'&&safeUrl(u)!=='#'):[];
 if(!urls.length)return '';
 return `<div class="continuations" role="group" aria-label="${esc((a.title||'本文')+'：已記錄續文')}"><span>已記錄續文（開啟新分頁）：</span>${urls.map((u,i)=>external(u,'已記錄續文 '+(i+1))).join(' ')}</div>`;
}
function articleMetadata(a){
 const joined=sourceArticleWork(a);
 const date=a.date||(a.date_precision==='unknown'?'日期未確認':'日期未註明');
 const precision={range:'日期區間',month:'僅確認年月',year:'僅確認年份',unknown:'不推測年月日'}[a.date_precision];
 const credits=Array.isArray(a.authors)&&a.authors.length?a.authors:Array.isArray(a.coauthors)?a.coauthors:[];
 const publication=[['重刊日期',a.republication_date],['原刊日期',a.original_publication_date||a.original_issue_date],['原演講日期',a.original_presentation_date],['網路發布',a.online_release_date]].filter(x=>x[1]).map(x=>x[0]+'：'+x[1]);
 return `<div class="sample-meta">${joined?'<p>'+esc(a.reading_role)+'</p>':''}${esc(date)}${precision?' · '+esc(precision):''}${a.format_labels?.length?' · '+esc(a.format_labels.join('／')):''}${credits.length?'<p>署名：'+esc(credits.join('、'))+'</p>':''}${publication.length?'<p>'+esc(publication.join('；'))+'</p>':''}${a.date_note?'<p>'+esc(a.date_note)+'</p>':''}${!a.date&&a.date_raw?'<p>原紀錄：'+esc(a.date_raw)+'</p>':''}${a.authorship_note?'<p>'+esc(a.authorship_note)+'</p>':''}${a.contributors?.length?'<p>製作署名：'+esc(a.contributors.map(c=>(workRoles[c.role]||c.role)+'：'+c.name).join('；'))+'</p>':''}${a.caveat?'<p>閱讀範圍與限制：'+esc(a.caveat)+'</p>':''}${joined&&a.reading_scope_note?'<p>'+esc(a.reading_scope_note)+'</p>':''}${a.verification_note?'<p>'+esc(a.verification_note)+'</p>':''}${a.separate_contribution_note?'<p>'+esc(a.separate_contribution_note)+'</p>':''}${a.research_credit?'<p>研究貢獻：'+esc(typeof a.research_credit==='string'?a.research_credit:JSON.stringify(a.research_credit))+'</p>':''}${a.version_note?'<p>版本：'+esc(a.version_note)+'</p>':''}${a.editorial_credit?'<p>編輯／導言：'+esc(a.editorial_credit)+'</p>':''}${a.underlying_book?'<p>相關書籍：'+esc(typeof a.underlying_book==='string'?a.underlying_book:JSON.stringify(a.underlying_book))+'</p>':''}</div>${recordedContinuations(a)}`;
}
function renderLibrary(){const q=$('#search').value.trim().toLowerCase(),lang=$('#language').value,topic=$('#topic').value,role=$('#source-role').value,origin=$('#source-origin').value;const list=data.sources.filter(s=>(!origin||(origin==='baseline'?baselineOrigins.has(s.origin):s.origin===origin))&&(!s.optional||$('#show-optional').checked)&&(!q||[s.name,...s.topics,s.why,s.role].join(' ').toLowerCase().includes(q))&&(!lang||s.language===lang)&&(!topic||s.group===topic)&&(!role||s.editorialStatus===role));$('#results-count').textContent=`${list.length} 個來源`;
 $('#source-grid').innerHTML=list.length?list.map(s=>`<article class="source"><p class="tags">${s.optional?'延伸候選 · ':s.origin==='social_selected'?'社群起點來源 · ':s.origin==='global_selected'?'全球原創精選 · ':s.origin==='user_list'?'2027 指定來源 · ':s.origin==='discovered'?'2027 延伸挖掘 · ':''}${esc(s.language)} · ${esc(s.topics.join(' / '))}</p><h2>${esc(s.name)}</h2>${s.role?'<p class="source-role">'+esc(s.role)+'</p>':''}<p>${esc(s.why)}</p>${s.firstEntry?'<div class="first-entry"><span>從這篇開始</span>'+external(s.firstEntry.url,s.firstEntry.title)+'</div>':''}${external(s.url,'作者／作品入口')}<details><summary>代表文章、限制與發現路徑</summary><p class="muted">${esc(s.caveat)}</p><p class="muted">${esc(s.access||'存取條件以原網站為準，可能需登入或訂閱。')}</p><ul>${s.articles.map(a=>`<li>${external(a.url,a.title)}${articleMetadata(a)}</li>`).join('')}</ul><p class="muted">${esc(s.cadence)}</p>${s.discoveryClass?'<h3>'+esc(discoveryLabels[s.discoveryClass]||'發現路徑待分類')+'</h3><p>'+esc(s.discoveryExplanation)+'</p><p class="muted">'+esc(s.discoveryVerification)+'</p>':''}${s.provenance?.length?'<p>發現線索：'+s.provenance.map((u,i)=>external(u,'原始連結 '+(i+1))).join(' · ')+'</p>':''}${s.ownSocialProfile?'<p>'+external(s.ownSocialProfile,'已核對的作者社群入口')+'</p>':''}${s.affiliatedSocialPage?'<p>'+external(s.affiliatedSocialPage.url,s.affiliatedSocialPage.relationship+'')+'</p>':''}${s.unverifiedTaggedProfile?'<p>'+external(s.unverifiedTaggedProfile.url,'社群帳號線索（未核實為本人）')+'：'+esc(s.unverifiedTaggedProfile.note)+'</p>':''}${s.verificationScope?'<p class="muted">'+esc(s.verificationScope)+'</p>':''}</details></article>`).join(''):'<p class="empty">暫時沒有符合的作者。試試其他關鍵字或清除篩選。</p>'}
$('#reading-date').onchange=e=>{const v=e.target.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return;selected=dayS(Math.max(dayN(data.startDate),Math.min(dayN(v),dayN(today()))));turnDay()};$('#prev').onclick=()=>{selected=dayS(dayN(selected)-1);turnDay(-1)};$('#next').onclick=()=>{selected=dayS(dayN(selected)+1);turnDay(1)};$('#back-today').onclick=()=>{selected=today();turnDay()};['search','language','topic','source-role','source-origin','show-optional'].forEach(id=>$('#'+id).addEventListener(id==='search'?'input':'change',renderLibrary));
$('#clear-feedback').onclick=()=>{marks={};try{localStorage.removeItem(storageKey)}catch{}$('#clear-status').textContent='閱讀記號已清除。';renderDay();renderWorks()};
const workFormats={book_excerpt:'書摘／公開篇章',correction_reading_sequence:'原文與更正對讀',oral_history_transcript:'口述歷史文字稿',podcast_transcript:'Podcast 文字稿',panel_text:'座談文字稿',text_article:'文章／散文',written_talk_material:'書面演講材料',interview_transcript:'訪談文字稿',interview_text:'文字訪談',talk_transcript:'演講逐字稿',slide_deck:'投影片'};
const workFormatLabels={paired_contemporary_notes:'兩則同期札記'};
const workRoles={audience_questioner:'現場提問者',anthology_editor:'選集編輯',digital_editor:'數位編輯',edition_editor:'版本編輯',proofreader:'校對',transcriber:'轉錄者',translator_zh_hant:'繁中譯者','Lab cofounder, not essay coauthor':'實驗室共同創辦人（非本文共同作者）','consulting producer':'製作顧問','copy review':'文字校閱','credited originator of VOR, not article coauthor':'VOR 原創者（非本文共同作者）',editing:'編輯','executive producer':'執行製作','fact checker':'事實查核',illustration:'插畫','mix/edit':'混音／剪輯','panel author':'座談發言者','principal interviewee':'主要受訪者',producer:'製作人','social media':'社群編輯','song performance':'歌曲演出','story editor and mix/edit':'敘事編輯／混音／剪輯','theme music':'主題音樂',transcript:'文字轉錄',image_selection:'影像選編',translator_english_version:'英譯者',edition_editor_and_annotator:'文集編輯與註釋',translator_of_poems_quoted:'引述詩句譯者',interviewer_unidentified:'訪問者（姓名未核實）',author:'作者',guest:'來賓',host:'主持人',speaker:'講者',closing_qa_moderator:'結尾問答主持人',editor:'編輯',interviewer:'訪問者',initial_transcriber:'初稿轉錄',transcript_editor:'文字稿編輯',interviewee:'受訪者',credited_developer:'開發貢獻',art:'藝術創作',photographer:'攝影',photo_coordination:'影像統籌',author_and_speaker:'作者／講者',publisher:'出版者',translator_of_2022_french_excerpt_only:'2022 年法語節譯譯者'};
let workLimit=24;
function workTopics(a){return a.topics||(a.topic?[a.topic]:[])}
function workDates(a){const labels={accepted_date:'接受日期',document_created_date:'文件建立日期',last_augmented_year:'最後增補年份',mirror_publication_date:'鏡像刊登日期',original_presentation_year:'原演講年份',started_year:'開始撰寫年份',transcription_updated_date:'轉錄更新日期',version:'版本',display_date:'刊登／版本日期',original_issue_date:'原刊期別',original_publication_date:'原刊日期',original_publication_year:'原刊年份',original_written_year:'初稿年份',original_presentation_date:'原演講日期',web_publication_date:'網頁發表',web_publication_display:'網頁發表',republication_date:'重刊日期',updated_date:'更新日期',recorded_date:'錄製日期',pdf_capture_print_stamp:'PDF 擷取／列印戳記',original_issue:'原刊期別',original_publication:'原刊',republication:'重刊',note:'日期說明'};return Object.entries(a.dates||{}).filter(([k,v])=>labels[k]&&v).map(([k,v])=>'<p>'+esc(labels[k])+'：'+esc(v)+'</p>').join('')}
function currentWorkPool(){return $('#work-status')?.value==='candidate'?(data?.collection?.candidates||[]):(data?.collection?.entries||[])}
function workFiltered(){const q=$('#work-search').value.trim().toLowerCase(),l=$('#work-language').value,f=$('#work-format').value,t=$('#work-topic').value;return currentWorkPool().filter(a=>(!l||a.language===l)&&(!f||a.format===f)&&(!t||workTopics(a).includes(t))&&(!q||[a.title,a.source_name,...a.authors,...workTopics(a),a.why_read,a.guide,a.question,...a.contributors.map(c=>c.name)].join(' ').toLowerCase().includes(q)))}
function workCard(a){
 const para=(label,v)=>{const text=Array.isArray(v)?v.filter(x=>x!==null&&x!==undefined&&String(x).trim()!=='').join('、'):v;return text!==null&&text!==undefined&&String(text).trim()!==''?'<p>'+label+esc(text)+'</p>':'';};
 const question=para('',a.question);
 const links=[['url','原文／所列閱讀版本'],['full_text_url','所列正文連結'],['episode_url','官方節目／演講'],['video_url','官方影片']].filter(([k],i)=>a[k]&&safeUrl(a[k])!=='#'&&(!i||a[k]!==a.url)).map(([k,l])=>external(a[k],l)).join(' ');
 const buttons=[['read','讀過'],['liked','值得再讀'],['skip','先放著']].map(([k,l])=>'<button data-work-id="'+esc(a.distinct_work_id)+'" data-work-mark="'+k+'" aria-pressed="'+!!marks['work:'+a.distinct_work_id]?.[k]+'">'+l+'</button>').join('');
 return '<article class="work-card"><p class="tags">'+esc(workFormats[a.format])+' · '+esc(a.language)+' · '+esc(workTopics(a).join(' / '))+'</p><h2 lang="'+languageTag(a.language)+'">'+external(a.url,a.title)+'</h2><p class="muted">'+esc(a.contributors.map(c=>(workRoles[c.role]||c.role)+'：'+c.name).join('；'))+'</p>'+qualificationNote(a)+para('',a.why_read)+'<details><summary>閱讀導引、版本與存取</summary>'+para('內容提醒：',a.content_notes?.length?a.content_notes.join('、').replace(/。、約/g,'。約'):null)+'<h3>讀的時候</h3>'+para('',a.guide)+experimentNote(experimentForWork(a))+(question?'<h3>留給自己的問題</h3>'+question:'')+'<h3>保留一點距離</h3>'+para('',a.caveat)+factCheckNotes(a)+'<div class="sample-meta">'+workDates(a)+para(a.admission_status==='candidate'?'既有形式標示（仍待核對）：':'',a.format_labels?.map(label=>workFormatLabels[label]||label))+para('',a.authorship_note)+para('相關書籍：',a.underlying_book)+para('',a.availability)+para(a.admission_status==='candidate'?'既有閱讀範圍紀錄（目前待確認）：':'',a.reading_scope_note)+para('音訊／影片時長（不是閱讀時間）：',a.duration?.display)+para('',a.duration?.note)+para('預估閱讀時間：',Array.isArray(a.reading_minutes_estimate)?a.reading_minutes_estimate.join('–')+' 分鐘':a.reading_minutes_estimate)+para('',a.duration_note)+para('',a.timestamp_note)+para('段落時間：',a.chapter_links?.map(c=>c.timestamp+' '+c.label_zh_hant))+para('所列投影片張數：',a.slide_count)+para('版本說明：',a.version_note)+para('',a.comparison_note)+para('授權資訊：',a.license)+(a.constituent_work_urls?.length?'<p>本次對讀版本：'+a.constituent_work_urls.map((u,i)=>external(u,'原文／更正 '+(i+1))).join(' · ')+'</p>':'')+'</div>'+recordedContinuations(a)+'<div class="work-links">'+links+'</div></details><div class="feedback">'+buttons+'</div></article>';
}
function renderWorks(){const list=workFiltered();$('#work-results').textContent=($('#work-status')?.value==='candidate'?'待確認候選 · ':'')+list.length+' 件符合 · 已顯示 '+Math.min(list.length,workLimit)+' 件';$('#work-more').hidden=list.length<=workLimit;$('#work-grid').innerHTML=list.slice(0,workLimit).map(workCard).join('')||'<p class="empty">暫時沒有符合的作品。試試其他關鍵字或篩選。</p>';
 document.querySelectorAll('[data-work-mark]').forEach(b=>b.onclick=()=>{const key='work:'+b.dataset.workId,k=b.dataset.workMark;marks[key]??={};marks[key][k]=!marks[key][k];b.setAttribute('aria-pressed',String(marks[key][k]));try{localStorage.setItem(storageKey,JSON.stringify(marks))}catch{$('#work-storage').textContent='瀏覽器無法儲存；記號只保留至本頁關閉。'}});
}
function initWorks(){const c=data.collection;if(!c){$('#collection-count').textContent='作品收藏整理中。';$('#work-more').hidden=true;return}
 $('#collection-count').textContent=c.work_count+(c.candidates?' 件已核讀作品（限所列文字版本）':' 件獨立作品')+' · '+Object.entries(c.format_counts).map(([k,v])=>workFormats[k]+' '+v+' 件').join(' · ');
 $('#collection-note').textContent=['收藏目標：'+(c.minimum_requested||200)+' 件以上；目前 '+c.work_count+' 件。',c.candidates?'另有 '+c.candidate_count+' 件保存待確認候選，可另行切換查看，不計入收藏數。':'',c.reading_note,c.availability_note,'作品數與作者書架來源數分開計算；自由挑讀，不增加每日待讀量。'].join(' ');
 populateWorkFilters();renderWorks();
}
function populateWorkFilters(){
 const rows=currentWorkPool();
 for(const [id,values,label] of [['work-language',[...new Set(rows.map(a=>a.language))],'所有語言'],['work-format',[...new Set(rows.map(a=>a.format))],'所有形式'],['work-topic',[...new Set(rows.flatMap(workTopics))],'所有主題']]){
  $('#'+id).innerHTML='<option value="">'+label+'</option>';$('#'+id).value='';
  for(const v of values.sort())$('#'+id).insertAdjacentHTML('beforeend','<option value="'+esc(v)+'">'+esc(id==='work-format'?workFormats[v]:v)+'</option>');
 }
}
$('#work-status')?.addEventListener('change',()=>{workLimit=24;$('#work-search').value='';populateWorkFilters();renderWorks()});
['work-search','work-language','work-format','work-topic'].forEach(id=>$('#'+id).addEventListener(id==='work-search'?'input':'change',()=>{workLimit=24;renderWorks()}));$('#work-more').onclick=()=>{workLimit+=24;renderWorks()};

const relationshipLabels={editorial_juxtaposition:'編輯對讀',explicit_citation_and_complement:'明確引用與補充',direct_response:'直接回應',explicit_disagreement:'明確交鋒',temporal_revision:'跨期修訂',editorial_contrast:'編輯對照',complementary_lens:'互補視角'};
function openPathWork(id){const a=allCollectionWorks().find(w=>w.id===id);if(!a)return;if($('#work-status'))$('#work-status').value=a.admission_status==='candidate'?'candidate':'qualified';populateWorkFilters();$('#work-search').value=a.title;['work-format','work-language','work-topic'].forEach(k=>$('#'+k).value='');workLimit=24;renderWorks();showView('collection',true);const card=$('#work-grid .work-card');focusReading(card?.querySelector?.('h2'))}
function pathFiltered(){const q=($('#path-search')?.value||'').trim().toLowerCase(),type=$('#path-relationship')?.value||'';return(data?.comparisonPaths?.paths||[]).filter(p=>(!type||p.relationship_type===type)&&(!q||[p.title,p.question,p.description,p.relationship_note,p.actual_disagreement_or_tension,...(p.strongest_positions||[]).flatMap(x=>[x.voice,x.reason]),...p.works.flatMap(w=>{const a=w.status?w:data.collection.entries.find(a=>a.id===w.id)||{};return[a.title,...(a.authors||[]),...(a.contributors||[]).map(c=>c.name)]})].join(' ').toLowerCase().includes(q)))}
function legacyPathCard(a,by){return '<article class="work-card"><p class="tags">'+esc(relationshipLabels[a.relationship_type])+'</p><h2>'+esc(a.title)+'</h2><p>'+esc(a.question)+'</p><p>'+esc(a.description)+'</p><p class="muted">'+esc(a.relationship_note)+'</p><details><summary>看看下一個角度（可以只讀一篇）</summary><p>'+esc(a.optional_order)+'</p><ol>'+a.works.map(ref=>{const w=by.get(ref.id);return '<li><h3 lang="'+languageTag(w.language)+'">'+esc(w.title)+'</h3><p>'+esc(w.contributors.map(c=>(workRoles[c.role]||c.role)+'：'+c.name).join('；'))+'</p><p>'+esc(ref.why_this_work)+'</p>'+(ref.id===a.start_with_work_id?'<p class="tags">建議從這篇開始</p>':'')+'<button class="secondary" data-path-work="'+esc(ref.id)+'">作品詳情、版本與閱讀連結</button></li>'}).join('')+'</ol><h3>比較的界線</h3><p>'+esc(a.comparison_limit)+'</p><h3>留下一個問題</h3><p>'+esc(a.carry_away_question)+'</p></details></article>'}
function pathCard(a){
 const para=(label,v)=>v?'<p>'+label+esc(v)+'</p>':'';
 const timing=a.reading_time,entry=a.one_work_entry;
 const works=a.works.map(w=>{
  const chosen=w.status==='qualified'||w.status==='selected',candidate=w.status==='candidate',credits=w.contributors?.length?w.contributors.map(c=>(workRoles[c.role]||c.role)+'：'+c.name).join('；'):(w.authors||[]).join('、');
  return '<li><h3>'+external(w.url,w.title)+'</h3>'+para('',credits)+'<p class="tags">'+(chosen?(w.status==='qualified'?'所列文字版本已保存、核讀':'已收入作品收藏'):candidate?'候選：保存／閱讀範圍仍待補齊，不計入收藏數':'收藏外連結，不計入作品數')+(w.work_ref===entry.work_ref?' · 建議從這篇開始':'')+'</p>'+para('版本日期：',w.dates?.display_date)+para('',w.dates?.note)+para('閱讀範圍：',w.reading_scope_note)+para('版本：',w.version_note)+para('圖像與其他媒介：',w.visual_scope_note)+para('',w.preservation_note)+para('',w.availability_note)+(chosen||candidate?'<button class="secondary" data-path-work="'+esc(w.id)+'">作品詳情、版本與閱讀連結</button>':'')+'</li>';
 }).join('');
 return '<article class="work-card"><p class="tags">'+esc(relationshipLabels[a.relationship_type])+'</p><h2>'+esc(a.title)+'</h2>'+para('',a.question)+para('',a.relationship_note)+'<details><summary>看看下一個角度（可以只讀一篇）</summary>'+para('',a.description)+para('先從一篇開始：',entry.guide)+(a.optional_order&&a.optional_order!==entry.guide?para('',a.optional_order):'')+'<h3>各自最有力的理由</h3>'+a.strongest_positions.map(p=>'<p><strong>'+esc(p.voice)+'：</strong>'+esc(p.reason)+'</p>').join('')+para('分歧或張力：',a.actual_disagreement_or_tension)+(a.premises_to_notice?.length?'<h3>留意前提</h3><ul>'+a.premises_to_notice.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+para('什麼會改變判斷：',a.what_could_change_judgment)+para('後續發展：',a.later_development)+'<ol>'+works+'</ol><h3>比較的界線</h3>'+para('',a.comparison_limit)+para('',a.unit_count_note)+para('',a.carry_away_question)+(timing.estimated_total_minutes===null?'<p>整條路徑為可分次選讀的長閱讀；未估算總時長。</p>':'<p>整條路徑預估 '+esc(timing.estimated_total_minutes.min)+'–'+esc(timing.estimated_total_minutes.max)+' 分鐘，非實測。</p>')+para('',timing.basis)+para('',timing.daily_rule)+'</details></article>';
}
// Next-release renderer only. Legacy classification fields remain unchanged.
function comparisonPathsIntro(p){
 const s=p.summary;
 const guidance=(p.intro||'每天仍只選一篇，也可以隔天接著讀。')+' '+(p.duration_note||'')+' 整條路徑可分次閱讀，不表示全部作品能在 20 分鐘內讀完。候選作品與收藏外文件不增加已保存核讀的收藏數；收藏外身分不等於未讀或未保存。';
 if(!s)return p.paths.length+' 條可選路徑。嚴格對讀組數尚待核對，暫不列入 40 組目標。 '+guidance;
 const review=s.strictPairReview;
 const valid=review&&Object.keys(review).sort().join(',')==='claim,count'&&Number.isInteger(review.count)&&review.count>=0&&review.count<=s.oppositionCount&&typeof review.claim==='string'&&review.claim.length>0;
 const progress=valid?`其中至少 ${review.count} 組已核對兩件不同作品的對立聲音，並完整保存、核讀所選範圍（目標 40 組）。${review.claim}`:'嚴格對讀組數尚待核對，暫不列入 40 組目標。';
 return `${s.pathCount} 條可選路徑；${s.oppositionCount} 條含實質分歧。${progress} ${guidance}`;
}

function renderPaths(){const p=data?.comparisonPaths;if(!p)return;const s=p.summary;
 $('#paths-intro').textContent=comparisonPathsIntro(p);
 const list=pathFiltered(),by=new Map(allCollectionWorks().map(a=>[a.id,a]));
 if($('#path-results'))$('#path-results').textContent=list.length+' 條符合';
 $('#paths-grid').innerHTML=list.map(a=>p.schema_version===2?pathCard(a):legacyPathCard(a,by)).join('')||'<p class="empty">暫時沒有符合的路徑。試試其他關鍵字或關係。</p>';
 document.querySelectorAll('[data-path-work]').forEach(b=>b.onclick=()=>openPathWork(b.dataset.pathWork));
}
['path-search','path-relationship'].forEach(id=>$('#'+id)?.addEventListener(id==='path-search'?'input':'change',renderPaths));

fetch('data.json').then(r=>{if(!r.ok)throw Error('data');return r.json()}).then(d=>{data=d;
 queue=Array.isArray(d.queue)?d.queue:(d.queue.articles||d.queue.queue||[]);
 // This preserves historical scheduling; current retention status is displayed separately.
 queue=queue.filter(a=>a.verification==='full_text_read');
 $('#reading-date').min=data.startDate;$('#reading-date').max=today();$('#queue-count').textContent=`預選日曆：${queue.length} 篇文章 · ${data.representedSources} 組作者／來源`;const counts=sourceCounts(data.sources);$('#library-count').textContent=`共 ${counts.total} 個來源：${counts.globalCore + counts.social + counts.added} 個非候補來源，含 2027 年新增的 ${counts.added} 個、 ${counts.globalCore} 個全球原創核心（${counts.baselineCore} 個原始核心${counts.globalSelected?' + '+counts.globalSelected+' 個全球原創精選':''}）與 ${counts.social} 個社群起點來源，另有 ${counts.optional} 個延伸候選。來源與代表作連結經核對；日選卡片另列目前原文保存與核讀範圍，既有選文紀錄不等於目前保存資格。`;
 const end=queue.at(-1).reading_date;$('#review-date').textContent=`選文審閱 ${data.reviewDate}`;$('#queue-description').textContent=`本版於 ${data.reviewDate} 審閱，預選 ${queue.length} 篇文章，來自 ${data.representedSources} 組作者／來源，從 ${data.startDate} 排到 ${end}（Asia/Taipei）。每天打開時，從這份固定清單取出當天文章，不會背景更新。清單結束後會清楚顯示已到末尾，書架與過去選文仍可使用。`;
 for(const l of [...new Set(data.sources.map(s=>s.language))].sort())$('#language').insertAdjacentHTML('beforeend',`<option>${esc(l)}</option>`);
 for(const t of [...new Set(data.sources.map(s=>s.group))].sort())$('#topic').insertAdjacentHTML('beforeend',`<option>${esc(t)}</option>`);
 $('#social-research-status').textContent=data.socialResearchStatus||'';initWorks();renderPaths();renderOptional();renderDay();renderLibrary();showView(location.hash.slice(1)||'today');
}).catch(()=>{$('#daily-content').innerHTML='<div class="empty"><h1>書架暫時無法載入。</h1><p>請重新整理再試一次。閱讀記號仍保留在這個瀏覽器。</p></div>'});
