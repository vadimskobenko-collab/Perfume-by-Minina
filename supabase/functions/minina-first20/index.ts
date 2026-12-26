// MININA bot webhook and FIRST20 Telegram campaign.
const channel="@perfume_by_MININA";
const shopUrl="https://vadimskobenko-collab.github.io/Perfume-by-Minina/";
const enc=new TextEncoder();
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const token=()=>Deno.env.get("MININA_BOT_TOKEN")||"";
const env=()=>({url:Deno.env.get("SUPABASE_URL")||"",key:Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||""});
async function rest(path:string,body?:unknown){
 const {url,key}=env(); if(!url||!key)throw Error("Storage unavailable");
 const r=await fetch(url+"/rest/v1/"+path,{method:body===undefined?"GET":"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error("Storage unavailable");return await r.json();
}
async function tg(method:string,body:unknown){
 const t=token();if(!t)throw Error("Telegram unavailable");
 const r=await fetch("https://api.telegram.org/bot"+t+"/"+method,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
 const j=await r.json();if(!r.ok||!j.ok)throw Error("Telegram unavailable");return j.result;
}
const isMember=(m:any)=>["creator","administrator","member"].includes(m?.status)||(m?.status==="restricted"&&m?.is_member===true);
const id=(n:unknown)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>0;
const uuid=(s:unknown)=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
async function config(){const r=await rest("minina_first20_campaign_v1?singleton=eq.true&select=enabled,channel_id,started_at");return r[0];}
async function current(user:number,c:any){return c?.enabled===true&&isMember(await tg("getChatMember",{chat_id:c.channel_id,user_id:user}));}
async function hmac(key:Uint8Array,msg:string){const k=await crypto.subtle.importKey("raw",key,{name:"HMAC",hash:"SHA-256"},false,["sign"]);return new Uint8Array(await crypto.subtle.sign("HMAC",k,enc.encode(msg)));}
const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
function equal(a:string,b:string){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
async function identity(init:unknown){
 if(typeof init!=="string"||init.length>16000||!token())return null;
 const p=new URLSearchParams(init);const keys=[...p.keys()];if(new Set(keys).size!==keys.length)return null;
 const hash=p.get("hash")||"";if(!/^[a-f0-9]{64}$/.test(hash))return null;p.delete("hash");
 const date=Number(p.get("auth_date"));const now=Math.floor(Date.now()/1000);
 if(!Number.isSafeInteger(date)||date>now+60||now-date>86400)return null;
 const str=[...p.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>k+"="+v).join("\n");
 const secret=await hmac(enc.encode("WebAppData"),token());if(!equal(hex(await hmac(secret,str)),hash))return null;
 try{const u=JSON.parse(p.get("user")||"null");return id(u?.id)&&!u.is_bot?u.id:null;}catch{return null;}
}
async function memberRow(user:number){const r=await rest("minina_first20_members_v1?telegram_id=eq."+user+"&select=slot,subscribed,issued_at,order_id,used_at");return r[0];}
async function send(chat:number,text:string){await tg("sendMessage",{chat_id:chat,text,reply_markup:{inline_keyboard:[[{text:"Открыть каталог",web_app:{url:shopUrl}}],[{text:"Канал MININA",url:"https://t.me/perfume_by_MININA"}]]}});}
const shopButton={text:"Перейти в магазин",web_app:{url:shopUrl}};
const subscribeButton={text:"Подписаться на канал",url:"https://t.me/perfume_by_MININA"};
const checkButton={text:"Проверить подписку и получить скидку",callback_data:"first20_check"};
async function botMessage(chat:number,text:string,buttons:any[][]){
 await tg("sendMessage",{chat_id:chat,text,reply_markup:{inline_keyboard:buttons}});
}
async function places(){
 const rows=await rest("minina_first20_members_v1?select=slot&order=slot.desc&limit=1");
 return Math.max(0,100-(rows[0]?.slot||0));
}
async function welcome(chat:number){
 let offer=false;
 try{const c=await config();offer=c?.enabled===true&&await places()>0;}catch{}
 const buttons:any[][]=[[shopButton]];
 if(offer)buttons.push([{text:"Получить скидку 20%",callback_data:"first20_open"}]);
 await botMessage(chat,"🤍 Добро пожаловать в BY MININA!\n\nОткройте мир изысканной парфюмерии.",buttons);
}
async function offer(chat:number,verify:boolean){
 const c=await config();
 if(!c?.enabled){await botMessage(chat,"Акция FIRST20 пока не открыта.",[[shopButton],[subscribeButton]]);return;}
 const row=await memberRow(chat);
 const remaining=await places();
 if(!row&&remaining===0){await botMessage(chat,"Все 100 мест в акции FIRST20 заняты. Будем рады видеть вас в MININA! 🤍",[[shopButton]]);return;}
 if(!verify){
  await botMessage(chat,"🤍 Рада сообщить вам о запуске нашей первой акции!\n\n🏷️ Дарю скидку 20% на первый заказ от 1 500 ₽ первым 100 новым подписчикам Telegram-канала Perfume by MININA.\n\n✨ Как получить промокод?\n\n1. Подпишитесь на наш канал.\n2. Вернитесь сюда и нажмите «Проверить подписку и получить скидку».\n\n🎁 Свободных мест: "+remaining+" из 100.\n\nСкидка действует при активной подписке и не суммируется с другими скидками.",[[subscribeButton],[checkButton],[shopButton]]);
  return;
 }
 if(!await current(chat,c)){await botMessage(chat,"Пока не вижу вашу подписку. Подпишитесь на канал MININA, вернитесь сюда и повторите проверку.",[[subscribeButton],[checkButton]]);return;}
 if(!row){
  await botMessage(chat,"Акция предназначена для первых 100 новых подписчиков после её запуска. Если вы только что подписались, нажмите кнопку проверки ещё раз.",[[checkButton],[shopButton]]);return;
 }
 if(row.order_id||row.used_at){await botMessage(chat,"Ваш промокод уже использован.",[[shopButton]]);return;}
 const slot=await rest("rpc/minina_first20_issue_v1",{p_user:chat});
 if(!slot){await botMessage(chat,"Не удалось подтвердить участие. Проверьте подписку и повторите попытку.",[[subscribeButton],[checkButton],[shopButton]]);return;}
 await botMessage(chat,"🤍 Вы в числе первых 100!\n\nВаше место: № "+slot+" из 100.\n\nFIRST20 — скидка 20% на первый заказ от 1 500 ₽.\n\nСкопируйте промокод, откройте магазин и введите его при оформлении заказа. Скидка действует один раз при активной подписке и не суммируется с другими скидками.",[[{text:"Скопировать промокод",copy_text:{text:"FIRST20"}}],[shopButton]]);
}
async function admin(req:Request){
 const a=req.headers.get("authorization")||"";if(!a.startsWith("Bearer "))return false;
 const r=await fetch(env().url+"/auth/v1/user",{headers:{Authorization:a,apikey:Deno.env.get("SUPABASE_ANON_KEY")||""},signal:AbortSignal.timeout(8000)});if(!r.ok)return false;
 return (await r.json()).id==="790e859f-04ee-414c-8743-f32fa3c7f532";
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
 const webhookSecret=Deno.env.get("MININA_WEBHOOK_SECRET")||"";
 if(webhookSecret&&equal(req.headers.get("X-Telegram-Bot-Api-Secret-Token")||"",webhookSecret)){
  const update=await req.json();const event=update.chat_member;
  if(event?.chat?.type==="channel"&&id(event.new_chat_member?.user?.id)&&!event.new_chat_member.user.is_bot&&Number.isSafeInteger(update.update_id)&&Number.isSafeInteger(event.date)){
   const c=await config();
   if(c?.enabled&&String(event.chat.id)===String(c.channel_id)){
    await rest("rpc/minina_first20_event_v1",{p_channel:event.chat.id,p_user:event.new_chat_member.user.id,p_event:update.update_id,p_at:new Date(event.date*1000).toISOString(),p_was_member:isMember(event.old_chat_member),p_is_member:isMember(event.new_chat_member)});
   }
  }
  const cb=update.callback_query;
  if(cb&&["first20_open","first20_check"].includes(cb.data)&&cb.message?.chat?.type==="private"&&id(cb.from?.id)&&!cb.from.is_bot&&cb.message.chat.id===cb.from.id){
   await tg("answerCallbackQuery",{callback_query_id:cb.id}).catch(()=>{});
   await offer(cb.from.id,cb.data==="first20_check");
   return json({ok:true});
  }
  const msg=update.message;
  if(msg?.chat?.type==="private"&&id(msg.from?.id)&&msg.chat.id===msg.from.id&&/^\/start(?:@\w+)?(?:\s|$)/.test(msg.text||"")){
   const iosMatch=(msg.text||"").match(/^\/start(?:@\w+)?\s+f20_([A-Za-z0-9_-]{43})\s*$/);
   if(iosMatch){
    const c=await config();
    if(!await current(msg.from.id,c)){await send(msg.chat.id,"Для FIRST20 нужна действующая подписка на MININA.");return json({ok:true});}
    const slot=await rest("rpc/minina_first20_issue_v1",{p_user:msg.from.id});
    if(!slot){await send(msg.chat.id,"FIRST20 недоступен: проверьте участие в первой сотне.");return json({ok:true});}
    const challengeHash=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(iosMatch[1]))));
    const linked=await rest("rpc/minina_first20_link_ios_v2",{p_hash:challengeHash,p_user:msg.from.id});
    await send(msg.chat.id,linked?"Подписка подтверждена. Вернитесь в приложение MININA на iPhone и примените FIRST20.":"Не удалось связать аккаунт. Получите новую ссылку в приложении.");
   }else if(/^\/start(?:@\w+)?\s+first20\s*$/i.test(msg.text)){
    await offer(msg.chat.id,false);
   }else await welcome(msg.chat.id);
  }
  return json({ok:true});
 }
 const body=await req.json();

 if(body.action==="integration_health"){
  if(!await admin(req))return json({error:"Forbidden"},403);
  const bot=await tg("getMe",{});if(bot.username?.toLowerCase()!=="by_minina_bot")return json({botVerified:false},409);
  const chat=await tg("getChat",{chat_id:channel});if(chat.type!=="channel"||chat.username?.toLowerCase()!=="perfume_by_minina")return json({botVerified:true,channelVerified:false},409);
  const role=await tg("getChatMember",{chat_id:chat.id,user_id:bot.id});
  const hook=await tg("getWebhookInfo",{});
  const c=await config();
  const expected=env().url+"/functions/v1/minina-first20";
  return json({botVerified:true,channelVerified:true,botAdmin:["administrator","creator"].includes(role.status),webhookExpected:hook.url===expected,webhookHost:hook.url?new URL(hook.url).hostname:null,knownStartPath:hook.url?["/functions/v1/minina-start","/functions/v1/minina-start/"].includes(new URL(hook.url).pathname):false,knownFirst20Path:hook.url?["/functions/v1/minina-first20","/functions/v1/minina-first20/"].includes(new URL(hook.url).pathname):false,memberUpdates:hook.allowed_updates?.includes("chat_member")===true,callbackUpdates:hook.allowed_updates?.includes("callback_query")===true,campaignEnabled:c?.enabled===true,crmSecretConfigured:!!Deno.env.get("FIRST20_CRM_SECRET")});
 }
 if(body.action==="admin_status"){
  if(!await admin(req))return json({error:"Forbidden"},403);
  const c=await config();const bot=await tg("getMe",{});if(bot.username?.toLowerCase()!=="by_minina_bot")return json({error:"Wrong bot"},409);
  const chat=await tg("getChat",{chat_id:channel});const role=await tg("getChatMember",{chat_id:chat.id,user_id:bot.id});const hook=await tg("getWebhookInfo",{});
  const rows=await rest("minina_first20_members_v1?select=slot,issued_at,used_at&order=slot.asc");
  return json({enabled:c?.enabled===true,botAdmin:["administrator","creator"].includes(role.status),channelId:chat.id,webhookConfigured:!!hook.url,memberUpdates:hook.allowed_updates?.includes("chat_member")===true,registered:rows.length,remaining:100-rows.length,issued:rows.filter((r:any)=>r.issued_at).length,used:rows.filter((r:any)=>r.used_at).length});
 }
 if(body.action==="ios_check"&&body.shop==="minina"){
  if(typeof body.proof!=="string"||!/^[A-Za-z0-9_-]{43}$/.test(body.proof))return json({error:"Invalid proof"},400);
  const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(body.proof)));
  const challenge=btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
  const hash=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(challenge))));
  const rows=await rest("minina_first20_ios_links_v2?challenge_hash=eq."+hash+"&select=telegram_id,linked_at");
  if(!rows[0])return json({eligible:false,linked:false});
  const user=rows[0].telegram_id;
  if(!id(user))return json({eligible:false,linked:false},403);
  const c=await config();const row=await memberRow(user);
  if(!row||!row.subscribed||!row.issued_at||row.order_id||!await current(user,c))return json({eligible:false,linked:true},403);
  return json({eligible:true,linked:true,telegramId:user,linkedAt:rows[0].linked_at,slot:row.slot});
 }
 if(!["check","reserve"].includes(body.action)||body.shop!=="minina")return json({error:"Invalid request"},400);
 const user=await identity(body.init);if(!user)return json({error:"Telegram authorization required"},401);
 const c=await config();if(!await current(user,c))return json({eligible:false},403);
 const row=await memberRow(user);
 if(!row||!row.subscribed||!row.issued_at)return json({eligible:false},403);
 if(body.action==="check")return json({eligible:!row.order_id,slot:row.slot,telegramId:user});
 if(!uuid(body.orderId))return json({error:"Invalid order"},400);
 // Reserve only from authenticated CRM, not a browser. Secret configured on both servers before launch.
 const secret=Deno.env.get("FIRST20_CRM_SECRET")||"";
 const sig=req.headers.get("X-First20-Signature")||"";
 if(!secret||!equal(sig,hex(await hmac(enc.encode(secret),user+":"+body.orderId))))return json({error:"CRM authorization required"},403);
 const eligible=await rest("rpc/minina_first20_reserve_v1",{p_user:user,p_order:body.orderId});
 return json({eligible,slot:row.slot});
 }catch{return json({error:"FIRST20 temporarily unavailable"},503);}
});