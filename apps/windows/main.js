const { app, BrowserWindow, protocol, net, session, desktopCapturer, Menu, ipcMain, shell } = require('electron');
const path = require('path'), dgram = require('dgram'), { pathToFileURL } = require('url');
const { validUdp } = require('./udp');

const ROOT = path.join(__dirname, 'app');
protocol.registerSchemesAsPrivileged([{ scheme: 'vrup', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);

const sock = dgram.createSocket('udp4');
sock.on('error', () => {});
let win = null;
const isOurs = e => e.senderFrame && e.senderFrame.url.startsWith('vrup://app/');

ipcMain.on('vrup-udp', (e, bytes, port) => {
  if(!isOurs(e) || !validUdp(bytes, port)) return;
  sock.send(Buffer.from(bytes), port, '127.0.0.1');
});

/* abre o SteamVR (Steam app 250820); só este endereço fixo é permitido */
let steamAt = 0;
ipcMain.on('vrup-steam', e => {
  if(!isOurs(e) || Date.now() - steamAt < 15000) return;
  steamAt = Date.now();
  shell.openExternal('steam://run/250820').catch(() => {});
});

function createWindow(){
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 900, minHeight: 600, backgroundColor: '#080d18', title: 'VrUp',
    icon: path.join(__dirname, 'build', 'icon.ico'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false }
  });
  win.loadURL('vrup://app/index.html');
  win.webContents.setWindowOpenHandler(({ url }) => { if(/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (ev, url) => { if(!url.startsWith('vrup://app/')){ ev.preventDefault(); if(/^https?:\/\//.test(url)) shell.openExternal(url); } });
}

app.whenReady().then(() => {
  protocol.handle('vrup', req => {
    let p = decodeURIComponent(new URL(req.url).pathname); if(p === '/' || !p) p = '/index.html';
    const f = path.normalize(path.join(ROOT, p));
    if(!f.startsWith(ROOT)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(f).toString());
  });

  const OK = new Set(['media', 'display-capture', 'fullscreen', 'clipboard-sanitized-write', 'speaker-selection']);
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(OK.has(perm) && wc.getURL().startsWith('vrup://app/')));
  session.defaultSession.setPermissionCheckHandler((wc, perm) => OK.has(perm));

  // "Compartilhar tela/janela": menu para escolher; o primeiro item é esta janela (Cinema).
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    desktopCapturer.getSources({ types: ['screen', 'window'] }).then(sources => {
      let done = false; const pick = s => { if(!done){ done = true; try{ callback(s); }catch{} } };
      const items = [{ label: 'Esta janela do VrUp (Cinema)', click: () => pick({ video: request.frame }) }, { type: 'separator' }];
      for(const s of sources) if(!/^VrUp$/.test(s.name)) items.push({ label: (s.id.startsWith('screen') ? 'Tela: ' : 'Janela: ') + s.name.slice(0, 70), click: () => pick(s.id.startsWith('screen') ? { video: s, audio: 'loopback' } : { video: s }) });
      items.push({ type: 'separator' }, { label: 'Cancelar', click: () => pick({}) });
      const m = Menu.buildFromTemplate(items); m.once('menu-will-close', () => setTimeout(() => pick({}), 300));
      m.popup({ window: win });
    }).catch(() => { try{ callback({}); }catch{} });
  });

  createWindow();
  app.on('activate', () => { if(BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { try{ sock.close(); }catch{} app.quit(); });
