(() => {
 const params=new URLSearchParams(location.search);
 const progressBar=document.getElementById('readerProgressBar');
 const progressTrack=document.querySelector('.reader-progress');
 let progressTick=false;
 const updateReadingProgress=()=>{
  if(!progressBar||!progressTrack)return;
  const root=document.documentElement;
  const max=Math.max(1,root.scrollHeight-window.innerHeight);
  const percent=Math.max(0,Math.min(100,(window.scrollY/max)*100));
  progressBar.style.width=percent+'%';
  progressTrack.setAttribute('aria-valuenow',String(Math.round(percent)));
  progressTick=false;
 };
 window.addEventListener('scroll',()=>{
  if(!progressTick){progressTick=true;window.requestAnimationFrame(updateReadingProgress);}
 },{passive:true});
 window.addEventListener('resize',updateReadingProgress,{passive:true});
 updateReadingProgress();

 const lang=(params.get('lang')||'en').toLowerCase()==='id'?'id':'en';
 const title=params.get('title')||'';
 const from=params.get('from')||'';
 const titleNode=document.getElementById('readerTitle');
 const articleNode=document.getElementById('readerArticle');
 const contentsNode=document.getElementById('readerContents');
 const sourceNode=document.getElementById('readerSourceCard');
 const metaNode=document.getElementById('readerMeta');
 const text={
  en:{loading:'Preparing the article for reading…',missing:'No article title was supplied.',error:'This article could not be loaded. It may have been moved, or the source may be temporarily unavailable.',source:'Original source',license:'Wikipedia content is available under the Creative Commons Attribution-ShareAlike 4.0 License. See the original page for authorship and revision history.',back:'Back to atlas',empty:'No section headings were found.'},
  id:{loading:'Menyiapkan artikel untuk dibaca…',missing:'Judul artikel tidak tersedia.',error:'Artikel tidak dapat dimuat. Halaman mungkin telah dipindahkan atau sumber sedang tidak tersedia.',source:'Sumber asli',license:'Konten Wikipedia tersedia di bawah lisensi Creative Commons Attribution-ShareAlike 4.0. Lihat halaman asli untuk informasi penulis dan riwayat revisi.',back:'Kembali ke atlas',empty:'Tidak ditemukan judul bagian.'}
 }[lang];
 document.documentElement.lang=lang;
 document.querySelector('.reader-back span').textContent=text.back;
 document.querySelector('.reader-aside-title').textContent=lang==='id'?'DAFTAR ISI':'IN THIS ARTICLE';
 const tocToggle=document.getElementById('readerTocToggle');
 const tocAction=document.getElementById('readerTocAction');
 const tocSummary=document.getElementById('readerTocSummary');
 const tocAside=document.querySelector('.reader-aside');
 const mobileToc=window.matchMedia('(max-width:680px)');
 const setTocExpanded=(expanded)=>{
  tocAside.classList.toggle('is-collapsed',!expanded);
  tocToggle.setAttribute('aria-expanded',String(expanded));
  tocAction.textContent=expanded?(lang==='id'?'Tutup daftar isi':'Hide contents'):(lang==='id'?'Lihat daftar isi':'View contents');
 };
 setTocExpanded(!mobileToc.matches);
 tocToggle.addEventListener('click',()=>{if(mobileToc.matches)setTocExpanded(tocToggle.getAttribute('aria-expanded')!=='true');});
 mobileToc.addEventListener?.('change',event=>setTocExpanded(!event.matches));

 document.querySelector('.reader-footer span:last-child').textContent=lang==='id'?'Konten ditampilkan dengan atribusi ke sumber aslinya.':'Content is reproduced from its attributed source.';
 if(!title){titleNode.textContent=text.missing;articleNode.textContent=text.missing;return;}
 titleNode.textContent=title.replace(/_/g,' ');
 document.getElementById('readerKicker').textContent=lang==='id'?'ARSIP READER · ENSIKLOPEDIA':'ARCHIVE READER · ENCYCLOPEDIA';
 if(from)metaNode.textContent=(lang==='id'?'Ditemukan melalui: ':'DISCOVERED THROUGH: ')+from;
 const original='https://'+lang+'.wikipedia.org/wiki/'+encodeURIComponent(title.replace(/ /g,'_'));
 sourceNode.innerHTML='<strong>'+text.source+'</strong><p>Wikipedia · '+lang.toUpperCase()+'</p><a href="'+original+'" target="_blank" rel="noopener noreferrer">'+(lang==='id'?'Buka halaman asli ↗':'Open original page ↗')+'</a><small>'+text.license+' <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>.</small>';
 const endpoint='https://'+lang+'.wikipedia.org/api/rest_v1/page/html/'+encodeURIComponent(title.replace(/ /g,'_'));
 let activeController=null;
 let requestId=0;
 let sectionObserver=null;
 const setActiveSection=(id)=>{
  contentsNode.querySelectorAll('a').forEach(link=>{
   const active=link.getAttribute('href')==='#'+id;
   link.classList.toggle('is-active',active);
   if(active)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  });
 };
 const observeSections=(headings)=>{
  if(sectionObserver)sectionObserver.disconnect();
  if(!('IntersectionObserver' in window)||!headings.length)return;
  sectionObserver=new IntersectionObserver(entries=>{
   const visible=entries.filter(entry=>entry.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top);
   if(visible.length)setActiveSection(visible[0].target.id);
  },{root:null,rootMargin:'-14% 0px -72% 0px',threshold:0});
  headings.forEach(heading=>sectionObserver.observe(heading));
 };
 const loadArticle=()=>{
  const currentRequest=++requestId;
  if(activeController)activeController.abort();
  activeController=new AbortController();
  const controller=activeController;
  const timeout=setTimeout(()=>controller.abort(),20000);
  articleNode.setAttribute('aria-busy','true');
  articleNode.innerHTML='<div class="reader-loading"><span class="reader-spinner"></span><p>'+text.loading+'</p></div>';
  fetch(endpoint,{headers:{Accept:'text/html'},signal:controller.signal}).then(response=>{
   if(!response.ok)throw new Error('HTTP '+response.status);
   return response.text();
  }).then(raw=>{
   if(currentRequest!==requestId)return;
   if(!window.DOMPurify)throw new Error('Sanitizer unavailable');
   const safe=DOMPurify.sanitize(raw,{WHOLE_DOCUMENT:true,ADD_TAGS:['figure','figcaption','section'],ADD_ATTR:['colspan','rowspan','scope','aria-label']});
   const parsed=new DOMParser().parseFromString(safe,'text/html');
   const main=parsed.querySelector('main')||parsed.querySelector('[role=main]')||parsed.body;
   const content=main.cloneNode(true);
   content.querySelectorAll('script,style,nav,header,footer,.mw-editsection,.noprint,.catlinks,.metadata,.hatnote,.shortdescription,.mw-indicators').forEach(node=>node.remove());
   content.querySelectorAll('a').forEach(link=>{
    const href=link.getAttribute('href');
    if(href&&href.startsWith('/wiki/'))link.href='https://'+lang+'.wikipedia.org'+href;
    link.target='_blank';link.rel='noopener noreferrer';
   });
   content.querySelectorAll('img').forEach(img=>{
    img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
    if(img.getAttribute('src')?.startsWith('//'))img.src='https:'+img.getAttribute('src');
   });
   articleNode.innerHTML=DOMPurify.sanitize(content.innerHTML,{ADD_TAGS:['figure','figcaption'],ADD_ATTR:['colspan','rowspan','scope','aria-label','loading','decoding','referrerpolicy']});
   const headings=[...articleNode.querySelectorAll('h2,h3')].filter(node=>node.textContent.trim());
   contentsNode.replaceChildren();
   if(!headings.length){
    const note=document.createElement('span');note.textContent=text.empty;contentsNode.append(note);
   }
   tocSummary.textContent=headings.length+' '+(lang==='id'?'BAB':'SECTIONS');
   headings.forEach((heading,index)=>{
    const id='section-'+index;heading.id=id;
    const link=document.createElement('a');link.href='#'+id;link.classList.add(heading.tagName.toLowerCase()==='h3'?'reader-toc-h3':'reader-toc-h2');link.textContent=heading.textContent.replace(/\[.*?\]/g,'').trim();
    link.addEventListener('click',()=>{setActiveSection(id);if(mobileToc.matches)setTocExpanded(false);});
    contentsNode.append(link);
   });
   articleNode.querySelectorAll('table').forEach(table=>{
    const wrapper=document.createElement('div');wrapper.className='reader-table-scroll';
    table.parentNode.insertBefore(wrapper,table);wrapper.append(table);
   });
   observeSections(headings);
   articleNode.removeAttribute('aria-busy');
   updateReadingProgress();
  }).catch(error=>{
   if(currentRequest!==requestId)return;
   console.error('Archive Reader article:',error);
   articleNode.innerHTML='<div class="reader-error"><h2>'+(lang==='id'?'Artikel tidak tersedia':'Article unavailable')+'</h2><p>'+text.error+'</p><a href="'+original+'" target="_blank" rel="noopener noreferrer">'+(lang==='id'?'Buka sumber asli':'Open original source')+' ↗</a><br><button class="reader-retry" id="readerRetry" type="button">'+(lang==='id'?'Coba lagi':'Try again')+'</button></div>';
   articleNode.removeAttribute('aria-busy');
   contentsNode.textContent='—';
   document.getElementById('readerRetry')?.addEventListener('click',loadArticle);
  }).finally(()=>clearTimeout(timeout));
 };
 loadArticle();
})();