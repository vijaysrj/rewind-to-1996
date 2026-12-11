// Not deployed. Kept only as the record of the exact text and voices used to make audio/*.mp3 once.
// Speaks one of a fixed set of Nagercoil (Nanjil Nadu) Tamil lines through Vercel AI Gateway.
// Only ids in LINES are accepted, and every answer is cached at the CDN, so each line is generated once.
const LINES = {
  amma:      { v: 'Kore',   t: 'ஏ பிள்ள, வெயில்ல போவாதே! வா வா, மீன் குழம்பு ரெடியாச்சு. கை கழுவிட்டு வா மக்கா!' },
  annachi:   { v: 'Charon', t: 'என்ன வேணும் மக்கா? ரெண்டு ரூவாய்க்கு எல்லாம் கிடைக்கும். சீக்கிரம், பெல்லடிக்கப் போகுது!' },
  conductor: { v: 'Fenrir', t: 'வடசேரி, கோட்டாறு, சுசீந்திரம்! ஏறுங்க ஏறுங்க! உள்ள போங்க மக்கா, படியில நிக்காதீங்க!' },
  paati:     { v: 'Sulafat', t: 'விடியக்காலை ஆச்சு மக்களே! வாசல் தெளிச்சாச்சு. இப்ப அழகா கோலம் போடு, பாட்டி பாக்கேன்.' },
  teacher:   { v: 'Leda',   t: 'ஏய், கடைசி பெஞ்சு! என்ன அங்க சீட்டு? எழுந்து நில்லு! வகுப்புக்கு வெளியே போ!' },
  cricket:   { v: 'Puck',   t: 'வா மக்கா, விளையாடலாம்! தென்னை மட்டை ரெடி. நீ முதல்ல பேட்டிங், ஒன் பிட்ச் கேட்ச் அவுட்டு, சரியா?' },
  cards:     { v: 'Puck',   t: 'கார்டு எடு மக்கா! யார் கார்டுல வெயிட் அதிகமோ, அவனுக்கு ரெண்டு கார்டும்!' },
  power:     { v: 'Kore',   t: 'அய்யோ, கரண்ட் போச்சு! லாந்தர் எடு மக்கா. தீப்பெட்டி எங்க வச்சே?' },
  tv:        { v: 'Fenrir', t: 'அண்ணென், மாடிக்குப் போய் ஆன்டெனாவைத் திருப்பு! ஒண்ணுமே தெரியல, எல்லாம் புள்ளி புள்ளியா இருக்கு!' },
  tape:      { v: 'Puck',   t: 'கேசட் சுருண்டு போச்சு மக்கா. பென்சில் குடு, சுத்தி சரி பண்ணுவோம். ராஜா பாட்டு கேக்கணும்!' },
  slam:      { v: 'Leda',   t: 'லீவு விட்டாச்சு! என் ஸ்லாம் புக்கில எழுது மக்கா. மறந்துடாதே, லெட்டர் போடு!' },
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
