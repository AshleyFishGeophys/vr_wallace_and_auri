// Real Audio Loader + Web Audio Fallback Synthesis Engine
const SOUND_BANKS = {
  wallacePet: [
    'audio/wallace_pet_1.mp3',
    'audio/wallace_pet_2.mp3',
    'audio/wallace_pet_3.mp3'
  ],
  auriPet: [
    'audio/auri_pet_1.mp3',
    'audio/auri_pet_2.mp3',
    'audio/auri_pet_3.mp3'
  ],
  auriBark: [
    'audio/auri_bark_1.mp3',
    'audio/auri_bark_2.mp3',
    'audio/auri_bark_3.mp3'
  ]
};

const loadedBuffers = { wallacePet: [], auriPet: [], auriBark: [] };
let audioCtx = null;
const lastIndex = { wallacePet: -1, auriPet: -1, auriBark: -1 };
const lastSoundTime = { wallacePet: 0, auriPet: 0, auriBark: 0 };

export function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    preloadAudioBanks();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

async function preloadAudioBanks() {
  for (const [bank, paths] of Object.entries(SOUND_BANKS)) {
    for (const path of paths) {
      try {
        const res = await fetch(path);
        if (!res.ok) continue;
        const arrayBuf = await res.arrayBuffer();
        const audioBuf = await audioCtx.decodeAudioData(arrayBuf);
        loadedBuffers[bank].push(audioBuf);
      } catch (e) {
        // File not uploaded yet; Web Audio fallback handles it seamlessly
      }
    }
  }
}

export function playDogSound(bank, minIntervalMs = 1100) {
  initAudio();
  const nowMs = performance.now();
  if (nowMs - lastSoundTime[bank] < minIntervalMs) return;
  lastSoundTime[bank] = nowMs;

  const pool = loadedBuffers[bank];
  if (pool && pool.length > 0) {
    let idx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && idx === lastIndex[bank]) {
      idx = (idx + 1) % pool.length;
    }
    lastIndex[bank] = idx;

    const src = audioCtx.createBufferSource();
    src.buffer = pool[idx];
    src.playbackRate.value = 0.96 + Math.random() * 0.08;
    src.connect(audioCtx.destination);
    src.start(0);
    return;
  }

  // Realistic Web Audio fallback
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();

  if (bank === 'auriBark') {
    osc.type = 'triangle';
    const baseFreq = 680 + Math.random() * 120;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.85, now + 0.14);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } else if (bank === 'wallacePet') {
    osc.type = 'sine';
    const startFreq = 185 + Math.random() * 25;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.45);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  } else if (bank === 'auriPet') {
    osc.type = 'sine';
    const startFreq = 340 + Math.random() * 45;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.linearRampToValueAtTime(startFreq + 65, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(255, now + 0.32);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }
}

export function playSqueak() {
  initAudio();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1650, now);
  osc.frequency.exponentialRampToValueAtTime(2850, now + 0.08);
  osc.frequency.exponentialRampToValueAtTime(1950, now + 0.2);
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.23);
}

export function playTreatChime() {
  initAudio();
  const now = audioCtx.currentTime;
  [523.25, 659.25].forEach((freq, idx) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.09);
    gain.gain.setValueAtTime(0.1, now + idx * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.25);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + idx * 0.09);
    osc.stop(now + idx * 0.09 + 0.26);
  });
}
