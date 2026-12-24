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
  python bridge.py --mode stormvr        # fala o protocolo do StormVR (UDP 5555/5558), sem instalar nada extra

Modo stormvr: o celular vira um "controle StormVR" (pacote KbtPacketQ de 46 bytes). Deixe o
stormvr_gamepad.exe (ou o driver SteamVR do StormVR) rodando no PC; ele recebe os pacotes como se
viessem do ESP32. IMPORTANTE: o .exe e o driver usam as MESMAS portas — rode só um dos dois.

Segurança: escuta só em 127.0.0.1 e só aceita páginas de origens permitidas
(--origin). Sem isso, qualquer site aberto no seu navegador poderia controlar seu PC.
"""
import argparse, asyncio, json, math, socket, struct, time

import websockets

ORIGINS = ["https://gdcoringa.github.io"]
# bits idênticos ao protocol.h do StormVR (KBT_BTN_*)
BIT = dict(GRIP=1, TRIGGER=2, A=4, B=8, X=16, Y=32, START=64, L3=128, R2=256)
KBT_MAGIC_Q = 0x3151424B
KBT_PORT_RIGHT, KBT_PORT_LEFT = 5555, 5558
KBT_FLAG_HAND_LEFT = 1 << 3
PKT = struct.Struct("<IHHHH4f3fIbB")   # = KbtPacketQ
assert PKT.size == 46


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


def stick_adc(v, invert=False):
    """-1..1 -> ADC 0..4095 do StormVR (centro 2048, escala 1900; Y: ADC menor = cima)."""
    v = max(-1.0, min(1.0, v))
    return max(0, min(4095, 2048 + round((-v if invert else v) * 1900)))


def build_xbox(R, L):
    """Porte de gp::Build() do gamepad_bridge.h. R/L: None (sem controle) ou dict(btn, x, y).
    Devolve (botões_xusb, LT, RT, LX, LY, RX, RY) com eixos em -1..1 e gatilhos 0/255."""
    XB = dict(UP=1, DOWN=2, LEFT=4, RIGHT=8, START=16, BACK=32, LTHUMB=64, RTHUMB=128, LB=256, RB=512,
              GUIDE=1024, A=0x1000, B=0x2000, X=0x4000, Y=0x8000)
    has = lambda s, b: bool(s["btn"] & b)
    trig = lambda s, b: 255 if s["btn"] & b else 0
    btn = 0; lt = rt = 0; lx = ly = rx = ry = 0.0
    if R and L:
        lx, ly, rx, ry = L["x"], L["y"], R["x"], R["y"]
        lt, rt = trig(L, BIT["TRIGGER"]), trig(R, BIT["TRIGGER"])
        for s, m in ((L, dict(GRIP="LB", A="DOWN", B="RIGHT", X="LEFT", Y="UP", START="BACK", L3="LTHUMB")),
                     (R, dict(GRIP="RB", A="A", B="B", X="X", Y="Y", START="START", L3="RTHUMB"))):
            for k, name in m.items():
                if has(s, BIT[k]): btn |= XB[name]
        if has(R, BIT["R2"]) or has(L, BIT["R2"]): btn |= XB["GUIDE"]
    elif R or L:
        s = R or L
        lx, ly = s["x"], s["y"]
        rt, lt = trig(s, BIT["TRIGGER"]), trig(s, BIT["R2"])
        for k, name in dict(GRIP="RB", A="A", B="B", X="X", Y="Y", START="START", L3="LTHUMB").items():
            if has(s, BIT[k]): btn |= XB[name]
    return btn, lt, rt, lx, ly, rx, ry


def controls(s):
    """Junta botões do celular com gatilho/grip (que também vêm da pinça/punho)."""
    ph = s.get("phone") or {}
    ct = s.get("ctrl") or {}
    b = ph.get("b", 0)
    pinch = float(ct.get("trigger", 0)) > 0.5
    return dict(
        bits=(b & 0x1FF) | (BIT["TRIGGER"] if pinch else 0) | (BIT["GRIP"] if ct.get("grip") else 0),
        left=(ph.get("hd") == "L"),
        have=bool(ph),
        gyro=ph.get("gy") or [0.0, 0.0, 0.0],   # graus/s reais do giroscópio do celular (x=beta, y=gamma, z=alpha)
        joy=ph.get("j", [0, 0]),
        q=(s.get("head") or {}).get("q") or ct.get("q") or ph.get("q"),   # no modo VR a cabeça vira a mira
        trigger=1.0 if (b & BIT["TRIGGER"] or pinch) else 0.0,
        grip=bool(b & BIT["GRIP"] or ct.get("grip")),
        a=bool(b & BIT["A"]), b=bool(b & BIT["B"]), x=bool(b & BIT["X"]), y=bool(b & BIT["Y"]),
        menu=bool(b & BIT["START"]), l3=bool(b & BIT["L3"]), r2=bool(b & BIT["R2"]),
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
        setbtn("L3", B.XUSB_GAMEPAD_LEFT_THUMB, c["l3"])
        pad.left_trigger_float(1.0 if c["r2"] else 0.0)
        pad.update()
    return handle


def make_stormvr(args):
    """Manda KbtPacketQ por UDP para 127.0.0.1:5555 (mão direita) ou :5558 (esquerda).
    Quaternion: o celular manda em convenção three.js (Y cima, -Z frente); o driver usa Z cima. Com o
    mapeamento padrão do driver isso vira (w, x=q.z, y=q.x, z=q.y). Ainda NÃO testado com o driver real:
    se a mira sair girada, ajuste --quat-map."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    t0 = time.monotonic(); seq = [0]

    def handle(s):
        c = controls(s)
        if not c["have"]:
            return
        q = c["q"] or [0, 0, 0, 1]
        x, y, z, w = q
        qq = {"driver": (w, z, x, y), "raw": (w, x, y, z)}[args.quat_map]
        left = c["left"]
        flags = KBT_FLAG_HAND_LEFT if left else 0
        jx, jy = c["joy"]
        seq[0] = (seq[0] + 1) & 0xFFFF
        pkt = PKT.pack(KBT_MAGIC_Q, seq[0], c["bits"] & 0x1FF, stick_adc(jx), stick_adc(jy, True),
                       *qq, *[float(v) for v in c["gyro"][:3]], int((time.monotonic() - t0) * 1000) & 0xFFFFFFFF, -40, flags)
        sock.sendto(pkt, ("127.0.0.1", KBT_PORT_LEFT if left else KBT_PORT_RIGHT))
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
    ap.add_argument("--mode", choices=["gamepad", "mouse", "print", "stormvr"], default="print")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--origin", action="append", help="origem permitida (pode repetir)")
    ap.add_argument("--sens", type=float, default=10.0, help="mouse: pixels por grau")
    ap.add_argument("--range", type=float, default=35.0, help="gamepad: graus para o analógico direito ir ao máximo")
    ap.add_argument("--quat-map", choices=["driver", "raw"], default="driver", help="stormvr: como enviar o quaternion")
    args = ap.parse_args()
    handle = dict(gamepad=make_gamepad, mouse=make_mouse, print=make_print, stormvr=make_stormvr)[args.mode](args)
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
