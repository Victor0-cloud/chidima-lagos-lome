/**
 * /admin/ads: review ad booking requests. Not linked from the game; noindex.
 * Sign-in is Supabase Auth (password or email magic link). RLS only lets the JWT email wordsay37@gmail.com read or
 * update bookings, so nothing here relies on hiding the page.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { bookingClient } from './client';
import { AD_TYPE_LABEL, BOOKING_STATUSES, type AdType, type BookingStatus } from './feed';
import { CITY_LABEL, type AdCity } from '../ads/manifest';

export const ADMIN_EMAIL = 'wordsay37@gmail.com';

interface BookingRow {
  id: string;
  created_at: string;
  advertiser_name: string;
  email: string;
  phone: string | null;
  ad_type: AdType;
  image_url: string;
  link_url: string | null;
  start_date: string;
  end_date: string;
  city: string;
  price: number | null;
  status: BookingStatus;
  paid: boolean;
  notes: string | null;
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function msg(text: string, kind: 'ok' | 'err' = 'ok'): void {
  const el = $('msg');
  el.hidden = !text;
  el.className = `notice ${kind === 'err' ? 'pink' : ''}`;
  el.textContent = text;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function safeHttps(u: string | null): string {
  return u && /^https:\/\//i.test(u) ? esc(u) : '';
}

function isLive(b: BookingRow, today = new Date().toISOString().slice(0, 10)): boolean {
  return (b.status === 'approved' || b.status === 'paid') && b.paid && b.start_date <= today && today <= b.end_date;
}

function rowHtml(b: BookingRow): string {
  const city = b.city === 'all' ? 'Whole route' : (CITY_LABEL[b.city as AdCity] ?? b.city);
  const img = safeHttps(b.image_url);
  const link = safeHttps(b.link_url);
  return `<tr data-id="${esc(b.id)}">
    <td>${esc(new Date(b.created_at).toLocaleString())}</td>
    <td><b>${esc(b.advertiser_name)}</b><br><a href="mailto:${esc(b.email)}">${esc(b.email)}</a>${b.phone ? `<br>${esc(b.phone)}` : ''}${b.notes ? `<br><small>${esc(b.notes)}</small>` : ''}</td>
    <td>${esc(AD_TYPE_LABEL[b.ad_type] ?? b.ad_type)}<br><small>${esc(city)}</small></td>
    <td>${esc(b.start_date)} → ${esc(b.end_date)}</td>
    <td>${img ? `<a href="${img}" target="_blank" rel="noopener noreferrer"><img class="thumb" src="${img}" alt="" loading="lazy" referrerpolicy="no-referrer"></a>` : '—'}${link ? `<br><a href="${link}" target="_blank" rel="noopener noreferrer"><small>link</small></a>` : ''}</td>
    <td><input type="number" min="0" step="0.01" data-price value="${b.price ?? ''}" aria-label="Price in US dollars"><br><button type="button" data-act="price" class="pill" style="padding:4px 10px;margin-top:4px">Save</button></td>
    <td class="status-${esc(b.status)}"><b>${esc(b.status)}</b>${b.paid ? ' · paid' : ''}${isLive(b) ? ' <span class="live">LIVE</span>' : ''}</td>
    <td><div class="row-actions">
      <button type="button" class="ok" data-act="approve" ${b.status === 'approved' || b.status === 'paid' ? 'disabled' : ''}>Approve</button>
      <button type="button" class="no" data-act="reject" ${b.status === 'rejected' ? 'disabled' : ''}>Reject</button>
      <button type="button" class="paid" data-act="paid" ${b.paid ? 'disabled' : ''}>Mark paid</button>
      ${b.paid ? '<button type="button" data-act="unpaid">Undo paid</button>' : ''}
    </div></td>
  </tr>`;
}

async function load(client: SupabaseClient): Promise<void> {
  const filter = ($('filter') as HTMLSelectElement).value;
  let q = client.from('ad_bookings').select('*').order('created_at', { ascending: false }).limit(500);
  if ((BOOKING_STATUSES as readonly string[]).includes(filter)) q = q.eq('status', filter);
  const { data, error } = await q;
  const tbody = $('rows');
  if (error) {
    tbody.innerHTML = '<tr><td colspan="8">Could not load bookings.</td></tr>';
    return msg(`Load failed: ${error.message}`, 'err');
  }
  const rows = (data ?? []) as BookingRow[];
  tbody.innerHTML = rows.length ? rows.map(rowHtml).join('') : '<tr><td colspan="8">No bookings here yet.</td></tr>';
}

async function act(client: SupabaseClient, id: string, action: string, tr: HTMLElement): Promise<void> {
  let patch: Partial<BookingRow>;
  switch (action) {
    case 'approve': patch = { status: 'approved' }; break;
    case 'reject': patch = { status: 'rejected' }; break;
    case 'paid': patch = { paid: true, status: 'paid' }; break;
    case 'unpaid': patch = { paid: false, status: 'approved' }; break;
    case 'price': {
      const raw = (tr.querySelector('[data-price]') as HTMLInputElement).value.trim();
      const n = raw === '' ? null : Number(raw);
      if (n !== null && (!Number.isFinite(n) || n < 0 || n >= 100000)) return msg('Enter a price between 0 and 99,999.', 'err');
      patch = { price: n === null ? null : Math.round(n * 100) / 100 };
      break;
    }
    default: return;
  }
  const { error } = await client.from('ad_bookings').update(patch).eq('id', id);
  if (error) return msg(`Update failed: ${error.message}`, 'err');
  msg(action === 'price' ? 'Price saved.' : 'Booking updated.');
  await load(client);
}

async function showFor(client: SupabaseClient): Promise<void> {
  const { data } = await client.auth.getSession();
  const email = data.session?.user.email?.toLowerCase() ?? '';
  $('signin').hidden = !!data.session;
  $('panel').hidden = !data.session;
  if (!data.session) return;
  $('who').textContent = `Signed in as ${email}.`;
  if (email !== ADMIN_EMAIL) msg(`This account is not the bookings admin (${ADMIN_EMAIL}), so no bookings will show.`, 'err');
  await load(client);
}

function init(): void {
  const client = bookingClient(true);
  if (!client) {
    msg('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see docs/AD_BOOKINGS.md).', 'err');
    return;
  }
  ($('signin-form') as HTMLFormElement).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target as HTMLFormElement;
    const email = (f.elements.namedItem('email') as HTMLInputElement).value.trim();
    const pw = f.elements.namedItem('password') as HTMLInputElement;
    const password = pw.value;
    pw.value = '';
    if (password) {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) return msg(`Sign-in failed: ${error.message}`, 'err');
      msg('');
    } else {
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname },
      });
      if (error) return msg(`Could not send the link: ${error.message}`, 'err');
      return msg(`Check ${email} for a sign-in link, then open it in this browser.`);
    }
  });
  $('signout').addEventListener('click', async () => {
    await client.auth.signOut();
    msg('Signed out.');
  });
  $('refresh').addEventListener('click', () => void load(client));
  $('filter').addEventListener('change', () => void load(client));
  $('rows').addEventListener('click', (ev) => {
    const btn = (ev.target as HTMLElement).closest('button[data-act]') as HTMLButtonElement | null;
    const tr = btn?.closest('tr[data-id]') as HTMLElement | null;
    if (!btn || !tr) return;
    btn.disabled = true;
    void act(client, tr.dataset.id!, btn.dataset.act!, tr).finally(() => (btn.disabled = false));
  });
  // Defer: supabase-js advises against awaiting other client calls inside the auth callback.
  client.auth.onAuthStateChange(() => void setTimeout(() => void showFor(client), 0));
  void showFor(client);
}

init();
