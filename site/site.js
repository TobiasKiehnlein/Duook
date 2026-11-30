import './site.css';

// Light or dark like the device, as the app does when left on "Like device".
const dark = matchMedia('(prefers-color-scheme: dark)');
const theme = () => { document.documentElement.dataset.theme = dark.matches ? 'dark' : 'light'; };
theme();
dark.addEventListener('change', theme);

// The ring and the disc drift at different speeds while scrolling (src/components/AppBackground.vue).
const bg = document.querySelector('.bg');
addEventListener('scroll', () => bg?.style.setProperty('--sy', String(Math.min(scrollY, 2400))), { passive: true });

// "Duook" with the second o as a ticked disc, measured against the real glyph like the app's wordmark
// (src/components/Wordmark.vue). Until the font is there, the plain word stands in.
function wordmark(el) {
  const size = Number(el.dataset.size), font = `600 ${size}px Outfit, ui-rounded, system-ui, sans-serif`;
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = font;
  const width = text => ctx.measureText(text).width, o = ctx.measureText('o'), x = width('Duo'), base = Math.round(size * .86);
  const left = x - o.actualBoundingBoxLeft, right = x + o.actualBoundingBoxRight, top = base - o.actualBoundingBoxAscent, bottom = base + o.actualBoundingBoxDescent;
  const w = Math.ceil(width('Duook')) + 2, h = Math.ceil(size * 1.06), cx = (left + right) / 2, cy = (top + bottom) / 2, r = Math.max(right - left, bottom - top) / 2;
  el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Duook">
    <text x="0" y="${base}" fill="currentColor" style="font:${font}">Duo</text><text x="${width('Duoo')}" y="${base}" fill="currentColor" style="font:${font}">k</text>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--accent-ui)"/>
    <path d="M${cx - r * .43} ${cy + r * .04}l${r * .3} ${r * .3}L${cx + r * .45} ${cy - r * .31}" fill="none" stroke="var(--on-accent)" stroke-width="${r * .25}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
document.fonts.load('600 30px Outfit').then(() => document.querySelectorAll('.wm').forEach(wordmark));

// The phone in the hero can run the real demo in place of its picture. On a phone-sized screen the link simply opens it.
const live = document.querySelector('.live');
live?.addEventListener('click', event => {
  if (matchMedia('(max-width: 900px)').matches) return;
  event.preventDefault();
  const frame = Object.assign(document.createElement('iframe'), { src: live.href, title: 'Duook, the running demo' });
  document.querySelector('.demo .phone').append(frame);
  live.remove();
  frame.focus({ preventScroll: true });
});

// Every block of code can be copied.
for (const pre of document.querySelectorAll('pre')) {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Copy' });
  button.addEventListener('click', async () => {
    await navigator.clipboard.writeText(pre.querySelector('code').textContent);
    button.textContent = 'Copied';
    setTimeout(() => { button.textContent = 'Copy'; }, 1600);
  });
  pre.append(button);
}
