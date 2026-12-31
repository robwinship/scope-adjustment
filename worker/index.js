// Receives the contact form from zeromyscope.ca/contact.html and emails it to the owner.
// Secrets, set with "wrangler secret put" and never in this file: TURNSTILE_SECRET, TO_ADDRESS.

const MAX_BODY = 20000;
const LIMITS = { name: 80, email: 254, message: 2000 };
const TOPICS = { question: 'Question', thanks: 'Thanks' };

const clean = value => typeof value === 'string'
    ? value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').trim()
    : '';
const oneLine = value => clean(value).replace(/\s+/g, ' ');

// Links are how nearly all phishing and junk works. Email addresses and this site's own address are fine.
function hasLink(text) {
    const rest = text
        .replace(/[^\s@<>()]+@[^\s@<>()]+/g, match => /[/:]/.test(match) ? match : '')
        .replace(/(https?:\/\/)?(www\.)?\bzeromyscope\.ca(?![\w.-])/gi, '');
    return /\b[a-z][a-z0-9+.-]*:\/\/|\bwww\.|\[url|<a\s/i.test(rest)
        || /[a-z0-9-]\.(com|net|org|info|biz|ca|co|io|ru|cn|xyz|top|shop|site|online|club|app|dev|me|ly|link|click|live|store|vip|uk|us|de|gg|gl|tk)\b/i.test(rest);
}

// Returns { error } or the checked fields
function checkFields(data) {
    const fields = {
        topic: Object.hasOwn(TOPICS, data?.topic) ? TOPICS[data.topic] : '',
        name: oneLine(data?.name),
        email: oneLine(data?.email),
        message: clean(data?.message)
    };
    if (!fields.topic) return { error: 'Choose Question or Thanks.' };
    if (!fields.message) return { error: 'Write a message first.' };
    for (const key in LIMITS) {
        if (fields[key].length > LIMITS[key]) return { error: `The ${key} is too long. The limit is ${LIMITS[key]} characters.` };
    }
    if (fields.email && !/^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[a-z0-9-]{2,}$/i.test(fields.email)) {
        return { error: 'Check the email address, or leave it blank.' };
    }
    if (hasLink(fields.message) || hasLink(fields.name)) {
        return { error: 'Web links are not allowed. Remove the link and send it again.' };
    }
    return fields;
}

async function isHuman(token, env) {
    if (typeof token !== 'string' || !token || token.length > 2048) return false;
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token })
    });
    const result = await response.json();
    return result.success === true && result.hostname === env.SITE_HOSTNAME;
}

export default {
    async fetch(request, env) {
        const headers = { 'access-control-allow-origin': env.SITE_ORIGIN, 'vary': 'Origin', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
        const reply = (status, error) => Response.json(error ? { error } : { ok: true }, { status, headers });

        if (request.headers.get('origin') !== env.SITE_ORIGIN) return reply(403, 'Not allowed.');
        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: { ...headers, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
        }
        if (request.method !== 'POST') return reply(405, 'Not allowed.');
        if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, 'Not allowed.');
        if (Number(request.headers.get('content-length')) > MAX_BODY) return reply(413, 'The message is too long.');

        let data;
        try {
            const body = await request.text();
            if (body.length > MAX_BODY) return reply(413, 'The message is too long.');
            data = JSON.parse(body);
        } catch {
            return reply(400, 'The message could not be read.');
        }

        // Checked before the token, which only works once
        const fields = checkFields(data);
        if (fields.error) return reply(400, fields.error);

        try {
            if (!await isHuman(data.token, env)) return reply(403, 'The spam check did not pass. Try again.');
            await env.EMAIL.send({
                from: { email: env.FROM_ADDRESS, name: 'Zero My Scope' },
                to: env.TO_ADDRESS,
                subject: `Zero My Scope: ${fields.topic}`,
                text: `${fields.message}\n\n---\nName: ${fields.name || 'not given'}\nEmail: ${fields.email || 'not given'}${fields.email ? ' (typed by the sender, not verified)' : ''}\nSent from the form at zeromyscope.ca\n`,
                ...(fields.email && { replyTo: fields.email })
            });
        } catch (error) {
            console.error('Contact form failed', error.code || error.message); // never the message itself
            return reply(502, 'The message could not be sent. Try again later.');
        }
        return reply(200);
    }
};
