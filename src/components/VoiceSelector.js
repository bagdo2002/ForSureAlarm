import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { styles } from '../styles';
import { CUSTOM_RECORDING_OPTION } from '../config/voices';

/**
 * Voice selector component with horizontal scroll
 * @param {Object} props
 * @param {string[]} props.voices - Array of available voice names
 * @param {string} props.selectedVoice - Currently selected voice
 * @param {Function} props.onSelectVoice - Callback when voice is selected
 * @param {Function} props.onRecordPress - Callback when record option is pressed
 * @param {boolean} props.showRecordOption - Whether to show record your own option
 */
export function VoiceSelector({ 
  voices, 
  selectedVoice, 
  onSelectVoice,
  onRecordPress,
  showRecordOption = true,
}) {
  return (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>1</Text>
        </View>
        <Text style={styles.stepTitle}>Choose Voice Character</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.voiceScroll}>
        {/* Record Your Own option */}
        {showRecordOption && (
          <TouchableOpacity
            style={[
              styles.voiceButton,
              styles.voiceButtonRecord,
            ]}
            onPress={onRecordPress}
          >
            <Text style={[styles.voiceButtonText, styles.voiceButtonRecordText]}>
              {CUSTOM_RECORDING_OPTION}
            </Text>
          </TouchableOpacity>
        )}
        
        {/* Voice options */}
        {voices.map((voice) => (
          <TouchableOpacity
            key={voice}
            style={[
              styles.voiceButton,
              selectedVoice === voice && styles.voiceButtonActive,
            ]}
            onPress={() => onSelectVoice(voice)}
          >
            <Text
              style={[
                styles.voiceButtonText,
                selectedVoice === voice && styles.voiceButtonTextActive,
              ]}
            >
              {voice}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

export default VoiceSelector;

