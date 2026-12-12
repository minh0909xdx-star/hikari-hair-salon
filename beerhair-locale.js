/* Public UI localization. Dictionaries are saved with the site; no visitor text is sent for translation. */
(() => {
 const locales=new Set(['vi','en','ko','ja','zh-CN','zh-TW','fr','de','ru','th','id','es']);
 const packs=new Map(), inFlight=new Map();
 const rememberedText=new WeakMap(), rememberedAttrs=new WeakMap();
 const noText='script, style, #profileEditor, .bc-msg.user, [data-beer-ai-origin], .bh-review-card p, .bh-review-card strong, #coverLanguage option';
 const noAttrs='script, style, #profileEditor, .feedback-photo img, [data-beer-ai-origin], .bc-msg.user';
 const attrs=['aria-label','placeholder','alt','title'];
 const norm=s=>s.replace(/\s+/g,' ').trim();
 const localFormat=(key,args,raw)=>{
  const result=packs.get(active)?.[key];if(!result)return raw;
  return result.replace(/\{([a-z]+)\}/g,(full,k)=>Object.hasOwn(args,k)?String(args[k]):full);
 };
 let active='vi', requested='vi', point=0;
 function lookup(raw){
  if(active==='vi'||!raw?.trim())return raw;
  const text=norm(raw), exact=packs.get(active)?.[text];
  if(exact)return raw.replace(raw.trim(),exact);
  let m;
  if((m=text.match(/^Ảnh (\d+) \/ (\d+)$/)))return localFormat('Ảnh {n} / {total}',{n:m[1],total:m[2]},raw);
  if((m=text.match(/^Mở ảnh feedback (\d+) cỡ lớn$/)))return localFormat('Mở ảnh feedback {n} cỡ lớn',{n:m[1]},raw);
  if((m=text.match(/^(\d) trên 5 sao$/)))return localFormat('{n} trên 5 sao',{n:m[1]},raw);
  if((m=text.match(/^(\d) sao: (.+)$/)))return localFormat('{n} sao: {label}',{n:m[1],label:lookup(m[2])},raw);
  if((m=text.match(/^Beerhair đã nhận lịch của bạn vào (.+)\. Mã lịch: ([^.]+)\. Nếu cần điều chỉnh/)))
   return localFormat('Beerhair đã nhận lịch của bạn vào {when}. Mã lịch: {id}. Nếu cần điều chỉnh, liên hệ tiệm qua Zalo hoặc hotline nhé.',{when:m[1],id:m[2]},raw);
  return raw;
 }
 function patchText(node){
  if(!node.parentElement||node.parentElement.closest(noText))return;
  const value=node.nodeValue, last=rememberedText.get(node);
  const original=last&&value===last.painted?last.original:value;
  const painted=lookup(original);
  if(painted===original&&!last)return;
  rememberedText.set(node,{original,painted});
  if(value!==painted)node.nodeValue=painted;
 }
 function patchAttributes(el){
  if(el.closest(noAttrs))return;
  let saved=rememberedAttrs.get(el);
  for(const attr of attrs){
   const v=el.getAttribute(attr);if(v===null)continue;
   const old=saved?.[attr],original=old&&v===old.painted?old.original:v;
   const painted=lookup(original);if(painted===original&&!old)continue;
   if(!saved){saved=Object.create(null);rememberedAttrs.set(el,saved);}
   saved[attr]={original,painted};
   if(v!==painted)el.setAttribute(attr,painted);
  }
 }
 function patchTree(el){
  if(!el?.isConnected)return;
  if(el.nodeType===Node.TEXT_NODE){patchText(el);return;}
  if(el.nodeType!==Node.ELEMENT_NODE)return;
  patchAttributes(el);
  for(const e of el.querySelectorAll('[aria-label],[title],[placeholder],[alt]'))patchAttributes(e);
  const nodes=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  while(nodes.nextNode())patchText(nodes.currentNode);
 }
 const pending=new Set();let queued=false;
 function queue(node){
  if(!node?.isConnected)return;pending.add(node);
  if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;const batch=[...pending];pending.clear();batch.forEach(patchTree);});}
 }
 const update=key=>{
  requested=locales.has(key)?key:'vi';const version=++point;
  const activate=id=>{if(version!==point)return;active=id;document.documentElement.lang=id;queue(document.body);};
  if(requested==='vi'){activate('vi');return;}
  if(packs.has(requested)){activate(requested);return;}
  const id=requested;
  if(!inFlight.has(id))inFlight.set(id,fetch('./assets/locales/'+id+'.json?v=20261212', {credentials:'same-origin'})
   .then(r=>{if(!r.ok)throw Error('locale file');return r.json();})
   .then(p=>{if(!p||typeof p!=='object')throw Error('invalid locale');packs.set(id,p);return p;})
   .finally(()=>inFlight.delete(id)));
  inFlight.get(id).then(()=>activate(id),()=>activate('vi'));
 };
 window.BeerhairLocale={translate:lookup,get language(){return active}};
 new MutationObserver(list=>{
  for(const change of list){
   if(change.type==='childList'){change.addedNodes.forEach(queue);}
   else if(change.type==='attributes'){patchAttributes(change.target);}
   else queue(change.target);
  }
 }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 window.addEventListener('beerhair:language-change',event=>update(event.detail));
 update(window.BeerhairSelectedLanguage||'vi');
})();
