const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');

// --- Serveur pour Render (pour le ping 24h/24) ---
const app = express();
app.get('/', (req, res) => res.send('Bot actif 24h/24'));
app.listen(process.env.PORT || 3000, () => {
  console.log('Serveur web actif');
});

// --- Bot Discord ---
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates
  ]
});

// Réglages
const DELAI_AVANT_DM = 30000;      // 30 secondes avant le message
const DELAI_AVANT_KICK = 60000;    // 60 secondes avant de déconnecter
const timers = new Map();

client.once('ready', () => {
  console.log(`Connecté en tant que ${client.user.tag}`);
});

client.on('voiceStateUpdate', async (oldState, newState) => {
  const member = newState.member;
  if (!member || member.user.bot) return;

  const key = `${newState.guild.id}-${member.id}`;

  // Il a quitté le vocal -> on annule tout
  if (!newState.channel) {
    if (timers.has(key)) {
      clearTimeout(timers.get(key).dm);
      clearTimeout(timers.get(key).kick);
      timers.delete(key);
    }
    return;
  }

  // Il a allumé sa caméra -> on annule tout
  if (newState.selfVideo) {
    if (timers.has(key)) {
      clearTimeout(timers.get(key).dm);
      clearTimeout(timers.get(key).kick);
      timers.delete(key);
    }
    return;
  }

  // Il vient de rejoindre OU il a éteint sa caméra, et pas encore de timer
  const vientDeRejoindre = !oldState.channel && newState.channel;
  const vientDEteindreCam = oldState.selfVideo && !newState.selfVideo;

  if ((vientDeRejoindre || vientDEteindreCam) && !timers.has(key)) {
    
    const dmTimer = setTimeout(async () => {
      try {
        const fresh = await newState.guild.members.fetch(member.id).catch(() => null);
        if (!fresh?.voice?.channel) return;
        if (fresh.voice.selfVideo) return;

        const channelName = fresh.voice.channel.name;
        const guildName = newState.guild.name;

        await fresh.send(
          `⚠️ Sur **${guildName}**, le salon **${channelName}** demande la caméra obligatoire.\n` +
          `Allume ta caméra, sinon tu vas être déconnecté du vocal.`
        ).catch(() => {});

      } catch (err) {
        console.log('Erreur DM:', err.message);
      }
    }, DELAI_AVANT_DM);

    const kickTimer = setTimeout(async () => {
      try {
        const fresh = await newState.guild.members.fetch(member.id).catch(() => null);
        if (!fresh?.voice?.channel) return;
        if (fresh.voice.selfVideo) return;

        await fresh.voice.disconnect('Caméra obligatoire non allumée').catch(() => {});
        console.log(`${fresh.user.tag} déconnecté : pas de caméra`);

      } catch (err) {
        console.log('Erreur kick:', err.message);
      } finally {
        timers.delete(key);
      }
    }, DELAI_AVANT_KICK);

    timers.set(key, { dm: dmTimer, kick: kickTimer });
  }
});

client.login(process.env.TOKEN);
