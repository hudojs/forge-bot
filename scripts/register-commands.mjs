const token=process.env.DISCORD_BOT_TOKEN, app=process.env.DISCORD_APPLICATION_ID;
if(!token||!app)throw new Error("Set DISCORD_BOT_TOKEN and DISCORD_APPLICATION_ID");
const commands=[
{name:"ping",description:"Check Forge response time."},
{name:"about",description:"About Forge."},
{name:"help",description:"Show Forge commands."},
{name:"setup",description:"Configure Forge for this server.",default_member_permissions:"32",options:[
{type:7,name:"updates_channel",description:"Official Forge developer updates channel",required:true,channel_types:[0]},
{type:7,name:"moderation_log",description:"Optional moderation log channel",required:false,channel_types:[0]}]},
{name:"premium",description:"View premium access."},
{name:"status",description:"View Forge setup status."}
];
const r=await fetch(`https://discord.com/api/v10/applications/${app}/commands`,{method:"PUT",headers:{authorization:`Bot ${token}`,"content-type":"application/json"},body:JSON.stringify(commands)});
if(!r.ok)throw new Error(`Discord command registration failed: ${r.status} ${await r.text()}`);
console.log(`Registered ${commands.length} Forge commands.`);