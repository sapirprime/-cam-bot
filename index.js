const { Client, GatewayIntentBits } = require('discord.js');
const TOKEN = process.env.TOKEN;
const SALON_CAM_ID = process.env.SALON_ID;
const DELAI_MS = 30000;

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers]
});

client.on('voiceStateUpdate', async (oldState, newState) => {
  if (newState.channelId === SALON_CAM_ID && oldState.channelId !== SALON_CAM_ID) {
    const member = newState.member;
    if (member.user.bot) return;
    setTimeout(async () => {
      const fresh = await newState.guild.members.fetch(member.id).catch(() => null);
      if (!fresh || !fresh.voice.channel || fresh.voice.channel.id !== SALON_CAM_ID) return;
      if (!fresh.voice.selfVideo) {
        await fresh.voice.disconnect('Caméra obligatoire').catch(()=>{});
        await member.send(`Sur **${newState.guild.name}**, le salon **${fresh.voice.channel.name}** demande la caméra obligatoire. Tu as été déconnecté car tu n'as pas allumé ta cam en 30 sec.`).catch(()=>{});
      }
    }, DELAI_MS);
  }
});
client.once('ready', () => console.log(`Bot connecté : ${client.user.tag}`));
client.login(TOKEN);
