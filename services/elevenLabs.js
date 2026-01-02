import * as FileSystem from 'expo-file-system/legacy';
import { Buffer } from 'buffer';

// Hardcoded API key - ensure it's trimmed to avoid whitespace 401 errors
const ELEVENLABS_API_KEY = 'sk_8cde4db03e149b00edaf9e886c9d0dc4d5d1205e0b5bd14a'.trim();

// Voice ID mappings for different character types
const VOICE_IDS = {
  'Navy Seal': '21m00Tcm4TlvDq8ikWAM', // Example voice ID - replace with actual
  'Drill Sergeant': 'pNInz6obpgDQGcFmaJgB', // Example voice ID - replace with actual
  'Motivational Coach': 'EXAVITQu4vr4xnSDxMaL', // Example voice ID - replace with actual
  'Military Commander': 'VR6AewLTigWG4xSOukaG', // Example voice ID - replace with actual
  'Fitness Trainer': 'ThT5KcBeYPX3keUQqHPh', // Example voice ID - replace with actual
};

const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1/text-to-speech';

/**
 * Converts text to speech using ElevenLabs API and saves it as an MP3 file
 * @param {string} text - The text to convert to speech
 * @param {string} voiceName - The name of the voice character (e.g., 'Navy Seal', 'Drill Sergeant')
 * @returns {Promise<string>} - The local file URI of the saved audio file
 */
export async function textToSpeech(text, voiceName = 'Navy Seal') {
  try {
    const voiceId = VOICE_IDS[voiceName];
    
    if (!voiceId) {
      throw new Error(`Voice "${voiceName}" not found. Available voices: ${Object.keys(VOICE_IDS).join(', ')}`);
    }

    if (!ELEVENLABS_API_KEY || ELEVENLABS_API_KEY === 'YOUR_API_KEY_HERE') {
      throw new Error('ElevenLabs API key is not configured. Please set your API key in services/elevenLabs.js');
    }

    // Prepare the request body
    const requestBody = {
      text: text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: 0.75,
        similarity_boost: 0.75,
        style: 0.0,
        use_speaker_boost: true,
      },
    };

    // Make the API request
    const response = await fetch(`${ELEVENLABS_API_URL}/${voiceId}`, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': ELEVENLABS_API_KEY,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ElevenLabs API error: ${response.status} - ${errorText}`);
    }

    // Get the audio data as ArrayBuffer
    const arrayBuffer = await response.arrayBuffer();
    
    // Convert ArrayBuffer to Base64
    const base64String = Buffer.from(arrayBuffer).toString('base64');

    // Generate a unique filename based on text hash and voice
    const timestamp = Date.now();
    const filename = `alarm_${voiceName.replace(/\s+/g, '_')}_${timestamp}.mp3`;
    const fileUri = `${FileSystem.cacheDirectory}${filename}`;

    // Write the Base64 data to file system
    // Using legacy API which supports EncodingType enum
    await FileSystem.writeAsStringAsync(fileUri, base64String, {
      encoding: FileSystem.EncodingType.Base64,
    });

    console.log(`Audio file saved to: ${fileUri}`);
    return fileUri;
  } catch (error) {
    console.error('Error in textToSpeech:', error);
    throw error;
  }
}

/**
 * Get list of available voice names
 * @returns {string[]} - Array of available voice names
 */
export function getAvailableVoices() {
  return Object.keys(VOICE_IDS);
}

/**
 * Check if a voice name is valid
 * @param {string} voiceName - The voice name to check
 * @returns {boolean} - True if the voice exists
 */
export function isValidVoice(voiceName) {
  return voiceName in VOICE_IDS;
}

