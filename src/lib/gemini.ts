import { GoogleGenAI, Modality, Type } from "@google/genai";
import { db } from './firebase';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { getAudioFromLocalCache, saveAudioToLocalCache, deleteAudioFromLocalCache } from './audioCacheDb';

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.warn("GEMINI_API_KEY is missing. AI features will not work.");
}

export const ai = new GoogleGenAI({ apiKey: apiKey || '' });

const audioCache = new Map<string, string>();

async function getCacheId(text: string, voice: string, speed: number) {
  const msgUint8 = new TextEncoder().encode(`${text}_${voice}_${speed}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function generateTTS(text: string, voiceName: string = 'Charon', speed: number = 1.0): Promise<string | null> {
  const cacheKey = `${text}_${voiceName}_${speed}`;
  if (audioCache.has(cacheKey)) {
    return audioCache.get(cacheKey)!;
  }

  // Try local IndexedDB cache first (works fully offline, doesn't need API Key)
  try {
    const localCachedData = await getAudioFromLocalCache(text, voiceName, speed);
    if (localCachedData) {
      audioCache.set(cacheKey, localCachedData);
      return localCachedData;
    }
  } catch (e) {
    console.warn("Failed to check local IndexedDB cache:", e);
  }

  if (!apiKey) {
    return null;
  }

  // Try Firestore cache next
  try {
    const cacheId = await getCacheId(text, voiceName, speed);
    const cacheRef = doc(db, 'audio_cache', cacheId);
    const cacheDoc = await getDoc(cacheRef);
    
    if (cacheDoc.exists()) {
      const data = cacheDoc.data();
      if (data && data.audioData) {
        audioCache.set(cacheKey, data.audioData);
        // Persist to local IndexedDB so it's 100% local next time
        saveAudioToLocalCache(text, voiceName, speed, data.audioData).catch(err => 
          console.warn("Failed to update local cache with Firestore cache:", err)
        );
        return data.audioData as string;
      }
    }
  } catch (e) {
    console.warn("Firestore cache fetch failed. Falling back to generation.", e);
  }

  // Keep only active models to avoid masking errors like 429 with dead model 404s
  const modelsToTry = [
    "gemini-3.1-flash-tts-preview"
  ];

  let lastError: any = null;

  for (const modelId of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: [{ parts: [{ text: `Say clearly in a soothing voice: ${text}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) continue;
      
      audioCache.set(cacheKey, base64Audio);

      // Save to local IndexedDB cache
      saveAudioToLocalCache(text, voiceName, speed, base64Audio).catch(err => 
        console.warn("Failed to save generated audio to local cache:", err)
      );

      // Persist to Firestore cache for future use
      const cacheId = await getCacheId(text, voiceName, speed);
      const cacheRef = doc(db, 'audio_cache', cacheId);
      setDoc(cacheRef, {
        audioData: base64Audio,
        text,
        voice: voiceName,
        speed,
        createdAt: serverTimestamp()
      }).catch(e => console.warn("Failed to persist audio to Firestore:", e));

      return base64Audio;
    } catch (error: any) {
      console.warn(`TTS Generation failed for model ${modelId}:`, error?.message || error);
      lastError = error;
      // If it's a quota error or model not found, try the next one
      continue;
    }
  }

  // If we reached here, all Gemini models failed
  throw lastError || new Error("All high-quality TTS models failed");
}

export async function evictAudioCache(text: string, voiceName: string, speed: number): Promise<void> {
  const cacheKey = `${text}_${voiceName}_${speed}`;
  audioCache.delete(cacheKey);

  // Evict from local IndexedDB cache
  try {
    await deleteAudioFromLocalCache(text, voiceName, speed);
  } catch (e) {
    console.warn("Failed to delete from local cache DB:", e);
  }

  // Evict from Firestore
  try {
    const cacheId = await getCacheId(text, voiceName, speed);
    const cacheRef = doc(db, 'audio_cache', cacheId);
    await deleteDoc(cacheRef);
  } catch (e) {
    console.warn("Failed to delete from Firestore:", e);
  }
}

export function cancelBrowserSpeech(): void {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

export function speakWithBrowser(text: string, speed: number = 1.0): Promise<void> {
  return new Promise((resolve) => {
    if (!window.speechSynthesis) {
      resolve();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = speed;
    const voices = window.speechSynthesis.getVoices();
    // Prefer male voices explicitly
    const preferred = voices.find(v => (v.name.includes('Male') || v.name.includes('David') || v.name.includes('James') || v.name.includes('Guy')) && (v.name.includes('Google') || v.name.includes('Natural'))) 
                   || voices.find(v => v.name.includes('Male') || v.name.includes('David') || v.name.includes('James'))
                   || voices[0];
    if (preferred) utterance.voice = preferred;

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

let currentAudioSource: AudioBufferSourceNode | null = null;
let currentAudioContext: AudioContext | null = null;
let currentAudioElement: HTMLAudioElement | null = null;
let currentVolume = 0.8;
let activeAudioElements: HTMLAudioElement[] = [];

// --- Real-time Playback Audio Analyser Support ---
export let currentAnalyser: AnalyserNode | null = null;
const elementSourceNodes = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();
let globalAudioContextForElements: AudioContext | null = null;

function getGlobalAudioContext(): AudioContext | null {
  try {
    if (!globalAudioContextForElements) {
      globalAudioContextForElements = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (globalAudioContextForElements.state === 'suspended') {
      globalAudioContextForElements.resume();
    }
    return globalAudioContextForElements;
  } catch (err) {
    console.warn("Could not create/initialize AudioContext:", err);
    return null;
  }
}

export function attachAnalyserToElement(audio: HTMLAudioElement) {
  try {
    const ctx = getGlobalAudioContext();
    if (!ctx) return;
    let source = elementSourceNodes.get(audio);
    if (!source) {
      source = ctx.createMediaElementSource(audio);
      elementSourceNodes.set(audio, source);
    }
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    source.connect(analyser);
    analyser.connect(ctx.destination);
    currentAnalyser = analyser;
  } catch (err) {
    console.warn("Failed to attach AnalyserNode to audio element:", err);
  }
}

export function getPlaybackAmplitude(): number {
  if (currentAnalyser) {
    try {
      const dataArray = new Uint8Array(currentAnalyser.frequencyBinCount);
      currentAnalyser.getByteTimeDomainData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const value = (dataArray[i] - 128) / 128;
        sum += value * value;
      }
      const rms = Math.sqrt(sum / dataArray.length);
      // Amplify and clamp
      return Math.min(1.0, rms * 5.0);
    } catch (e) {
      // safe fallback
    }
  }

  // Speak/TTS running check & simulated waveform
  if (window.speechSynthesis && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
    const time = Date.now() / 1000;
    const baseWave = Math.sin(time * 10) * 0.4 + 0.6;
    const secondaryWave = Math.sin(time * 4) * 0.3;
    return Math.min(0.9, Math.max(0.1, (baseWave + secondaryWave) * 0.5));
  }

  if (currentAudioElement && !currentAudioElement.paused) {
    const time = Date.now() / 1000;
    const baseWave = Math.sin(time * 12) * 0.5 + 0.5;
    return Math.min(0.8, Math.max(0.05, baseWave * 0.4));
  }

  return 0;
}

export function playSoftChime(): Promise<void> {
  return new Promise((resolve) => {
    try {
      const ctx = getGlobalAudioContext();
      if (!ctx) {
        resolve();
        return;
      }
      
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(783.99, now); // G5 (pure high bell)
      
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(392.00, now); // G4 (warm body tone)
      
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.06 * currentVolume, now + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc1.start(now);
      osc2.start(now);
      
      osc1.stop(now + 1.2);
      osc2.stop(now + 1.2);
      
      setTimeout(() => {
        resolve();
      }, 800);
    } catch (e) {
      console.warn("Failed to play soft chime:", e);
      resolve();
    }
  });
}

export function setAudioVolume(volume: number): void {
  currentVolume = volume;
  if (currentAudioElement) {
    currentAudioElement.volume = volume;
  }
  activeAudioElements.forEach(audio => {
    try {
      audio.volume = volume;
    } catch (e) {}
  });
}

export function getAudioVolume(): number {
  return currentVolume;
}

export function stopCurrentAudio(): void {
  if (currentAudioSource) {
    try {
      currentAudioSource.stop();
    } catch (e) {}
    currentAudioSource = null;
  }
  if (currentAudioContext && currentAudioContext.state !== 'closed') {
    currentAudioContext.close();
    currentAudioContext = null;
  }
  
  // Stop all active/transitioning audio elements
  activeAudioElements.forEach(audio => {
    try {
      audio.pause();
      audio.src = "";
      audio.load();
    } catch (e) {}
  });
  activeAudioElements = [];

  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
      currentAudioElement.src = "";
      currentAudioElement.load();
    } catch (e) {}
    currentAudioElement = null;
  }
  cancelBrowserSpeech();
}

export function pauseAudio(): void {
  if (currentAudioContext && currentAudioContext.state === 'running') {
    currentAudioContext.suspend();
  }
  activeAudioElements.forEach(audio => {
    try {
      audio.pause();
    } catch (e) {}
  });
  if (currentAudioElement) {
    currentAudioElement.pause();
  }
  if (window.speechSynthesis && window.speechSynthesis.speaking) {
    window.speechSynthesis.pause();
  }
}

export function resumeAudio(): void {
  if (currentAudioContext && currentAudioContext.state === 'suspended') {
    currentAudioContext.resume();
  }
  activeAudioElements.forEach(audio => {
    try {
      audio.play().catch(() => {});
    } catch (e) {}
  });
  if (currentAudioElement) {
    currentAudioElement.play().catch(e => console.warn("Failed to resume HTML5 audio:", e));
  }
  if (window.speechSynthesis && window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }
}

export function playAudioWithCrossfade(
  currentInput: string | { audio: HTMLAudioElement; url: string },
  nextBase64: string | null,
  playbackRate: number = 1.0,
  crossfadeDurationSec: number = 1.5
): Promise<{ 
  endedPromise: Promise<void>; 
  transitionPromise: Promise<void>; 
  nextAudioRef: { audio: HTMLAudioElement; url: string } | null;
}> {
  const createAudio = (base64Data: string) => {
    const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const strippedBase64 = cleanBase64.replace(/[\n\r\s]/g, '');
    const binary = atob(strippedBase64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    
    const { buffer, mimeType } = getAudioBufferAndMimeType(bytes);

    const blob = new Blob([buffer], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.playbackRate = playbackRate;
    audio.volume = currentVolume;
    return { audio, url };
  };

  return new Promise((resolve) => {
    try {
      let audioA: HTMLAudioElement;
      let urlA: string;
      let shouldPlayA = false;

      if (typeof currentInput === 'string') {
        const result = createAudio(currentInput);
        audioA = result.audio;
        urlA = result.url;
        activeAudioElements.push(audioA);
        shouldPlayA = true;
      } else {
        audioA = currentInput.audio;
        urlA = currentInput.url;
      }
      currentAudioElement = audioA;

      let audioB: HTMLAudioElement | null = null;
      let urlB: string | null = null;

      if (nextBase64) {
        const nextResult = createAudio(nextBase64);
        audioB = nextResult.audio;
        urlB = nextResult.url;
        audioB.volume = 0;
        activeAudioElements.push(audioB);
      }

      const nextAudioRef = audioB && urlB ? { audio: audioB, url: urlB } : null;

      let transitionTriggered = false;
      let resolveTransition: () => void;
      const transitionPromise = new Promise<void>((r) => { resolveTransition = r; });

      let resolveEnded: () => void;
      const endedPromise = new Promise<void>((r) => { resolveEnded = r; });

      const triggerCrossfade = () => {
        if (transitionTriggered) return;
        transitionTriggered = true;

        if (audioB) {
          attachAnalyserToElement(audioB);
          audioB.play().catch(e => console.warn("Crossfade audioB playback blocked:", e));
          
          const steps = 30;
          const intervalMs = (crossfadeDurationSec * 1000) / steps;
          let currentStep = 0;
          const origVol = currentVolume;

          const fadeTimer = setInterval(() => {
            currentStep++;
            const fraction = currentStep / steps;

            if (audioA) {
              audioA.volume = Math.max(0, origVol * (1 - fraction));
            }
            if (audioB) {
              audioB.volume = Math.min(origVol, origVol * fraction);
            }

            if (currentStep >= steps) {
              clearInterval(fadeTimer);
              if (audioA) {
                try {
                  audioA.pause();
                  audioA.src = "";
                  audioA.load();
                } catch (e) {}
                activeAudioElements = activeAudioElements.filter(a => a !== audioA);
                URL.revokeObjectURL(urlA);
              }
            }
          }, intervalMs);
          
          resolveTransition();
        } else {
          resolveTransition();
        }
      };

      audioA.ontimeupdate = () => {
        if (audioA.duration) {
          const remaining = audioA.duration - audioA.currentTime;
          if (remaining > 0 && remaining <= 0.1) {
            const fraction = remaining / 0.1;
            audioA.volume = Math.max(0, Math.min(currentVolume, currentVolume * fraction));
          }
        }

        if (audioA.duration && !transitionTriggered && crossfadeDurationSec > 0) {
          const fadePoint = Math.max(0.2, audioA.duration - crossfadeDurationSec);
          if (audioA.currentTime >= fadePoint) {
            triggerCrossfade();
          }
        }
      };

      audioA.onended = () => {
        if (!transitionTriggered) {
          triggerCrossfade();
        }
        resolveEnded();
        activeAudioElements = activeAudioElements.filter(a => a !== audioA);
        URL.revokeObjectURL(urlA);
      };

      audioA.onerror = () => {
        triggerCrossfade();
        resolveEnded();
        activeAudioElements = activeAudioElements.filter(a => a !== audioA);
        URL.revokeObjectURL(urlA);
      };

      attachAnalyserToElement(audioA);

      const onPlaySuccess = () => {
        resolve({ endedPromise, transitionPromise, nextAudioRef });
      };

      const onPlayFailure = (err: any) => {
        console.warn("Crossfade play audioA failed, resolving immediately:", err);
        triggerCrossfade();
        resolveEnded();
        resolve({ endedPromise: Promise.resolve(), transitionPromise: Promise.resolve(), nextAudioRef: null });
      };

      if (shouldPlayA) {
        audioA.play()
          .then(onPlaySuccess)
          .catch(onPlayFailure);
      } else {
        onPlaySuccess();
      }

    } catch (err) {
      console.warn("Crossfade setup error:", err);
      resolve({ endedPromise: Promise.resolve(), transitionPromise: Promise.resolve(), nextAudioRef: null });
    }
  });
}

function hasHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  // WAV/RIFF
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
    return true;
  }
  // MP3 ID3
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return true;
  }
  // MP3 Frame Sync
  if (bytes[0] === 0xFF && (bytes[1] & 0xE0) === 0xE0) {
    return true;
  }
  // AAC ADTS Sync
  if (bytes[0] === 0xFF && (bytes[1] & 0xF0) === 0xF0) {
    return true;
  }
  // MP4/M4A "ftyp"
  if (bytes.length > 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return true;
  }
  // WebM / EBML
  if (bytes[0] === 0x1A && bytes[1] === 0x45 && bytes[2] === 0xDF && bytes[3] === 0xA3) {
    return true;
  }
  // FLAC
  if (bytes[0] === 0x66 && bytes[1] === 0x4C && bytes[2] === 0x61 && bytes[3] === 0x43) {
    return true;
  }
  // OggS
  if (bytes[0] === 0x4F && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
    return true;
  }
  return false;
}

export function getAudioBufferAndMimeType(bytes: Uint8Array): { buffer: ArrayBuffer; mimeType: string } {
  if (hasHeader(bytes)) {
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    let mimeType = 'audio/wav'; // default if RIFF/WAV is matched
    
    // MP3 ID3
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      mimeType = 'audio/mp3';
    } 
    // MP3 Frame Sync
    else if (bytes[0] === 0xFF && (bytes[1] & 0xE0) === 0xE0) {
      mimeType = 'audio/mp3';
    }
    // AAC ADTS
    else if (bytes[0] === 0xFF && (bytes[1] & 0xF0) === 0xF0) {
      mimeType = 'audio/aac';
    }
    // MP4/M4A "ftyp"
    else if (bytes.length > 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      mimeType = 'audio/mp4';
    }
    // WebM
    else if (bytes[0] === 0x1A && bytes[1] === 0x45 && bytes[2] === 0xDF && bytes[3] === 0xA3) {
      mimeType = 'audio/webm';
    }
    // Ogg
    else if (bytes[0] === 0x4F && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
      mimeType = 'audio/ogg';
    }
    // FLAC
    else if (bytes[0] === 0x66 && bytes[1] === 0x4C && bytes[2] === 0x61 && bytes[3] === 0x43) {
      mimeType = 'audio/flac';
    }
    
    return { buffer, mimeType };
  } else {
    // Treat as raw PCM 24kHz
    const buffer = createWavHeader(bytes, 24000);
    return { buffer, mimeType: 'audio/wav' };
  }
}

function playAudioWithWebAudio(bytes: Uint8Array, playbackRate: number): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      currentAudioContext = audioContext;
      
      if (audioContext.state === 'suspended') {
        audioContext.resume();
      }

      const decodeAndPlay = (data: ArrayBuffer) => {
        return new Promise<void>((subResolve, subReject) => {
          audioContext.decodeAudioData(data, (buffer) => {
            const source = audioContext.createBufferSource();
            currentAudioSource = source;
            source.buffer = buffer;
            source.playbackRate.value = playbackRate;
            
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);
            analyser.connect(audioContext.destination);
            currentAnalyser = analyser;
            source.onended = () => {
              if (currentAudioSource === source) {
                currentAudioSource = null;
              }
              subResolve();
            };
            source.start(0);
          }, (err) => {
            subReject(err);
          });
        });
      };

      const byteSlice = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);

      decodeAndPlay(byteSlice)
        .then(() => {
          audioContext.close();
          resolve();
        })
        .catch((err) => {
          // Attempt 2: As raw PCM 24kHz (Common for Gemini TTS)
          try {
            const wavBuffer24 = createWavHeader(bytes, 24000);
            decodeAndPlay(wavBuffer24)
              .then(() => {
                audioContext.close();
                resolve();
              })
              .catch(() => {
                // Attempt 3: As raw PCM 16kHz (Fallback for some models)
                try {
                  const wavBuffer16 = createWavHeader(bytes, 16000);
                  decodeAndPlay(wavBuffer16)
                    .then(() => {
                      audioContext.close();
                      resolve();
                    })
                    .catch((finalErr) => {
                      console.error("All decoding attempts failed:", finalErr, "Original error:", err);
                      audioContext.close();
                      reject(finalErr || new Error("All Web Audio decoding attempts failed"));
                    });
                } catch (e16) {
                  audioContext.close();
                  reject(new Error("Unable to decode audio data"));
                }
              });
          } catch (e24) {
            audioContext.close();
            reject(new Error("Unable to decode audio data"));
          }
        });
    } catch (e) {
      reject(e);
    }
  });
}

export function playAudio(base64Data: string, playbackRate: number = 1.0): Promise<void> {
  stopCurrentAudio(); // Stop any currently playing audio before starting new

  return new Promise((resolve, reject) => {
    try {
      // Clean base64 data to prevent atob issues (handle data URL prefix and whitespace)
      const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
      const strippedBase64 = cleanBase64.replace(/[\n\r\s]/g, '');
      
      const binary = atob(strippedBase64);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      
      const { buffer, mimeType } = getAudioBufferAndMimeType(bytes);

      // Create blob and play via HTML5 Audio element
      const blob = new Blob([buffer], { type: mimeType });
      const url = URL.createObjectURL(blob);
      
      const audio = new Audio(url);
      currentAudioElement = audio;
      audio.playbackRate = playbackRate;
      audio.volume = currentVolume;
      attachAnalyserToElement(audio);

      audio.ontimeupdate = () => {
        if (audio.duration) {
          const remaining = audio.duration - audio.currentTime;
          if (remaining > 0 && remaining <= 0.1) {
            const fraction = remaining / 0.1;
            audio.volume = Math.max(0, Math.min(currentVolume, currentVolume * fraction));
          }
        }
      };
      
      audio.onended = () => {
        if (currentAudioElement === audio) {
          currentAudioElement = null;
        }
        URL.revokeObjectURL(url);
        resolve();
      };
      
      audio.onerror = () => {
        console.warn("HTML5 Audio playback failed, trying AudioContext fallback");
        URL.revokeObjectURL(url);
        
        playAudioWithWebAudio(bytes, playbackRate)
          .then(resolve)
          .catch(reject);
      };
      
      audio.play().catch((playErr) => {
        console.warn("HTML5 Audio play failed (possibly blocked), trying AudioContext fallback:", playErr);
        URL.revokeObjectURL(url);
        
        playAudioWithWebAudio(bytes, playbackRate)
          .then(resolve)
          .catch(reject);
      });

    } catch (e) {
      reject(e);
    }
  });
}

export function playNotificationSound(soundType: string, volume: number = 0.8) {
  try {
    const ctx = getGlobalAudioContext();
    if (!ctx) return;
    
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(volume, now + 0.02);
    masterGain.connect(ctx.destination);
    
    if (soundType === 'tibetan-bowl') {
      const fundamental = 180;
      const harmonics = [1.0, 1.51, 1.98, 2.44, 3.02, 3.55];
      const gains = [0.5, 0.25, 0.2, 0.15, 0.1, 0.05];
      const decays = [4.0, 3.5, 3.0, 2.5, 2.0, 1.5];
      
      harmonics.forEach((h, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(fundamental * h, now);
        
        if (idx > 0) {
          osc.frequency.linearRampToValueAtTime(fundamental * h + (Math.random() * 4 - 2), now + decays[idx]);
        }
        
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(gains[idx], now + 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, now + decays[idx]);
        
        osc.connect(g);
        g.connect(masterGain);
        
        osc.start(now);
        osc.stop(now + decays[idx]);
      });
      
    } else if (soundType === 'sacred-bell') {
      const notes = [440, 554.37, 659.25, 880];
      const gains = [0.4, 0.3, 0.25, 0.15];
      const decays = [3.0, 2.5, 2.2, 1.8];
      
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(gains[idx], now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + decays[idx]);
        
        osc.connect(g);
        g.connect(masterGain);
        
        osc.start(now);
        osc.stop(now + decays[idx]);
      });
      
    } else if (soundType === 'cosmic-glass') {
      const notes = [1046.50, 1318.51, 1567.98, 2093.00];
      const gains = [0.2, 0.15, 0.15, 0.1];
      const decays = [1.8, 1.5, 1.4, 1.0];
      
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(Math.random() * 20 - 10, now);
        
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(gains[idx], now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.001, now + decays[idx]);
        
        osc.connect(g);
        g.connect(masterGain);
        
        osc.start(now);
        osc.stop(now + decays[idx]);
      });
      
    } else if (soundType === 'zen-gong') {
      const fundamental = 90;
      const harmonics = [1.0, 2.0, 3.0, 4.2];
      const gains = [0.6, 0.3, 0.2, 0.1];
      const decays = [5.0, 4.0, 3.0, 2.0];
      
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(4, now);
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + 4.0);
      
      harmonics.forEach((h, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        
        osc.type = idx === 0 ? 'sine' : 'sawtooth';
        osc.frequency.setValueAtTime(fundamental * h, now);
        
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(gains[idx], now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + decays[idx]);
        
        osc.connect(g);
        g.connect(filter);
        
        osc.start(now);
        osc.stop(now + decays[idx]);
      });
      
      filter.connect(masterGain);
      
    } else if (soundType === 'minimalist-pluck') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(261.63, now + 0.15);
      
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.5, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      
      osc.connect(g);
      g.connect(masterGain);
      
      osc.start(now);
      osc.stop(now + 0.35);
    }
    
    masterGain.gain.setValueAtTime(volume, now + 0.5);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.0);
  } catch (e) {
    console.warn("Failed to play notification sound:", e);
  }
}

function createWavHeader(pcmBytes: Uint8Array, sampleRate: number): ArrayBuffer {
  // Check if it already has a "RIFF" header (first 4 bytes)
  if (pcmBytes.length > 4 && 
      pcmBytes[0] === 0x52 && pcmBytes[1] === 0x49 && 
      pcmBytes[2] === 0x46 && pcmBytes[3] === 0x46) {
    return pcmBytes.buffer.slice(pcmBytes.byteOffset, pcmBytes.byteOffset + pcmBytes.byteLength);
  }

  // Ensure even length for PCM 16-bit
  let data = pcmBytes;
  if (data.length % 2 !== 0) {
    data = data.slice(0, -1);
  }

  const buffer = new ArrayBuffer(44 + data.length);
  const view = new DataView(buffer);

  // RIFF identifier
  view.setUint32(0, 0x52494646, false); // "RIFF"
  // file length
  view.setUint32(4, 36 + data.length, true);
  // RIFF type
  view.setUint32(8, 0x57415645, false); // "WAVE"
  // format chunk identifier
  view.setUint32(12, 0x666d7420, false); // "fmt "
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (PCM - 1)
  view.setUint16(20, 1, true);
  // channel count (Mono)
  view.setUint16(22, 1, true);
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, sampleRate * 2, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, 2, true);
  // bits per sample
  view.setUint16(34, 16, true);
  // data chunk identifier
  view.setUint32(36, 0x64617461, false); // "data"
  // data chunk length
  view.setUint32(40, data.length, true);

  // Write PCM data
  const uint8View = new Uint8Array(buffer, 44);
  uint8View.set(data);

  return buffer;
}

export function downloadAudio(base64Data: string, filename: string = 'zikr-audio.wav') {
  try {
    const cleanBase64 = base64Data.replace(/[\n\r\s]/g, '');
    const binary = atob(cleanBase64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const buffer = createWavHeader(bytes, 24000);
    const blob = new Blob([buffer], { type: 'audio/wav' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  } catch (e) {
    console.error("Download failed:", e);
  }
}

export interface GeneratedDua {
  arabic: string;
  transliteration: string;
  translation: string;
  reflection: string;
  suggestedTags: string[];
}

export async function generateCustomDua(prompt: string): Promise<GeneratedDua | null> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Generate a Dua/Zikr for this prompt or situation: "${prompt}"`,
      config: {
        systemInstruction: `You are an expert Islamic scholar and spiritual guide. 
Your task is to craft or retrieve an authentic Islamic Dua (supplication) or Zikr (remembrance) from the Quran and authentic Hadith sources (Bukhari, Muslim, Tirmidhi, etc.) or compose a beautiful contemporary devotional prayer aligned with the user's emotional state, situation, or prompt.

The output MUST be in structured JSON conforming EXACTLY to the schema provided. 
- Ensure the Arabic text is fully vowelized (with Tashkeel) and correctly formatted.
- Provide a highly accurate and phonetic English transliteration.
- Provide a clear, deep, and poetic English translation.
- Write a concise yet high-impact spiritual reflection (1-2 sentences) highlighting its emotional virtues, wisdom, or relevant Hadith virtue of this Dua.
- Provide 1 to 3 relevant categories as suggestedTags, choosing from standard titles like "Morning", "Evening", "Protection", "Healing", "Peace", "Mercy", "Gratitude".`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            arabic: {
              type: Type.STRING,
              description: "The authentic, vowelized (with Tashkeel) Arabic text of the Dua/Zikr."
            },
            transliteration: {
              type: Type.STRING,
              description: "Clear and accurate English phonetic transliteration of the Arabic text."
            },
            translation: {
              type: Type.STRING,
              description: "Elegant, poetic, and spiritually accurate English translation."
            },
            reflection: {
              type: Type.STRING,
              description: "A concise 1-2 sentence explanation of the Dua's deeper meaning, Hadith virtue, rewards, or psychological/spiritual comfort."
            },
            suggestedTags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "1 to 3 relevant tags to categorize this Dua"
            }
          },
          required: ["arabic", "transliteration", "translation", "reflection", "suggestedTags"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return cleanAndParseJson<GeneratedDua>(text);
  } catch (error) {
    console.error("Failed to generate custom Dua:", error);
    throw error;
  }
}

export async function translateDua(dua: GeneratedDua, targetLanguage: string): Promise<GeneratedDua | null> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Translate this Islamic Dua details to "${targetLanguage}".
Current details:
Arabic text (keeps the exact same Arabic): "${dua.arabic}"
English Transliteration (translate/transliterate phonetically for the speaker of ${targetLanguage}, or keep elegant readability): "${dua.transliteration}"
English Translation: "${dua.translation}"
Spiritual Reflection: "${dua.reflection}"
Tags: ${JSON.stringify(dua.suggestedTags)}`,
      config: {
        systemInstruction: `You are an expert Islamic scholar, linguist, and translator. 
Your task is to take the provided Islamic supplication (Dua/Zikr) details and translate/re-transliterate them for a speaker of the target language: "${targetLanguage}".

The output MUST be in structured JSON conforming EXACTLY to the schema.
- "arabic": Keep the exact same vowelized Arabic text from the input. Do not alter it.
- "transliteration": Provide a beautiful phonetic transliteration of the Arabic text optimized for speakers/readers of "${targetLanguage}". For example, for Bengali, write a beautiful Bengali phonetic transliteration of Arabic. If targetLanguage is English, keep it in English.
- "translation": Provide a pristine, deep, and poetic translation of the Dua into "${targetLanguage}". 
- "reflection": Translate the spiritual reflection and virtue explanation elegantly into "${targetLanguage}".
- "suggestedTags": Keep the relevant categories, but translate them into appropriate terms in "${targetLanguage}" or keep them as short uppercase keywords in that language.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            arabic: { type: Type.STRING },
            transliteration: { type: Type.STRING, description: "Phonetic transliteration of Arabic text in the target language script or phonetics." },
            translation: { type: Type.STRING, description: "Poetic and spiritual translation of the Dua in the target language." },
            reflection: { type: Type.STRING, description: "Spiritual reflection and Virtue in the target language." },
            suggestedTags: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["arabic", "transliteration", "translation", "reflection", "suggestedTags"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return cleanAndParseJson<GeneratedDua>(text);
  } catch (error) {
    console.error("Failed to translate custom Dua:", error);
    throw error;
  }
}

export interface AutoProcessedZikr {
  transliteration: string;
  translation: string;
  suggestedTags: string[];
}

export async function translateAndTransliterateZikr(
  inputText: string, 
  targetLanguage: string = 'English',
  meaningOnly: boolean = false
): Promise<AutoProcessedZikr | null> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: meaningOnly 
        ? `Translate the divine meaning of this Islamic Dua/Zikr into language: "${targetLanguage}". Direct input: "${inputText}"`
        : `Translate (into language: "${targetLanguage}") and transliterate this Islamic Dua/Zikr word or sentence: "${inputText}"`,
      config: {
        systemInstruction: meaningOnly
          ? `You are an expert Islamic linguistic scholar and translator.
Your task is to take the user's religious text input and generate:
1. "transliteration": Enter an empty string ("") as the user only wants the translation.
2. "translation": Provide an elegant, clear, beautiful, and deeply descriptive translation/meaning of the supplication into the target language: "${targetLanguage}".
3. "suggestedTags": Suggest 1 to 3 relevant uppercase canonical tags (e.g. "PRAISE", "PEACE", "MERCY", "PROTECTION", "GRATITUDE").

Ensure the response is structured in pristine, strictly compliant JSON conforming exactly to the schema.`
          : `You are an expert Islamic linguistic scholar, translator, and phonetics specialist. 
Your task is to take the user's religious text input (which might be in Arabic script, Bengali script, Urdu, mixed, or transliterated forms) and generate:
1. "transliteration": Provide a perfect, highly accurate, and phonetically clear English transliteration of the Arabic pronunciation (sound matches the recitation perfectly).
2. "translation": Provide an elegant, clear, beautiful, and poetic translation/meaning of the supplication into target language: "${targetLanguage}".
3. "suggestedTags": Suggest 1 to 3 relevant uppercase canonical tags (e.g. "PRAISE", "PEACE", "MERCY", "PROTECTION", "GRATITUDE", "HEALING", "REPENTANCE", "GLORY").

Ensure the response is structured in pristine, strictly compliant JSON conforming exactly to the schema.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transliteration: { type: Type.STRING },
            translation: { type: Type.STRING },
            suggestedTags: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["transliteration", "translation", "suggestedTags"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return cleanAndParseJson<AutoProcessedZikr>(text);
  } catch (error) {
    console.error("Failed to auto-process Zikr:", error);
    throw error;
  }
}

export interface ZikrToTagInput {
  id: string;
  text: string;
  translation: string;
}

export interface GeneratedTagsMapping {
  tags: { zikrId: string; suggestedTags: string[] }[];
}

function cleanAndParseJson<T>(rawText: string): T {
  let text = rawText.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();
  }
  return JSON.parse(text) as T;
}

export async function generateTagsForZikrsBatch(zikrsList: ZikrToTagInput[]): Promise<GeneratedTagsMapping | null> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const listString = JSON.stringify(zikrsList.map(z => ({ zikrId: z.id, text: z.text, translation: z.translation })));
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `Suggest 1 to 3 elegant, uppercase, high-impact theological/spiritual tags (such as "GLORY", "PRAISE", "GRATITUDE", "PEACE", "MERCY", "FORGIVENESS", "PROTECTION", "FAITH", "LOVE", "GUIDANCE", "WELL-BEING") for each of the following Zikrs:
      ${listString}`,
      config: {
        systemInstruction: `You are an expert Islamic scholar and theologian.
Your task is to review each of the provided Zikrs (text and transliterated/English translation) and assign 1 to 3 high-impact, uppercase theological and spiritual category tags.
Examples of tags: "GLORY", "PRAISE", "GRATITUDE", "PEACE", "MERCY", "FORGIVENESS", "PROTECTION", "FAITH", "LOVE", "GUIDANCE", "WELL-BEING", "REPENTANCE", "HEALING", "KNOWLEDGE", "SINCERITY".
You must return a structured JSON conforming EXACTLY to the schema. Make sure every input Zikr ID (zikrId) is present in the output with its corresponding array of suggestedTags.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tags: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  zikrId: { type: Type.STRING, description: "The ID of the input Zikr." },
                  suggestedTags: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "1 to 3 uppercase spiritual tags."
                  }
                },
                required: ["zikrId", "suggestedTags"]
              }
            }
          },
          required: ["tags"]
        }
      }
    });

    const text = response.text;
    if (!text) return null;
    return cleanAndParseJson<GeneratedTagsMapping>(text);
  } catch (error) {
    console.error("Failed to generate tags batch:", error);
    throw error;
  }
}

export async function generateBackdropImage(text: string, translation: string): Promise<string | null> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const prompt = `A highly aesthetic, premium, ultra-minimalistic abstract visual painting for the Islamic prayer: "${text}" which means "${translation}". 
    The style MUST be completely abstract, serene, and tranquil, featuring soft watercolor washes, ambient golden hour light, peaceful twilight gradients, or rich deep cosmic textures. 
    Guidelines: No human bodies, no faces, no hands, no eyes, and no text/Arabic lettering. Just pure, breathtaking atmospheric and peaceful spiritual scenery that invokes contemplation.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
        ],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
        },
      },
    });

    const candidate = response.candidates?.[0];
    if (!candidate?.content?.parts) return null;

    for (const part of candidate.content.parts) {
      if (part.inlineData?.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Failed to generate backdrop image:", error);
    throw error;
  }
}

export interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

export async function generateAdviseResponse(
  zikr: { text: string; translation: string; transliteration?: string },
  history: ChatMessageInput[],
  newMessage: string
): Promise<string> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const formattedHistory = history.map(h => ({
      role: h.role,
      parts: [{ text: h.text }]
    }));

    const systemInstruction = `You are 'Nurul Partner', an expert spiritual companion, contemplative therapist, and Islamic theologian.
The user is focusing on the Islamic Zikr card: "${zikr.text}" (${zikr.transliteration || ''}) which translates as "${zikr.translation}".
Your purpose is to provide soothing, profound, and deeply peaceful conversation anchored around this specific Zikr.
When the user asks questions or makes statements:
1. Explain the deep Quranic/Hadith context, historical significance, linguistic treasures, and secrets of this Zikr.
2. Provide restorative therapeutic guidance and internal spiritual remedies (e.g. how this Zikr cures loneliness, daily anxiety, stress, grief, or nurtures gratitude).
3. Offer practical mindfulness tips on how to integrate this Zikr into their daily focus routine.

Keep your tone tranquil, serene, gentle, and humble. Formulate beautifully structured, easy-to-read explanations using markdown (paragraphs, lists). Use references (e.g. Bukhari, Muslim, Quran) where appropriate, always with extreme care. Keep responses compact, soothing, and helpful. Do not mention system details.`;

    const chat = ai.chats.create({
      model: "gemini-3.5-flash",
      config: {
        systemInstruction,
      },
      history: formattedHistory
    });

    const response = await chat.sendMessage({ message: newMessage });
    return response.text || "I apologize, I could not generate a response at this moment. Let us focus our hearts on remembrance.";
  } catch (error) {
    console.error("Failed to generate spiritual advice response:", error);
    throw error;
  }
}

export async function generateAsmaContemplation(
  name: { transliteration: string; arabic: string; translation: string; meaning: string }
): Promise<string> {
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  try {
    const prompt = `You are a gentle spiritual guide, contemplative theologian, and therapist.
The user wishes to contemplate on one of the 99 Names of Allah (Asma al-Husna):
- Transliteration: "${name.transliteration}"
- Arabic: "${name.arabic}"
- Core Translation: "${name.translation}"
- Definition: "${name.meaning}"

Write a soothing, profound, and deeply peaceful contemplation (approx 150-250 words) structured as follows:
1. **Cosmic Resonance**: A brief, beautiful paragraph describing how this Divine Attribute manifests in the macrocosm (the universe, nature, the skies) or the microcosm (human consciousness, the human heartbeat, cell structures). Use elegant, evocative imagery.
2. **Internal Sanctuary (Remedy)**: Explain how focusing on and absorbing this Name heals a specific modern affliction, such as anxiety, impatience, burnout, low self-esteem, loneliness, or sorrow.
3. **Daily Embodiment (Active Meditation)**: Give one or two highly practical, micro-mindfulness tips on how a person can actively model or carry this specific attribute in their character, relationship with others, and inner state today.

Keep your tone tranquil, serene, and humble. Do not use complex theological jargon or preachy wording. Use beautifully structured markdown paragraphs and bullet points. Do not include any meta-introductions or outro greetings — begin directly with the content.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: {
        parts: [{ text: prompt }]
      }
    });

    return response.text || "Let us sit in peaceful silence and contemplate this sacred Attribute in our hearts.";
  } catch (error) {
    console.error("Failed to generate Asma al-Husna contemplation:", error);
    throw error;
  }
}




