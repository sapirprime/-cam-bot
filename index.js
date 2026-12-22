const { Client, GatewayIntentBits } = require('discord.js');
const TOKEN = process.env.TOKEN;
const SALON_CAM_ID = process.env.SALON_ID;
const DELAI_MS = 10000;

console.log('SALON_ID configuré :', SALON_CAM_ID);

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers]
});

client.on('voiceStateUpdate', async (oldState, newState) => {
  console.log('Quelqu’un a bougé en vocal :', newState.member?.user?.tag, 'vers', newState.channelId);
  if (newState.channelId === SALON_CAM_ID && oldState.channelId !== SALON_CAM_ID) {
    const member = newState.member;
    if (member.user.bot) return;
    console.log(member.user.tag + ' a rejoint le salon cam, attente 30s...');
    setTimeout(async () => {
      const fresh = await newState.guild.members.fetch(member.id).catch(() => null);
      if (!fresh || !fresh.voice.channel || fresh.voice.channel.id !== SALON_CAM_ID) {
        console.log('Plus dans le salon, on fait rien');
        return;
      }
      console.log('Check cam pour ' + member.user.tag + ' selfVideo=' + fresh.voice.selfVideo);
      if (!fresh.voice.selfVideo) {
        console.log('KICK ' + member.user.tag);
        await fresh.voice.disconnect('Caméra obligatoire').catch(e => console.log('ERREUR KICK :', e.message));
        await member.send(`Sur **${newState.guild.name}**, le salon **${fresh.voice.channel.name}** demande la caméra obligatoire.`).catch(()=>{});
      } else {
        console.log('Cam OK pour ' + member.user.tag);
      }
    }, DELAI_MS);
  }
});
client.once('ready', () => console.log(`Bot connecté : ${client.user.tag}`));
client.login(TOKEN);
