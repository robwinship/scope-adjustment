// Sends the contact form to the Worker in worker/index.js, which checks everything again

const CONTACT_URL = 'https://contact.zeromyscope.ca/';
const form = document.getElementById('contact-form');
const contactStatus = document.getElementById('contact-status');
const sendButton = form.querySelector('button');

form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const token = data['cf-turnstile-response'];
    if (!navigator.onLine) {
        contactStatus.textContent = 'You are offline. Your message is still here, so send it when you are connected.';
        return;
    }
    if (!token) {
        contactStatus.textContent = 'The spam check is not finished. Wait a moment, then tap Send again.';
        return;
    }

    sendButton.disabled = true;
    contactStatus.textContent = 'Sending...';
    try {
        const response = await fetch(CONTACT_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ topic: data.topic, name: data.name, email: data.email, message: data.message, token }),
            signal: AbortSignal.timeout(20000)
        });
        const result = await response.json();
        if (response.ok) {
            form.hidden = true;
            contactStatus.textContent = 'Sent. Thank you!';
            contactStatus.focus();
            return;
        }
        contactStatus.textContent = result.error;
    } catch {
        contactStatus.textContent = 'The message could not be sent. Check your connection and try again.';
    }
    // Keep what was typed. Each spam check only works once, so get a new one.
    sendButton.disabled = false;
    window.turnstile?.reset();
});
