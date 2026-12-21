const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
const discordId=value=>String(value??"").trim();
const validDiscordId=value=>/^[0-9]{15,22}$/.test(discordId(value));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function verifyAccess(request,env){
  const jwt=request.headers.get("Cf-Access-Jwt-Assertion");
  if(!jwt||!env.ACCESS_TEAM_DOMAIN||!env.ACCESS_AUD||!env.OWNER_EMAIL)return false;
  try{
    const [h,p,s]=jwt.split(".");
    const decode=x=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(x.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));
    const header=decode(h),claims=decode(p);if(header.alg!=="RS256"||!Number.isFinite(claims.exp))return false;
    if(claims.aud!==env.ACCESS_AUD && !(Array.isArray(claims.aud)&&claims.aud.includes(env.ACCESS_AUD)))return false;
    if(claims.iss!==`https://${env.ACCESS_TEAM_DOMAIN}`)return false;
    if(claims.exp*1000<Date.now()||claims.nbf*1000>Date.now())return false;
    if(String(claims.email||"").toLowerCase()!==env.OWNER_EMAIL.toLowerCase())return false;
    const certs=await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`).then(r=>r.json());
    const jwk=certs.keys.find(k=>k.kid===header.kid);if(!jwk)return false;
    const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
    const sig=Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
    return crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,sig,new TextEncoder().encode(h+"."+p));
  }catch{return false}
}
const shell=(body)=>new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Forge · Founder Control</title><style>
:root{color-scheme:dark;font-family:Inter,system-ui;background:#101010;color:#f5f5f5}*{box-sizing:border-box}body{margin:0}.wrap{max-width:1150px;margin:auto;padding:36px 22px}.head{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #303030;padding-bottom:20px}.logo{font-size:26px;font-weight:900;letter-spacing:3px}.logo b{color:#ef4444}.muted{color:#999}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:15px;margin:22px 0}.card{background:#191919;border:1px solid #303030;border-radius:14px;padding:20px}.card h2{font-size:15px;margin:0 0 12px}.big{font-size:28px;font-weight:800}.btn{border:0;border-radius:8px;padding:11px 15px;background:#e33d43;color:white;font-weight:700;cursor:pointer}.btn.alt{background:#333}.btn:disabled{opacity:.5}input,textarea,select{width:100%;padding:11px;background:#101010;color:white;border:1px solid #444;border-radius:8px;margin:7px 0 13px}label{font-size:13px;color:#bbb}.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.notice{padding:13px;border:1px solid #674044;background:#25191a;border-radius:9px;margin:18px 0}.status{font-size:12px;border-radius:20px;background:#292929;padding:5px 9px}.section{margin-top:28px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:10px;border-bottom:1px solid #333;font-size:13px}pre{white-space:pre-wrap;color:#aaa}@media(max-width:600px){.wrap{padding:22px 14px}.head{align-items:flex-start;gap:12px;flex-direction:column}}
</style></head><body><main class="wrap"><header class="head"><div class="logo">FORGE<b>.</b></div><div class="muted">FOUNDER / CONTROLLER CONSOLE · CLOUDFLARE ACCESS PROTECTED</div></header>${body}</main></body></html>`,{headers:{"content-type":"text/html;charset=utf-8","cache-control":"no-store","content-security-policy":"default-src 'self';style-src 'unsafe-inline';script-src 'unsafe-inline';connect-src 'self';frame-ancestors 'none'"}});
const ui=()=>shell(`<h1>Founder control center</h1><p class="muted">Global controls for the Forge Discord platform. This console is restricted to the founder identity approved by Cloudflare Access.</p><div class="notice"><b>Founder-only access.</b> Cloudflare Access must protect this hostname. The Worker also verifies the Access JWT and founder email.</div><div class="grid"><section class="card"><h2>Premium availability</h2><div id="premium" class="big">Loading…</div><p class="muted">When free mode is on, premium restrictions are bypassed for every server.</p><button class="btn" id="toggle">Loading</button></section><section class="card"><h2>Platform status</h2><div id="health" class="big">Loading…</div><p class="muted">Live database and control-plane status.</p><button class="btn alt" onclick="refresh()">Refresh</button></section><section class="card"><h2>Servers</h2><div id="servers" class="big">—</div><p class="muted">Servers that have completed /setup.</p></section><section class="card"><h2>Premium grants</h2><p class="muted">Grant premium to a server, or choose lifetime access.</p><label>Discord server ID</label><input id="guild" placeholder="Guild ID"><label>Duration</label><select id="duration"><option value="30">30 days</option><option value="90">90 days</option><option value="365">1 year</option><option value="lifetime">Lifetime</option></select><label>Reason (optional)</label><input id="reason" placeholder="Founder grant"><button class="btn" onclick="grant()">Grant premium</button></section></div><section class="card section"><h2>Official developer announcement</h2><p class="muted">Publishes to the Forge Updates Channel configured by each server through /setup.</p><label>Title</label><input id="title" maxlength="240" placeholder="Forge update"><label>Announcement</label><textarea id="body" rows="5" maxlength="3500" placeholder="Write your update…"></textarea><div class="row"><button class="btn" onclick="publish()">Publish globally</button><span id="announce-result" class="muted"></span></div></section><section class="card section"><h2>Suggestion management</h2><p class="muted">Review official suggestions submitted by server administrators. Status changes are announced in each server's configured Forge Updates channel.</p><div id="suggestions" class="muted">Loading suggestions…</div></section><section class="card section"><h2>Premium command controls</h2><p class="muted">Choose which commands require an active server premium membership. /suggest is premium by default.</p><div id="premium-commands" class="muted">Loading command settings…</div></section><section class="card section"><h2>Active premium memberships</h2><p class="muted">Review and revoke server premium grants. Revocation takes effect immediately.</p><div id="memberships" class="muted">Loading memberships…</div></section><section class="card section"><h2>Danger zone</h2><p class="muted">Make Forge leave every server recorded in its database. This cannot be undone from the dashboard; Forge must be invited back to rejoin.</p><button class="btn" id="leave-all" style="background:#991b1b" onclick="leaveAllServers()">Leave all servers</button><p id="leave-result" class="muted"></p></section><section class="card section"><h2>Recent activity</h2><div id="audit" class="muted">Loading…</div></section><p id="msg" class="muted"></p></main><script>
async function api(path,options={}){const r=await fetch('/api'+path,{...options,headers:{'content-type':'application/json',...(options.headers||{})}});const d=await r.json();if(!r.ok)throw Error(d.error||'Request failed');return d}
async function refresh(){try{const d=await api('/overview');document.getElementById('premium').textContent=d.premiumFree?'FREE FOR EVERY SERVER':'RESTRICTIONS ACTIVE';document.getElementById('toggle').textContent=d.premiumFree?'Disable free mode':'Make premium free globally';document.getElementById('health').textContent=d.status;document.getElementById('servers').textContent=d.configuredServers;document.getElementById('audit').replaceChildren(...(d.audit.length?d.audit.map(x=>{const p=document.createElement('p');p.textContent=x.created_at+' · '+x.action;return p}):[document.createTextNode('No activity yet')]))}catch(e){document.getElementById('msg').textContent=e.message}}
document.getElementById('toggle').onclick=async()=>{try{const d=await api('/premium-free',{method:'POST',body:JSON.stringify({enabled:document.getElementById('premium').textContent!=='FREE FOR EVERY SERVER'})});document.getElementById('msg').textContent=d.message;refresh();loadMemberships()}catch(e){document.getElementById('msg').textContent=e.message}};
async function grant(){try{const d=await api('/premium/grant',{method:'POST',body:JSON.stringify({guildId:document.getElementById('guild').value,duration:document.getElementById('duration').value,reason:document.getElementById('reason').value})});document.getElementById('msg').textContent=d.message;refresh();loadMemberships()}catch(e){document.getElementById('msg').textContent=e.message}}
async function publish(){try{const d=await api('/announcements',{method:'POST',body:JSON.stringify({title:document.getElementById('title').value,body:document.getElementById('body').value})});document.getElementById('announce-result').textContent=d.message}catch(e){document.getElementById('announce-result').textContent=e.message}}
async function leaveAllServers(){const confirmation=prompt("This will make Forge leave every server it has recorded. Type LEAVE ALL to confirm.");if(confirmation!=="LEAVE ALL")return;const btn=document.getElementById("leave-all"),result=document.getElementById("leave-result");btn.disabled=true;result.textContent="Queueing leave requests…";try{const d=await api("/leave-all-servers",{method:"POST",body:JSON.stringify({confirmation})});result.textContent=d.message;btn.textContent="Leave requests queued"}catch(e){result.textContent=e.message;btn.disabled=false}}
async function loadSuggestions(){try{const d=await api('/suggestions');const root=document.getElementById('suggestions');root.replaceChildren();if(!d.suggestions.length){root.textContent='No suggestions have been submitted yet.';return}for(const s of d.suggestions){const card=document.createElement('article');card.style.cssText='border-top:1px solid #333;padding:16px 0';const heading=document.createElement('div');heading.className='row';const title=document.createElement('b');title.textContent='#'+s.id+' · '+s.guild_name;heading.append(title);const badge=document.createElement('span');badge.className='status';badge.textContent=s.status;heading.append(badge);const body=document.createElement('p');body.style.whiteSpace='pre-wrap';body.textContent=s.body;const meta=document.createElement('p');meta.className='muted';meta.textContent='Suggested by '+s.username+' ('+s.user_id+') · '+s.created_at;const controls=document.createElement('div');controls.className='row';const select=document.createElement('select');select.style.maxWidth='210px';for(const v of ['approved','planned','implemented','denied']){const o=document.createElement('option');o.value=v;o.textContent=v[0].toUpperCase()+v.slice(1);select.append(o)}select.value=s.status==='pending'?'approved':s.status;const note=document.createElement('input');note.placeholder='Optional status note';note.style.maxWidth='260px';const button=document.createElement('button');button.className='btn';button.textContent='Update status';button.onclick=async()=>{button.disabled=true;try{const result=await api('/suggestions/'+s.id+'/status',{method:'POST',body:JSON.stringify({status:select.value,note:note.value})});button.textContent='Updated';badge.textContent=select.value;document.getElementById('msg').textContent=result.message;await loadSuggestions()}catch(e){document.getElementById('msg').textContent=e.message;button.disabled=false;button.textContent='Update status'}};controls.append(select,note,button);card.append(heading,body,meta,controls);root.append(card)}}catch(e){document.getElementById('suggestions').textContent=e.message}}
async function loadPremiumCommands(){try{const d=await api('/premium-commands'),root=document.getElementById('premium-commands');root.replaceChildren();for(const c of d.commands){const row=document.createElement('div');row.className='row';row.style.cssText='justify-content:space-between;border-top:1px solid #333;padding:10px 0';const label=document.createElement('span');label.textContent='/'+c.command_name;const select=document.createElement('select');select.style.maxWidth='180px';[['1','Premium required'],['0','Free to use']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;select.append(o)});select.value=String(c.requires_premium);select.onchange=async()=>{try{await api('/premium-commands',{method:'POST',body:JSON.stringify({commandName:c.command_name,requiresPremium:select.value==='1'})});document.getElementById('msg').textContent='Command setting saved.'}catch(e){document.getElementById('msg').textContent=e.message;select.value=String(c.requires_premium)}};row.append(label,select);root.append(row)}}catch(e){document.getElementById('premium-commands').textContent=e.message}}
async function loadMemberships(){try{const d=await api('/premium-memberships'),root=document.getElementById('memberships');root.replaceChildren();if(!d.memberships.length){root.textContent='No active premium memberships.';return}for(const m of d.memberships){const row=document.createElement('div');row.className='row';row.style.cssText='justify-content:space-between;border-top:1px solid #333;padding:12px 0';const info=document.createElement('span');info.textContent='Server '+m.guild_id+' · '+(m.expires_at===null?'Lifetime':'Expires '+new Date(m.expires_at*1000).toLocaleString());const btn=document.createElement('button');btn.className='btn alt';btn.textContent='Revoke premium';btn.onclick=async()=>{if(!confirm('Revoke premium for '+m.guild_id+'?'))return;btn.disabled=true;try{const x=await api('/premium/revoke',{method:'POST',body:JSON.stringify({guildId:String(m.guild_id).trim()})});document.getElementById('msg').textContent=x.message;await loadMemberships()}catch(e){document.getElementById('msg').textContent=e.message;btn.disabled=false}};row.append(info,btn);root.append(row)}}catch(e){document.getElementById('memberships').textContent=e.message}}
loadSuggestions();loadPremiumCommands();loadMemberships();refresh();
</script>`);
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(!await verifyAccess(request,env))return new Response("Access denied. Cloudflare Access founder identity required.",{status:403});
 if(url.pathname==="/health")return json({service:"forge-dashboard",status:"ok"});
 if(request.method==="GET"&&url.pathname==="/")return ui();
 if(url.pathname.startsWith("/api/")){
  if(request.method==="GET"&&url.pathname==="/api/premium-commands"){
   const names=["suggest","poll","ticket","remind","userinfo","serverinfo","avatar","warn","warnings","clearwarnings","timeout","kick","ban","purge","lock","unlock","slowmode","close","status","premium"];const rows=await env.DB.prepare("SELECT command_name,requires_premium FROM premium_command_settings").all();const saved=new Map((rows.results||[]).map(x=>[x.command_name,x.requires_premium]));return json({commands:names.map(command_name=>({command_name,requires_premium:saved.has(command_name)?saved.get(command_name):(command_name==="suggest"?1:0)}))});
  }
  if(request.method==="POST"&&url.pathname==="/api/premium-commands"){
   const b=await request.json(),allowed=["suggest","poll","ticket","remind","userinfo","serverinfo","avatar","warn","warnings","clearwarnings","timeout","kick","ban","purge","lock","unlock","slowmode","close","status","premium"];if(!allowed.includes(b.commandName)||typeof b.requiresPremium!=="boolean")return json({error:"Invalid command premium setting."},400);await env.DB.prepare("INSERT INTO premium_command_settings(command_name,requires_premium) VALUES(?,?) ON CONFLICT(command_name) DO UPDATE SET requires_premium=excluded.requires_premium,updated_at=unixepoch()").bind(b.commandName,b.requiresPremium?1:0).run();await env.DB.prepare("INSERT INTO audit_events(actor_id,action,details) VALUES(?,'premium.command_setting',?)").bind(env.OWNER_EMAIL,JSON.stringify({commandName:b.commandName,requiresPremium:b.requiresPremium})).run();return json({message:"Command premium setting saved."});
  }
  if(request.method==="GET"&&url.pathname==="/api/premium-memberships"){
   const rows=await env.DB.prepare("SELECT CAST(guild_id AS TEXT) AS guild_id,tier,starts_at,expires_at,granted_by,reason FROM premium_entitlements WHERE starts_at<=? AND (expires_at IS NULL OR expires_at>?) ORDER BY starts_at DESC").bind(Math.floor(Date.now()/1000),Math.floor(Date.now()/1000)).all();return json({memberships:rows.results||[]});
  }
  if(request.method==="POST"&&url.pathname==="/api/premium/revoke"){
   const b=await request.json(),guildId=discordId(b.guildId);
   if(!validDiscordId(guildId))return json({error:"Invalid server ID received. Refresh the dashboard and try again."},400);
   const existing=await env.DB.prepare("SELECT CAST(guild_id AS TEXT) AS guild_id FROM premium_entitlements WHERE CAST(guild_id AS TEXT)=?").bind(guildId).first();
   if(!existing)return json({error:"No premium membership exists for server "+guildId+"."},404);
   await env.DB.prepare("DELETE FROM premium_entitlements WHERE CAST(guild_id AS TEXT)=?").bind(guildId).run();
   await env.ANNOUNCEMENTS.send({type:"sync_nickname",guildId,premium:false});
   await env.DB.prepare("INSERT INTO audit_events(guild_id,actor_id,action,details) VALUES(?,? ,'premium.revoked','{}')").bind(guildId,env.OWNER_EMAIL).run();
   return json({message:"Premium revoked for server "+guildId+"."});
  }
  if(request.method==="GET"&&url.pathname==="/api/suggestions"){
   const rows=await env.DB.prepare("SELECT s.id,s.guild_id,s.user_id,s.body,s.status,s.created_at,g.updates_channel_id FROM suggestions s LEFT JOIN guilds g ON g.guild_id=s.guild_id ORDER BY s.created_at DESC LIMIT 250").all();
   const suggestions=(rows.results||[]).map(s=>({...s,guild_name:"Server "+s.guild_id,username:"User ID "+s.user_id}));
   return json({suggestions});
  }
  const statusId=url.pathname.startsWith("/api/suggestions/")&&url.pathname.endsWith("/status")?url.pathname.slice("/api/suggestions/".length,-"/status".length):"";
  if(request.method==="POST"&&/^\d+$/.test(statusId)){
   const id=Number(statusId),b=await request.json(),allowed=["approved","planned","implemented","denied"];
   if(!allowed.includes(b.status))return json({error:"Choose Approved, Planned, Implemented, or Denied."},400);
   const s=await env.DB.prepare("SELECT s.*,g.updates_channel_id FROM suggestions s JOIN guilds g ON g.guild_id=s.guild_id WHERE s.id=?").bind(id).first();
   if(!s)return json({error:"Suggestion not found."},404);
   if(!s.updates_channel_id)return json({error:"This server has no Forge Updates channel. Ask its admin to rerun /setup."},409);
   const note=String(b.note||"").trim().slice(0,500),old=s.status;
   await env.DB.prepare("UPDATE suggestions SET status=?,status_updated_at=unixepoch(),status_updated_by=?,status_note=? WHERE id=?").bind(b.status,env.OWNER_EMAIL,note,id).run();
   await env.DB.prepare("INSERT INTO suggestion_status_history(suggestion_id,old_status,new_status,changed_by,note) VALUES(?,?,?,?,?)").bind(id,old,b.status,env.OWNER_EMAIL,note||null).run();
   await env.DB.prepare("INSERT INTO audit_events(guild_id,actor_id,action,details) VALUES(?,?,'suggestion.status_changed',?)").bind(s.guild_id,env.OWNER_EMAIL,JSON.stringify({suggestionId:id,oldStatus:old,newStatus:b.status})).run();
   const label=b.status[0].toUpperCase()+b.status.slice(1);
   await env.ANNOUNCEMENTS.send({type:"suggestion_status",channelId:s.updates_channel_id,payload:{embeds:[{title:"Forge suggestion #"+id+" — "+label,description:s.body.slice(0,3500),color:b.status==="denied"?15158332:5763719,fields:[{name:"Server suggestion",value:"Submitted by <@"+s.user_id+">",inline:true},{name:"Status",value:label,inline:true},...(note?[{name:"Update",value:note}]:[])],footer:{text:"Forge · Suggestion status update"}}],allowed_mentions:{parse:[]}}});
   return json({message:"Suggestion #"+id+" marked "+label+". The server update has been queued."});
  }
  if(request.method==="POST"&&url.pathname==="/api/leave-all-servers"){
   const b=await request.json();if(b.confirmation!=="LEAVE ALL")return json({error:"Type LEAVE ALL to confirm this action."},400);
   const rows=await env.DB.prepare("SELECT guild_id FROM guilds").all();const guilds=rows.results||[];if(!guilds.length)return json({message:"No servers are recorded for Forge."});
   for(const g of guilds)await env.ANNOUNCEMENTS.send({type:"leave_server",guildId:g.guild_id});
   await env.DB.prepare("INSERT INTO audit_events(actor_id,action,details) VALUES(?, 'bot.leave_all_servers', ?)").bind(env.OWNER_EMAIL,JSON.stringify({queued:guilds.length})).run();
   return json({message:"Queued Forge to leave "+guilds.length+" recorded server(s). The requests will process in the background."});
  }
  if(request.method==="GET"&&url.pathname==="/api/overview"){
   const [free,servers,audit]=await Promise.all([
    env.DB.prepare("SELECT value FROM global_settings WHERE key='premium_free_mode'").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM guilds WHERE setup_complete=1 AND suspended=0").first(),
    env.DB.prepare("SELECT action,datetime(created_at,'unixepoch') AS created_at FROM audit_events ORDER BY id DESC LIMIT 12").all()
   ]);
   return json({premiumFree:free?.value==="true",configuredServers:servers?.n||0,status:"Operational",audit:audit.results||[]});
  }
  if(request.method==="POST"&&url.pathname==="/api/premium-free"){
   const body=await request.json();if(typeof body.enabled!=="boolean")return json({error:"enabled must be boolean"},400);
   await env.DB.prepare("UPDATE global_settings SET value=?,updated_at=unixepoch() WHERE key='premium_free_mode'").bind(String(body.enabled)).run();
   await env.DB.prepare("INSERT INTO audit_events(actor_id,action,details) VALUES(?, 'global.premium_free_mode', ?)").bind(env.OWNER_EMAIL,JSON.stringify({enabled:body.enabled})).run();
   return json({message:body.enabled?"Premium restrictions are now disabled globally.":"Premium restrictions are active again."});
  }
  if(request.method==="POST"&&url.pathname==="/api/premium/grant"){
   const b=await request.json(),guildId=discordId(b.guildId);if(!validDiscordId(guildId))return json({error:"Enter a valid Discord server ID (15–22 digits)."},400);
   if(!["30","90","365","lifetime"].includes(String(b.duration)))return json({error:"Invalid duration."},400);
   const now=Math.floor(Date.now()/1000),expires=b.duration==="lifetime"?null:now+Number(b.duration)*86400;
   await env.DB.prepare("INSERT INTO guilds(guild_id) VALUES(?) ON CONFLICT(guild_id) DO NOTHING").bind(guildId).run();
   await env.DB.prepare("INSERT INTO premium_entitlements(guild_id,tier,starts_at,expires_at,granted_by,reason) VALUES(?, 'premium', ?, ?, ?, ?) ON CONFLICT(guild_id) DO UPDATE SET tier='premium',starts_at=excluded.starts_at,expires_at=excluded.expires_at,granted_by=excluded.granted_by,reason=excluded.reason").bind(guildId,now,expires,env.OWNER_EMAIL,String(b.reason||"").slice(0,500)).run();await env.ANNOUNCEMENTS.send({type:"sync_nickname",guildId,premium:true});
   await env.DB.prepare("INSERT INTO audit_events(guild_id,actor_id,action,details) VALUES(?,?,'premium.granted',?)").bind(guildId,env.OWNER_EMAIL,JSON.stringify({duration:b.duration})).run();
   return json({message:"Premium entitlement saved."});
  }
  if(request.method==="POST"&&url.pathname==="/api/announcements"){
   const b=await request.json();const title=String(b.title||"").trim().slice(0,240),body=String(b.body||"").trim().slice(0,3500);
   if(!title||!body)return json({error:"Title and announcement body are required."},400);
   const id=crypto.randomUUID();
   await env.DB.prepare("INSERT INTO announcements(id,title,body,kind,status,created_by) VALUES(?,?,?,'general','queued',?)").bind(id,title,body,env.OWNER_EMAIL).run();
   const targets=await env.DB.prepare("SELECT guild_id,updates_channel_id FROM guilds WHERE setup_complete=1 AND suspended=0 AND updates_channel_id IS NOT NULL").all();
   for(const g of targets.results||[]){
    await env.DB.prepare("INSERT OR IGNORE INTO announcement_deliveries(announcement_id,guild_id,status) VALUES(?,?,'queued')").bind(id,g.guild_id).run();
    await env.ANNOUNCEMENTS.send({announcementId:id,guildId:g.guild_id,channelId:g.updates_channel_id,payload:{embeds:[{title,description:body,color:15158332,footer:{text:"Forge · Official Developer Announcement"}}]}});
   }
   await env.DB.prepare("INSERT INTO audit_events(actor_id,action,details) VALUES(?,'announcement.published',?)").bind(env.OWNER_EMAIL,JSON.stringify({announcementId:id,targetCount:(targets.results||[]).length})).run();
   return json({message:`Announcement queued for ${(targets.results||[]).length} configured servers.`});
  }
 }
 return new Response("Not found",{status:404});
}};
