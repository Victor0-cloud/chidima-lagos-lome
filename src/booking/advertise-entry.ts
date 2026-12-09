/**
 * /advertise booking form. The page itself is static (public/advertise/index.html); Vite builds this file to the fixed
 * path /assets/advertise-form.js (see vite.config.ts), and the dev server maps that path back to this source file.
 */
import { bookingClient } from './client';
import { validateBooking, type BookingInput } from './feed';

export const BOOKINGS_EMAIL = 'wordsay37@gmail.com';

function field(form: HTMLFormElement, name: string): string {
  const el = form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
  return el ? el.value : '';
}

function setStatus(box: HTMLElement, kind: 'ok' | 'err' | 'busy', text: string): void {
  box.hidden = false;
  box.className = `notice booking-status ${kind === 'ok' ? 'green' : kind === 'err' ? 'pink' : ''}`;
  box.textContent = text;
}

function init(): void {
  const form = document.getElementById('booking-form') as HTMLFormElement | null;
  const status = document.getElementById('booking-status');
  if (!form || !status) return;
  const today = new Date().toISOString().slice(0, 10);
  for (const n of ['start_date', 'end_date']) (form.elements.namedItem(n) as HTMLInputElement | null)?.setAttribute('min', today);

  const client = bookingClient();
  if (!client) {
    setStatus(status, 'err', `Online booking isn't switched on yet. Please email ${BOOKINGS_EMAIL} with your slot, city, dates and image link.`);
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const input: BookingInput = {
      advertiser_name: field(form, 'advertiser_name'),
      email: field(form, 'email'),
      phone: field(form, 'phone'),
      ad_type: field(form, 'ad_type'),
      start_date: field(form, 'start_date'),
      end_date: field(form, 'end_date'),
      city: field(form, 'city'),
      image_url: field(form, 'image_url'),
      link_url: field(form, 'link_url'),
      notes: field(form, 'notes'),
    };
    const v = validateBooking(input);
    if (!v.ok) return setStatus(status, 'err', v.error);
    if (!client) return setStatus(status, 'err', `Online booking isn't switched on yet. Please email ${BOOKINGS_EMAIL}.`);
    const button = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;
    if (button) button.disabled = true;
    setStatus(status, 'busy', 'Sending your booking…');
    try {
      // Insert only, no .select(): the public key can add a pending booking but can't read bookings back.
      const { error } = await client.from('ad_bookings').insert(v.row);
      if (error) throw error;
      form.reset();
      setStatus(status, 'ok', `Thank you! Your booking request is in. We'll review it and email you at ${v.row.email} with the price and next steps. Nothing has been charged.`);
    } catch (err) {
      console.warn('[advertise] booking failed', err);
      setStatus(status, 'err', `Sorry, that didn't go through. Please try again, or email ${BOOKINGS_EMAIL}.`);
    } finally {
      if (button) button.disabled = false;
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
