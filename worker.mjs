// r15 worker: one WASM kernel instance + its own table copy.
// Tasks: { id, kind: 'optimise' | 'first', coords, nodeLimit, initBest, invFace }
// Replies: { id, bestLen, path, nodes }
import { readFileSync } from 'node:fs';
import { parentPort, workerData } from 'node:worker_threads';

const { tables, wasmPath } = workerData;
const wasmBuf = readFileSync(wasmPath);
const { instance } = await WebAssembly.instantiate(wasmBuf, {
  env: { abort() { throw new Error('wasm abort'); } },
});
const wasm = instance.exports;
const mem = wasm.memory;

function put(arr) {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  const off = wasm.alloc(bytes.length);
  new Uint8Array(mem.buffer, off, bytes.length).set(bytes);
  return off;
}
const offs = {
  flip: put(tables.flip), twist: put(tables.twist), slice: put(tables.slice),
  urf: put(tables.urf), urt: put(tables.urt), urtoul: put(tables.urtoul), ubtodf: put(tables.ubtodf),
  merge: put(tables.merge), pSliceFlip: put(tables.pSliceFlip), pSliceTwist: put(tables.pSliceTwist),
  pFlipTwist: put(tables.pFlipTwist), pUrf: put(tables.pUrf), pUrt: put(tables.pUrt),
};
const moves2 = new Uint8Array([0, 1, 2, 4, 7, 9, 10, 11, 13, 16]);
const m2off = wasm.alloc(moves2.length);
new Uint8Array(mem.buffer, m2off, moves2.length).set(moves2);
wasm.setMoves2(m2off);
const scratch = wasm.alloc(40 * 524 * 2 + 64 + 64);
wasm.init(offs.flip, offs.twist, offs.slice, offs.urf, offs.urt, offs.urtoul, offs.ubtodf,
  offs.merge, offs.pSliceFlip, offs.pSliceTwist, offs.pFlipTwist, offs.pUrf, offs.pUrt, scratch);

parentPort.postMessage({ type: 'ready' });
parentPort.on('message', (task) => {
  const c = task.coords;
  let invOff = 0;
  if (task.invFace) {
    const b = new Uint8Array(task.invFace);
    invOff = wasm.alloc(b.length);
    new Uint8Array(mem.buffer, invOff, b.length).set(b);
  }
  let bestLen;
  if (task.kind === 'first') {
    bestLen = wasm.firstPassView(c.flip, c.twist, c.slice, c.urf, c.urtoul, c.ubtodf, c.parity, task.nodeLimit);
  } else {
    bestLen = wasm.optimiseView(c.flip, c.twist, c.slice, c.urf, c.urtoul, c.ubtodf, c.parity, task.nodeLimit, task.initBest, invOff);
  }
  const nodes = wasm.getNodes();
  const pathLen = wasm.getBestPathLen();
  const path = pathLen > 0 ? Array.from(new Uint8Array(mem.buffer, wasm.getBestPathPtr(), pathLen)) : [];
  parentPort.postMessage({ type: 'result', id: task.id, bestLen, path, nodes });
});
