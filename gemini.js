const axios = require('axios');
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${GEMINI_API_KEY}`;
async function analyzeWithGemini(prompt) {
  if (!GEMINI_API_KEY) { console.error('❌ GEMINI_API_KEY manquante'); return null; }
  try {
    const res = await axios.post(GEMINI_URL, { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.6, maxOutputTokens: 2000 } });
    const parts = res?.data?.candidates?.[0]?.content?.parts; return parts?.length ? parts[0].text : null;
  } catch (err) { console.error('❌ Erreur Gemini :', err?.response?.data || err.message); return null; }
}
module.exports = { analyzeWithGemini };
