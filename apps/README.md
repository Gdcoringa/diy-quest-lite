# VrUp: apps Windows e Android

A página `index.html` da raiz é a **fonte única**. Os dois apps só a embalam.

## Modo SteamVR (app Windows + driver StormVR)
Fluxo: **celular = headset e controle**, **PC = SteamVR**.
1. No PC: driver StormVR instalado no SteamVR (como no seu `LEIA-ME`), com o headset em **modo monitor comum** na tela escolhida (de preferência um monitor virtual) e `hmd_enabled=true`. Feche o `stormvr_gamepad.exe` (as portas 5555/5558 são do driver).
2. Abra o **VrUp** (Windows) → "Sou o PC" → botão **Modo SteamVR**. Escolha, no menu que aparece, **o monitor do headset** (não a janela do VrUp).
3. No celular: abra o VrUp (ou toque em um PC da lista "Meus PCs") → **Modo VR**. O celular deita sozinho e mostra a imagem do SteamVR em tela cheia; mover a cabeça manda a pose para o driver (porta UDP 5556, pacote `KbtHeadPacket`).
4. Um 2º celular como "só controle" continua valendo (controles 5555/5558).
- Campo de visão da imagem: ajuste no celular ("SteamVR: campo de visão") para igualar ao FOV do headset no driver (aba Headset), senão a imagem "escorrega" ao girar a cabeça.
- É imagem única (sem profundidade) presa à cabeça e sem reprojeção: com Wi-Fi ruim há atraso ao girar. Use 5 GHz, PC no cabo.
- Para sair do VR no celular: segure a tela 1,5 s.

## Meus PCs e permissão
O PC passa a ter um **código fixo** e um nome (campo "Nome deste PC"). O celular guarda os PCs já usados em **Meus PCs** (um toque para conectar, sem digitar código) e pode **entrar sozinho no último PC**. A primeira conexão de cada celular pede **Permitir** no PC; depois ele entra direto. "Esquecer celulares autorizados" no PC apaga a lista. Se o PC fechar, o celular tenta reconectar sozinho a cada ~3,5 s.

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
