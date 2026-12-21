// Sends email through a small script in a Google account made for the site (scripts/sendMail.gs):
// free hosts block ordinary email (SMTP), and mail services want a domain of your own.
// Off until MAIL_SCRIPT_URL is set. Whoever knows that address can send email from the account, so it
// must not show up in an answer or in the log.
let error = '';

const scriptUrl = () => process.env.MAIL_SCRIPT_URL?.trim() ?? '';

export const mailIsOn = () => scriptUrl() !== '';

// For GET /status, which anyone can read.
export const mailStatus = () => ({ on: mailIsOn(), error });

export async function sendMail({ to, subject, text }) {
  const answer = await fetch(scriptUrl(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to, subject, text }),
    signal: AbortSignal.timeout(30_000)
  })
    .then((res) => res.text())
    .catch((e) => `no answer (${e.cause?.code ?? e.name})`);
  // Google sends a web page instead when the script is not open to "Anyone".
  error = answer === 'sent' ? '' : 'The mail script did not send the last email';
  if (error) throw new Error(`${error}: ${answer.slice(0, 300)}`);
}
