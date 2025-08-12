const axios = require('axios');
const ODDS_API_KEY = process.env.ODDS_API_KEY;
const ODDS_REGION = process.env.ODDS_REGION || 'eu';
const ODDS_MARKETS = process.env.ODDS_MARKETS || 'h2h,totals';
const ODDS_SPORT_KEYS = (process.env.ODDS_SPORT_KEYS || 'soccer_epl').split(',');
const BASE = 'https://api.the-odds-api.com/v4';
async function fetchOddsForSport(sportKey) {
  const url = `${BASE}/sports/${sportKey}/odds`; const params = { apiKey: ODDS_API_KEY, regions: ODDS_REGION, markets: ODDS_MARKETS, oddsFormat: 'decimal' };
  const res = await axios.get(url, { params }); return res.data || [];
}
async function getOddsSnapshot() {
  if (!ODDS_API_KEY) { console.warn('⚠️ ODDS_API_KEY manquante'); return { odds: [], generated_at_utc: new Date().toISOString() }; }
  let events = []; for (const key of ODDS_SPORT_KEYS) {
    try {
      const arr = await fetchOddsForSport(key.trim());
      const norm = (arr || []).map(ev => ({ event_id: ev.id || null, sport_key: ev.sport_key, sport_title: ev.sport_title, commence_time: ev.commence_time, home_team: ev.home_team, away_team: ev.away_team, bookmakers: (ev.bookmakers || []).map(b => ({ key: b.key, title: b.title, last_update: b.last_update, markets: (b.markets || []).map(m => ({ key: m.key, outcomes: (m.outcomes || []).map(o => ({ name: o.name, price: o.price, point: o.point ?? null })) })) })) }));
      events.push(...norm);
    } catch (err) { console.error(`❌ Erreur The Odds API (${key}) :`, err?.response?.data || err.message); }
  } return { odds: events, generated_at_utc: new Date().toISOString() };
}
module.exports = { getOddsSnapshot };
