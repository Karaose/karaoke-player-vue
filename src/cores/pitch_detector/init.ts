export class PitchDetectorCore {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaStreamSource: MediaStreamAudioSourceNode | null = null;
  private rafID: number | null = null;
  private stream: MediaStream | null = null;
  private generation = 0;
  private readonly buflen = 2048;
  private readonly buf = new Float32Array(this.buflen);
  private readonly noteStrings = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

  public currentNote: any = null;
  public lastNote: any = null;
  public volumePercent = 0;

  constructor(
    private onUpdate: (currentNote: any, lastNote: any, volumePercent: number) => void,
    private onMicrophoneChange: (active: boolean) => void = () => {},
  ) {}

  private microphoneActive = false;
  private updateMicrophoneStatus = () => {
    const active = this.stream?.getAudioTracks().some(track =>
      track.readyState === "live" && track.enabled && !track.muted,
    ) ?? false;
    if (active !== this.microphoneActive) {
      this.microphoneActive = active;
      this.onMicrophoneChange(active);
    }
  };

  public async startDetection(): Promise<void> {
    this.stopDetection();
    const generation = ++this.generation;

    try {
      window.AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      this.audioContext = new AudioContext();

      const constraints = {
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
          latency: 0,
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      if (generation !== this.generation || !this.audioContext) {
        stream.getTracks().forEach((track) => {
          track.stop();
        });
        return;
      }

      this.gotStream(stream);
    } catch (error) {
      if (generation !== this.generation) {
        return;
      }

      this.stopDetection();
      this.handleError(error as Error);
    }
  }

  public stopDetection(): void {
    this.generation++;
    if (this.rafID) {
      cancelAnimationFrame(this.rafID);
      this.rafID = null;
    }

    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        track.removeEventListener("ended", this.updateMicrophoneStatus);
        track.removeEventListener("mute", this.updateMicrophoneStatus);
        track.removeEventListener("unmute", this.updateMicrophoneStatus);
        track.stop();
      });
      this.stream = null;
    }
    this.updateMicrophoneStatus();

    if (this.mediaStreamSource) {
      this.mediaStreamSource.disconnect();
      this.mediaStreamSource = null;
    }

    if (this.analyser) {
      this.analyser.disconnect();
      this.analyser = null;
    }

    if (this.audioContext) {
      if (this.audioContext.state !== "closed") {
        this.audioContext.close();
      }
      this.audioContext = null;
    }

    this.currentNote = null;
    this.lastNote = null;
    this.volumePercent = 0;
    this.onUpdate(null, null, 0);
  }

  private gotStream(stream: MediaStream): void {
    this.stream = stream;
    this.mediaStreamSource = this.audioContext!.createMediaStreamSource(stream);
    this.analyser = this.audioContext!.createAnalyser();
    this.analyser.fftSize = 2048;
    this.mediaStreamSource.connect(this.analyser);

    stream.getAudioTracks().forEach(track => {
      track.addEventListener("ended", this.updateMicrophoneStatus);
      track.addEventListener("mute", this.updateMicrophoneStatus);
      track.addEventListener("unmute", this.updateMicrophoneStatus);
    });
    this.updateMicrophoneStatus();

    this.updatePitch();
  }

  private handleError(error: Error): void {
    console.error("Error accessing microphone:", error);
    throw error;
  }

  private updatePitch(): void {
    if (!this.analyser || !this.audioContext) return;
    this.updateMicrophoneStatus();

    this.analyser.getFloatTimeDomainData(this.buf);

    // Calculate volume
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) {
      sum += Math.abs(this.buf[i]);
    }
    this.volumePercent = Math.min(100, (sum / this.buf.length) * 200);

    const ac = this.autoCorrelate(this.buf, this.audioContext.sampleRate);

    if (ac == -1) {
      this.currentNote = null;
    } else {
      const pitch = ac;
      const soundData: any = {};
      soundData.pitchRounded = Math.round(pitch);
      const noteNumber = this.noteFromPitch(pitch);
      soundData.noteNumber = noteNumber;
      soundData.noteText = this.noteStrings[noteNumber % 12];
      soundData.detuneAmount = this.centsOffFromPitch(pitch, noteNumber);

      this.currentNote = soundData;
      this.lastNote = soundData;
    }

    this.onUpdate(this.currentNote, this.lastNote, this.volumePercent);
    this.rafID = requestAnimationFrame(() => this.updatePitch());
  }

  // Auto-correlation algorithm to detect pitch
  private autoCorrelate(buf: Float32Array, sampleRate: number): number {
    let bufferSize = buf.length;
    let rms = 0;

    for (let i = 0; i < bufferSize; i++) {
      const val = buf[i];
      rms += val * val;
    }
    rms = Math.sqrt(rms / bufferSize);
    if (rms < 0.01) return -1;

    let r1 = 0,
      r2 = bufferSize - 1,
      thres = 0.2;
    for (let i = 0; i < bufferSize / 2; i++)
      if (Math.abs(buf[i]) < thres) {
        r1 = i;
        break;
      }
    for (let i = 1; i < bufferSize / 2; i++)
      if (Math.abs(buf[bufferSize - i]) < thres) {
        r2 = bufferSize - i;
        break;
      }

    const newBuf = buf.slice(r1, r2);
    bufferSize = newBuf.length;

    const c = new Array(bufferSize).fill(0);
    for (let i = 0; i < bufferSize; i++)
      for (let j = 0; j < bufferSize - i; j++) c[i] = c[i] + newBuf[j] * newBuf[j + i];

    let d = 0;
    while (c[d] > c[d + 1]) {
      d++;
    }

    let maxval = -1,
      maxpos = -1;
    for (let i = d; i < bufferSize; i++) {
      if (c[i] > maxval) {
        maxval = c[i];
        maxpos = i;
      }
    }
    let T0 = maxpos;

    const x1 = c[T0 - 1],
      x2 = c[T0],
      x3 = c[T0 + 1];
    const a = (x1 + x3 - 2 * x2) / 2;
    const b = (x3 - x1) / 2;
    if (a) T0 = T0 - b / (2 * a);

    return sampleRate / T0;
  }

  private noteFromPitch(frequency: number): number {
    const noteNum = 12 * (Math.log(frequency / 440) / Math.log(2));
    return Math.round(noteNum) + 69;
  }

  private frequencyFromNoteNumber(note: number): number {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  private centsOffFromPitch(frequency: number, note: number): number {
    return Math.floor(
      (1200 * Math.log(frequency / this.frequencyFromNoteNumber(note))) / Math.log(2),
    );
  }
}
