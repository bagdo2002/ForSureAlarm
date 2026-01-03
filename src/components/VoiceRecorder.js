import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Alert, Animated } from 'react-native';
import { 
  useAudioRecorder, 
  useAudioRecorderState, 
  RecordingPresets, 
  useAudioPlayer,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { styles } from '../styles';

/**
 * Voice recorder component for recording custom alarm sounds
 * @param {Object} props
 * @param {Function} props.onRecordingComplete - Callback with recorded audio URI
 * @param {Function} props.onClose - Callback to close recorder
 */
export function VoiceRecorder({ onRecordingComplete, onClose }) {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [savedRecordingUri, setSavedRecordingUri] = useState(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  // Use the expo-audio recorder hook
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);
  
  // Player for playback preview
  const player = useAudioPlayer(savedRecordingUri || '');

  // Request microphone permission on mount
  useEffect(() => {
    requestPermission();
  }, []);

  // Update duration from recorder state
  useEffect(() => {
    if (recorderState.isRecording) {
      setRecordingDuration(Math.floor(recorderState.durationMillis / 1000));
    }
  }, [recorderState.durationMillis, recorderState.isRecording]);

  // Pulsing animation when recording
  useEffect(() => {
    if (recorderState.isRecording) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [recorderState.isRecording]);

  const requestPermission = async () => {
    try {
      const status = await requestRecordingPermissionsAsync();
      setPermissionGranted(status.granted);
      if (!status.granted) {
        Alert.alert(
          'Permission Required',
          'Microphone permission is required to record audio.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error requesting permission:', error);
      Alert.alert('Error', 'Failed to request microphone permission');
    }
  };

  const startRecording = async () => {
    if (!permissionGranted) {
      await requestPermission();
      if (!permissionGranted) return;
    }

    try {
      // Configure audio mode for recording - MUST enable allowsRecording
      await setAudioModeAsync({
        allowsRecording: true,  // Required for recording on iOS
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
      });

      console.log('Starting recording...');
      
      // Prepare and start recording
      await recorder.prepareToRecordAsync();
      recorder.record();
      
      setSavedRecordingUri(null);
      setRecordingDuration(0);
      
      console.log('Recording started');
    } catch (error) {
      console.error('Error starting recording:', error);
      Alert.alert('Error', 'Failed to start recording: ' + error.message);
    }
  };

  const stopRecording = async () => {
    if (!recorderState.isRecording) return;

    try {
      console.log('Stopping recording...');
      
      // Stop recording
      await recorder.stop();
      
      // Get the URI from the recorder
      const uri = recorder.uri;
      console.log('Recording stopped, URI:', uri);
      
      if (uri) {
        // Copy to a permanent location
        const timestamp = Date.now();
        const filename = `custom_recording_${timestamp}.m4a`;
        const permanentUri = `${FileSystem.documentDirectory}${filename}`;
        
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'VoiceRecorder.js:135',message:'Before copying recording',data:{tempUri:uri,permanentUri,filename},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H4'})}).catch(()=>{});
        // #endregion
        await FileSystem.copyAsync({
          from: uri,
          to: permanentUri,
        });
        
        const fileInfo = await FileSystem.getInfoAsync(permanentUri);
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'VoiceRecorder.js:145',message:'After copying recording',data:{permanentUri,exists:fileInfo.exists,size:fileInfo.size},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H4'})}).catch(()=>{});
        // #endregion
        
        setSavedRecordingUri(permanentUri);
        setRecordingDuration(Math.floor(recorderState.durationMillis / 1000));
        console.log('Recording saved to:', permanentUri);
      }
      
      // Reset audio mode for playback - disable recording mode
      await setAudioModeAsync({
        allowsRecording: false,  // Disable recording mode
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        shouldRouteThroughEarpiece: false,
      });
    } catch (error) {
      console.error('Error stopping recording:', error);
      Alert.alert('Error', 'Failed to stop recording: ' + error.message);
    }
  };

  const playRecording = () => {
    if (savedRecordingUri && player) {
      try {
        player.play();
      } catch (error) {
        console.error('Error playing recording:', error);
      }
    }
  };

  const stopPlayback = () => {
    if (player) {
      try {
        player.pause();
      } catch (error) {
        console.error('Error stopping playback:', error);
      }
    }
  };

  const useRecording = () => {
    if (savedRecordingUri) {
      onRecordingComplete(savedRecordingUri);
    }
  };

  const deleteRecording = async () => {
    if (savedRecordingUri) {
      try {
        await FileSystem.deleteAsync(savedRecordingUri, { idempotent: true });
        setSavedRecordingUri(null);
        setRecordingDuration(0);
      } catch (error) {
        console.error('Error deleting recording:', error);
      }
    }
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const isRecording = recorderState.isRecording;

  return (
    <View style={styles.recorderContainer}>
      <Text style={styles.recorderTitle}>
        {isRecording ? 'Recording...' : savedRecordingUri ? 'Recording Ready' : 'Tap to Record'}
      </Text>
      
      <View style={styles.recorderControls}>
        <Animated.View style={{ transform: [{ scale: isRecording ? pulseAnim : 1 }] }}>
          <TouchableOpacity
            style={[
              styles.recordButton,
              isRecording && styles.recordButtonRecording,
            ]}
            onPress={isRecording ? stopRecording : startRecording}
          >
            <Text style={styles.recordButtonIcon}>
              {isRecording ? '⏹' : '🎤'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
      
      {/* Recording indicator */}
      {isRecording && (
        <View style={styles.recordingIndicator}>
          <View style={styles.recordingDot} />
          <Text style={styles.recordingTime}>{formatDuration(recordingDuration)}</Text>
        </View>
      )}
      
      {/* Playback controls */}
      {savedRecordingUri && !isRecording && (
        <>
          <Text style={[styles.recorderTitle, { marginTop: 12 }]}>
            Duration: {formatDuration(recordingDuration)}
          </Text>
          
          <View style={styles.playbackControls}>
            <TouchableOpacity
              style={styles.smallButton}
              onPress={playRecording}
            >
              <Text style={styles.smallButtonText}>▶ Play</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.smallButton}
              onPress={stopPlayback}
            >
              <Text style={styles.smallButtonText}>⏹ Stop</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.smallButton, styles.deleteButton]}
              onPress={deleteRecording}
            >
              <Text style={styles.smallButtonText}>🗑 Delete</Text>
            </TouchableOpacity>
          </View>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.useRecordingButton]}
            onPress={useRecording}
          >
            <Text style={styles.actionButtonText}>Use This Recording</Text>
          </TouchableOpacity>
        </>
      )}
      
      {/* Close button */}
      <TouchableOpacity
        style={[styles.actionButton, styles.cancelButton, { marginTop: 16 }]}
        onPress={onClose}
      >
        <Text style={styles.actionButtonText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

export default VoiceRecorder;
