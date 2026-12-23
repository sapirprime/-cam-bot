const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');

// --- Serveur pour Render 24h/24 ---
const app = express();
app.get('/', (req, res) => res.send('Bot actif 24h/24'));
app.get('/ping', (req, res) => res.send('pong'));
app.listen(process.env.PORT || 3000, () => console.log('Serveur web actif'));

const URL_RENDER = process.env.RENDER_EXTERNAL_URL;
if (URL_RENDER) {
  setInterval(async () => {
    try { await fetch(`${URL_RENDER}/ping`); console.log('Auto-ping OK'); } catch {}
  }, 10 * 60 * 1000);
}

// --- Bot Discord ---
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates
  ]
});

// Ton vocal cam uniquement
const SALON_CAM_ID = "1575941835463991436";

const DELAI_AVANT_DM = 10000;   // 10 secondes
const DELAI_AVANT_KICK = 15000; // 15 secondes
const timers = new Map();

client.once('ready', () => console.log(`Connecté en tant que ${client.user.tag}`));

client.on('voiceStateUpdate', async (oldState, newState) => {
  const member = newState.member;
  if (!member || member.user.bot) return;

  const key = `${newState.guild.id}-${member.id}`;

  const annuler = () => {
    if (timers.has(key)) {
      clearTimeout(timers.get(key).dm);
      clearTimeout(timers.get(key).kick);
      timers.delete(key);
    }
  };

  // Il a quitté, ou il est pas dans le salon cam, ou il a allumé sa cam
  if (!newState.channel || newState.channel.id !== SALON_CAM_ID || newState.selfVideo) {
    annuler();
    return;
  }

  // Il est DANS ton salon cam, sans caméra
  if (timers.has(key)) return;

  const dmTimer = setTimeout(async () => {
    const fresh = await newState.guild.members.fetch(member.id).catch(() => null);
    if (!fresh?.voice?.channel) return;
    if (fresh.voice.channel.id !== SALON_CAM_ID) return;
    if (fresh.voice.selfVideo) return;

    await fresh.send(
      `⚠️ Sur **${newState.guild.name}**, le salon **${fresh.voice.channel.name}** demande la caméra obligatoire.\n` +
      `Allume ta caméra vite, tu vas être déconnecté dans 5 secondes.`
    ).catch(() => {});
  }, DELAI_AVANT_DM);

  const kickTimer = setTimeout(async () => {
    const fresh = await newState.guild.members.fetch(member.id).catch(() => null);
    if (fresh?.voice?.channel?.id === SALON_CAM_ID && !fresh.voice.selfVideo) {
      await fresh.voice.disconnect('Caméra obligatoire non allumée').catch(() => {});
      console.log(`${fresh.user.tag} déconnecté : pas de caméra`);
    }
    timers.delete(key);
  }, DELAI_AVANT_KICK);

  timers.set(key, { dm: dmTimer, kick: kickTimer });
});

client.login(process.env.TOKEN);
