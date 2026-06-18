import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WASI } from 'node:wasi';

const wasmPath = new URL('../qjs.wasm', import.meta.url);
const wasmBytes = readFileSync(wasmPath);
const wasmModule = await WebAssembly.compile(wasmBytes);
const wasi = new WASI({ version: 'preview1' });
const instance = await WebAssembly.instantiate(wasmModule, {
  wasi_snapshot_preview1: wasi.wasiImport,
  env: {
    jsFunctionProxy() {
      throw new Error('jsFunctionProxy should not be called during ABI metadata smoke');
    },
  },
});

const exports = instance.exports;
assert.equal(typeof exports.qjs_abi_version, 'function');
assert.equal(typeof exports.qjs_abi_features, 'function');
assert.equal(typeof exports.qjs_engine_name_ptr, 'function');
assert.equal(typeof exports.qjs_engine_name_len, 'function');
assert.equal(typeof exports.qjs_engine_version_ptr, 'function');
assert.equal(typeof exports.qjs_engine_version_len, 'function');

function readCString(ptrFn, lenFn) {
  const ptr = exports[ptrFn]();
  const len = exports[lenFn]();
  assert.ok(ptr > 0, 'string pointer should be non-zero');
  assert.ok(len > 0, 'string length should be non-zero');

  const bytes = new Uint8Array(exports.memory.buffer, ptr, len);
  const nul = bytes.indexOf(0);
  assert.ok(nul >= 0, 'string should be NUL terminated');
  return new TextDecoder().decode(bytes.subarray(0, nul));
}

const abiVersion = exports.qjs_abi_version();
const features = exports.qjs_abi_features();
const engineName = readCString('qjs_engine_name_ptr', 'qjs_engine_name_len');
const engineVersion = readCString('qjs_engine_version_ptr', 'qjs_engine_version_len');

assert.equal(abiVersion, 1);
assert.equal(features, 0x07);
assert.equal(engineName, 'woqjs/qjs.wasm');
assert.equal(engineVersion, '0.15.1');

console.log(JSON.stringify({ abiVersion, features, engineName, engineVersion }));
