# RingToneAlarm

A high-intensity alarm clock app for Expo (React Native) that wakes users up using personalized ElevenLabs AI voice commands.

## Features

- **AI-Powered Voice Alarms**: Generate custom alarm messages using ElevenLabs text-to-speech
- **Multiple Voice Characters**: Choose from Navy Seal, Drill Sergeant, Motivational Coach, and more
- **Scheduled Alarms**: Set alarms for specific times with notifications
- **Audio Playback**: High-quality MP3 audio playback with looping support
- **Test Mode**: Preview your alarm before setting it

## Tech Stack

- **Framework**: Expo SDK 52+ (React Native)
- **Navigation**: Expo Router
- **Audio**: expo-av for playback, expo-file-system for storage
- **Notifications**: expo-notifications for alarm scheduling
- **Language**: English (US) only

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure ElevenLabs API Key

1. Get your ElevenLabs API key from [ElevenLabs](https://elevenlabs.io/)
2. Open `services/elevenLabs.js`
3. Replace `'YOUR_API_KEY_HERE'` with your actual API key:

```javascript
const ELEVENLABS_API_KEY = 'your-actual-api-key-here'.trim();
```

### 3. Configure Voice IDs (Optional)

The app comes with example voice IDs. To use your own ElevenLabs voices:

1. Get voice IDs from your ElevenLabs account
2. Update the `VOICE_IDS` object in `services/elevenLabs.js`:

```javascript
const VOICE_IDS = {
  'Navy Seal': 'your-voice-id-here',
  'Drill Sergeant': 'your-voice-id-here',
  // ... etc
};
```

### 4. Run the App

```bash
# Start the Expo development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## Usage

1. **Set Alarm Time**: Tap the time display to pick your alarm time
2. **Choose Voice**: Select a voice character from the horizontal scroll
3. **Enter Message**: Tap the message box to enter your custom alarm text
4. **Generate Audio**: Tap "Generate Audio" to create the MP3 file
5. **Test (Optional)**: Tap "Test Alarm" to preview the audio
6. **Set Alarm**: Tap "Set Alarm" to schedule the alarm
7. **Cancel**: Tap "Cancel Alarm" to stop an active alarm

## Project Structure

```
RingToneAlarm/
├── app/
│   ├── _layout.js      # Root layout with navigation
│   └── index.js        # Main alarm screen
├── services/
│   └── elevenLabs.js   # ElevenLabs API integration
├── polyfills.js        # Buffer polyfill for React Native
├── package.json        # Dependencies
└── app.json           # Expo configuration
```

## Permissions

The app requires the following permissions:
- **Audio**: For playing alarm sounds
- **Notifications**: For scheduling alarm notifications

These permissions are requested automatically when you first use the app.

## Notes

- Audio files are stored in the app's cache directory
- Alarms scheduled for past times will automatically be set for the next day
- The app uses the `eleven_multilingual_v2` model with high stability and similarity settings
- All audio is generated on-demand and cached locally

## Troubleshooting

### API Key Errors
- Ensure your API key is correctly set in `services/elevenLabs.js`
- Make sure there are no extra spaces (the `.trim()` handles this)
- Verify your ElevenLabs account has sufficient credits

### Audio Playback Issues
- Check that audio permissions are granted
- Ensure the device volume is not muted
- Try generating a new audio file

### Alarm Not Triggering
- Check notification permissions are granted
- Ensure the device is not in Do Not Disturb mode
- Verify the alarm time is set correctly

## License

Private project - All rights reserved

