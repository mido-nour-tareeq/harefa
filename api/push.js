const webpush = require('web-push');

const SUPABASE = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_KEY;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  try {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    body = body || {};
    const token = body.token;
    const id = Number(body.id);
    if (!token || !id) { res.status(400).json({ error: 'missing' }); return; }

    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || 'mailto:noreply@example.com',
      process.env.VAPID_PUBLIC,
      process.env.VAPID_PRIVATE
    );

    const r = await fetch(SUPABASE + '/rest/v1/rpc/lamma_push_targets', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token, p_message_id: id })
    });
    const data = await r.json().catch(() => null);
    if (!r.ok || !data) { res.status(200).json({ ok: false, step: 'targets', detail: data }); return; }
    if (!data.send) { res.status(200).json({ ok: true, skipped: true }); return; }

    const payload = JSON.stringify({
      title: data.group || 'الحريفة',
      body: (data.name ? data.name + ': ' : '') + (data.body || 'رسالة جديدة'),
      url: '/'
    });
    const subs = data.subs || [];
    const results = await Promise.allSettled(subs.map((s) =>
      webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 })
    ));
    const sent = results.filter((x) => x.status === 'fulfilled').length;
    res.status(200).json({ ok: true, total: subs.length, sent });
  } catch (e) {
    res.status(200).json({ ok: false, error: String(e) });
  }
};
