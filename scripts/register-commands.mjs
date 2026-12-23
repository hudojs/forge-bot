const token=process.env.DISCORD_BOT_TOKEN, app=process.env.DISCORD_APPLICATION_ID;
if(!token||!app)throw new Error("Set DISCORD_BOT_TOKEN and DISCORD_APPLICATION_ID");
const str=(name,description,required=true)=>({type:3,name,description,required});
const user={type:6,name:"user",description:"Target member",required:true};
const reason=str("reason","Reason for this action",false);
const commands=[
{name:"briefing",description:"Review ticket backlog and warning activity.",default_member_permissions:"8"},
{name:"mytickets",description:"Find your open support channels."},
{name:"checklist",description:"Review server setup and optional channels.",default_member_permissions:"8"},
{name:"ping",description:"Check Forge response time."},{name:"about",description:"About Forge."},{name:"help",description:"Show all Forge commands."},
{name:"setup",description:"Configure Forge for this server.",default_member_permissions:"8",options:[{type:7,name:"updates_channel",description:"Official Forge updates channel",required:true,channel_types:[0]},{type:7,name:"moderation_log",description:"Moderation log channel",required:false,channel_types:[0]}]},
{name:"status",description:"View Forge setup status."},{name:"premium",description:"View premium status."},
{name:"warn",description:"Warn a member.",default_member_permissions:"1099511627776",options:[user,reason]},
{name:"warnings",description:"View a member's warnings.",default_member_permissions:"1099511627776",options:[user]},
{name:"clearwarnings",description:"Clear a member's warnings.",default_member_permissions:"1099511627776",options:[user]},
{name:"timeout",description:"Timeout a member.",default_member_permissions:"1099511627776",options:[user,{type:4,name:"minutes",description:"Duration in minutes (1-40320)",required:true,min_value:1,max_value:40320},reason]},
{name:"kick",description:"Kick a member.",default_member_permissions:"2",options:[user,reason]},
{name:"ban",description:"Ban a member.",default_member_permissions:"4",options:[user,reason]},
{name:"purge",description:"Delete recent messages.",default_member_permissions:"8192",options:[{type:4,name:"amount",description:"Number of messages (2-100)",required:true,min_value:2,max_value:100}]},
{name:"lock",description:"Lock this channel.",default_member_permissions:"16"},{name:"unlock",description:"Unlock this channel.",default_member_permissions:"16"},
{name:"slowmode",description:"Set channel slowmode.",default_member_permissions:"16",options:[{type:4,name:"seconds",description:"Seconds (0-21600)",required:true,min_value:0,max_value:21600}]},
{name:"suggest",description:"Submit an official Forge suggestion (server admins only).",default_member_permissions:"8",options:[str("idea","Your suggestion")]},
{name:"poll",description:"Create a two-option poll.",options:[str("question","Poll question"),{...str("option_a","First option",false)},{...str("option_b","Second option",false)}]},
{name:"ticket",description:"Open a private support ticket."},{name:"close",description:"Close this support ticket."},
{name:"userinfo",description:"Show member information.",options:[{type:6,name:"user",description:"Member to inspect",required:false}]},
{name:"serverinfo",description:"Show server information."},{name:"avatar",description:"Show a member avatar.",options:[{type:6,name:"user",description:"Member",required:false}]},
{name:"remind",description:"Save a reminder.",options:[{type:4,name:"minutes",description:"Minutes from now",required:true,min_value:1,max_value:10080},str("message","Reminder text")]}
];
const r=await fetch(`https://discord.com/api/v10/applications/${app}/commands`,{method:"PUT",headers:{authorization:`Bot ${token}`,"content-type":"application/json"},body:JSON.stringify(commands)});
if(!r.ok)throw new Error(`Discord command registration failed: ${r.status} ${await r.text()}`);
console.log(`Registered ${commands.length} Forge commands.`);

