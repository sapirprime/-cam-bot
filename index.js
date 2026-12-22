const { Client, GatewayIntentBits } = require('discord.js');
const TOKEN = process.env.TOKEN;
const SALON_CAM_ID = process.env.SALON_ID;
const DELAI_MS = 15000;

const timers = new Map();

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers]
});

client.on('voiceStateUpdate', async (oldState, newState) => {
  const member = newState.member;
  if (!member || member.user.bot) return;

  // Il a quitté le salon -> on annule le timer
  if (newState.channelId !== SALON_CAM_ID) {
    if (timers.has(member.id)) {
      clearTimeout(timers.get(member.id));
      timers.delete(member.id);
      console.log(member.user.tag + ' a quitté, timer annulé');
    }
    return;
  }

  // Il est dans le salon ET il a sa cam -> on annule le timer
  if (newState.selfVideo) {
    if (timers.has(member.id)) {
      clearTimeout(timers.get(member.id));
      timers.delete(member.id);
      console.log(member.user.tag + ' a allumé sa cam, timer annulé');
    }
    return;
  }

  // Il est dans le salon SANS cam et y'a pas déjà un timer -> on lance le timer
  if (!timers.has(member.id)) {
    console.log(member.user.tag + ' sans cam, timer 15s lancé');
    const timer = setTimeout(async () => {
      timers.delete(member.id);
      const fresh = await newState.guild.members.fetch(member.id).catch(() => null);
      if (!fresh || !fresh.voice.channel || fresh.voice.channel.id !== SALON_CAM_ID) return;
      if (fresh.voice.selfVideo) {
        console.log(member.user.tag + ' a rallumé sa cam, on kick pas');
        return;
      }

      // ON SAUVEGARDE LE NOM AVANT DE KICK
      const channelName = fresh.voice.channel.name;
      const guildName = newState.guild.name;

      console.log('KICK ' + member.user.tag);
      await member.send(`Sur **${guildName}**, le salon **${channelName}** demande la caméra obligatoire.`).catch(()=>{});
      await fresh.voice.disconnect('Caméra obligatoire').catch(e => console.log('ERREUR KICK :', e.message));
    }, DELAI_MS);
    timers.set(member.id, timer);
  }
});

client.once('ready', () => console.log(`Bot connecté : ${client.user.tag}`));

client.login(TOKEN);
