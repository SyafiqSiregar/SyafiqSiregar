import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};

function renderPreviewHtml(config) {
  const cardStack = (mode) => `
    <div class="readme-box ${mode}">
      <div class="readme-bar">
        <span>${config.username} / <strong>README.md</strong></span>
        <span class="badge">${mode.toUpperCase()} MODE</span>
      </div>
      <div class="readme-content">
        <img src="/profile/cards/header-${mode}.svg" alt="Header" class="full" />
        <img src="/profile/cards/about-${mode}.svg" alt="About" class="full" />
        <img src="/profile/cards/stack-${mode}.svg" alt="Stack" class="full" />
        <div class="pair">
          <img src="/profile/cards/stats-${mode}.svg" alt="Stats" />
          <img src="/profile/cards/languages-${mode}.svg" alt="Languages" />
        </div>
        <img src="/profile/cards/streak-${mode}.svg" alt="Streak" class="full" />
        <img src="/profile/cards/projects-header-${mode}.svg" alt="Projects" class="full" />
        <div class="pair">
          <a href="${config.projects[0].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-1-${mode}.svg" alt="${config.projects[0].name}" /></a>
          <a href="${config.projects[1].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-2-${mode}.svg" alt="${config.projects[1].name}" /></a>
        </div>
        <div class="pair">
          <a href="${config.projects[2].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-3-${mode}.svg" alt="${config.projects[2].name}" /></a>
          <a href="${config.projects[3].url}" target="_blank" rel="noreferrer"><img src="/profile/cards/project-4-${mode}.svg" alt="${config.projects[3].name}" /></a>
        </div>
        <div class="quad">
          ${config.links.map((l, i) => `<a href="${l.url}" target="_blank" rel="noreferrer"><img src="/profile/cards/link-${i + 1}-${mode}.svg" alt="${l.name}" /></a>`).join('')}
        </div>
        <img src="/profile/cards/footer-${mode}.svg" alt="Footer" class="full" />
      </div>
    </div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${config.username} — GitHub README Preview</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #0d1117;
      color: #e6edf3;
      padding: 24px 16px 64px;
      transition: background 0.2s, color 0.2s;
    }
    body.light-bg { background: #ffffff; color: #1f2328; }
    .toolbar {
      max-width: 896px;
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .toolbar h1 { font-size: 16px; font-weight: 600; }
    .tabs { display: flex; gap: 8px; }
    button {
      border: 1px solid #30363d;
      background: #161b22;
      color: #e6edf3;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    button.active { background: #E1141A; border-color: #E1141A; color: #fff; }
    body.light-bg button:not(.active) { background: #f6f8fa; color: #1f2328; border-color: #d0d7de; }
    .stage {
      max-width: 896px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }
    .readme-box {
      border-radius: 12px;
      padding: 20px;
      border: 1px solid #30363d;
      background: #0d1117;
    }
    .readme-box.light {
      border-color: #d0d7de;
      background: #ffffff;
      color: #1f2328;
    }
    .readme-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      margin-bottom: 16px;
      opacity: 0.78;
    }
    .badge {
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid currentColor;
      font-size: 11px;
      font-weight: 600;
    }
    .readme-content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .readme-content img.full { width: 100%; display: block; }
    .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .pair img, .pair a { width: 100%; display: block; }
    .quad {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
    }
    .quad img, .quad a { width: 100%; display: block; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="toolbar">
    <h1>GitHub Profile README Preview (896px width)</h1>
    <div class="tabs">
      <button id="btn-dark" class="active" onclick="setView('dark')">Dark</button>
      <button id="btn-light" onclick="setView('light')">Light</button>
      <button id="btn-both" onclick="setView('both')">Both</button>
    </div>
  </div>
  <div class="stage">
    <div id="view-dark">${cardStack('dark')}</div>
    <div id="view-light" class="hidden">${cardStack('light')}</div>
  </div>
  <script>
    function setView(mode) {
      document.getElementById('view-dark').classList.toggle('hidden', mode === 'light');
      document.getElementById('view-light').classList.toggle('hidden', mode === 'dark');
      document.body.classList.toggle('light-bg', mode === 'light');
      ['dark', 'light', 'both'].forEach(m => {
        document.getElementById('btn-' + m).classList.toggle('active', m === mode);
      });
    }
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];
    if (urlPath === '/' || urlPath === '/index.html') {
      const config = JSON.parse(await readFile(resolve(__dirname, 'config.json'), 'utf8'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(renderPreviewHtml(config));
      return;
    }
    if (urlPath.startsWith('/profile/cards/') && !urlPath.includes('..')) {
      const filePath = resolve(ROOT, urlPath.slice(1));
      const data = await readFile(filePath);
      const ext = extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(data);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    res.writeHead(500);
    res.end(String(err.message || err));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview running at http://127.0.0.1:${PORT}`);
});
