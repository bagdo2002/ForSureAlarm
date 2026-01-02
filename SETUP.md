# Quick Setup Guide

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Configure ElevenLabs API Key

1. Open `services/elevenLabs.js`
2. Find this line:
   ```javascript
   const ELEVENLABS_API_KEY = 'YOUR_API_KEY_HERE'.trim();
   ```
3. Replace `'YOUR_API_KEY_HERE'` with your actual ElevenLabs API key
4. Save the file

## Step 3: (Optional) Update Voice IDs

The app includes example voice IDs. To use your own:

1. Log into your ElevenLabs account
2. Go to Voice Library
3. Copy the Voice IDs for your voices
4. Update the `VOICE_IDS` object in `services/elevenLabs.js`

## Step 4: Run the App

```bash
npm start
```

Then press `i` for iOS simulator or `a` for Android emulator.

## Step 5: Add Assets (Optional)

The app will work without assets, but for production you should add:
- `assets/icon.png` (1024x1024)
- `assets/splash.png` (1284x2778)
- `assets/adaptive-icon.png` (1024x1024)
- `assets/favicon.png` (48x48)
- `assets/notification-icon.png` (96x96)

See `assets/README.md` for details.

## Troubleshooting

### "API key is not configured" error
- Make sure you've replaced `YOUR_API_KEY_HERE` in `services/elevenLabs.js`
- Check for any extra spaces (the `.trim()` should handle this)

### Audio generation fails
- Verify your ElevenLabs account has credits
- Check your internet connection
- Ensure the API key is valid

### App won't start
- Make sure you've run `npm install`
- Try clearing the cache: `npx expo start -c`
- Check that you're using Node.js 16+ and npm 8+

