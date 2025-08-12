const axios = require('axios');
const API_FOOTBALL_KEY = process.env.API_FOOTBALL_KEY;
const API_FOOTBALL_BASE = process.env.API_FOOTBALL_BASE || 'https://v3.football.api-sports.io';
const API_FOOTBALL_TIMEZONE = process.env.API_FOOTBALL_TIMEZONE || 'Europe/Paris';
async function getFixturesSnapshot() {
  if (!API_FOOTBALL_KEY) { console.warn('⚠️ API_FOOTBALL_KEY manquante'); return { fixtures: [] }; }
  const now = new Date(), to = new Date(now.getTime() + 24*60*60*1000);
  const fromStr = now.toISOString().slice(0,10), toStr = to.toISOString().slice(0,10);
  const leagues = [39, 140, 135, 78, 61]; let fixtures = [];
  try {
    for (const league of leagues) {
      const url = `${API_FOOTBALL_BASE}/fixtures?league=${league}&from=${fromStr}&to=${toStr}&timezone=${encodeURIComponent(API_FOOTBALL_TIMEZONE)}`;
      const resp = await axios.get(url, { headers: { 'x-apisports-key': API_FOOTBALL_KEY } });
      const arr = resp?.data?.response || []; fixtures.push(...arr);
    }
  } catch (err) { console.error('❌ Erreur API-Football fixtures :', err?.response?.data || err.message); }
  const norm = fixtures.map(f => ({ event_id: String(f.fixture?.id || ''), league: f.league?.name || '', league_id: f.league?.id || '', teams: [f.teams?.home?.name || '', f.teams?.away?.name || ''], team_ids: [f.teams?.home?.id || '', f.teams?.away?.id || ''], kickoff_utc: f.fixture?.date || '', venue: f.fixture?.venue?.name || '' }));
  return { fixtures: norm, generated_at_utc: new Date().toISOString() };
}
module.exports = { getFixturesSnapshot };
