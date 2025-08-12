/** NEXUS-BET Discord Bot */ 
require('dotenv').config();
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const cron = require('node-cron');
const express = require('express');

const { buildPrompt } = require('./utils/prompt');
const { getFixturesSnapshot } = require('./services/apiFootball');
const { getOddsSnapshot } = require('./services/odds');
const { analyzeWithGemini } = require('./services/gemini');

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DISCORD_CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;
const CRON_EXPR = process.env.SCAN_INTERVAL_CRON || '*/30 * * * *';

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages] });

const app = express();
app.get('/', (_req, res) => res.send('NEXUS-BET Bot running.'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🌐 HTTP server on :${PORT}`));

async function runScan() {
  try {
    console.log('🔎 Scan en cours...');
    const fixturesSnap = await getFixturesSnapshot();
    const oddsSnap = await getOddsSnapshot();
    const snapshot = { ...fixturesSnap, ...oddsSnap };

    if (!snapshot.fixtures?.length) {
      console.log('ℹ️ Aucun match pertinent trouvé.');
      return;
    }

    const prompt = buildPrompt(snapshot, {});
    const analysisText = await analyzeWithGemini(prompt);
    if (!analysisText) return;

    const jsonMatch = analysisText.match(/```json\s*([\s\S]*?)\s*```/i);
    let alerts = [];
    if (jsonMatch) {
      try { alerts = (JSON.parse(jsonMatch[1]).alerts) || []; } catch {}
    }
    await postToDiscord(analysisText, alerts);
    console.log('✅ Scan terminé.');
  } catch (err) { console.error('❌ Erreur runScan :', err); }
}

async function postToDiscord(humanMessage, alerts = []) {
  const channel = client.channels.cache.get(DISCORD_CHANNEL_ID);
  if (!channel) return console.error('❌ Channel Discord introuvable. Vérifie DISCORD_CHANNEL_ID.');
  const embed = new EmbedBuilder().setTitle('🎯 NEXUS-BET — Résumé d’analyse')
    .setDescription(humanMessage.slice(0, 4000)).setColor(0x00ff88).setTimestamp()
    .setFooter({ text: '⚠️ Aucune garantie de gains • Jeu responsable' });
  await channel.send({ embeds: [embed] });

  for (const a of alerts) {
    const tier = a?.tier || 'PICK', bet = a?.bet || {}, evt = a?.event || {}, analysis = a?.analysis || {};
    const e = new EmbedBuilder()
      .setTitle(`${tier === 'SAFE' ? '🎯' : tier === 'MOONSHOT' ? '🚀' : '📈'} ${tier} — ${evt?.league || ''}`.trim())
      .setDescription(`**${(evt?.teams || []).join(' vs ')}**\n🕒 ${evt?.kickoff_utc || ''}`)
      .addFields(
        { name: '💰 Pari', value: `${bet?.selection || 'N/A'} @ ${bet?.odds ?? 'N/A'}\n${bet?.bookmaker ? `Book: ${bet.bookmaker}` : ''}`, inline: true },
        { name: '📊 Probabilités', value: `Fair: ${((bet?.fair_prob || 0)*100).toFixed(1)}%\nImplicite: ${((bet?.implied_prob || 0)*100).toFixed(1)}%\nEdge: +${((bet?.edge || 0)*100).toFixed(1)}%`, inline: true },
        { name: '💵 Stake', value: `${bet?.stake_units ?? 'N/A'} u\nEV/u: ${(bet?.ev_per_unit ?? 0).toFixed(3)}\nConfiance: ${((bet?.confidence || 0)*100).toFixed(0)}%`, inline: true },
      )
      .setColor(tier === 'SAFE' ? 0x00ff00 : 0xff8c00).setTimestamp()
      .setFooter({ text: '⚠️ Jeu responsable • Suivi de bankroll recommandé' });
    if ((analysis?.key_factors || []).length) e.addFields({ name: '🔍 Facteurs clés', value: analysis.key_factors.join(' • ') });
    if ((analysis?.risks || []).length) e.addFields({ name: '⚠️ Risques', value: analysis.risks.join(' • ') });
    await channel.send({ embeds: [e] });
  }
}

client.once('ready', () => { console.log(`🤖 Connecté en tant que ${client.user.tag}`); runScan(); cron.schedule(CRON_EXPR, runScan); });
client.login(DISCORD_TOKEN);
