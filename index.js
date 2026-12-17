import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys';
import pino from 'pino';
import http from 'http';

const PHONE_NUMBER = '2349033641117';
const PORT = process.env.PORT || 3000;

// Tiny HTTP server so Render health checks & UptimeRobot pings work
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('DIGI.limited WhatsApp Bot is ONLINE.\n');
}).listen(PORT, () => {
  console.log(`Health server listening on port ${PORT}`);
});

const REPLIES = {
  menu: `━━━━━━━━━━━━━━━━━━
*DIGI.LIMITED*
_Build. Automate. Innovate._
━━━━━━━━━━━━━━━━━━

Welcome! We are an online digital studio building SEO-ready websites, custom apps, 24/7 WhatsApp automation, and AI tools.

*Reply with a keyword below:*
• *services* — Full list of what we build
• *price* — Quotes & delivery timelines
• *academy* — DIGI.Academy training programs
• *team* — Meet our co-founders
• *website* — Visit our online portfolio
• *contact* — Start a project with us`,

  hi: `━━━━━━━━━━━━━━━━━━
*DIGI.LIMITED*
_Build. Automate. Innovate._
━━━━━━━━━━━━━━━━━━

Welcome! We are an online digital studio building SEO-ready websites, custom apps, 24/7 WhatsApp automation, and AI tools.

*Reply with a keyword below:*
• *services* — Full list of what we build
• *price* — Quotes & delivery timelines
• *academy* — DIGI.Academy training programs
• *team* — Meet our co-founders
• *website* — Visit our online portfolio
• *contact* — Start a project with us`,

  hello: `━━━━━━━━━━━━━━━━━━
*DIGI.LIMITED*
━━━━━━━━━━━━━━━━━━

Hello! Thanks for reaching out to *DIGI.limited*.
Reply with *menu*, *services*, *price*, *academy*, *team*, *website*, or *contact* to get started.`,

  services: `━━━━━━━━━━━━━━━━━━
*CORE OFFERINGS — DIGI.LIMITED*
━━━━━━━━━━━━━━━━━━

*1. Web & Apps*
• SEO-ready business websites
• Custom web portals (e.g., DIGI.Academy student platform)
• Custom mobile & web applications

*2. Automation & AI*
• 24/7 automated WhatsApp systems for lead capture & customer support
• Browser-based AI tools & custom integrations

*Delivery:* Standard sites and bots are delivered within *2 to 5 days* via live preview links.

Reply *price* for a custom quote or *contact* to start your project.`,

  price: `━━━━━━━━━━━━━━━━━━
*PRICING & DELIVERY*
━━━━━━━━━━━━━━━━━━

Pricing depends on your project scope and features. Standard websites and WhatsApp bots are delivered within *2 to 5 days* via live preview links.

To get a tailored quote, reply with:
1. What you need (website, portal, bot, or app)
2. A short description of your goals/features
3. Your preferred timeline

Our team will review and send your custom quote shortly.`,

  academy: `━━━━━━━━━━━━━━━━━━
*DIGI.ACADEMY*
_Build. Automate. Innovate._
━━━━━━━━━━━━━━━━━━

Hands-on tech training designed to take you from zero to building real digital products:
• *Beginners* — Core foundations
• *Intermediate* — Practical projects & workflows
• *Advanced* — Automation, AI & deployment

Backed by our custom student platform for classes, portals, and progress tracking.
Reply *contact* if you'd like to enroll or ask about upcoming cohorts.`,

  team: `━━━━━━━━━━━━━━━━━━
*OVERVIEW & LEADERSHIP*
━━━━━━━━━━━━━━━━━━

*DIGI.limited* operates 100% online, partnering with businesses and founders to ship fast, modern digital solutions.

*Co-Founders:*
• *Atenaga Kareen* — Technical Architecture, Engineering & AI Deployment
• *David Amdii* — Business Strategy, Partnerships & Training Operations

Reply *services* to see what we build or *contact* to reach us directly.`,

  website: `━━━━━━━━━━━━━━━━━━
*DIGI.LIMITED ONLINE*
━━━━━━━━━━━━━━━━━━

Explore our work and services here:
https://digi-limited.onrender.com

Reply *menu* to return to the main options or *contact* to start a project.`,

  contact: `━━━━━━━━━━━━━━━━━━
*START A PROJECT*
━━━━━━━━━━━━━━━━━━

You can reach *DIGI.limited* directly right here on WhatsApp (*+234 903 364 1117*).

Drop your *name* and a brief summary of what you want to build (website, WhatsApp bot, AI tool, or app), and our team will follow up ASAP.

_Standard delivery: 2–5 days via live preview links._`
};

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth_info');
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false
  });

  sock.ev.on('creds.update', saveCreds);

  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(PHONE_NUMBER);
        console.log(`\nPairing Code for ${PHONE_NUMBER}: ${code}\n`);
      } catch (err) {
        console.error('Failed to request pairing code:', err);
      }
    }, 3000);
  }

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;
    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      console.log(`Connection closed (status ${statusCode}). Reconnecting: ${shouldReconnect}`);
      if (shouldReconnect) startBot();
    } else if (connection === 'open') {
      console.log('DIGI.limited WhatsApp Bot is ONLINE.');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages[0];
    if (!msg.message || msg.key.fromMe) return;

    const sender = msg.key.remoteJid;
    if (sender === 'status@broadcast') return;

    const text = (
      msg.message.conversation ||
      msg.message.extendedTextMessage?.text ||
      ''
    ).trim().toLowerCase();

    if (!text) return;

    // Priority match for pre-filled website inquiry message
    if (
      text.includes("found your website") &&
      text.includes("inquiry")
    ) {
      const websiteInquiryReply = `━━━━━━━━━━━━━━━━━━
*WELCOME FROM OUR WEBSITE!*
*DIGI.LIMITED*
_Build. Automate. Innovate._
━━━━━━━━━━━━━━━━━━

Thanks for visiting *DIGI.limited* and reaching out! We'd be glad to help with your inquiry.

*To help us assist you faster, please reply with:*
1. What you're looking for (website, WhatsApp bot, AI tool, app, or DIGI.Academy)
2. A brief summary of your project or question
3. Your preferred timeline

Or reply *menu* to see our full options (*services*, *price*, *academy*, *team*, *contact*).

_Standard delivery: 2–5 days via live preview links._`;

      await sock.sendMessage(sender, { text: websiteInquiryReply });
      console.log(`Replied to ${sender} [website inquiry]`);
      return;
    }

    const matchedKey = Object.keys(REPLIES).find(
      (key) => text === key || text.includes(key)
    );

    if (matchedKey) {
      await sock.sendMessage(sender, { text: REPLIES[matchedKey] });
      console.log(`Replied to ${sender} [keyword: "${matchedKey}"]`);
    }
  });
}

startBot();
