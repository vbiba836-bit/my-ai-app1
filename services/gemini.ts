
import { GoogleGenAI, Modality } from "@google/genai";
import { SYSTEM_PROMPT } from "../constants";

// Use process.env.API_KEY directly as per guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Audio state management
let currentAudioContext: AudioContext | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let isPaused = false;

// Helper functions for audio decoding as per guidelines
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const getGeminiResponse = async (message: string, history: {role: 'user'|'model', text: string}[], userName: string) => {
  const personalizedPrompt = `${SYSTEM_PROMPT}\n\nОбращайся к пользователю по имени: ${userName}.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model' as const, parts: [{ text: h.text }] })),
      { role: 'user', parts: [{ text: message }] }
    ],
    config: {
      systemInstruction: personalizedPrompt,
      temperature: 0.7,
    },
  });
  return response.text;
};

export const getSaintLifeDetails = async (saintName: string) => {
  const prompt = `Расскажи подробное житие святого: ${saintName}. Напиши глубоко, душевно, с важными датами и духовными наставлениями. Используй православные источники.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction: "Ты — православный агиограф. Пиши возвышенно, но доступно."
    }
  });
  return response.text;
};

export const getDailyQuote = async () => {
  const prompt = `Дай "Цитату дня" из Евангелия или Псалтири с кратким православным толкованием и мыслью для размышления. Формат JSON: { "verse": "текст", "reference": "книга глава:стих", "interpretation": "суть", "thought": "вопрос для размышления" }`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { responseMimeType: "application/json" }
  });
  return JSON.parse(response.text || '{}');
};

export const stopAudio = () => {
  if (currentSource) {
    try { currentSource.stop(); } catch (e) {}
    currentSource = null;
  }
  if (currentAudioContext) {
    currentAudioContext.close();
    currentAudioContext = null;
  }
  isPaused = false;
};

export const togglePauseAudio = () => {
  if (!currentAudioContext) return false;
  
  if (isPaused) {
    currentAudioContext.resume();
    isPaused = false;
  } else {
    currentAudioContext.suspend();
    isPaused = true;
  }
  return isPaused;
};

export const speakText = async (text: string, gender: 'MALE' | 'FEMALE') => {
  try {
    stopAudio();
    const voiceName = gender === 'MALE' ? 'Kore' : 'Puck';
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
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
    if (base64Audio) {
      currentAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        currentAudioContext,
        24000,
        1,
      );

      currentSource = currentAudioContext.createBufferSource();
      currentSource.buffer = audioBuffer;
      currentSource.connect(currentAudioContext.destination);
      currentSource.onended = () => {
        if (!isPaused) stopAudio();
      };
      currentSource.start(0);
      return true;
    }
  } catch (error) {
    console.error("TTS Error:", error);
    return false;
  }
};
