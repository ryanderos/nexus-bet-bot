function buildPrompt(snapshot, options = {}) {
  const SAFE_EDGE_MIN = options.SAFE_EDGE_MIN ?? 0.03;
  const MOON_EDGE_MIN = options.MOON_EDGE_MIN ?? 0.10;
  const snapshotJSON = JSON.stringify({ fixtures: snapshot.fixtures }, null, 2);
  const oddsJSON = JSON.stringify({ odds: snapshot.odds }, null, 2);
  return `Tu es NEXUS-BET AI, un système d'analyse de paris sportifs.
Objectif : retourner des alertes de value bets (SAFE et MOONSHOT) basées sur les matchs disponibles ci-dessous.

RÈGLES IMPORTANTES :
- Utilise les **cotes réelles** fournies pour calculer les probabilités implicites et les edges.
- Dé-juche l'overround par marché (méthode proportionnelle) avant comparaison.
- Toujours sortir : un bref résumé humain + un bloc JSON STRICTEMENT VALIDE (sans texte autour) selon le schéma.

Schéma JSON attendu :
{
  "status": "OK | NO_BET | NEEDS_DATA",
  "generated_at_utc": "ISO8601",
  "alerts": [
    {
      "tier": "SAFE | MOONSHOT",
      "event": {
        "sport": "football",
        "league": "string",
        "teams": ["Home","Away"],
        "kickoff_utc": "ISO8601"
      },
      "bet": {
        "market": "1X2 | OU | Handicap | BTTS",
        "selection": "string",
        "bookmaker": "string",
        "odds": 1.85,
        "implied_prob": 0.54,
        "fair_prob": 0.58,
        "edge": 0.04,
        "ev_per_unit": 0.03,
        "variance": 0.18,
        "kelly_fraction": 0.5,
        "stake_units": 0.8,
        "confidence": 0.70
      },
      "analysis": {
        "key_factors": ["max 3 points"],
        "line_movement": "string",
        "model_agreement": 0.7,
        "risks": ["if any"]
      },
      "sources": ["optional"]
    }
  ]
}

SEUILS PAR DÉFAUT :
- SAFE : proba fair ≥ 60%, edge ≥ ${(SAFE_EDGE_MIN*100).toFixed(1)}%, variance faible/modérée
- MOONSHOT : cotes elevées (≥ 4.0) ou edge ≥ ${(MOON_EDGE_MIN*100).toFixed(1)}%, variance haute

Gestion de bankroll : Kelly 0.5, cap 2% (SAFE) / 0.5% (MOONSHOT).

DONNÉES FIXTURES (API-Football) :
\`\`\`json
${snapshotJSON}
\`\`\`

DONNÉES COTES RÉELLES (The Odds API) :
\`\`\`json
${oddsJSON}
\`\`\`

Exigences d'analyse :
- Apparier les fixtures et les odds par équipes + kickoff proche.
- Calculer les probabilités implicites par bookmaker ; dé-juche l'overround par marché.
- Estimer tes **fair_prob** via ton modèle ; calculer **edge = odds * fair_prob - 1** et **EV/u = fair_prob*(odds-1) - (1-fair_prob)**.
- Classer SAFE / MOONSHOT selon les seuils ; recommander un **stake** (Kelly 0.5, cap).

Renvoie d'abord un **résumé humain concis en français** (listes/bullets ok), puis un **unique bloc JSON** exact entre balises \`\`\`json ... \`\`\`.
`; }
module.exports = { buildPrompt };
