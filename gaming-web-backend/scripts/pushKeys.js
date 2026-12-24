// npm run push-keys — makes the two keys phone notifications need and adds them to .env, once.
// The keys are not printed: copy them from .env to your host's settings (on Render: Environment).
import fs from 'node:fs';
import webpush from 'web-push';

const FILE = new URL('../.env', import.meta.url);
const text = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
if (/^VAPID_PRIVATE_KEY=./m.test(text)) {
  console.log('.env already has VAPID keys. Nothing changed.');
} else {
  const { publicKey, privateKey } = webpush.generateVAPIDKeys();
  const lines = text.replace(/^VAPID_(PUBLIC|PRIVATE)_KEY=.*\n?/gm, '');
  fs.writeFileSync(FILE, `${lines}${lines && !lines.endsWith('\n') ? '\n' : ''}VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}\n`);
  console.log('Added VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to .env. Copy both to the host, and keep the private one secret.');
}
