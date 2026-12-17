// Supabase Edge Function "lager-alarm"
//  POST {action:send} (aus lager_buchen() per pg_net) -> Push an alle Admins für Artikel mit alarm_pending
// Einstellung: "Verify JWT" AUS (wird aus der Datenbank ohne Login aufgerufen). Gibt keine Daten preis
// und sendet nur, was die Datenbank selbst als fällig markiert hat (alarm_pending wird dabei zurückgesetzt).
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });

async function send() {
  // fällige Artikel holen und sofort zurücksetzen (kein doppelter Versand)
  const { data: arts, error } = await sb.from('articles').update({ alarm_pending: false }).eq('alarm_pending', true)
    .select('name,code,stock,min_stock,unit');
  if (error) throw error;
  if (!arts?.length) return { sent: 0 };
  const { data: keys } = await sb.from('app_keys').select('name,value').in('name', ['vapid_public', 'vapid_private']);
  const k = Object.fromEntries((keys ?? []).map((r) => [r.name, r.value]));
  if (!k.vapid_public || !k.vapid_private) return { sent: 0, note: 'keine VAPID-Schlüssel' };
  webpush.setVapidDetails('https://netpowersafe.github.io/', k.vapid_public, k.vapid_private);
  const { data: admins } = await sb.from('profiles').select('user_id').eq('is_admin', true).eq('disabled', false);
  const ids = (admins ?? []).map((a) => a.user_id);
  if (!ids.length) return { sent: 0 };
  const { data: subs } = await sb.from('push_subs').select('*').in('user_id', ids);
  let sent = 0;
  for (const a of arts) {
    const body = `${a.name} (${a.code}): nur noch ${a.stock} ${a.unit} am Lager, Minimum ${a.min_stock}.`;
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title: 'Lager: Mindestbestand erreicht', body, tag: `lager-${a.code}` }));
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await sb.from('push_subs').delete().eq('endpoint', s.endpoint);
      }
    }
  }
  return { sent };
}

Deno.serve(async (req) => {
  try {
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    if (body.action === 'send') return json(await send());
    return json({ ok: true });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
