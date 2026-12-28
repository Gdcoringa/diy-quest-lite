# VrUp 3.6 (modo leve)

> Apps: veja `apps/README.md` (Windows .exe e Android .apk compilados pelo GitHub Actions) ou instale como app pelo navegador.

Tudo no navegador. O celular vira o headset (VR Box) ou o controle, e o PC entrega tela, mãos (webcam) e espelho do que o celular vê.

## Publicar
Substitua o `index.html` do repositório e faça commit. O GitHub Pages leva alguns minutos para publicar (aba Actions, workflow pages-build-deployment). Precisa de HTTPS, que o Pages já dá.

## Passo a passo
1. **PC**: abra a página, clique em **Sou o PC**. Aparecem código e QR.
2. **Celular**: leia o QR ou digite o código em **Sou o celular**.
3. **PC, Cinema**: clique em **Compartilhar Cinema** e confirme a aba atual. Isso envia o player de YouTube do PC para o VR. Use **Compartilhar tela/janela** para jogos ou qualquer outra janela.
4. **PC, mãos**: clique em **Ligar webcam** (ou, no celular, escolha Mãos: Câmera do celular).
5. **Celular**: em “Biblioteca do YouTube” cole links; em “Vídeos do celular” escolha arquivos. Depois toque em **Entrar no Modo VR** e encaixe no VR Box.

## Dentro do VR
- **Sala leve**: piso em grade e uma tela flutuante com apps: YouTube, Meus vídeos, Tela do PC, Bolhas (jogo) e Ajustes.
- **Clicar**: aponte com a mão e faça pinça (polegar + indicador), ou olhe para o botão e toque na tela do celular (o botão do VR Box também funciona).
- **Sair**: segure o toque por 1,5 s ou use Ajustes > Sair. Ajustes tem ainda mãos (PC, celular, off), passthrough, distância e tamanho da tela e correção de lente.
- **YouTube**: lista a sua biblioteca. Com uma chave da API do YouTube (opcional, grátis no Google Cloud) aparece o botão Buscar com teclado virtual.
- **Mãos**: *Webcam do PC* usa a posição da mão no quadro como ponteiro. *Câmera do celular* usa a câmera traseira (precisa de abertura no VR Box) e mostra as mãos no mundo, com ponteiro em raio.
- **Bolhas**: estoure com a ponta dos dedos, ou olhe e toque.

## Visão do VR no PC
O cartão “Visão do VR (celular)” mostra o que o celular está renderizando, mais fps, qualidade e app aberto. Pode alternar entre estéreo e olho esquerdo. Desligue em “Mostrar a visão do VR no PC” se o celular esquentar.

## Qualidade
| | Celular (VR) | PC |
|---|---|---|
| Leve | render 50%, 30 Hz de pose, espelho 10 fps | webcam 320×240, tela 960×540 |
| Média | render 75% | webcam 640×480, tela 1280×720 |
| Alta | render 100% | webcam 1280×720, tela 1920×1080 a 60 fps |

## Dois celulares: um no VR, outro de controle
No PC aparecem dois QR codes: o primeiro é o celular do VR; o segundo (ou o mesmo código escolhendo **“2º celular: só controle”** na tela inicial, ou `&r=ctl` no link) é o celular controle. O controle não tem botão de VR e manda botões, joystick e, se você ativar o movimento, a orientação. O PC repassa tudo ao celular do VR:
- joystick move o cursor, ou, com **Ativar movimento** ligado, apontar o celular move o cursor (use Centralizar);
- A ou Gatilho clicam; B início; Y centraliza; Start play/pause; Grip avança 10 s; R2 volta 10 s;
- o `bridge.py` e o controle ao vivo no PC passam a usar o 2º celular como controle (o do VR vira só a cabeça). Se o 2º celular sair, volta tudo para o principal.

## Giroscópio do celular controle
- **Pegada**: *Varinha* (padrão no 2º celular): tela para cima e o **topo** do aparelho aponta, como um controle remoto. *Visor*: celular em pé, as costas apontam (padrão no celular do VR). Trocar a pegada já recentraliza.
- No Android o giroscópio liga sozinho no 2º celular; no iPhone toque em **Ativar movimento** (o Safari exige o toque). O chip mostra “Giroscópio ligado” ou avisa se o aparelho não tem sensor.
- A orientação move o cursor no VR e vira a mira no PC (bridge). Além do quaternion, o celular manda a **velocidade angular real** (graus/s), que o modo `stormvr` coloca no campo `gyro` do pacote.

## Controle na tela (formato StormVR)
O celular desenha o mesmo controle do StormVR (posições do `config_app.cpp`): **R2, Gatilho, Grip, analógico/L3, A/B/X/Y e Start**, mais o joystick grande de toque. Escolha a mão **Direita/Esquerda** (no StormVR vira a flag `HAND_LEFT`). Os bits dos botões são os do `protocol.h`. No PC aparece o mesmo controle ao vivo, aceso conforme você aperta no celular.

## Controle de videogame (Xbox/PS por Bluetooth no celular)
Pareie o controle no celular, abra a página e **aperte qualquer botão** (o navegador só mostra o controle depois disso). O mapeamento é o do `gamepad_bridge.h` para 1 controle: analógico esquerdo = stick, RT = Gatilho, LT = R2, RB/LB = Grip, A/B/X/Y, Start, clique do analógico = L3, Back = centralizar. Sem giroscópio ligado, o analógico direito gira a mira.
Dentro do VR: analógico move o cursor, **A** clica, **B** volta ao início, **Y** centraliza, **LB/RB** voltam/avançam 10 s, **Start** play/pause, direcional ←/→ troca de página.

## Bridge opcional (jogos)
```
pip install websockets vgamepad     # gamepad Xbox virtual (Windows + ViGEmBus)
pip install websockets pynput       # mouse/teclado
python bridge.py --mode gamepad
python bridge.py --mode stormvr      # sem libs extras: manda UDP no protocolo do StormVR
```
**Modo `stormvr`**: manda o pacote `KbtPacketQ` (46 bytes) para `127.0.0.1:5555` (mão direita) ou `:5558` (esquerda). Deixe o `stormvr_gamepad.exe` (vira Xbox 360 via ViGEm) ou o driver SteamVR do StormVR aberto. O `.exe` e o driver usam as mesmas portas: rode só um. O quaternion é enviado já convertido para o referencial do driver (`--quat-map raw` para desligar).
No VR, a cabeça vira a mira (analógico direito ou mouse), a pinça vira gatilho e o punho vira grip. O bridge só aceita a origem `https://gdcoringa.github.io` (`--origin` para outra).

## Limites
- Modo `stormvr`: a conversão de botões e o formato do pacote foram conferidos contra o seu `protocol.h` e `gamepad_bridge.h`, mas **não testei com o `.exe`/driver de verdade** (nem a orientação da mira). O `.exe` calibra o centro do stick nos primeiros 30 pacotes: não mexa no joystick ao conectar.
- Controles de videogame fora do padrão “standard” podem ter botões trocados.
- Não é driver SteamVR e não tem rastreio 6DoF. Para jogos o caminho é o bridge.
- O recorte automático do Cinema (só o player, sem o resto da aba) depende do Chrome ou Edge. Sem ele, o VR mostra a aba inteira.
- Alguns vídeos do YouTube bloqueiam incorporação e mostram um aviso.
- No iPhone o Safari não tem tela cheia para páginas: use “Adicionar à Tela de Início” para esconder a barra.
- Rastrear mãos com a câmera do celular pesa no aparelho; prefira Leve.
- A profundidade das mãos vem de uma câmera só, então é aproximada.
- A posição de cabeça é só rotação (3DoF).

## Novidades 3.6 (Modo SteamVR)
- **Sem "vai e volta"**: o PC descarta pacotes de cabeça fora de ordem (contador do celular) e usa o relógio do celular em µs (o driver interpola pelo ritmo real). No app Android a rotação vem do sensor nativo (`TYPE_GAME_ROTATION_VECTOR`, rápido), sem suavização extra no modo Steam, 100 Hz.
- **Atraso do Wi‑Fi**: o celular guarda as últimas poses e gira a imagem do SteamVR para onde a cabeça estava (reprojeção). Ajuste "SteamVR: compensar atraso" (padrão 90 ms; 0 desliga). Vídeo com `jitterBufferTarget=0`, 60 fps, prioridade em fluidez.
- **Liga sozinho**: ao ativar "Modo SteamVR" no app do Windows, o SteamVR abre (`steam://run/250820`) e o celular entra no VR sozinho mostrando a tela do SteamVR.
- **Mãos no SteamVR**: a webcam manda `KbtHandPacket` (UDP 5557, 92 B, magic KBH1). "Alcance das mãos" ajusta a escala.
- **Mãos fantasma** (estilo Quest): só o contorno, esquerda vermelha, direita azul, roxo onde se encontram — no VR e na prévia da webcam.
- **Lentes**: Separação, Zoom, Altura e Correção + "Grade de teste" + preset **VR Shinecon / VR Box** (ponto de partida; ajuste fino com a grade).

