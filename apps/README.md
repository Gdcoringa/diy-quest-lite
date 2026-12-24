# VrUp: apps Windows e Android

A página `index.html` da raiz é a **fonte única**. Os dois apps só a embalam.

## Compilar pelo GitHub (recomendado, nada para instalar)
1. Suba este repositório no GitHub (já com a pasta `.github/workflows`).
2. Aba **Actions → Build apps → Run workflow** (ou crie uma tag `v3.4.0` para publicar em *Releases*).
3. Quando terminar, baixe os artefatos: **VrUp-android-apk** (`VrUp.apk`) e **VrUp-windows** (instalador `...-setup.exe` e versão `...-portable.exe`).

## Windows (local)
```
cd apps/windows
npm install
npm start        # abre o app
npm run dist     # gera o instalador em apps/windows/dist
```
Extras do app: escolha de tela/janela para compartilhar (menu), permissões de webcam automáticas e botão **StormVR (UDP)** que manda o controle do celular direto para o `stormvr_gamepad.exe`/driver, sem Python.

## Android (local)
Precisa de Node 18+, JDK 17 e Android SDK (`ANDROID_HOME`).
```
cd apps/android
npm install
npm run build:apk   # gera apps/android/VrUp.apk (assinado com a chave de debug)
```
O APK de debug instala direto no celular ("fontes desconhecidas"). Para publicar na Play Store é preciso assinar com sua própria chave.

## Sem compilar nada
No Chrome do Android: menu ⋮ → **Instalar app**. No Chrome/Edge do Windows: ícone de instalar na barra de endereço. Usa o mesmo ícone e abre sem a barra do navegador.
