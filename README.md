# DIY Quest Lite 3.0 (modo leve)

Celular como controle (giroscópio + joystick + botões) e webcam do PC como mãos, tudo no navegador.
Inspirado na ideia do StormVR/DroidDeck, mas sem app nativo nem driver.

## Como publicar
Substitua o `index.html` do repositório `diy-quest-lite` por este e faça commit. O GitHub Pages já serve em HTTPS, que é obrigatório para sensores e câmera.

## Como usar
1. No PC, abra a página e clique em **Sou o PC**. Aparecem um código e um QR.
2. No celular, leia o QR (ou digite o código em **Sou o celular**).
3. No celular, toque em **Ativar movimento** (no iPhone aparece o pedido de permissão), aponte para a frente e toque em **Centralizar**.
4. No PC, clique em **Ligar webcam**. Pinça (polegar + indicador) vira gatilho; punho fechado vira grip.

A conexão é direta entre os aparelhos (WebRTC via PeerJS). O vídeo da webcam nunca sai do PC.

## Modos de qualidade
| | Celular (envio) | PC (webcam / detecção) |
|---|---|---|
| Leve | 30 Hz, mais suavização | 320×240, 15 det/s |
| Média | 45 Hz | 640×480, 30 det/s |
| Alta | 60 Hz, resposta rápida | 1280×720, 60 det/s |

## Bridge opcional (usar em jogos)
```
pip install websockets vgamepad     # gamepad Xbox virtual (Windows + ViGEmBus)
pip install websockets pynput       # mouse/teclado
python bridge.py --mode gamepad
```
Na página do PC, clique em **Conectar** no cartão Bridge (`ws://localhost:8765`).
O bridge só aceita a origem `https://gdcoringa.github.io`; se publicar em outro endereço, use `--origin https://seu-endereco`.

Mapeamento (gamepad): joystick do celular = analógico esquerdo, rotação do celular = analógico direito, A/B/X/Y = botões, gatilho ou pinça = RT, grip ou punho = RB, Menu = Start.

## Formato dos dados (para quem quiser integrar)
```
{ ts, phone:{q,j,b,tr}|null, hands:{left,right}, ctrl:{side,pos,q,trigger,grip}|null }
```
`q` = quaternion [x,y,z,w], Y para cima, frente = -Z. `pos` = [x, y, z]: x e y de -1 a 1 (direita e cima), z é profundidade relativa aproximada.

## Limites
- Não é um driver SteamVR: não há rastreio 6DoF real nem headset. Para jogos, o caminho é o bridge (gamepad/mouse).
- A posição da mão vem de uma única webcam, então a profundidade é aproximada. A rotação do controle vem só do celular e pode derivar em yaw; use **Centralizar** de vez em quando.
- O recurso de tela VR dividida do site antigo não foi recriado.
- O Safari pode bloquear `ws://localhost` a partir de página HTTPS; use Chrome ou Edge no PC.
