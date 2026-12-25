// Boots Python inside a Web Worker for the simulation. Messages that arrive early are queued until it is ready.
import { loadPyodide } from './vendor/pyodide/pyodide.mjs';

const early = [];
self.onmessage = (e) => early.push(e);
try {
  const code = fetch(new URL('./game.zip?v=635cb75ea8', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`game.zip: HTTP ${r.status}`); return r.arrayBuffer(); });
  const py = await loadPyodide({ indexURL: new URL('./vendor/pyodide/', import.meta.url).href, packages: ['numpy'] });
  py.unpackArchive(await code, 'zip');
  py.pyimport('second_spring.worker.main').start(early);
} catch (e) {
  self.postMessage({ j: JSON.stringify({ t: 'fatal', phase: 'init', message: String(e?.message ?? e) }), b: [] });
}
