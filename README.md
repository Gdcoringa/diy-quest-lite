# DIY Quest Lite 3.1 (modo leve)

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

## Bridge opcional (jogos)
```
pip install websockets vgamepad     # gamepad Xbox virtual (Windows + ViGEmBus)
pip install websockets pynput       # mouse/teclado
python bridge.py --mode gamepad
```
No VR, a cabeça vira a mira (analógico direito ou mouse), a pinça vira gatilho e o punho vira grip. O bridge só aceita a origem `https://gdcoringa.github.io` (`--origin` para outra).

## Limites
- Não é driver SteamVR e não tem rastreio 6DoF. Para jogos o caminho é o bridge.
- O recorte automático do Cinema (só o player, sem o resto da aba) depende do Chrome ou Edge. Sem ele, o VR mostra a aba inteira.
- Alguns vídeos do YouTube bloqueiam incorporação e mostram um aviso.
- No iPhone o Safari não tem tela cheia para páginas: use “Adicionar à Tela de Início” para esconder a barra.
- Rastrear mãos com a câmera do celular pesa no aparelho; prefira Leve.
- A profundidade das mãos vem de uma câmera só, então é aproximada.
- A posição de cabeça é só rotação (3DoF).
