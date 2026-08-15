export class SolverClient {
  constructor() {
    this.worker = new Worker(new URL('./solver.worker.js', import.meta.url));
    this.sequence = 0;
    this.libraryBase = new URL(`${import.meta.env.BASE_URL}vendor/`, window.location.href).href;
  }

  solve(facelets) {
    const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      const handleMessage = ({ data }) => {
        if (data.id !== id) return;
        this.worker.removeEventListener('message', handleMessage);
        if (data.error) reject(new Error(data.error));
        else resolve(data.solution);
      };
      this.worker.addEventListener('message', handleMessage);
      this.worker.postMessage({ id, facelets, libraryBase: this.libraryBase });
    });
  }
}
