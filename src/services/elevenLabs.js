import * as FileSystem from "expo-file-system/legacy";
import { Buffer } from "buffer";

// ⚠️ DO NOT SHIP THIS IN PRODUCTION
const ELEVENLABS_API_KEY =
  "sk_8cde4db03e149b00edaf9e886c9d0dc4d5d1205e0b5bd14a".trim();

const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1/text-to-speech";

/**
 * REAL voices (sound)
 */
const VOICE_IDS = {
  Adam: "pNInz6obpgDQGcFmaJgB",
  Rachel: "21m00Tcm4TlvDq8ikWAM",
  Antoni: "ErXwobaYiN019PkySvjV",
};

/**
 * PERSONAS (display names → prompt + default voice)
 */
export const PERSONAS = {
  "Navy SEAL": {
    prompt:
      "You are a ruthless Navy SEAL drill instructor. Short sentences. Loud. No comfort. Maximum intensity.",
    defaultVoice: "Adam",
  },
  "Drill Sergeant": {
    prompt:
      "You are an aggressive military drill sergeant. Shouting commands. Zero tolerance.",
    defaultVoice: "Adam",
  },
  "Yoga Instructor": {
    prompt:
      "You are a calm yoga instructor. Slow pace. Soothing. Encourage deep breathing.",
    defaultVoice: "Rachel",
  },
  "Motivational Coach": {
    prompt:
      "You are a high-energy motivational coach. Confident. Inspiring. Powerful.",
    defaultVoice: "Antoni",
  },
  "Calm Wake Up": {
    prompt: "You are a gentle morning guide. Soft tone. Friendly. Reassuring.",
    defaultVoice: "Rachel",
  },
};

/**
 * TEXT → SPEECH
 * @param text - message
 * @param persona - persona name (e.g., "Navy SEAL")
 * @param voice - optional override voice
 */
export async function textToSpeech(
  text,
  { persona = "Navy SEAL", voice } = {}
) {
  try {
    if (!PERSONAS[persona]) {
      throw new Error(
        `Invalid persona "${persona}". Available: ${Object.keys(PERSONAS).join(
          ", "
        )}`
      );
    }

    // Use default voice for persona if none specified
    const selectedVoice = voice || PERSONAS[persona].defaultVoice;

    if (!VOICE_IDS[selectedVoice]) {
      throw new Error(
        `Invalid voice "${selectedVoice}". Available: ${Object.keys(
          VOICE_IDS
        ).join(", ")}`
      );
    }

    const finalText = `${PERSONAS[persona].prompt}\n\n${text}`;

    const response = await fetch(
      `${ELEVENLABS_API_URL}/${VOICE_IDS[selectedVoice]}`,
      {
        method: "POST",
        headers: {
          Accept: "audio/mpeg",
          "Content-Type": "application/json",
          "xi-api-key": ELEVENLABS_API_KEY,
        },
        body: JSON.stringify({
          text: finalText,
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.75,
            similarity_boost: 0.75,
            style: 0.0,
            use_speaker_boost: true,
          },
        }),
      }
    );

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`ElevenLabs error ${response.status}: ${err}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64Audio = Buffer.from(arrayBuffer).toString("base64");

    const filename = `alarm_${selectedVoice}_${persona.replace(
      /\s+/g,
      "_"
    )}_${Date.now()}.mp3`;
    const fileUri = `${FileSystem.cacheDirectory}${filename}`;

    await FileSystem.writeAsStringAsync(fileUri, base64Audio, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return fileUri;
  } catch (err) {
    console.error("[textToSpeech]", err);
    throw err;
  }
}

/**
 * Helpers
 */
export function getAvailablePersonas() {
  return Object.keys(PERSONAS); // UI shows only persona names
}

export function getAvailableVoices() {
  return Object.keys(VOICE_IDS);
}

export function isValidPersona(persona) {
  return persona in PERSONAS;
}

export function isValidVoice(voice) {
  return voice in VOICE_IDS;
}
