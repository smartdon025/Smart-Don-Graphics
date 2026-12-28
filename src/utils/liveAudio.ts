// Raw 16-bit PCM little-endian audio helpers for Gemini Live API (16kHz input / 24kHz output)

export function float32ToPcm16Base64(float32: Float32Array, inputSampleRate = 16000): string {
  // Resample linearly if browser hardware forced a sample rate different from 16kHz
  let samples = float32;
  if (inputSampleRate !== 16000 && inputSampleRate > 0) {
    const ratio = inputSampleRate / 16000;
    const targetLength = Math.max(1, Math.floor(float32.length / ratio));
    const resampled = new Float32Array(targetLength);
    for (let i = 0; i < targetLength; i++) {
      const idx = i * ratio;
      const low = Math.floor(idx);
      const high = Math.min(float32.length - 1, low + 1);
      const frac = idx - low;
      resampled[i] = float32[low] * (1 - frac) + float32[high] * frac;
    }
    samples = resampled;
  }

  const buffer = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function decodePcm24kHzToAudioBuffer(
  audioCtx: AudioContext,
  base64Pcm: string,
): AudioBuffer {
  const binary = atob(base64Pcm);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const sampleCount = Math.floor(byteLength / 2);
  const audioBuffer = audioCtx.createBuffer(1, Math.max(1, sampleCount), 24000);
  const channelData = audioBuffer.getChannelData(0);
  const view = new DataView(bytes.buffer);

  for (let i = 0; i < sampleCount; i++) {
    channelData[i] = view.getInt16(i * 2, true) / 32768;
  }
  return audioBuffer;
}
