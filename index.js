
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState
} from '@whiskeysockets/baileys';

import pino from 'pino';
import qrcode from 'qrcode-terminal';

const processedStatuses = new Set();

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState('./session');

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: 'silent' }),
    printQRInTerminal: false,
    markOnlineOnConnect: false
  });

  sock.ev.on('creds.update', saveCreds);

  // Connexion WhatsApp
  sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log('Scanne ce QR avec WhatsApp :');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      console.log('WHATSAPP CONNECTE !');
      console.log('AUTOBOT EN LIGNE !');
      console.log('Surveillance automatique des statuts activée ❤️');
    }

    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;

      console.log('Connexion fermée :', status);

      if (status !== DisconnectReason.loggedOut) {
        console.log('Nouvelle tentative dans 5 secondes...');
        setTimeout(startBot, 5000);
      } else {
        console.log('Session déconnectée. Réauthentification nécessaire.');
      }
    }
  });

  // Détection et traitement des nouveaux statuts
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      try {
        const key = msg.key;

        if (
          key.remoteJid !== 'status@broadcast' ||
          key.fromMe ||
          !key.participant ||
          !key.id
        ) continue;

        if (processedStatuses.has(key.id)) continue;

        processedStatuses.add(key.id);

        // Marquer le statut comme vu
        await sock.readMessages([key]);

        console.log('Statut vu :', key.participant);

        // Envoyer un like ❤️
        await sock.sendMessage('status@broadcast', {
          react: {
            text: '❤️',
            key
          }
        });

        console.log('Like ❤️ envoyé !');

      } catch (error) {
        console.log('Erreur de traitement du statut :', error.message);
      }
    }
  });
}

startBot().catch(console.error);

