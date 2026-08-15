let ready = false;
let libraryBase = '';

function initialize() {
  if (!ready) {
    importScripts(`${libraryBase}cube.js`, `${libraryBase}solve.js`);
    self.Cube.initSolver();
    ready = true;
  }
}

self.onmessage = ({ data }) => {
  try {
    libraryBase = data.libraryBase;
    initialize();
    const cube = self.Cube.fromString(data.facelets);
    self.postMessage({ id: data.id, solution: cube.solve() });
  } catch (error) {
    self.postMessage({ id: data.id, error: error instanceof Error ? error.message : '求解失败' });
  }
};
