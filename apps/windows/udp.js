// Validação do que a página pode mandar por UDP: só pacote KbtPacketQ (46 bytes, magic "KBQ1") para as portas do StormVR em 127.0.0.1.
const PORTS = new Set([5555, 5558]);
function validUdp(bytes, port){
  if(!PORTS.has(port)) return false;
  if(!(bytes instanceof Uint8Array) || bytes.length !== 46) return false;
  return bytes[0] === 0x4B && bytes[1] === 0x42 && bytes[2] === 0x51 && bytes[3] === 0x31;   // "KBQ1"
}
module.exports = { validUdp, PORTS };
