// Start CPython (Pyodide) on the page and in the simulation worker, unpack the Python package, hand over.
// Everything after this is Python driving the page and Three.js.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { loadPyodide } from './vendor/pyodide/pyodide.mjs';

const status = (t) => { const e = document.getElementById('boot-status'); if (e) e.textContent = t; };
const fail = (title, detail) => {
  document.getElementById('boot')?.classList.add('failed');
  status(title);
  const d = document.getElementById('boot-detail');
  if (d) d.textContent = detail;
};

globalThis.THREE = { ...THREE, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass };

try {
  // The worker boots in parallel. Until client/bridge.py takes over, keep what it says: a failure must not get lost.
  const inbox = globalThis.simInbox = [];
  const worker = globalThis.simWorker = new Worker(new URL('./worker.js?v=2b36834030', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => inbox.push(e.data);
  worker.onerror = (e) => inbox.push({ j: JSON.stringify({ t: 'fatal', phase: 'init', message: e.message || 'The simulation could not start' }), b: [] });
  const code = fetch(new URL('./game.zip?v=2b36834030', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`game.zip: HTTP ${r.status}`); return r.arrayBuffer(); });
  status('Carrying water');
  const py = await loadPyodide({ indexURL: new URL('./vendor/pyodide/', import.meta.url).href, packages: ['numpy'] });
  status('Unpacking the hold');
  py.unpackArchive(await code, 'zip');
  globalThis.pyodide = py;
  status('Waking Tally');
  await py.pyimport('second_spring.client.main').boot();
} catch (e) {
  console.error(e);
  fail('The game did not come up', String(e?.message ?? e).split('\n').slice(-6).join('\n'));
}
