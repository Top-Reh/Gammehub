// Pictures to share on Instagram, TikTok, WhatsApp...: a match card and a leaderboard card.
// Drawn in the browser on a 1080 × 1350 canvas (Instagram's portrait size), in the site's colours.
import { mediaUrl } from '../api';
import { gameStyle } from '../games';
import { winnerOf } from '../match/score';

const W = 1080;
const H = 1350;
const C = { bg: '#0b0e14', surface: '#121722', line: '#242c3b', ink: '#e8ecf1', muted: '#8b94a3', brand: '#36e2c6', live: '#ff3b5c' };
const DISPLAY = '"Chakra Petch", "Inter Variable", system-ui, sans-serif';
const SANS = '"Inter Variable", system-ui, sans-serif';
export const SITE_NAME = 'top-reh.github.io/Gammehub';

const font = (weight, size, family = DISPLAY) => `${weight} ${size}px ${family}`;

async function fontsReady() {
  try {
    await Promise.all([document.fonts.load(font(700, 64)), document.fonts.load(font(600, 64)), document.fonts.load(font(500, 40, SANS))]);
  } catch {
    // The card still draws with the system font.
  }
}

const loadImage = (src) =>
  new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

// A picture the page already showed may be cached without the header that lets a canvas use it,
// so a second try asks for a fresh copy. Without the picture, the card shows the first letter.
async function picture(src) {
  const url = mediaUrl(src);
  if (!url) return null;
  return (await loadImage(url)) ?? (await loadImage(`${url}${url.includes('?') ? '&' : '?'}card=1`));
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Shrinks the text until it fits `max` wide, down to `min`; then cuts it with "…".
function fitText(ctx, text, max, size, min, weight = 700) {
  let s = size;
  ctx.font = font(weight, s);
  while (ctx.measureText(text).width > max && s > min) ctx.font = font(weight, (s -= 2));
  if (ctx.measureText(text).width <= max) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function background(ctx, color) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, 900);
  glow.addColorStop(0, `${color}55`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // thin diagonal lines, like the site's HUD panels
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 2;
  for (let x = -H; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.lineTo(x + H, 0);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = `${color}66`;
  ctx.lineWidth = 4;
  roundRect(ctx, 24, 24, W - 48, H - 48, 36);
  ctx.stroke();
}

function header(ctx, game) {
  ctx.fillStyle = C.brand;
  ctx.beginPath();
  ctx.arc(96, 110, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.font = font(700, 44);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAMINGWEB', 124, 112);
  if (game) {
    const { color, short } = gameStyle(game);
    ctx.font = font(700, 32);
    const w = ctx.measureText(short).width + 48;
    ctx.fillStyle = `${color}26`;
    roundRect(ctx, W - 84 - w, 82, w, 60, 14);
    ctx.fill();
    ctx.strokeStyle = `${color}99`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(short, W - 84 - w / 2, 113);
  }
}

function footer(ctx, right = '') {
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, H - 150);
  ctx.lineTo(W - 84, H - 150);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.font = font(600, 32);
  ctx.fillStyle = C.ink;
  ctx.textAlign = 'left';
  ctx.fillText(SITE_NAME, 84, H - 96);
  if (right) {
    ctx.font = font(400, 26, SANS);
    ctx.fillStyle = C.muted;
    ctx.textAlign = 'right';
    ctx.fillText(right, W - 84, H - 96);
  }
}

function pill(ctx, text, x, y, color, filled = false) {
  ctx.font = font(700, 34);
  const w = ctx.measureText(text).width + 56;
  roundRect(ctx, x - w / 2, y - 32, w, 64, 32);
  ctx.fillStyle = filled ? color : `${color}22`;
  ctx.fill();
  if (!filled) {
    ctx.strokeStyle = `${color}88`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = filled ? '#ffffff' : color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 2);
}

// A logo inside a rounded square, kept whole; the first letter when there is none.
function logoBox(ctx, img, name, x, y, size, ring) {
  roundRect(ctx, x, y, size, size, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = ring ?? C.line;
  ctx.lineWidth = ring ? 8 : 3;
  ctx.stroke();
  if (img) {
    const pad = 36;
    const scale = Math.min((size - 2 * pad) / img.naturalWidth, (size - 2 * pad) / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h);
  } else {
    ctx.fillStyle = C.brand;
    ctx.font = font(700, size * 0.42);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((name || '?').charAt(0).toUpperCase(), x + size / 2, y + size / 2 + 6);
  }
}

const toBlob = (canvas) =>
  new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not make the picture'))), 'image/png'));

const newCanvas = () => {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  return [canvas, canvas.getContext('2d')];
};

const when = (iso) =>
  new Date(iso).toLocaleString('en', { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

// A match: both teams, the score (or VS and the time), and the sharer's pick if they made one.
export async function matchCard(match, { pick } = {}) {
  await fontsReady();
  const [logoA, logoB] = await Promise.all([picture(match.teamALogo), picture(match.teamBLogo)]);
  const [canvas, ctx] = newCanvas();
  const color = match.game ? gameStyle(match.game).color : C.brand;
  const winner = winnerOf(match);
  const finished = match.status === 'finished';
  const scored = match.scoreA != null && match.scoreB != null && match.status !== 'upcoming';

  background(ctx, color);
  header(ctx, match.game);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.ink;
  ctx.fillText(fitText(ctx, match.competition || match.game || 'Match', W - 200, 46, 28, 600), W / 2, 240);
  if (match.stage) {
    ctx.fillStyle = C.muted;
    ctx.fillText(fitText(ctx, match.stage, W - 240, 32, 24, 500), W / 2, 296);
  }

  const size = 300;
  const top = 380;
  logoBox(ctx, logoA, match.teamA, 96, top, size, winner === 'a' ? C.brand : null);
  logoBox(ctx, logoB, match.teamB, W - 96 - size, top, size, winner === 'b' ? C.brand : null);

  for (const [team, name, x] of [['a', match.teamA, 96 + size / 2], ['b', match.teamB, W - 96 - size / 2]]) {
    ctx.fillStyle = winner && winner !== team ? C.muted : C.ink;
    ctx.fillText(fitText(ctx, name, 400, 50, 30), x, top + size + 70);
  }

  // middle: "3 : 1" or "VS"
  ctx.textBaseline = 'middle';
  if (scored) {
    ctx.font = font(700, 130);
    const tone = (team) => (winner === team ? C.brand : winner ? C.muted : C.ink);
    ctx.fillStyle = tone('a');
    ctx.textAlign = 'right';
    ctx.fillText(String(match.scoreA), W / 2 - 28, top + size / 2);
    ctx.fillStyle = tone('b');
    ctx.textAlign = 'left';
    ctx.fillText(String(match.scoreB), W / 2 + 28, top + size / 2);
    ctx.fillStyle = C.muted;
    ctx.textAlign = 'center';
    ctx.font = font(700, 70);
    ctx.fillText(':', W / 2, top + size / 2 - 6);
  } else {
    ctx.fillStyle = C.muted;
    ctx.font = font(700, 96);
    ctx.textAlign = 'center';
    ctx.fillText('VS', W / 2, top + size / 2);
  }

  let y = 900;
  if (match.status === 'live') pill(ctx, 'LIVE NOW', W / 2, y, C.live, true);
  else if (finished) pill(ctx, 'FINAL', W / 2, y, color);
  else pill(ctx, when(match.startTime), W / 2, y, color);

  y = 1010;
  ctx.textAlign = 'center';
  if (winner) {
    ctx.fillStyle = C.brand;
    ctx.fillText(fitText(ctx, `${winner === 'a' ? match.teamA : match.teamB} win${match.bestOf ? ` · Best of ${match.bestOf}` : ''}`, W - 180, 58, 34), W / 2, y);
  } else if (!finished) {
    ctx.fillStyle = C.ink;
    ctx.fillText(fitText(ctx, 'Who wins? Make your pick', W - 180, 54, 34, 600), W / 2, y);
  }
  if (pick) {
    const name = pick === 'a' ? match.teamA : match.teamB;
    const result = winner ? (winner === pick ? '  ✓ right' : '  ✗ wrong') : '';
    ctx.fillStyle = winner ? (winner === pick ? C.brand : C.muted) : C.ink;
    ctx.fillText(fitText(ctx, `My pick: ${name}${result}`, W - 180, 40, 28, 600), W / 2, y + 80);
  }

  footer(ctx, match.source ? `Data: ${match.source}` : '');
  return toBlob(canvas);
}

// Someone's place on the Pick'em leaderboard.
export async function rankCard({ row, people, periodLabel }) {
  await fontsReady();
  const avatar = await picture(row.user.profilePictureUrl);
  const [canvas, ctx] = newCanvas();
  background(ctx, C.brand);
  header(ctx, '');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = C.muted;
  ctx.font = font(600, 40);
  ctx.fillText(`PICK'EM · ${periodLabel.toUpperCase()}`, W / 2, 250);

  // avatar circle
  const r = 110;
  const cy = 450;
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = C.surface;
  ctx.fill();
  ctx.clip();
  if (avatar) {
    const s = Math.max((2 * r) / avatar.naturalWidth, (2 * r) / avatar.naturalHeight);
    ctx.drawImage(avatar, W / 2 - (avatar.naturalWidth * s) / 2, cy - (avatar.naturalHeight * s) / 2, avatar.naturalWidth * s, avatar.naturalHeight * s);
  } else {
    ctx.fillStyle = C.brand;
    ctx.font = font(700, 110);
    ctx.fillText(row.user.username.charAt(0).toUpperCase(), W / 2, cy + 6);
  }
  ctx.restore();
  ctx.strokeStyle = C.brand;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(W / 2, cy, r + 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = C.ink;
  ctx.fillText(fitText(ctx, row.user.username, W - 200, 60, 34), W / 2, 640);

  ctx.fillStyle = C.brand;
  ctx.font = font(700, 230);
  ctx.fillText(`#${row.rank}`, W / 2, 830);
  ctx.fillStyle = C.muted;
  ctx.font = font(500, 38, SANS);
  ctx.fillText(`of ${people} ${people === 1 ? 'player' : 'players'}`, W / 2, 960);

  const accuracy = row.picks ? Math.round((100 * row.points) / row.picks) : 0;
  ctx.fillStyle = C.ink;
  ctx.font = font(600, 46);
  ctx.fillText(`${row.points} ${row.points === 1 ? 'point' : 'points'} · ${accuracy}% right`, W / 2, 1050);
  ctx.fillStyle = C.brand;
  ctx.font = font(700, 44);
  ctx.fillText('Can you beat me?', W / 2, 1130);

  footer(ctx, 'Guess the winners, climb the board');
  return toBlob(canvas);
}

// "gamingweb-onic-vs-rrq.png"
export const cardFileName = (...parts) =>
  `gamingweb-${parts.join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'card'}.png`;
