// Abyss of Space: Solar System Edition
// Stars, comets, trip computer, belts, and the secrets.

const root = document.documentElement;
const toast = document.getElementById('toast');
const secrets = [...document.querySelectorAll('[data-secret]')];
const found = new Set();
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const LIGHT_KM_PER_SECOND = 299792.458;

// The scale lives in the CSS, so read it from there (it changes on phones)
let pxPerMillionKm, startY;
function readScale() {
  const css = getComputedStyle(root);
  pxPerMillionKm = parseFloat(css.getPropertyValue('--s'));
  startY = parseFloat(css.getPropertyValue('--start'));
}

// ---------- Stars ----------
// Three layers of stars. Closer layers drift up faster as you scroll.
const sky = document.getElementById('sky');
const ctx = sky.getContext('2d');
const layers = [
  { count: 90, size: 1.2, drift: 0.04, brightness: 0.55 },
  { count: 55, size: 1.8, drift: 0.1, brightness: 0.75 },
  { count: 25, size: 2.6, drift: 0.22, brightness: 1 },
];
const colors = ['#ffffff', '#ffffff', '#cfe0ff', '#fff1cf'];
let stars = [];

function makeStars() {
  const ratio = window.devicePixelRatio || 1;
  sky.width = window.innerWidth * ratio;
  sky.height = window.innerHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  stars = [];
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      stars.push({
        layer,
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        color: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * Math.PI * 2,
      });
    }
  }
}

function drawStars(time) {
  const height = window.innerHeight;
  ctx.clearRect(0, 0, window.innerWidth, height);
  for (const star of stars) {
    // move up as you scroll, and wrap around at the top
    const y = (((star.y - window.scrollY * star.layer.drift) % height) + height) % height;
    const twinkle = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin(time / 700 + star.phase);
    ctx.globalAlpha = star.layer.brightness * twinkle;
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(star.x, y, star.layer.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function animateStars(time) {
  drawStars(time);
  requestAnimationFrame(animateStars);
}

// ---------- Comets ----------
function launchComet() {
  const angle = 15 + Math.random() * 25; // degrees, heading down and to the right
  const radians = angle * Math.PI / 180;
  const comet = document.createElement('div');
  comet.className = 'comet';
  comet.style.left = Math.random() * 60 + '%';
  comet.style.top = 10 + Math.random() * 50 + '%';
  comet.style.setProperty('--r', angle + 'deg');
  comet.style.setProperty('--dx', Math.cos(radians) * 600 + 'px');
  comet.style.setProperty('--dy', Math.sin(radians) * 600 + 'px');
  comet.addEventListener('animationend', () => comet.remove());
  document.body.appendChild(comet);

  setTimeout(launchComet, 8000 + Math.random() * 10000);
}

// ---------- Trip computer ----------
const planets = [...document.querySelectorAll('[data-name]')].map(el => ({
  name: el.dataset.name,
  distance: parseFloat(el.style.getPropertyValue('--d')),
}));

// how long sunlight takes to travel this far
function formatLight(millionKm) {
  const seconds = millionKm * 1e6 / LIGHT_KM_PER_SECOND;
  if (seconds < 60) return Math.round(seconds) + ' sec';
  const minutes = Math.round(seconds / 60);
  if (minutes < 120) return minutes + ' min';
  return Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min';
}

function updateHud() {
  const middleOfScreen = window.scrollY + window.innerHeight / 2;
  const distance = Math.max(0, (middleOfScreen - startY) / pxPerMillionKm);

  // the planet whose distance is closest to ours
  let nearest = planets[0];
  for (const p of planets) {
    if (Math.abs(p.distance - distance) < Math.abs(nearest.distance - distance)) nearest = p;
  }

  document.getElementById('hud-dist').textContent = Math.round(distance).toLocaleString();
  document.getElementById('hud-light').textContent = formatLight(distance);
  document.getElementById('hud-near').textContent = nearest.name;
}

// ---------- Asteroid belt and Kuiper Belt ----------
for (const belt of document.querySelectorAll('.belt')) {
  const count = parseInt(belt.dataset.rocks, 10);
  for (let i = 0; i < count; i++) {
    const rock = document.createElement('i');
    const size = 3 + Math.random() * 12;
    rock.style.width = rock.style.height = size + 'px';
    rock.style.left = Math.random() * 100 + '%';
    rock.style.top = Math.random() * 100 + '%';
    belt.appendChild(rock);
  }
}

// ---------- Secrets ----------
document.getElementById('hud-total').textContent = secrets.length;
document.getElementById('end-total').textContent = secrets.length;

function showMessage(text) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(showMessage.timer);
  showMessage.timer = setTimeout(() => toast.classList.remove('show'), 5000);
}

// The end of the page shows how many you found and what is still hidden
function updateEnd() {
  document.getElementById('end-found').textContent = found.size;

  const left = kind => secrets.filter(el => el.classList.contains(kind) && !found.has(el)).length;
  const hover = left('hover');
  const click = left('click');
  const scroll = left('trigger');

  const hints = [];
  if (hover) hints.push(hover + (hover > 1 ? ' faded boxes' : ' faded box') + ' to hover over');
  if (click) hints.push(click + (click > 1 ? ' buttons' : ' button') + ' to click');
  if (scroll) hints.push(scroll + (scroll > 1 ? ' spots' : ' spot') + ' to scroll past');
  if (left('gold-star')) hints.push('a gold star in the bottom corner');

  document.getElementById('hints').textContent = hints.length ? 'Still hidden: ' + hints.join(', ') + '.' : '';
}

function foundSecret(el) {
  if (found.has(el)) return;
  found.add(el);
  el.classList.add('found');
  document.getElementById('hud-found').textContent = found.size;
  updateEnd();

  if (found.size === secrets.length) {
    document.getElementById('end').classList.add('perfect');
    showMessage('You found every secret! Check the very end.');
  }
}

for (const el of secrets) {
  if (el.classList.contains('hover')) {
    el.addEventListener('mouseenter', () => foundSecret(el));
    el.addEventListener('focus', () => foundSecret(el));
  }

  if (el.classList.contains('click')) {
    el.addEventListener('click', () => {
      el.textContent = el.dataset.after;
      foundSecret(el);
    });
  }

  if (el.classList.contains('gold-star')) {
    el.addEventListener('click', () => {
      showMessage(el.dataset.msg);
      document.getElementById('hud').classList.add('has-star');
      foundSecret(el);
    });
  }
}

// Scroll-point secrets: show a message when the marker reaches the screen
const watcher = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    showMessage(entry.target.dataset.msg);
    foundSecret(entry.target);
    watcher.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px -45% 0px' });

document.querySelectorAll('.trigger').forEach(el => watcher.observe(el));

// ---------- Back to the Sun ----------
document.getElementById('back-to-sun').addEventListener('click', () => {
  window.scrollTo(0, 0);
  showMessage('Back at the Sun. For light, that trip takes 5 hours 28 minutes.');
});

// ---------- Start ----------
readScale();
updateHud();
updateEnd();
makeStars();

if (reduceMotion) {
  drawStars(0);
  window.addEventListener('scroll', () => drawStars(0));
} else {
  requestAnimationFrame(animateStars);
  setTimeout(launchComet, 3000);
}

window.addEventListener('scroll', updateHud);
window.addEventListener('resize', () => {
  readScale();
  updateHud();
  makeStars();
  if (reduceMotion) drawStars(0);
});
