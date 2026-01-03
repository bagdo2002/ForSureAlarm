import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { styles } from '../styles';

/**
 * Audio generation and preview controls
 * @param {Object} props
 * @param {boolean} props.isGenerating - Whether audio is being generated
 * @param {boolean} props.hasAudio - Whether audio has been generated
 * @param {Function} props.onGenerate - Callback to generate audio
 * @param {Function} props.onPlay - Callback to play preview
 * @param {Function} props.onStop - Callback to stop preview
 * @param {boolean} props.showGenerateButton - Whether to show generate button (false when using recording)
 */
export function AudioControls({ 
  isGenerating, 
  hasAudio, 
  onGenerate, 
  onPlay, 
  onStop,
  showGenerateButton = true,
}) {
  return (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>3</Text>
        </View>
        <Text style={styles.stepTitle}>Generate Audio</Text>
      </View>
      
      {showGenerateButton && (
        <TouchableOpacity
          style={[
            styles.actionButton, 
            styles.generateButton, 
            isGenerating && styles.actionButtonDisabled
          ]}
          onPress={onGenerate}
          disabled={isGenerating}
        >
          <Text style={styles.actionButtonText}>
            {isGenerating ? 'Generating...' : 'Generate Audio'}
          </Text>
        </TouchableOpacity>
      )}
      
      {hasAudio && (
        <View style={styles.previewButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.previewButton]}
            onPress={onPlay}
          >
            <Text style={styles.actionButtonText}>Play Preview</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.stopButton]}
            onPress={onStop}
          >
            <Text style={styles.actionButtonText}>Stop</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default AudioControls;

