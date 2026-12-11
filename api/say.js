// Speaks one of a fixed set of Nagercoil (Nanjil Nadu) Tamil lines through Vercel AI Gateway.
// Only ids in LINES are accepted, and every answer is cached at the CDN, so each line is generated once.
const LINES = {
  tv:        { v: 'Fenrir', t: 'அண்ணென், மாடிக்குப் போய் ஆன்டெனாவைத் திருப்பு! ஒண்ணுமே தெரியல, எல்லாம் புள்ளி புள்ளியா இருக்கு!' },
};
export default async function handler(req, res) {
  const id = String((req.query && req.query.id) || '');
  const line = LINES[id];
  if (!line) { res.status(404).send('unknown line'); return; }
  const token = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN || req.headers['x-vercel-oidc-token'];
  if (!token) { res.status(503).send('voice not configured'); return; }
  try {
    const r = await fetch('https://ai-gateway.vercel.sh/v4/ai/speech-model', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'ai-gateway-protocol-version': '0.0.1',
        'ai-speech-model-specification-version': '4',
        'ai-model-id': 'google/gemini-3.8-flash-tts',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: line.t, voice: line.v, outputFormat: 'mp3', language: 'ta',
        instructions: 'Speak in the warm, sing-song Tamil of Nagercoil and Kanyakumari district (Nanjil Nadu), casual and lively, like a real person from the 1990s. Not formal newsreader Tamil.',
      }),
    });
    const j = await r.json();
    if (!r.ok || !j.audio) { res.status(502).json({ error: 'voice failed', status: r.status, detail: j && (j.error || j.warnings) }); return; }
    const buf = Buffer.from(j.audio, 'base64');
    const wav = buf.slice(0, 4).toString() === 'RIFF';
    res.setHeader('Content-Type', wav ? 'audio/wav' : 'audio/mpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.setHeader('CDN-Cache-Control', 'public, s-maxage=31536000, immutable');
    res.status(200).send(buf);
  } catch (e) {
    res.status(502).json({ error: 'voice failed' });
  }
}
