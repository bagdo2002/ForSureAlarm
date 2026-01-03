// Voice configuration for the app
// This provides UI-friendly voice metadata

export const VOICE_CATEGORIES = {
  Motivational: {
    icon: '💪',
    description: 'Get pumped up',
    voices: ['Navy Seal', 'Drill Sergeant', 'Motivational Coach', 'Military Commander', 'Fitness Trainer'],
  },
  Female: {
    icon: '👩',
    description: 'Female voices',
    voices: ['Rachel', 'Bella', 'Elli', 'Domi', 'Sarah'],
  },
  Male: {
    icon: '👨',
    description: 'Male voices',
    voices: ['Adam', 'Antoni', 'Josh', 'Arnold', 'Sam'],
  },
  Characters: {
    icon: '🎭',
    description: 'Character voices',
    voices: ['Narrator', 'Announcer', 'Calm Coach', 'News Anchor', 'Meditation Guide'],
  },
  Accents: {
    icon: '🌍',
    description: 'Different accents',
    voices: ['British Gentleman', 'Australian', 'American Deep'],
  },
};

// Default voice
export const DEFAULT_VOICE = 'Navy Seal';

// Special option for custom recording
export const CUSTOM_RECORDING_OPTION = '🎤 Record Your Own';

// Get all voices as a flat array
export const getAllVoices = () => {
  const voices = [];
  Object.values(VOICE_CATEGORIES).forEach(category => {
    voices.push(...category.voices);
  });
  return voices;
};

// Get category for a voice
export const getVoiceCategory = (voiceName) => {
  for (const [categoryName, category] of Object.entries(VOICE_CATEGORIES)) {
    if (category.voices.includes(voiceName)) {
      return categoryName;
    }
  }
  return null;
};

// Get voices grouped for display
export const getVoicesForDisplay = () => {
  const result = [];
  
  // Add custom recording option first
  result.push({
    type: 'custom',
    label: CUSTOM_RECORDING_OPTION,
    isCustom: true,
  });
  
  // Add all voices by category
  Object.entries(VOICE_CATEGORIES).forEach(([categoryName, category]) => {
    category.voices.forEach(voice => {
      result.push({
        type: 'voice',
        label: voice,
        category: categoryName,
        icon: category.icon,
        isCustom: false,
      });
    });
  });
  
  return result;
};

