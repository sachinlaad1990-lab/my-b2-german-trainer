/* B2 Verb-Nomen flashcard section. Uses its own local progress key and does not touch existing decks. */
(() => {
  "use strict";
  const cards = Array.isArray(window.VERB_NOMEN_CARDS) ? window.VERB_NOMEN_CARDS : [];
  const STORE = "b2VerbNomenProgress_v1";
  let progress = {}, filtered = cards.slice(), index = 0, revealed = false, initialized = false;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  function load(){try{progress=JSON.parse(localStorage.getItem(STORE)||"{}")||{};}catch(_){progress={};}}
  function save(){try{localStorage.setItem(STORE,JSON.stringify(progress));}catch(_){}}
  function current(){return filtered[index]||null;}
  function stats(){const learned=cards.filter(c=>progress[c.id]?.status==="learned").length,difficult=cards.filter(c=>progress[c.id]?.status==="difficult").length;return{learned,difficult,remaining:cards.length-learned};}
  function speak(text){if(!("speechSynthesis"in window)){$("vnStatus").textContent="Speech is not available in this browser.";return;}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="de-DE";u.rate=.88;window.speechSynthesis.speak(u);}
  function applyFilters(keepCurrent=false){
    const oldId=keepCurrent?current()?.id:null,q=($("vnSearch").value||"").trim().toLocaleLowerCase("de"),category=$("vnCategory").value,status=$("vnStatusFilter").value;
    filtered=cards.filter(c=>{const textMatch=!q||[c.term,c.meaning,c.example,c.translation].some(v=>v.toLocaleLowerCase("de").includes(q));const catMatch=category==="all"||c.category===category;const s=progress[c.id]?.status||"new";return textMatch&&catMatch&&(status==="all"||s===status);});
    index=oldId?Math.max(0,filtered.findIndex(c=>c.id===oldId)):0;if(index<0)index=0;revealed=false;render();
  }
  function render(){
    const c=current(),st=stats();
    $("vnTotal").textContent=cards.length;$("vnLearned").textContent=st.learned;$("vnRemaining").textContent=st.remaining;$("vnDifficult").textContent=st.difficult;
    $("vnProgressBar").style.width=(st.learned/cards.length*100)+"%";$("vnProgressText").textContent=st.learned+" of "+cards.length+" marked learned";
    $("vnPosition").textContent=filtered.length?(index+1)+" / "+filtered.length:"0 / 0";
    $("vnEmpty").classList.toggle("hidden",!!c);$("vnCard").classList.toggle("hidden",!c);
    $("vnPrev").disabled=!c||index===0;$("vnNext").disabled=!c||index>=filtered.length-1;$("vnShuffle").disabled=filtered.length<2;
    if(!c){$("vnTerm").textContent="No cards found";$("vnCategoryLabel").textContent="";$("vnAnswer").classList.add("hidden");$("vnReveal").disabled=true;$("vnLearnedBtn").disabled=true;$("vnDifficultBtn").disabled=true;return;}
    $("vnReveal").disabled=false;$("vnLearnedBtn").disabled=false;$("vnDifficultBtn").disabled=false;
    $("vnTerm").textContent=c.term;$("vnCategoryLabel").textContent=c.category;$("vnCardNumber").textContent="Card "+c.id;
    $("vnMeaning").textContent=c.meaning;$("vnExample").textContent=c.example;$("vnTranslation").textContent=c.translation;
    $("vnAnswer").classList.toggle("hidden",!revealed);$("vnReveal").textContent=revealed?"Hide meaning & example":"Show meaning & example";
    const state=progress[c.id]?.status||"new";$("vnCardState").textContent=state==="learned"?"✓ Learned":state==="difficult"?"↻ Need practice":"New";
    $("vnLearnedBtn").classList.toggle("primary",state==="learned");$("vnDifficultBtn").classList.toggle("secondary",state==="difficult");
    $("vnStatus").textContent=state==="learned"?"You have marked this expression as learned.":state==="difficult"?"This expression is in your practice list.":"Try to remember the meaning before revealing the answer.";
  }
  function move(delta){if(!filtered.length)return;index=Math.max(0,Math.min(filtered.length-1,index+delta));revealed=false;render();}
  function mark(status){const c=current();if(!c)return;if(progress[c.id]?.status===status)delete progress[c.id];else progress[c.id]={status,updatedAt:Date.now()};save();render();}
  function init(){
    if(initialized)return;initialized=true;load();
    const categories=[...new Set(cards.map(c=>c.category))];
    $("vnCategory").innerHTML='<option value="all">All categories</option>'+categories.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");
    $("vnSearch").addEventListener("input",()=>applyFilters());$("vnCategory").addEventListener("change",()=>applyFilters());$("vnStatusFilter").addEventListener("change",()=>applyFilters());
    $("vnPrev").addEventListener("click",()=>move(-1));$("vnNext").addEventListener("click",()=>move(1));
    $("vnReveal").addEventListener("click",()=>{revealed=!revealed;render();});$("vnLearnedBtn").addEventListener("click",()=>mark("learned"));$("vnDifficultBtn").addEventListener("click",()=>mark("difficult"));
    $("vnSpeakTerm").addEventListener("click",()=>{const c=current();if(c)speak(c.term);});$("vnSpeakExample").addEventListener("click",()=>{const c=current();if(c)speak(c.example);});
    $("vnShuffle").addEventListener("click",()=>{if(filtered.length<2)return;const active=current()?.id;for(let i=filtered.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[filtered[i],filtered[j]]=[filtered[j],filtered[i]];}index=Math.max(0,filtered.findIndex(c=>c.id===active));revealed=false;render();});
    $("vnReset").addEventListener("click",()=>{if(!confirm("Reset progress for all 200 Verb-Nomen cards? Your other app progress will not be changed."))return;progress={};save();applyFilters();});
    applyFilters();
  }
  document.querySelectorAll('.tab[data-tab="verbNomen"]').forEach(b=>b.addEventListener("click",init));
  window.addEventListener("storage",e=>{if(e.key===STORE){load();render();}});
  const style=document.createElement("style");
  style.textContent="#verbNomen .vn-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:14px 0}"+
  "#verbNomen .vn-stat{border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--panel)}"+
  "#verbNomen .vn-stat strong{display:block;font-size:1.55rem}#verbNomen .vn-stat span{font-size:.84rem;color:var(--muted)}"+
  "#verbNomen .vn-progress{height:9px;border-radius:20px;background:var(--line);overflow:hidden;margin:10px 0}#verbNomen .vn-progress>div{height:100%;width:0;background:var(--good);transition:width .2s}"+
  "#verbNomen .vn-filters{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px}#verbNomen .vn-card{max-width:760px;margin:18px auto 0;text-align:center;padding:clamp(20px,4vw,36px)}"+
  "#verbNomen .vn-term{font-size:clamp(1.65rem,5vw,2.6rem);font-weight:800;line-height:1.25;overflow-wrap:anywhere;margin:18px 0}"+
  "#verbNomen .vn-category{display:inline-block;border-radius:30px;background:var(--accent2);color:var(--accent);padding:5px 12px;font-size:.82rem;font-weight:700}"+
  "#verbNomen .vn-answer{margin:18px auto 0;text-align:left;max-width:620px;border:1px solid var(--line);border-radius:12px;padding:17px;background:var(--accent2);line-height:1.65}#verbNomen .vn-answer p{margin:7px 0}#verbNomen .vn-answer .vn-example{font-size:1.05rem;font-weight:650}"+
  "#verbNomen .vn-actions{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:16px}#verbNomen .vn-nav{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:16px}#verbNomen .vn-state{font-size:.84rem;color:var(--muted);margin-top:8px}"+
  "@media(max-width:650px){#verbNomen .vn-filters{grid-template-columns:1fr}#verbNomen .vn-stats{gap:7px}#verbNomen .vn-stat{padding:9px}#verbNomen .vn-stat strong{font-size:1.3rem}#verbNomen .vn-nav button{padding:9px}}";
  document.head.appendChild(style);
})();