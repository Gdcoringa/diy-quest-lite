// Gera o APK: copia a página -> cria o projeto Android (Capacitor) -> aplica permissões/ícones -> gradle assembleDebug.
// Requisitos: Node 18+, JDK 17 e Android SDK (ANDROID_HOME). No GitHub Actions tudo isso já vem pronto.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const here = path.join(__dirname, '..'), root = path.join(here, '..', '..');
const run = (cmd, cwd = here) => { console.log('> ' + cmd); execSync(cmd, { cwd, stdio: 'inherit' }); };

// 1) www = página
const www = path.join(here, 'www');
fs.rmSync(www, { recursive: true, force: true }); fs.mkdirSync(www, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest']) fs.copyFileSync(path.join(root, f), path.join(www, f));
fs.cpSync(path.join(root, 'icons'), path.join(www, 'icons'), { recursive: true });

// 2) projeto Android
const android = path.join(here, 'android');
if (!fs.existsSync(android)) run('npx cap add android');

// 3) manifest: permissões
const mf = path.join(android, 'app/src/main/AndroidManifest.xml');
let x = fs.readFileSync(mf, 'utf8');
const perms = ['android.permission.INTERNET', 'android.permission.CAMERA', 'android.permission.VIBRATE', 'android.permission.WAKE_LOCK', 'android.permission.HIGH_SAMPLING_RATE_SENSORS', 'android.permission.MODIFY_AUDIO_SETTINGS'];
let add = '';
for (const p of perms) if (!x.includes(`"${p}"`)) add += `    <uses-permission android:name="${p}" />\n`;
for (const f of ['android.hardware.camera', 'android.hardware.sensor.gyroscope']) if (!x.includes(`"${f}"`)) add += `    <uses-feature android:name="${f}" android:required="false" />\n`;
if (add) x = x.replace('<application', add + '    <application');
fs.writeFileSync(mf, x);

// 4) MainActivity (tela cheia + tela ligada) e ícones
const pkgDir = path.join(android, 'app/src/main/java/com/vrup/app');
fs.mkdirSync(pkgDir, { recursive: true });
fs.copyFileSync(path.join(__dirname, 'MainActivity.java'), path.join(pkgDir, 'MainActivity.java'));
const resOut = path.join(android, 'app/src/main/res');
for (const d of fs.readdirSync(path.join(here, 'res'))) {
  if (!fs.statSync(path.join(here, 'res', d)).isDirectory()) continue;
  const src = path.join(here, 'res', d), dst = path.join(resOut, d);
  fs.mkdirSync(dst, { recursive: true });
  if (d.startsWith('mipmap')) for (const f of fs.readdirSync(dst)) if (/^ic_launcher(_round|_foreground)?\.(png|webp|xml)$/.test(f) && !(d === 'mipmap-anydpi-v26')) fs.rmSync(path.join(dst, f));
  for (const f of fs.readdirSync(src)) fs.copyFileSync(path.join(src, f), path.join(dst, f));
}

// splash: troca a imagem padrão do Capacitor em todas as pastas drawable*
const splash = path.join(here, 'res', 'splash.png');
for (const d of fs.readdirSync(resOut)) {
  const f = path.join(resOut, d, 'splash.png');
  if (d.startsWith('drawable') && fs.existsSync(f)) fs.copyFileSync(splash, f);
}

// 5) sync + gradle
run('npx cap sync android');
run(process.platform === 'win32' ? 'gradlew.bat assembleDebug' : 'chmod +x gradlew && ./gradlew assembleDebug', android);
const apk = path.join(android, 'app/build/outputs/apk/debug/app-debug.apk');
fs.copyFileSync(apk, path.join(here, 'VrUp.apk'));
console.log('\nPronto: apps/android/VrUp.apk');
