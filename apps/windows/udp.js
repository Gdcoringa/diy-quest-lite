// Validação do que a página pode mandar por UDP, sempre para 127.0.0.1 (driver StormVR):
//  - 5555 / 5558: controle, KbtPacketQ, 46 bytes, magic "KBQ1"
//  - 5556: cabeça, KbtHeadPacket, 60 bytes, magic "STH1"
//  - 5557: mãos, KbtHandPacket, 92 bytes, magic "KBH1"
const RULES = { 5555: { len: 46, magic: [0x4B, 0x42, 0x51, 0x31] }, 5558: { len: 46, magic: [0x4B, 0x42, 0x51, 0x31] }, 5556: { len: 60, magic: [0x53, 0x54, 0x48, 0x31] }, 5557: { len: 92, magic: [0x4B, 0x42, 0x48, 0x31] } };
function validUdp(bytes, port){
  const r = RULES[port];
  if(!r || !(bytes instanceof Uint8Array) || bytes.length !== r.len) return false;
  return r.magic.every((m, i) => bytes[i] === m);
}
module.exports = { validUdp, PORTS: new Set(Object.keys(RULES).map(Number)) };
