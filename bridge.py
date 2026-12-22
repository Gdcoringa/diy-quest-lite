#!/usr/bin/env python3
"""
DIY Quest Lite - bridge opcional (roda no PC).

Recebe o estado (celular + mãos da webcam) da página do PC por WebSocket local
e converte em gamepad virtual Xbox 360 ou em mouse/teclado.

  pip install websockets pynput          # modo mouse
  pip install websockets vgamepad        # modo gamepad (Windows, precisa do ViGEmBus)

  python bridge.py --mode gamepad
  python bridge.py --mode mouse --sens 12
  python bridge.py --mode print          # só mostra os dados

Segurança: escuta só em 127.0.0.1 e só aceita páginas de origens permitidas
(--origin). Sem isso, qualquer site aberto no seu navegador poderia controlar seu PC.
"""
import argparse, asyncio, json, math

import websockets

ORIGINS = ["https://gdcoringa.github.io"]
BIT = dict(A=1, B=2, X=4, Y=8, GRIP=16, MENU=32)


def yaw_pitch(q):
    """Quaternion [x,y,z,w], Y para cima, frente = -Z. yaw>0 = virar para a esquerda."""
    x, y, z, w = q
    fx = -(2 * (x * z + w * y))
    fy = -(2 * (y * z - w * x))
    fz = -(1 - 2 * (x * x + y * y))
    yaw = math.degrees(math.atan2(-fx, -fz))
    pitch = math.degrees(math.asin(max(-1.0, min(1.0, fy))))
    return yaw, pitch


def dead(v, dz=0.12):
    return 0.0 if abs(v) < dz else (abs(v) - dz) / (1 - dz) * (1 if v > 0 else -1)


def controls(s):
    """Junta botões do celular com gatilho/grip (que também vêm da pinça/punho)."""
    ph = s.get("phone") or {}
    ct = s.get("ctrl") or {}
    b = ph.get("b", 0)
    return dict(
        joy=ph.get("j", [0, 0]),
        q=(s.get("head") or {}).get("q") or ct.get("q") or ph.get("q"),   # no modo VR a cabeça vira a mira
        trigger=float(ct.get("trigger", ph.get("tr", 0))),
        grip=bool(ct.get("grip", b & BIT["GRIP"])),
        a=bool(b & BIT["A"]), b=bool(b & BIT["B"]), x=bool(b & BIT["X"]), y=bool(b & BIT["Y"]),
        menu=bool(b & BIT["MENU"]),
    )


def make_gamepad(args):
    import vgamepad as vg
    pad = vg.VX360Gamepad()
    B = vg.XUSB_BUTTON
    held = set()

    def setbtn(name, btn, on):
        if on and name not in held:
            pad.press_button(btn); held.add(name)
        elif not on and name in held:
            pad.release_button(btn); held.discard(name)

    def handle(s):
        c = controls(s)
        pad.left_joystick_float(dead(c["joy"][0]), dead(c["joy"][1]))
        if c["q"]:
            yaw, pitch = yaw_pitch(c["q"])
            pad.right_joystick_float(max(-1, min(1, -yaw / args.range)), max(-1, min(1, pitch / args.range)))
        pad.right_trigger_float(c["trigger"])
        setbtn("A", B.XUSB_GAMEPAD_A, c["a"]); setbtn("B", B.XUSB_GAMEPAD_B, c["b"])
        setbtn("X", B.XUSB_GAMEPAD_X, c["x"]); setbtn("Y", B.XUSB_GAMEPAD_Y, c["y"])
        setbtn("RB", B.XUSB_GAMEPAD_RIGHT_SHOULDER, c["grip"])
        setbtn("START", B.XUSB_GAMEPAD_START, c["menu"])
        pad.update()
    return handle


def make_mouse(args):
    from pynput.mouse import Controller as Mouse, Button
    from pynput.keyboard import Controller as Keys
    mouse, keys = Mouse(), Keys()
    last = {"yaw": None, "pitch": None}
    down = {"left": False, "right": False}
    wasd = {"w": False, "a": False, "s": False, "d": False}

    def key(k, on):
        if on and not wasd[k]:
            keys.press(k); wasd[k] = True
        elif not on and wasd[k]:
            keys.release(k); wasd[k] = False

    def handle(s):
        c = controls(s)
        if c["q"]:
            yaw, pitch = yaw_pitch(c["q"])
            if last["yaw"] is not None:
                dy = (yaw - last["yaw"] + 180) % 360 - 180
                dp = pitch - last["pitch"]
                mouse.move(int(-dy * args.sens), int(-dp * args.sens))
            last["yaw"], last["pitch"] = yaw, pitch
        for name, btn, on in (("left", Button.left, c["trigger"] > 0.5), ("right", Button.right, c["grip"])):
            if on and not down[name]:
                mouse.press(btn); down[name] = True
            elif not on and down[name]:
                mouse.release(btn); down[name] = False
        jx, jy = c["joy"]
        key("w", jy > 0.4); key("s", jy < -0.4); key("d", jx > 0.4); key("a", jx < -0.4)
    return handle


def make_print(_):
    def handle(s):
        c = controls(s)
        print({k: (round(v, 2) if isinstance(v, float) else v) for k, v in c.items() if k != "q"})
    return handle


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["gamepad", "mouse", "print"], default="print")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--origin", action="append", help="origem permitida (pode repetir)")
    ap.add_argument("--sens", type=float, default=10.0, help="mouse: pixels por grau")
    ap.add_argument("--range", type=float, default=35.0, help="gamepad: graus para o analógico direito ir ao máximo")
    args = ap.parse_args()
    handle = dict(gamepad=make_gamepad, mouse=make_mouse, print=make_print)[args.mode](args)
    origins = args.origin or ORIGINS

    async def handler(ws):
        print("página conectada")
        try:
            async for msg in ws:
                handle(json.loads(msg))
        finally:
            print("página desconectada")

    async with websockets.serve(handler, "127.0.0.1", args.port, origins=origins):
        print(f"bridge em ws://localhost:{args.port}  modo={args.mode}  origens={origins}")
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
