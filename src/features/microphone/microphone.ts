export function level(samples: Float32Array) {
  let sum = 0;
  for (const x of samples) sum += x * x;
  return Math.min(100, Math.round(300 * Math.sqrt(sum / samples.length)));
}
export class Microphone {
  private stream?: MediaStream;
  private context?: AudioContext;
  private timer?: number;
  private generation = 0;
  stop() {
    this.generation++;
    clearInterval(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
    void this.context?.close();
    this.context = undefined;
  }
  async start(
    id: string,
    read: (n: number) => void,
    failed: (msg: string) => void,
  ) {
    this.stop();
    const token = this.generation;
    const fail = (msg: string) => {
      if (token === this.generation) {
        this.stop();
        failed(msg);
      }
    };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: id ? { deviceId: { exact: id } } : true,
      });
      if (token !== this.generation) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      this.stream = stream;
      stream.getAudioTracks()[0].onended = () =>
        fail("A mikrofon lecsatlakozott. Válassz másik bemenetet.");
      const ctx = (this.context = new AudioContext());
      const analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(stream).connect(analyser);
      await ctx.resume();
      if (token !== this.generation) return false;
      const samples = new Float32Array(analyser.fftSize);
      this.timer = window.setInterval(() => {
        if (document.hidden) return;
        analyser.getFloatTimeDomainData(samples);
        read(level(samples));
      }, 80);
      return true;
    } catch (e) {
      fail(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "Engedélyezd a mikrofont a rendszer adatvédelmi beállításaiban."
          : "A bemenet nem érhető el. Ellenőrizd a mikrofont, majd próbáld újra.",
      );
      return false;
    }
  }
}
