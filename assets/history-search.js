(() => {
 const form=document.getElementById('searchForm'), input=document.getElementById('searchInput'), results=document.getElementById('searchResults');
 if(!form||!input||!results)return;
 const words={
 id:{loading:'Mencari di Wikidata…',empty:'Tidak ada hasil yang cocok. Coba kata kunci lebih spesifik.',error:'Pencarian gagal. Periksa koneksi internet lalu coba lagi.',noDescription:'Deskripsi belum tersedia.',source:'Buka entri Wikidata',article:'Baca artikel',coordinates:'Koordinat',period:'Periode',none:'Koordinat belum tersedia',count:'hasil ditemukan'},
 en:{loading:'Searching Wikidata…',empty:'No matching results. Try a more specific search term.',error:'Search failed. Check your connection and try again.',noDescription:'No description available.',source:'Open Wikidata entry',article:'Read article',coordinates:'Coordinates',period:'Period',none:'Coordinates unavailable',count:'results found'}
 };
 const lang=()=>document.documentElement.lang==='en'?'en':'id';
 function state(message){results.replaceChildren();const n=document.createElement('div');n.className='search-state';n.textContent=message;results.appendChild(n);}
 function year(claims,p){const t=claims?.[p]?.[0]?.mainsnak?.datavalue?.value?.time;const m=t?.match(/[+-](\d{1,6})-/);return m?Number(m[1]):null;}
 function render(item,entity,l){
  const w=words[l],c=entity?.claims||{},point=c.P625?.[0]?.mainsnak?.datavalue?.value;
  const coords=point&&Number.isFinite(point.latitude)&&Number.isFinite(point.longitude)?{lat:point.latitude,lng:point.longitude}:null;
  const y=year(c,'P571')??year(c,'P569')??year(c,'P580')??year(c,'P585');
  const card=document.createElement('article');card.className='search-result';
  const h=document.createElement('h3');h.textContent=item.label||item.id;card.appendChild(h);
  const p=document.createElement('p');p.textContent=item.description||w.noDescription;card.appendChild(p);
  const meta=document.createElement('div');meta.className='search-result-meta';
  const id=document.createElement('span');id.className='qid';id.textContent=item.id;meta.appendChild(id);
  const loc=document.createElement('span');loc.textContent=coords?w.coordinates+': '+coords.lat.toFixed(3)+', '+coords.lng.toFixed(3):w.none;meta.appendChild(loc);
  if(y!==null){const date=document.createElement('span');date.textContent=w.period+': '+(y<0?Math.abs(y)+(l==='id'?' SM':' BCE'):y+(l==='id'?' M':' CE'));meta.appendChild(date);}
  card.appendChild(meta);
  const links=document.createElement('div');links.className='search-result-meta';links.style.marginTop='11px';
  const wd=document.createElement('a');wd.href='https://www.wikidata.org/wiki/'+encodeURIComponent(item.id);wd.target='_blank';wd.rel='noopener noreferrer';wd.textContent=w.source;links.appendChild(wd);
  const article=entity?.sitelinks?.idwiki||entity?.sitelinks?.enwiki;
  if(article?.url){const a=document.createElement('a');a.href=article.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=w.article;links.appendChild(a);}
  card.appendChild(links);
  if(coords){const btn=document.createElement('button');btn.type='button';btn.className='tool-button';btn.style.marginTop='12px';btn.textContent=l==='id'?'Tampilkan pada globe →':'Show on globe →';btn.addEventListener('click',()=>{window.dispatchEvent(new CustomEvent('archive:focus-coordinate',{detail:{lat:coords.lat,lng:coords.lng,title:item.label||item.id}}));document.getElementById('map')?.scrollIntoView({behavior:'smooth',block:'center'});});card.appendChild(btn);}
  return card;
 }
 async function search(q){
  const l=lang(),w=words[l];state(w.loading);
  try{
   const u=new URL('https://www.wikidata.org/w/api.php');u.search=new URLSearchParams({action:'wbsearchentities',search:q,language:l,uselang:l,type:'item',limit:'8',format:'json',origin:'*'});
   const sr=await fetch(u);if(!sr.ok)throw Error('Search request failed');const data=await sr.json(),items=(data.search||[]).filter(x=>x.id);
   if(!items.length){state(w.empty);return;}
   const d=new URL('https://www.wikidata.org/w/api.php');d.search=new URLSearchParams({action:'wbgetentities',ids:items.map(x=>x.id).join('|'),props:'claims|sitelinks',languages:'id|en',format:'json',origin:'*'});
   const dr=await fetch(d);if(!dr.ok)throw Error('Entity request failed');const detail=await dr.json();
   results.replaceChildren();const label=document.createElement('div');label.className='search-state';label.textContent=items.length+' '+w.count+' · Wikidata';results.appendChild(label);
   items.forEach(item=>results.appendChild(render(item,detail.entities?.[item.id],l)));
  }catch(e){console.error('Archive Reader search:',e);state(w.error);}
 }
 input.addEventListener('input',()=>{if(!input.value.trim())results.replaceChildren();});
 form.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim();if(q.length<2){state(lang()==='id'?'Masukkan minimal 2 karakter.':'Enter at least 2 characters.');return;}search(q);});
})();