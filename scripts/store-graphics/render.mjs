/**
 * Dibuja las gráficas de Play Store, los anuncios y la imagen para enlaces compartidos.
 * Abre graphics.html con Chrome en segundo plano y guarda cada pieza como PNG.
 *
 * Salidas:
 *   store/feature-graphic.png         1024×500
 *   store/ads/paso-<pieza>-<formato>.png
 *   web/og.png                        1200×630
 *
 * Uso: node scripts/store-graphics/render.mjs
 * Si Chrome no está en la ruta habitual: CHROME=/ruta/a/chrome node scripts/store-graphics/render.mjs
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');

const AD_SIZES = { '1x1': [1200, 1200], '4x5': [1200, 1500], '191x1': [1200, 628] };
const AD_THEMES = {
  presentacion: 'oscuro',
  'que-hace': 'claro',
  usuarios: 'oscuro',
  utilidad: 'claro',
};

const jobs = [
  { out: 'store/feature-graphic.png', piece: 'destacado', format: 'destacado', theme: 'claro', size: [1024, 500] },
  { out: 'web/og.png', piece: 'presentacion', format: 'og', theme: 'oscuro', size: [1200, 630] },
];
for (const [piece, theme] of Object.entries(AD_THEMES)) {
  for (const [format, size] of Object.entries(AD_SIZES)) {
    jobs.push({ out: `store/ads/paso-${piece}-${format}.png`, piece, format, theme, size });
  }
}

function findChrome() {
  const candidates = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  const found = candidates.find(path => path && existsSync(path));
  if (!found) {
    throw new Error('No se encontró Chrome. Indica su ruta en la variable CHROME.');
  }
  return found;
}

/** Chrome escribe en stderr la dirección a la que conectarse. */
function launch(profile) {
  const chrome = spawn(
    findChrome(),
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--hide-scrollbars',
      '--disable-lcd-text',
      '--force-color-profile=srgb',
      '--allow-file-access-from-files',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  return new Promise((resolve, reject) => {
    let log = '';
    chrome.on('error', reject);
    chrome.on('exit', () => reject(new Error(`Chrome se cerró antes de tiempo.\n${log}`)));
    chrome.stderr.on('data', chunk => {
      log += chunk;
      const match = /DevTools listening on ws:\/\/([^/]+)\//.exec(log);
      if (match) {
        resolve({ chrome, host: match[1] });
      }
    });
  });
}

async function connect(host) {
  const targets = await (await fetch(`http://${host}/json`)).json();
  const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
  await new Promise(resolve => {
    socket.onopen = resolve;
  });
  let lastId = 0;
  const pending = new Map();
  const waiting = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) {
        reject(new Error(message.error.message));
      } else {
        resolve(message.result);
      }
    } else {
      waiting.get(message.method)?.();
    }
  };
  return {
    send: (method, params = {}) =>
      new Promise((resolve, reject) => {
        lastId += 1;
        pending.set(lastId, { resolve, reject });
        socket.send(JSON.stringify({ id: lastId, method, params }));
      }),
    once: method =>
      new Promise(resolve => {
        waiting.set(method, resolve);
      }),
    close: () => socket.close(),
  };
}

async function render(page, job) {
  const [width, height] = job.size;
  const url = pathToFileURL(join(HERE, 'graphics.html'));
  url.search = new URLSearchParams({ pieza: job.piece, formato: job.format, tema: job.theme });
  await page.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const loaded = page.once('Page.loadEventFired');
  await page.send('Page.navigate', { url: url.href });
  await loaded;
  const check = await page.send('Runtime.evaluate', {
    expression:
      'document.fonts.ready.then(() => [...document.fonts].some(font => font.status === "error") ? "Faltan fuentes" : document.querySelector(".piece") ? "" : "No se dibujó la pieza")',
    awaitPromise: true,
    returnByValue: true,
  });
  if (check.result.value) {
    throw new Error(`${job.out}: ${check.result.value}`);
  }
  const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
  const out = join(ROOT, job.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(data, 'base64'));
  console.log(`${job.out} ${width}×${height}`);
}

const profile = mkdtempSync(join(tmpdir(), 'paso-graphics-'));
const { chrome, host } = await launch(profile);
try {
  const page = await connect(host);
  await page.send('Page.enable');
  for (const job of jobs) {
    await render(page, job);
  }
  page.close();
} finally {
  chrome.removeAllListeners('exit');
  const closed = new Promise(resolve => {
    chrome.on('exit', resolve);
  });
  chrome.kill();
  await closed;
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
