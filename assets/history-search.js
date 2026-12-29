(() => {
 const form=document.getElementById('searchForm');
 const input=document.getElementById('searchInput');
 const results=document.getElementById('searchResults');
 const centuryFilter=document.getElementById('centuryFilter');
 if(!form||!input||!results||!centuryFilter)return;


 // Reduce simultaneous information density: keep the atlas dominant and
 // place location details inside a disclosure panel beneath the globe.
 const panel=document.querySelector('.side-panel');
 if(panel&&!panel.querySelector('.location-drawer')){
  const label=panel.querySelector('.panel-label');
  const title=panel.querySelector('#locationTitle');
  const drawer=document.createElement('details');
  drawer.className='location-drawer';
  const summary=document.createElement('summary');
  summary.className='location-summary';
  if(label)summary.appendChild(label);
  if(title)summary.appendChild(title);
  const content=document.createElement('div');
  content.className='location-content';
  while(panel.firstChild)content.appendChild(panel.firstChild);
  drawer.append(summary,content);
  panel.appendChild(drawer);
 }
 const layoutStyle=document.createElement('style');
 layoutStyle.id='archive-reader-layout-refinement';
 layoutStyle.textContent=`
  .shell{max-width:1600px;padding-left:clamp(18px,4vw,64px);padding-right:clamp(18px,4vw,64px)}
  .intro{padding-top:42px;padding-bottom:30px;margin-bottom:22px}
  .intro-note{display:none}
  h1{font-size:clamp(36px,4.2vw,56px);max-width:700px}
  .intro p{max-width:620px}
  .atlas-card{margin-bottom:48px}
  .atlas-top{min-height:64px;padding:14px 20px}
  .map-layout{display:block;min-height:0}
  #map{height:min(72vh,760px);min-height:520px}
  .side-panel{display:block;padding:0;border:0;border-top:1px solid var(--line);background:#fffefa}
  .location-drawer{width:100%}
  .location-summary{display:flex;align-items:center;gap:18px;min-height:68px;padding:12px 22px;cursor:pointer;list-style:none}
  .location-summary::-webkit-details-marker{display:none}
  .location-summary:after{content:'+';margin-left:auto;color:var(--olive-dark);font-size:20px;font-weight:300}
  .location-drawer[open] .location-summary:after{content:'−'}
  .location-summary .panel-label{flex:0 0 auto;margin:0}
  .location-summary .panel-title{margin:0;font-size:20px;line-height:1.3}
  .location-content{padding:4px 24px 22px;max-width:920px}
  .location-content .panel-copy{max-width:760px}
  .location-content .panel-rule{margin:16px 0 8px}
  .location-content .nearby-history{margin:14px 0}
  .location-content .status-note{margin-top:14px;max-width:760px}
  .timeline{padding:18px 22px 16px}
  .timeline-head{margin-bottom:12px}
  .timeline-caption{margin-top:9px}
  .below{gap:48px;margin-bottom:64px}
  .info-card{padding-top:22px}
  .search-results{max-width:100%;gap:9px}
  .search-result{padding:13px 15px}
  @media(max-width:700px){
   .intro{padding:32px 0 22px}
   h1{font-size:clamp(34px,9vw,44px)}
   #map{height:58vh;min-height:380px}
   .location-summary{min-height:62px;padding:12px 15px;gap:10px;align-items:flex-start}
   .location-summary .panel-label{font-size:7px;padding-top:5px}
   .location-summary .panel-title{font-size:18px}
   .location-content{padding:2px 16px 18px}
   .timeline{padding:17px 15px}
   .below{gap:28px;margin-bottom:42px}
  }
 `;
 document.head.appendChild(layoutStyle);

 const words={
  id:{loading:'Mencari di Wikidata…',empty:'Tidak ada hasil yang cocok. Coba kata kunci lebih spesifik.',error:'Pencarian gagal. Periksa koneksi internet lalu coba lagi.',noDescription:'Deskripsi belum tersedia.',source:'Buka entri Wikidata',article:'Baca artikel',coordinates:'Koordinat',period:'Periode',none:'Koordinat belum tersedia',count:'hasil ditemukan',filteredEmpty:'Tidak ada hasil yang cocok. Coba kata kunci lain.'},
  en:{loading:'Searching Wikidata…',empty:'No matching results. Try a more specific search term.',error:'Search failed. Check your connection and try again.',noDescription:'No description available.',source:'Open Wikidata entry',article:'Read article',coordinates:'Coordinates',period:'Period',none:'Coordinates unavailable',count:'results found',filteredEmpty:'No matching results. Try another search term.'}
 };
 const lang=()=>document.documentElement.lang==='en'?'en':'id';
 let currentItems=[];
 let currentEntities={};
 let searchRequest=0;

 function focusAtlas(){
  document.querySelector('header [data-page-link="atlas"]')?.click();
  requestAnimationFrame(()=>document.getElementById('map')?.scrollIntoView({behavior:'smooth',block:'center'}));
 }
 function state(message){
  results.replaceChildren();
  const n=document.createElement('div');
  n.className='search-state';
  n.textContent=message;
  results.appendChild(n);
 }
 function entityYears(entity){
  const claims=entity?.claims||{};
  const years=['P571','P569','P570','P576','P580','P585','P582'].flatMap(property=>
   (claims[property]||[]).map(statement=>{
    const time=statement?.mainsnak?.datavalue?.value?.time;
    const match=time?.match(/([+-])(\d+)-/);
    return match?Number(match[1]+match[2]):null;
   })
  ).filter(value=>value!==null&&Number.isFinite(value));
  return [...new Set(years)].sort((a,b)=>a-b);
 }
 function yearFromTime(time){
  const match=typeof time==='string'?time.match(/([+-])(\d+)-/):null;
  if(!match)return null;
  const year=Number(match[1]+match[2]);
  return Number.isFinite(year)?year:null;
 }
 function primaryYear(entity){
  const claims=entity?.claims||{};
  const careerYears=(claims.P39||[]).flatMap(statement=>
   (statement.qualifiers?.P580||[]).map(qualifier=>yearFromTime(qualifier.datavalue?.value?.time))
  ).filter(year=>year!==null);
  if(careerYears.length)return Math.min(...careerYears);
  for(const property of ['P580','P571','P585','P569']){
   const year=(claims[property]||[]).map(statement=>yearFromTime(statement?.mainsnak?.datavalue?.value?.time)).find(value=>value!==null);
   if(year!==undefined)return year;
  }
  return null;
 }
 function finalYear(entity){
  const claims=entity?.claims||{};
  for(const property of ['P582','P576','P570']){
   const years=(claims[property]||[]).map(statement=>yearFromTime(statement?.mainsnak?.datavalue?.value?.time)).filter(value=>value!==null);
   if(years.length)return Math.max(...years);
  }
  return null;
 }
 function coordinatesFromClaims(claims){
  const point=claims?.P625?.[0]?.mainsnak?.datavalue?.value;
  return point&&Number.isFinite(point.latitude)&&Number.isFinite(point.longitude)
   ?{lat:point.latitude,lng:point.longitude}:null;
 }
 async function fetchWikidataEntities(ids){
  const unique=[...new Set(ids)].filter(Boolean).slice(0,45);
  if(!unique.length)return {};
  const url=new URL('https://www.wikidata.org/w/api.php');
  url.search=new URLSearchParams({action:'wbgetentities',ids:unique.join('|'),props:'claims',format:'json',origin:'*'});
  const response=await fetch(url);
  if(!response.ok)throw Error('Wikidata location lookup failed');
  const data=await response.json();
  return data.entities||{};
 }
 function averageCoordinates(points){
  if(!points.length)return null;
  const vectors=points.map(point=>{
   const lat=point.lat*Math.PI/180,lng=point.lng*Math.PI/180;
   return [Math.cos(lat)*Math.cos(lng),Math.cos(lat)*Math.sin(lng),Math.sin(lat)];
  });
  const x=vectors.reduce((sum,v)=>sum+v[0],0)/vectors.length;
  const y=vectors.reduce((sum,v)=>sum+v[1],0)/vectors.length;
  const z=vectors.reduce((sum,v)=>sum+v[2],0)/vectors.length;
  return {lat:Math.atan2(z,Math.hypot(x,y))*180/Math.PI,lng:Math.atan2(y,x)*180/Math.PI};
 }
 async function coordinatesForEntity(entity){
  const direct=coordinatesFromClaims(entity?.claims);
  if(direct)return {...direct,source:'Koordinat entri'};
  const claims=entity?.claims||{};
  const birthplace=claims.P19?.[0]?.mainsnak?.datavalue?.value?.id;
  if(birthplace){
   const places=await fetchWikidataEntities([birthplace]);
   const point=coordinatesFromClaims(places[birthplace]?.claims);
   if(point)return {...point,source:'Tempat kelahiran'};
  }
  let locationIds=(claims.P276||[]).map(statement=>statement.mainsnak?.datavalue?.value?.id).filter(Boolean);
  let isEventRegion=false;
  if(!locationIds.length){
   const partIds=(claims.P527||[]).map(statement=>statement.mainsnak?.datavalue?.value?.id).filter(Boolean);
   if(partIds.length){
    const parts=await fetchWikidataEntities(partIds);
    locationIds=Object.values(parts).flatMap(part=>
     (part.claims?.P276||[]).map(statement=>statement.mainsnak?.datavalue?.value?.id).filter(Boolean)
    );
    isEventRegion=locationIds.length>0;
   }
  }
  if(locationIds.length){
   const places=await fetchWikidataEntities(locationIds);
   const points=Object.values(places).map(place=>coordinatesFromClaims(place.claims)).filter(Boolean);
   const center=averageCoordinates(points);
   if(center)return {...center,source:points.length>1||isEventRegion?'Cakupan geografis (perkiraan)':'Lokasi terkait'};
  }
  return null;
 }
 function formatYear(value,l){
  return value<=0?Math.abs(value)+1+(l==='id'?' SM':' BCE'):value+(l==='id'?' M':' CE');
 }
 function matchesFilter(entity){
  const selected=centuryFilter.value;
  if(selected==='all')return true;
  const claims=entity?.claims||{};
  const yearOf=statement=>{
   const time=statement?.mainsnak?.datavalue?.value?.time;
   const match=typeof time==='string'?time.match(/([+-])(\d+)-/):null;
   if(!match)return null;
   const value=Number(match[1]+match[2]);
   return Number.isFinite(value)?value:null;
  };
  const values=property=>(claims[property]||[]).map(yearOf).filter(value=>value!==null);
  let start,end;
  if(selected==='bce'){start=-Infinity;end=0;}
  else {const century=Number(selected);start=(century-1)*100+1;end=century*100;}
  const intervals=[['P569','P570'],['P571','P576'],['P580','P582']];
  if(intervals.some(([startProperty,endProperty])=>{
   const starts=values(startProperty),ends=values(endProperty);
   return starts.some(a=>ends.some(b=>a<=end&&b>=start));
  }))return true;
  return ['P569','P570','P571','P576','P580','P585','P582'].some(property=>
   values(property).some(year=>year>=start&&year<=end)
  );
 }
 function render(item,entity,l){
  const w=words[l],claims=entity?.claims||{};
  const point=claims.P625?.[0]?.mainsnak?.datavalue?.value;
  const coords=point&&Number.isFinite(point.latitude)&&Number.isFinite(point.longitude)?{lat:point.latitude,lng:point.longitude}:null;
  const years=entityYears(entity);
  const card=document.createElement('article');card.className='search-result';
  const h=document.createElement('h3');h.textContent=item.label||item.id;card.appendChild(h);
  const p=document.createElement('p');p.textContent=item.description||w.noDescription;card.appendChild(p);
  const meta=document.createElement('div');meta.className='search-result-meta';
  const id=document.createElement('span');id.className='qid';id.textContent=item.id;meta.appendChild(id);
  const loc=document.createElement('span');loc.textContent=coords?w.coordinates+': '+coords.lat.toFixed(3)+', '+coords.lng.toFixed(3):w.none;meta.appendChild(loc);
  if(years.length){const date=document.createElement('span');date.textContent=w.period+': '+years.slice(0,3).map(value=>formatYear(value,l)).join(' · ')+(years.length>3?' …':'');meta.appendChild(date);}
  card.appendChild(meta);

  const statements=Object.values(claims).flat();
  const referenceCount=statements.reduce((total,statement)=>total+(statement.references?.length||0),0);
  const referenceUrls=[...new Set(statements.flatMap(statement=>(statement.references||[]).flatMap(reference=>{
   const value=reference.snaks?.P854?.[0]?.datavalue?.value;
   if(typeof value!=='string')return [];
   try{const url=new URL(value);return url.protocol==='https:'?[url.href]:[];}catch{return [];}
  })))].slice(0,3);
  const sourceBox=document.createElement('div');sourceBox.className='search-sources';
  const sourceLabel=document.createElement('span');
  sourceLabel.textContent=l==='id'?referenceCount+' rujukan tercatat di Wikidata':referenceCount+' references recorded in Wikidata';
  sourceBox.appendChild(sourceLabel);
  if(referenceUrls.length){
   const sourceLinks=document.createElement('div');sourceLinks.className='search-source-links';
   referenceUrls.forEach((url,index)=>{
    const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';
    link.textContent=(l==='id'?'Sumber ':'Source ')+(index+1);sourceLinks.appendChild(link);
   });
   sourceBox.appendChild(sourceLinks);
  }else{
   const note=document.createElement('span');
   note.textContent=l==='id'?'Tautan sumber eksternal tidak tersedia pada data ini.':'No external source URL is available in this record.';
   sourceBox.appendChild(note);
  }
  card.appendChild(sourceBox);

  const detail=document.createElement('details');detail.className='search-detail';
  const summary=document.createElement('summary');
  summary.textContent=l==='id'?'Lihat detail data':'View data details';
  detail.appendChild(summary);
  const detailBody=document.createElement('div');detailBody.className='search-detail-body';
  const statementCount=Object.values(claims).reduce((total,values)=>total+(Array.isArray(values)?values.length:0),0);
  const detailRows=[
   [l==='id'?'ID Wikidata':'Wikidata ID',item.id],
   [l==='id'?'Pernyataan terstruktur':'Structured statements',String(statementCount)],
   [l==='id'?'Jumlah rujukan':'Reference count',String(referenceCount)],
   [w.period,years.length?years.slice(0,3).map(value=>formatYear(value,l)).join(' · ')+(years.length>3?' …':''):(l==='id'?'Tidak tercatat':'Not recorded')],
   [w.coordinates,coords?coords.lat.toFixed(5)+', '+coords.lng.toFixed(5):w.none]
  ];
  detailRows.forEach(([label,value])=>{
   const row=document.createElement('div');row.className='search-detail-row';
   const key=document.createElement('span');key.textContent=label;
   const val=document.createElement('strong');val.textContent=value;
   row.append(key,val);detailBody.appendChild(row);
  });
  const caveat=document.createElement('p');caveat.className='search-detail-note';
  caveat.textContent=l==='id'
   ?'Data terstruktur ini berasal dari Wikidata dan dapat berisi informasi yang belum lengkap atau diperdebatkan. Filter periode mencocokkan tanggal dari beberapa jenis klaim; tanggal tersebut belum tentu menunjukkan waktu peristiwa yang sama. Jumlah rujukan bukan jaminan verifikasi akademis.'
   :'These structured data come from Wikidata and may be incomplete or disputed. The period filter checks dates across several claim types; those dates may not represent the same historical event. A reference count does not guarantee academic verification.';
  detailBody.appendChild(caveat);
  detail.appendChild(detailBody);card.appendChild(detail);

  const links=document.createElement('div');links.className='search-result-meta';links.style.marginTop='11px';
  const wd=document.createElement('a');wd.href='https://www.wikidata.org/wiki/'+encodeURIComponent(item.id);wd.target='_blank';wd.rel='noopener noreferrer';wd.textContent=w.source;links.appendChild(wd);
  const articleKey=l==='id'&&entity?.sitelinks?.idwiki?'idwiki':entity?.sitelinks?.enwiki?'enwiki':entity?.sitelinks?.idwiki?'idwiki':null;
  const preferredArticle=articleKey?entity.sitelinks[articleKey]:null;
  const articleTitle=preferredArticle?.title||item.label;
  if(articleTitle){
   const articleLanguage=articleKey?(articleKey==='idwiki'?'id':'en'):l;
   const a=document.createElement('a');
   a.className='search-article-link';
   a.href='reader.html?lang='+articleLanguage+'&title='+encodeURIComponent(articleTitle)+'&from='+encodeURIComponent(item.label||item.id);
   a.textContent=w.article;
   links.appendChild(a);
  }
  card.appendChild(links);
  const btn=document.createElement('button');btn.type='button';btn.className='tool-button';btn.style.marginTop='12px';
  btn.textContent=l==='id'?'Telusuri pada atlas →':'Explore in atlas →';
  btn.addEventListener('click',async()=>{
   btn.disabled=true;
   btn.textContent=l==='id'?'Menyiapkan lokasi atlas…':'Preparing atlas location…';
   try{
    const resolved=coords||await coordinatesForEntity(entity);
    window.dispatchEvent(new CustomEvent('archive:select-entity',{detail:{
     title:item.label||item.id,
     lat:resolved?.lat??null,
     lng:resolved?.lng??null,
     coordinateSource:resolved?.source||null,
     year:primaryYear(entity),
     yearEnd:finalYear(entity)
    }}));
    focusAtlas();
   }catch(error){
    console.error('Archive Reader location lookup:',error);
    window.dispatchEvent(new CustomEvent('archive:select-entity',{detail:{
     title:item.label||item.id,lat:null,lng:null,year:primaryYear(entity),yearEnd:finalYear(entity)
    }}));
    focusAtlas();
   }finally{
    btn.disabled=false;
    btn.textContent=l==='id'?'Telusuri pada atlas →':'Explore in atlas →';
   }
  });  card.appendChild(btn);
  return card;
 }
 function renderResults(){
  const l=lang(),w=words[l];
  const allResults=currentItems.filter(item=>matchesFilter(currentEntities[item.id]));
  results.replaceChildren();
  if(!currentItems.length){
   state(w.empty);
   return;
  }
  if(!allResults.length){
   state(w.filteredEmpty);
   return;
  }
  const visible=allResults.slice(0,20);
  const label=document.createElement('div');label.className='search-state';
  label.textContent=visible.length+' '+(l==='id'?'ditampilkan dari ':'shown of ')+allResults.length+' '+w.count+' · Wikidata';
  results.appendChild(label);
  visible.forEach(item=>results.appendChild(render(item,currentEntities[item.id],l)));
 }
 async function search(q){
  const request=++searchRequest;
  const l=lang(),w=words[l];state(w.loading);
  currentItems=[];currentEntities={};
  try{
   const u=new URL('https://www.wikidata.org/w/api.php');
   u.search=new URLSearchParams({action:'wbsearchentities',search:q,language:l,uselang:l,type:'item',limit:'50',format:'json',origin:'*'});
   const sr=await fetch(u);if(!sr.ok)throw Error('Search request failed');
   const data=await sr.json();
   if(request!==searchRequest)return;
   const items=(data.search||[]).filter(x=>x.id);
   if(!items.length){state(w.empty);return;}
   const d=new URL('https://www.wikidata.org/w/api.php');
   d.search=new URLSearchParams({action:'wbgetentities',ids:items.map(x=>x.id).join('|'),props:'claims|sitelinks',languages:'id|en',format:'json',origin:'*'});
   const dr=await fetch(d);if(!dr.ok)throw Error('Entity request failed');
   const detail=await dr.json();
   if(request!==searchRequest)return;
   currentItems=items;
   currentEntities=detail.entities||{};
   renderResults();
  }catch(error){
   if(request!==searchRequest)return;
   console.error('Archive Reader search:',error);
   state(w.error);
  }
 }
 input.addEventListener('input',()=>{
  searchRequest++;
  currentItems=[];currentEntities={};
  results.replaceChildren();
 });
 window.addEventListener('archive:language-change',()=>{
  const query=input.value.trim();
  if(query.length>=2)search(query);
  else if(currentItems.length)renderResults();
  else results.replaceChildren();
 });
 centuryFilter.addEventListener('change',renderResults);
 window.addEventListener('archive:map-location-selected',()=>{
  searchRequest++;
  currentItems=[];currentEntities={};
  input.value='';
  results.replaceChildren();
 });
 window.addEventListener('archive:select-entity',()=>{
  searchRequest++;
  currentItems=[];currentEntities={};
  input.value='';
  results.replaceChildren();
 });
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const query=input.value.trim();
  if(query.length<2){state(lang()==='id'?'Masukkan minimal 2 karakter.':'Enter at least 2 characters.');return;}
  search(query);
 });
 window.addEventListener('keydown',event=>{
  const target=event.target;
  const typing=target instanceof HTMLElement && (target.isContentEditable || ['INPUT','TEXTAREA','SELECT'].includes(target.tagName));
  if(!typing && ((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k' || event.key==='/')){
   event.preventDefault();
   document.querySelector('header [data-page-link="search"]')?.click();
   requestAnimationFrame(()=>input.focus());
  }
  if(event.key==='Escape'&&target===input)input.blur();
 });
})();