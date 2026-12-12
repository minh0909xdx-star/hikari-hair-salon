/* Hikari AI chat widget. API URL is configured after deploying the Worker. */
(()=> {
 const API_URL = window.HIKARI_CHAT_API_URL || "";
 const launcher=document.createElement('button');
 launcher.id='beer-chat-launcher';launcher.type='button';launcher.setAttribute('aria-expanded','false');
 launcher.innerHTML='✦ <span>Chat với AnhBeer Hair</span>';
 const panel=document.createElement('section');panel.id='beer-chat-panel';panel.setAttribute('aria-label','Trò chuyện với AnhBeer Hair');
 panel.innerHTML='<header class="bc-head"><div class="bc-avatar">H</div><div><strong>AnhBeer Hair</strong><div class="bc-status">Trợ lý tư vấn AnhBeer Hair</div></div><button class="bc-close" type="button" aria-label="Đóng">×</button></header><div class="bc-messages" aria-live="polite"><div class="bc-msg bot">AnhBeer Hair xin chào! ✨\nMình có thể tư vấn sơ qua về dịch vụ, tham khảo giá và hướng dẫn đặt lịch. Bạn đang quan tâm điều gì?</div></div><div class="bc-quick"><button type="button">Bảng giá</button><button type="button">Tư vấn màu tóc</button><button type="button">Đặt lịch</button><button type="button">Gặp nhân viên</button></div><form class="bc-compose"><input aria-label="Tin nhắn" placeholder="Nhập tin nhắn..." autocomplete="off" maxlength="1500"><button type="submit" aria-label="Gửi">➤</button></form><div class="bc-foot">Tư vấn tham khảo · Cần đánh giá tóc? AnhBeer Hair sẽ hỗ trợ trực tiếp.</div>';
 const languageOptions=[['auto','Tự nhận diện / Auto'],['vi','Tiếng Việt'],['en','English'],['ko','한국어'],['ja','日本語'],['zh-CN','简体中文'],['zh-TW','繁體中文'],['fr','Français'],['de','Deutsch'],['ru','Русский'],['th','ไทย'],['id','Bahasa Indonesia'],['es','Español']];
 const currencyOptions=[['auto','Tự chọn / Auto (VND)'],...['VND','USD','AUD','EUR','GBP','CAD','NZD','JPY','KRW','CNY','TWD','HKD','SGD','THB','MYR','IDR','PHP','INR'].map(code=>[code,code])];
 const preferences=document.createElement('div');preferences.className='bc-preferences';
 function preferenceControl(label,key,choices){
  const field=document.createElement('label');field.textContent=label;
  const select=document.createElement('select');select.setAttribute('aria-label',label);
  for(const [value,caption] of choices){const opt=document.createElement('option');opt.value=value;opt.textContent=caption;select.append(opt);}
  try{const saved=sessionStorage.getItem(key);if(choices.some(([value])=>value===saved))select.value=saved;}catch{}
  select.addEventListener('change',()=>{try{sessionStorage.setItem(key,select.value);}catch{}});
  field.append(select);preferences.append(field);return select;
 }
 const languagePicker=preferenceControl('Ngôn ngữ / Language','beer-chat-language',languageOptions);
 const currencyPicker=preferenceControl('Tiền tệ / Currency','beer-chat-currency',currencyOptions);
 const validLanguage=key=>languageOptions.some(([value])=>value===key);
 function followEntryLanguage(key){if(validLanguage(key))languagePicker.value=key;}
 followEntryLanguage(window.BeerhairSelectedLanguage);
 window.addEventListener('beerhair:language-change',event=>followEntryLanguage(event.detail));
 languagePicker.addEventListener('change',()=>{
  const key=languagePicker.value;if(!validLanguage(key))return;window.BeerhairSelectedLanguage=key;
  window.dispatchEvent(new CustomEvent('beerhair:language-change',{detail:key}));
 });
 panel.querySelector('.bc-head').after(preferences);
 document.body.append(launcher,panel);
 const messages=panel.querySelector('.bc-messages'),form=panel.querySelector('form'),input=panel.querySelector('input');
 const history=[];
 const booking=window.BeerhairChatBooking?.attach({panel,messages,composer:form,add:(...args)=>add(...args)});
 function getSizeReply(value){
  const raw=value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const q=raw.replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
  if(/\b(gia|gia ca|bao nhieu|tien|dat lich|booking|u dai|khuyen mai)\b/.test(q)) return '';
  const all=/\bs\s+(?:size\s+)?m\s+(?:(?:va|hay)\s+)?(?:size\s+)?l\b/.test(q);
  const size=/\b(size|co toc|kich thuoc toc)\b/.test(q);
  const ask=/\b(la gi|la sao|nghia la gi|the nao|la size nao|size nao|size gi|phan biet|khac nhau|tinh the nao)\b/.test(q);
  if(!(all||(size&&ask)))return '';
  const label='Tiệm chia size theo độ dài tóc như sau:\n';
  return label+'S: tóc ngắn ngang vai.\nM: tóc lỡ ngang lưng.\nL: tóc dài qua lưng.';
 }
 function renderBot(el,text){
  const safe=String(text).replace(/\\r\\n|\\n|\\r/g,'\n');
  const bold=/\*\*([^*\n]+)\*\*/g;
  let start=0, match;
  while((match=bold.exec(safe))){
   el.append(document.createTextNode(safe.slice(start, match.index)));
   const strong=document.createElement('strong');
   strong.textContent=match[1];
   el.append(strong);
   start=bold.lastIndex;
  }
  el.append(document.createTextNode(safe.slice(start)));
 }
 const add=(text,who='bot')=>{const el=document.createElement('div');el.className='bc-msg '+who;if(who==='bot')renderBot(el,text);else el.textContent=text;messages.append(el);messages.scrollTop=messages.scrollHeight;return el};
 const open=(focusInput=true)=>{panel.classList.add('is-open');launcher.setAttribute('aria-expanded','true');if(focusInput)input.focus()};
 const close=()=>{panel.classList.remove('is-open');launcher.setAttribute('aria-expanded','false')};
 // On touchscreens, show the chat without summoning the keyboard or zooming the page.
 launcher.addEventListener('click',()=>panel.classList.contains('is-open')?close():open(!window.matchMedia('(max-width: 480px), (pointer: coarse)').matches));
 panel.querySelector('.bc-close').addEventListener('click',close);
 function showContactChoices(){
  const choices=document.createElement('div');choices.className='bc-contact-choices';
  for(const [name,href] of [['Zalo','https://zalo.me/0397884473'],['Facebook','https://www.facebook.com/anhbeerisme.12']]){
   const link=document.createElement('a');link.href=href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=name;choices.append(link);
  }
  return choices;
 }
 let loadingBooking=false,bookingError=null;
 async function openBooking(retry=false){
  open(false);
  if(loadingBooking)return;
  loadingBooking=true;bookingError?.remove();bookingError=null;
  const pending=add('Đang mở form đặt lịch…');
  try{
   if(await booking?.startDirect(retry))return;
  }catch{}finally{pending.remove();loadingBooking=false;}
  bookingError=add('Chưa mở được form đặt lịch. Bạn có thể thử lại hoặc nhắn Beer để đặt hẹn.');
  const actions=showContactChoices();
  const button=document.createElement('button');button.type='button';button.textContent='Thử lại';button.addEventListener('click',()=>openBooking(true));
  actions.prepend(button);bookingError.append(actions);messages.scrollTop=messages.scrollHeight;button.focus();
 }
 function askServicePrice(service){
  open(false);
  if(input.disabled||loadingBooking){panel.querySelector('.bc-book h3')?.focus();return;}
  const question='Cho mình hỏi giá '+service+' tóc.';
  if(!['auto','vi'].includes(languagePicker.value)){send(question);return;}
  const reply='Bạn muốn hỏi giá '+service+' tóc đúng không? Trước khi báo giá, cho Beer biết độ dài tóc của bạn nhé:\nS: ngang vai\nM: ngang lưng\nL: qua lưng.';
  add(question,'user');
  const msg=add(reply);
  history.push({role:'user',content:question},{role:'assistant',content:reply});
  msg.tabIndex=-1;msg.focus();
 }
 for(const el of document.querySelectorAll('[data-beer-book], [data-beer-price]')){
  el.hidden=false;
  el.addEventListener('click',event=>{
   if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   if(el.hasAttribute('data-beer-book'))openBooking();
   else askServicePrice(el.dataset.beerPrice);
  });
 }
 async function send(text){
  const value=(text||'').trim();if(!value)return;
  if(await booking?.maybeStart(value)){if(input.value.trim()===value)input.value='';return;}
  add(value,'user');input.value='';
  history.push({role:'user',content:value});
  const sizeReply=['auto','vi'].includes(languagePicker.value)?getSizeReply(value):'';
  if(sizeReply){add(sizeReply);history.push({role:'assistant',content:sizeReply});return;}
  if(!API_URL){add('Mình chưa kết nối được lúc này. Bạn liên hệ nhân viên Hikari qua Zalo 0397884473 nhé.');return;}
  const pending=add('AnhBeer Hair đang xem thông tin…');
  try{
   const response=await fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:value,history:history.slice(0,-1),language:languagePicker.value,currency:currencyPicker.value})});
   const data=await response.json();pending.remove();
   if(!response.ok||!data.reply)throw new Error(data.error||'Request failed');
   add(data.reply).setAttribute('data-beer-ai-origin','');history.push({role:'assistant',content:data.reply});
  }catch(e){pending.remove();add('Mình chưa kết nối được lúc này. Bạn liên hệ nhân viên Hikari qua Zalo 0397884473 nhé.');}
 }
 form.addEventListener('submit',e=>{e.preventDefault();send(input.value)});
 panel.querySelectorAll('.bc-quick button').forEach(b=>{
  const command=b.textContent.trim();b.addEventListener('click',()=>{
  if(command==='Đặt lịch'){openBooking();return;}
  if(command==='Gặp nhân viên'){
   add('Bạn muốn liên hệ Hikari qua kênh nào?','bot');
   const choices=document.createElement('div');choices.className='bc-contact-choices';
   const fb=document.createElement('a');fb.href='https://www.facebook.com/anhbeerisme.12';fb.target='_blank';fb.rel='noopener noreferrer';fb.textContent='Facebook';
   const zalo=document.createElement('a');zalo.href='https://zalo.me/0397884473';zalo.target='_blank';zalo.rel='noopener noreferrer';zalo.textContent='Zalo';
   choices.append(fb,zalo);messages.append(choices);messages.scrollTop=messages.scrollHeight;
   return;
  }
  send(command);
 });});
})();
