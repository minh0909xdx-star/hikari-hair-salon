/* Beerhair direct bookings. Loaded before chat-widget.js. */
(() => {
 'use strict';
 const ENDPOINT='https://beerhair-khach.kh-ng-gian-l-2400.chatgpt.site/api/beerhair';
 const zone='Asia/Ho_Chi_Minh';
 const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
 const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
 const isBookingIntent=value=>{
  const q=normalize(value);
  return /\b(?:(?:dat|chot|hen|giu)\s+(?:mot\s+)?(?:lich|hen|slot)|booking|book\s+(?:a\s+)?(?:lich|slot|hen|appointment))\b/.test(q)
   && !/\b(?:huy|doi|kiem tra|xem lai|thong tin|phi|quy dinh)\s+(?:mot\s+)?(?:dat\s+)?(?:lich|booking)\b/.test(q);
 };
 const containsContact=value=>{
  const q=normalize(value);
  return /(?:^|[^\d])(?:\+?84|0)(?:[\s.()-]*\d){9,10}(?!\d)/.test(q) ||
   /\b(?:zalo\.me|zaloapp\.com)\//i.test(q) ||
   /\b(?:zalo|so dien thoai|sdt)\s*(?:(?:cua\s+)?(?:minh|em|toi|anh|chi|khach)\s*)?(?:la\b|:)\s*\S/i.test(q);
 };
 function vietTime(now=new Date()){
  const f=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const t=Object.fromEntries(f.formatToParts(now).map(p=>[p.type,p.value]));
  return {day:`${t.year}-${t.month}-${t.day}`,time:`${t.hour}:${t.minute}`};
 }
 function validate(input,now=new Date()){
  const name=clean(input.name,50),day=clean(input.day,10),time=clean(input.time,5),service=clean(input.service,75);
  const contactKind=input.contactKind;
  const raw=clean(input.contact,90);
  const contact=contactKind==='phone'?raw.replace(/[\s.()-]/g,''):raw;
  if(name.length<2||!service)return {error:'Bạn nhập tên và dịch vụ muốn làm nhé.'};
  if(!/^20\d\d-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
   return {error:'Ngày hoặc giờ chưa đúng.'};
  if(time<'09:00'||time>'20:30')return {outside:true,error:'Chat chỉ nhận giờ hẹn từ 09:00 đến 20:30. Hẹn ngoài giờ, bạn liên hệ tiệm trực tiếp nhé.'};
  const current=vietTime(now);
  if(day<current.day||day===current.day&&time<=current.time)return {error:'Chọn giờ hẹn ở tương lai theo giờ Việt Nam nhé.'};
  if(contactKind==='phone'?!/^(?:0\d{9}|(?:\+?84)\d{9})$/.test(contact):contactKind!=='zalo'||contact.length<3||/[\u0000-\u001f\u007f]/.test(contact))
   return {error:'Bạn nhập một số điện thoại hợp lệ hoặc Zalo có thể liên hệ nhé.'};
  return {value:{name,day,time,service,contactKind,contact}};
 }
 function make(tag,label){
  const node=document.createElement(tag);if(label)node.textContent=label;return node;
 }
 function addLabel(parent,text,tag,props){
  const label=make('label',text),node=make(tag);
  Object.assign(node,props);label.append(node);parent.append(label);return node;
 }
 function uuid(){
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
  const arr=crypto.getRandomValues(new Uint8Array(16));arr[6]=(arr[6]&15)|64;arr[8]=(arr[8]&63)|128;
  const hex=Array.from(arr,b=>b.toString(16).padStart(2,'0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/,'$1-$2-$3-$4-$5');
 }
 function attach({panel,messages,composer,add}){
  if(!panel||!messages||!composer||typeof add!=='function')return null;
  let introAt=0,capPromise=null,allowed=false,card=null,inFlight=false;
  const composeFields=[...composer.querySelectorAll('input,button')];
  function avail(force=false){
   if(!force&&capPromise&&Date.now()-introAt<15000)return capPromise;
   introAt=Date.now();
   const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),2500);
   capPromise=fetch(ENDPOINT+'?op=capabilities',{cache:'no-store',credentials:'omit',signal:ctrl.signal})
    .then(async r=>r.ok&&(await r.json()).bookings===true).then(result=>(allowed=result),()=>{allowed=false;return false;})
    .finally(()=>clearTimeout(timer));
   return capPromise;
  }
  function unlock(){
   if(card)card.remove();card=null;inFlight=false;
   for(const field of composeFields)field.disabled=false;
  }
  function scroll(){messages.scrollTop=messages.scrollHeight;}
  // Existing contacts in booking fields never enter model history or the general message composer.
  function start(){
   if(card){card.querySelector('h3')?.focus();return;}
   card=make('section');card.className='bc-book';card.setAttribute('aria-label','Đặt lịch trực tiếp');
   const heading=make('h3','Đặt lịch tại Beerhair');heading.tabIndex=-1;card.append(heading);
   const intro=make('p','Cho mình tên, dịch vụ, ngày giờ và một cách liên hệ. Bạn sẽ xem lại trước khi chốt.');card.append(intro);
   const form=make('form');form.autocomplete='off';
   const name=addLabel(form,'Tên khách','input',{name:'name',type:'text',required:true,maxLength:50,autocomplete:'off'});
   addLabel(form,'Dịch vụ','input',{name:'service',type:'text',required:true,maxLength:75,placeholder:'Ví dụ: Cắt và tạo kiểu',autocomplete:'off'});
   addLabel(form,'Ngày hẹn','input',{name:'day',type:'date',required:true,min:vietTime().day});
   addLabel(form,'Giờ hẹn 09:00–20:30 (giờ Việt Nam)','input',{name:'time',type:'time',required:true});
   const kind=addLabel(form,'Bạn muốn tiệm liên hệ bằng','select',{name:'contactKind'});
   const phone=make('option','Số điện thoại');phone.value='phone';
   const zalo=make('option','Zalo');zalo.value='zalo';kind.append(phone,zalo);
   const contact=addLabel(form,'Số điện thoại hoặc Zalo','input',{name:'contact',type:'tel',inputMode:'tel',required:true,maxLength:90,placeholder:'Số điện thoại của bạn',autocomplete:'off'});
   kind.addEventListener('change',()=>{
    contact.value='';contact.type=kind.value==='phone'?'tel':'text';contact.inputMode=kind.value==='phone'?'tel':'text';
    contact.placeholder=kind.value==='phone'?'Số điện thoại của bạn':'Tên tài khoản, số Zalo hoặc link Zalo';
   });
   const status=make('p');status.setAttribute('role','status');
   const links=make('p');links.hidden=true;
   for(const [idx,[name,url]] of [['Gọi tiệm','tel:0397884473'],['Zalo','https://zalo.me/0397884473'],['Facebook','https://www.facebook.com/anhbeerisme.12']].entries()){
    if(idx)links.append(make('span',' · '));
    const a=make('a',name);a.href=url;a.rel='noopener';links.append(a);
   }
   const editActions=make('div');editActions.className='bc-book-actions';
   const next=make('button','Xem lại');next.type='submit';
   const close=make('button','Quay lại chat');close.type='button';close.className='bc-book-secondary';
   close.addEventListener('click',()=>{unlock();composeFields[0]?.focus();});
   editActions.append(next,close);form.append(editActions);
   const review=make('div');review.hidden=true;review.className='bc-book-review';
   const recap=make('dl');review.append(recap);
   const hint=make('p','Kiểm tra lại trước khi gửi. Giờ này không xác nhận riêng một thợ cụ thể.');review.append(hint);
   const reviewActions=make('div');reviewActions.className='bc-book-actions';
   const confirm=make('button','Chốt lịch');confirm.type='button';
   const back=make('button','Sửa thông tin');back.type='button';back.className='bc-book-secondary';
   const abandon=make('button','Quay lại chat');abandon.type='button';abandon.className='bc-book-secondary';
   reviewActions.append(confirm,back,abandon);review.append(reviewActions);card.append(form,review,status,links);
   let record=null,submittedUnknown=false;
   form.addEventListener('submit',e=>{
    e.preventDefault();
    const checked=validate(Object.fromEntries(new FormData(form)));
    links.hidden=!checked.outside;
    if(checked.error){status.textContent=checked.error;return;}
    record={...checked.value,requestId:uuid()};
    const displayDate=record.day.split('-').reverse().join('/');
    recap.replaceChildren();
    for(const [key,value] of [['Tên',record.name],['Dịch vụ',record.service],['Ngày và giờ',displayDate+' · '+record.time],[(record.contactKind==='phone'?'Số điện thoại':'Zalo'),record.contact]]){
     recap.append(make('dt',key),make('dd',value));
    }
    form.hidden=true;review.hidden=false;status.textContent='';confirm.focus();scroll();
   });
   back.addEventListener('click',()=>{
    if(inFlight||submittedUnknown)return;
    record=null;form.hidden=false;review.hidden=true;status.textContent='';name.focus();scroll();
   });
   abandon.addEventListener('click',()=>{
    if(inFlight||submittedUnknown&&!window.confirm(window.BeerhairLocale?.translate('Chưa rõ lịch đã được lưu chưa. Quay lại chat có thể làm mất mã kiểm tra. Bạn muốn thoát?')||'Chưa rõ lịch đã được lưu chưa. Quay lại chat có thể làm mất mã kiểm tra. Bạn muốn thoát?'))return;
    unlock();composeFields[0]?.focus();
   });
   confirm.addEventListener('click',async()=>{
    if(!record||inFlight)return;
    inFlight=true;confirm.disabled=back.disabled=abandon.disabled=true;status.textContent='Đang gửi lịch đến Beerhair…';
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
    try{
     const r=await fetch(ENDPOINT+'?op=booking',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',signal:ctrl.signal,body:JSON.stringify(record)});
     const body=await r.json().catch(()=>null);
     if(!r.ok||body?.ok!==true||typeof body.id!=='string'){
      if(r.status===422){links.hidden=false;status.textContent=((window.BeerhairLocale?.language||'vi')==='vi'?body?.error:null)||'Hẹn ngoài giờ, bạn liên hệ tiệm trực tiếp nhé.';return;}
      submittedUnknown=r.status>=500||r.ok||r.status===409;
      status.textContent=submittedUnknown?'Chưa xác nhận được kết quả. Bấm Gửi lại cùng yêu cầu để tránh tạo lịch trùng.':(r.status===429?'Bạn thử lại sau ít phút nhé.':'Chưa gửi được lịch. Hãy kiểm tra lại thông tin hoặc liên hệ tiệm.');
      confirm.textContent='Gửi lại cùng yêu cầu';
      return;
     }
     const id=body.id;
     const when=record.day.split('-').reverse().join('/')+' · '+record.time;
     record=null;unlock();
     add('Beerhair đã nhận lịch của bạn vào '+when+'. Mã lịch: '+id+'. Nếu cần điều chỉnh, liên hệ tiệm qua Zalo hoặc hotline nhé.','bot');
     const message=messages.lastElementChild;if(message){message.tabIndex=-1;message.focus();}
    }catch{
     submittedUnknown=true;confirm.textContent='Gửi lại cùng yêu cầu';
     status.textContent='Mạng chưa phản hồi. Bấm Gửi lại cùng yêu cầu để tránh tạo lịch trùng.';
    }finally{
     clearTimeout(timer);inFlight=false;confirm.disabled=false;back.disabled=submittedUnknown;abandon.disabled=false;
    }
   });
   for(const input of composeFields)input.disabled=true;
   messages.append(card);heading.focus();scroll();
  }
  return {
   async startDirect(retry=false){
    if(card){start();return true;}
    const live=retry?await avail(true):(allowed||await avail());
    if(!live)return false;
    start();return true;
   },
   async maybeStart(value){
    if(card)return true;
    const booking=isBookingIntent(value),personal=containsContact(value);
    if(!booking&&!personal)return false;
    const live=allowed||await avail();
    if(live){
     if(personal)composer.querySelector('input').value='';
     start();return true;
    }
    if(personal){
     composer.querySelector('input').value='';
     add('Để bảo mật, bạn đừng gửi số điện thoại hoặc Zalo vào tin nhắn tư vấn. Bạn có thể liên hệ trực tiếp Beerhair qua nút Gặp nhân viên.','bot');return true;
    }
    return false;
   },
   check:avail
  };
 }
 const api={attach,isBookingIntent,containsContact,validate,vietTime};
 if(typeof module==='object'&&module.exports)module.exports=api;
 else window.BeerhairChatBooking=api;
})();
