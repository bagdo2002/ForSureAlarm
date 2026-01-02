// Polyfill for Buffer (needed for ElevenLabs service)
import { Buffer } from 'buffer';

global.Buffer = Buffer;

