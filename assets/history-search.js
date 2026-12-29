(() => {
 const form=document.getElementById('searchForm');
 const input=document.getElementById('searchInput');
 const results=document.getElementById('searchResults');
 const centuryFilter=document.getElementById('centuryFilter');
 if(!form||!input||!results||!centuryFilter)return;

 const words={
  id:{loading:'Mencari di Wikidata…',empty:'Tidak ada hasil yang cocok. Coba kata kunci lebih spesifik.',error:'Pencarian gagal. Periksa koneksi internet lalu coba lagi.',noDescription:'Deskripsi belum tersedia.',source:'Buka entri Wikidata',article:'Baca artikel',coordinates:'Koordinat',period:'Periode',none:'Koordinat belum tersedia',count:'hasil ditemukan',filteredEmpty:'Tidak ada entri bertanggal pada periode ini. Coba pilih Semua abad.'},
  en:{loading:'Searching Wikidata…',empty:'No matching results. Try a more specific search term.',error:'Search failed. Check your connection and try again.',noDescription:'No description available.',source:'Open Wikidata entry',article:'Read article',coordinates:'Coordinates',period:'Period',none:'Coordinates unavailable',count:'results found',filteredEmpty:'No dated entries in this period. Try All centuries.'}
 };
 const lang=()=>document.documentElement.lang==='en'?'en':'id';
 let currentItems=[];
 let currentEntities={};
 let searchRequest=0;

 function state(message){
  results.replaceChildren();
  const n=document.createElement('div');
  n.className='search-state';
  n.textContent=message;
  results.appendChild(n);
 }
 function year(claims,property){
  const time=claims?.[property]?.[0]?.mainsnak?.datavalue?.value?.time;
  const match=time?.match(/([+-])(\d+)-/);
  return match?Number(match[1]+match[2]):null;
 }
 function entityYear(entity){
  const claims=entity?.claims||{};
  for(const property of ['P571','P569','P580','P585']){
   const value=year(claims,property);
   if(value!==null)return value;
  }
  return null;
 }
 function matchesFilter(entity){
  const selected=centuryFilter.value;
  if(selected==='all')return true;
  const value=entityYear(entity);
  if(value===null)return false;
  if(selected==='bce')return value<0;
  if(value<1)return false;
  return Math.floor((value-1)/100)+1===Number(selected);
 }
 function render(item,entity,l){
  const w=words[l],claims=entity?.claims||{};
  const point=claims.P625?.[0]?.mainsnak?.datavalue?.value;
  const coords=point&&Number.isFinite(point.latitude)&&Number.isFinite(point.longitude)?{lat:point.latitude,lng:point.longitude}:null;
  const y=entityYear(entity);
  const card=document.createElement('article');card.className='search-result';
  const h=document.createElement('h3');h.textContent=item.label||item.id;card.appendChild(h);
  const p=document.createElement('p');p.textContent=item.description||w.noDescription;card.appendChild(p);
  const meta=document.createElement('div');meta.className='search-result-meta';
  const id=document.createElement('span');id.className='qid';id.textContent=item.id;meta.appendChild(id);
  const loc=document.createElement('span');loc.textContent=coords?w.coordinates+': '+coords.lat.toFixed(3)+', '+coords.lng.toFixed(3):w.none;meta.appendChild(loc);
  if(y!==null){const date=document.createElement('span');date.textContent=w.period+': '+(y<0?Math.abs(y)+(l==='id'?' SM':' BCE'):y+(l==='id'?' M':' CE'));meta.appendChild(date);}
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
   [w.period,y===null?(l==='id'?'Tidak tercatat':'Not recorded'):(y<0?Math.abs(y)+(l==='id'?' SM':' BCE'):y+(l==='id'?' M':' CE'))],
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
   ?'Data terstruktur ini berasal dari Wikidata dan dapat berisi informasi yang belum lengkap atau diperdebatkan. Jumlah rujukan bukan jaminan bahwa setiap klaim telah diverifikasi secara akademis.'
   :'These structured data come from Wikidata and may be incomplete or disputed. A reference count does not guarantee that every claim has been academically verified.';
  detailBody.appendChild(caveat);
  detail.appendChild(detailBody);card.appendChild(detail);

  const links=document.createElement('div');links.className='search-result-meta';links.style.marginTop='11px';
  const wd=document.createElement('a');wd.href='https://www.wikidata.org/wiki/'+encodeURIComponent(item.id);wd.target='_blank';wd.rel='noopener noreferrer';wd.textContent=w.source;links.appendChild(wd);
  const article=entity?.sitelinks?.idwiki||entity?.sitelinks?.enwiki;
  if(article?.url){const a=document.createElement('a');a.href=article.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=w.article;links.appendChild(a);}
  card.appendChild(links);
  if(coords){
   const btn=document.createElement('button');btn.type='button';btn.className='tool-button';btn.style.marginTop='12px';
   btn.textContent=l==='id'?'Tampilkan pada globe →':'Show on globe →';
   btn.addEventListener('click',()=>{
    window.dispatchEvent(new CustomEvent('archive:focus-coordinate',{detail:{lat:coords.lat,lng:coords.lng,title:item.label||item.id}}));
    document.getElementById('map')?.scrollIntoView({behavior:'smooth',block:'center'});
   });
   card.appendChild(btn);
  }
  return card;
 }
 function renderResults(){
  const l=lang(),w=words[l];
  const filtered=currentItems.filter(item=>matchesFilter(currentEntities[item.id]));
  results.replaceChildren();
  if(!filtered.length){
   state(currentItems.length?w.filteredEmpty:w.empty);
   return;
  }
  const label=document.createElement('div');label.className='search-state';
  label.textContent=filtered.length+' '+w.count+' · Wikidata';
  results.appendChild(label);
  filtered.forEach(item=>results.appendChild(render(item,currentEntities[item.id],l)));
 }
 async function search(q){
  const request=++searchRequest;
  const l=lang(),w=words[l];state(w.loading);
  currentItems=[];currentEntities={};
  try{
   const u=new URL('https://www.wikidata.org/w/api.php');
   u.search=new URLSearchParams({action:'wbsearchentities',search:q,language:l,uselang:l,type:'item',limit:'8',format:'json',origin:'*'});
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
  if(!input.value.trim()){
   currentItems=[];currentEntities={};
   results.replaceChildren();
  }
 });
 window.addEventListener('archive:language-change',()=>{
  const query=input.value.trim();
  if(query.length>=2)search(query);
  else renderResults();
 });
 centuryFilter.addEventListener('change',renderResults);
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const query=input.value.trim();
  if(query.length<2){state(lang()==='id'?'Masukkan minimal 2 karakter.':'Enter at least 2 characters.');return;}
  search(query);
 });
})();