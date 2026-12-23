// Every sound is made here from noise and tones; there are no audio files. Silent until the visitor's first tap.
export class Sound {
  on = true; ctx: AudioContext | null = null; out!: GainNode; noise!: AudioBuffer
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return }
    try { this.ctx = new AudioContext() } catch { return }
    const c = this.ctx, lim = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = .5; this.out.connect(lim).connect(c.destination)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  private env(g: GainNode, t: number, a: number, len: number, v: number) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + len) }
  private get ready() { return this.on && !!this.ctx && this.ctx.state === 'running' && !document.hidden }
  hiss(freq: number, q: number, len: number, vol: number, { to = freq, a = .002, at = 0, type = 'bandpass' as BiquadFilterType, trem = 0 } = {}) {
    if (!this.ready) return; const c = this.ctx!, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + a + len); this.env(g, t, a, len, vol)
    if (trem) { const l = c.createOscillator(), lg = c.createGain(), m = c.createGain(); l.type = 'sawtooth'; l.frequency.value = trem; lg.gain.value = .5; m.gain.value = .5; l.connect(lg).connect(m.gain); s.connect(f).connect(m).connect(g); l.start(t); l.stop(t + a + len) } else s.connect(f).connect(g)
    g.connect(this.out); s.start(t, Math.random() * .8); s.stop(t + a + len + .02)
  }
  tone(freq: number, len: number, vol: number, { to = freq, a = .002, at = 0, type = 'sine' as OscillatorType } = {}) {
    if (!this.ready) return; const c = this.ctx!, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + a + len); this.env(g, t, a, len, vol); o.connect(g).connect(this.out); o.start(t); o.stop(t + a + len + .02)
  }
  pop() { this.hiss(1800, .4, .09, 1, { to: 300 }); this.tone(320, .09, .7, { to: 60 }) }
  raspberry() { this.hiss(700, 1.2, 1.1, .5, { to: 260, trem: 46 }) }
  creak(up = 1) { this.tone(420 * up, .16, .06, { to: 640 * up, type: 'triangle', a: .04 }) }
  click(p = 1, v = .3) { this.hiss(2600 * p, 5, .025, v); this.tone(900 * p, .03, v * .35) }
  tock(p = 1, v = .4) { this.hiss(1500 * p, 3, .035, v); this.tone(420 * p, .06, v * .6, { to: 300 * p }) }
  crunch() { for (let i = 0; i < 11; i++) this.hiss(1200 + Math.random() * 3200, 1.6, .03, .3 + Math.random() * .3, { at: i * .02 + Math.random() * .015 }) }
  ping() { this.tone(1568, 1.1, .28); this.tone(3136 * 1.01, .6, .1); this.hiss(900, 2, .06, .5) }
  purr() { this.hiss(140, 1.5, .9, 1, { trem: 24, a: .15, type: 'lowpass' }) }
  chirp() { this.tone(520, .13, .12, { to: 820, type: 'triangle', a: .03 }) }
  squish(p = 1) { this.tone(190 * p, .22, .4, { to: 90 * p, a: .01 }); this.hiss(520 * p, 3, .14, .25, { to: 220 * p }) }
  plop() { this.tone(150, .14, .5, { to: 420 }); this.hiss(700, 2, .08, .2) }
  blow(len = .5) { this.hiss(900, .7, len, .4, { to: 500, a: .08 }) }
  paper(v = .3) { this.hiss(3800, .8, .09, v, { to: 2400, a: .01 }) }
  slosh() { this.hiss(420, 1.4, .4, .3, { to: 800, a: .12 }) }
  steps() { for (let i = 0; i < 14; i++) this.hiss(300 + Math.random() * 500, 2, .03, .13, { at: Math.random() * .7 }) }
  spark() { this.hiss(5200, 1, .16, .2, { to: 2400, a: .01 }) }
}
