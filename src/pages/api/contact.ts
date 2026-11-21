import type { APIRoute } from 'astro';
import { CONTACT_FROM, CONTACT_TO, RESEND_API_KEY } from 'astro:env/server';

export const prerender = false;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Contact form endpoint. Sends the message by email through Resend (plain text: no HTML injection possible).
 * Answers JSON to the page's fetch, or redirects to a confirmation page when the form is posted without JavaScript.
 */
export const POST: APIRoute = async ({ request, redirect }) => {
  const json = request.headers.get('accept')?.includes('application/json');
  const reply = (status: number, error?: string) =>
    json
      ? new Response(JSON.stringify(error ? { error } : { ok: true }), { status, headers: { 'Content-Type': 'application/json' } })
      : redirect(error ? '/contact/erreur' : '/contact/merci', 303);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply(400, 'Le formulaire n’a pas pu être lu.');
  }

  // honeypot: bots fill every field, humans never see this one
  if (String(form.get('website') ?? '').trim()) return reply(200);

  const name = String(form.get('name') ?? '').trim();
  const email = String(form.get('email') ?? '').trim();
  const message = String(form.get('message') ?? '').trim();

  if (!name || name.length > 100) return reply(400, 'Indiquez votre nom.');
  if (!EMAIL.test(email) || email.length > 200) return reply(400, 'L’adresse email n’a pas l’air valide.');
  if (message.length < 10 || message.length > 5000) return reply(400, 'Le message doit faire entre 10 et 5 000 caractères.');

  if (!RESEND_API_KEY || !CONTACT_TO) return reply(503, 'L’envoi ne marche pas pour le moment.');

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: CONTACT_FROM || 'Portfolio <onboarding@resend.dev>',
        to: [CONTACT_TO],
        reply_to: email,
        subject: `Portfolio — message de ${name}`,
        text: `${message}\n\n—\n${name} <${email}>`,
      }),
    });
    if (!res.ok) {
      console.error('Resend', res.status, await res.text());
      return reply(502, 'L’envoi a échoué.');
    }
  } catch (e) {
    console.error(e);
    return reply(502, 'L’envoi a échoué.');
  }

  return reply(200);
};
