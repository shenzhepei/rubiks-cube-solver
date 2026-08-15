interface SolveResponse {
  id: number;
  solution?: string;
  error?: string;
}

export class SolverClient {
  private readonly worker = new Worker(new URL('./solver.worker.ts', import.meta.url));
  private readonly libraryBase = new URL(
    `${import.meta.env.BASE_URL}vendor/`,
    window.location.href,
  ).href;
  private sequence = 0;

  solve(facelets: string): Promise<string> {
    const id = ++this.sequence;
    return new Promise((resolve, reject) => {
      const handleMessage = ({ data }: MessageEvent<SolveResponse>): void => {
        if (data.id !== id) return;
        this.worker.removeEventListener('message', handleMessage);
        if (data.error) reject(new Error(data.error));
        else resolve(data.solution ?? '');
      };
      this.worker.addEventListener('message', handleMessage);
      this.worker.postMessage({ id, facelets, libraryBase: this.libraryBase });
    });
  }

  dispose(): void {
    this.worker.terminate();
  }
}
