const assert = require('assert'), { validUdp } = require('../udp');
const ok = new Uint8Array(46); ok.set([0x4B, 0x42, 0x51, 0x31]);
assert(validUdp(ok, 5555)); assert(validUdp(ok, 5558));
assert(!validUdp(ok, 80)); assert(!validUdp(ok, 5556)); assert(!validUdp(new Uint8Array(45), 5555));
const bad = new Uint8Array(46); assert(!validUdp(bad, 5555)); assert(!validUdp('x', 5555)); assert(!validUdp(ok.buffer, 5555));
console.log('udp.js ok');
