import React from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import { styles } from '../styles';

/**
 * Full-screen alarm overlay that requires walking to dismiss
 * @param {Object} props
 * @param {boolean} props.visible - Whether overlay is visible
 * @param {string} props.messageText - Message to display
 * @param {number} props.currentSteps - Current step count
 * @param {number} props.targetSteps - Target step count
 * @param {number} props.progress - Progress percentage (0-100)
 * @param {boolean} props.isPedometerAvailable - Whether pedometer is available
 */
export function AlarmOverlay({ 
  visible, 
  messageText, 
  currentSteps = 0, 
  targetSteps = 20, 
  progress = 0,
  isPedometerAvailable = true 
}) {
  const currentTime = new Date().toLocaleTimeString('en-US', { 
    hour: '2-digit', 
    minute: '2-digit',
    hour12: true 
  });

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={() => {
        // Prevent back button from closing - user MUST walk
        console.log('Back button pressed - alarm cannot be dismissed without walking');
      }}
      statusBarTranslucent={true}
    >
      <View style={styles.alarmOverlay}>
        <View style={styles.alarmOverlayContent}>
          <Text style={styles.alarmOverlayIcon}>⏰</Text>
          <Text style={styles.alarmOverlayTitle}>ALARM!</Text>
          <Text style={styles.alarmOverlayMessage}>
            {messageText || 'Time to wake up!'}
          </Text>
          <Text style={styles.alarmOverlayTime}>
            {currentTime}
          </Text>
          
          {/* Step Counter Section */}
          {isPedometerAvailable ? (
            <View style={localStyles.stepCounterContainer}>
              <Text style={localStyles.stepCounterTitle}>
                Walk to stop the alarm
              </Text>
              
              {/* Circular Progress Indicator */}
              <View style={localStyles.progressCircle}>
                <View style={localStyles.progressCircleInner}>
                  <Text style={localStyles.stepsText}>
                    {currentSteps}
                  </Text>
                  <Text style={localStyles.stepsLabel}>
                    / {targetSteps}
                  </Text>
                </View>
                {/* Progress Ring */}
                <View style={[
                  localStyles.progressRing,
                  { 
                    borderColor: progress >= 100 ? '#4CAF50' : '#ff4444',
                    borderTopWidth: 8,
                    borderRightWidth: progress >= 25 ? 8 : 0,
                    borderBottomWidth: progress >= 50 ? 8 : 0,
                    borderLeftWidth: progress >= 75 ? 8 : 0,
                  }
                ]} />
              </View>

              {/* Progress Bar */}
              <View style={localStyles.progressBarContainer}>
                <View 
                  style={[
                    localStyles.progressBarFill, 
                    { width: `${progress}%` }
                  ]} 
                />
              </View>
              
              <Text style={localStyles.stepCounterHint}>
                {progress >= 100 
                  ? '🎉 Great! Alarm stopping...' 
                  : `${targetSteps - currentSteps} more steps to go!`
                }
              </Text>
            </View>
          ) : (
            <View style={localStyles.stepCounterContainer}>
              <Text style={localStyles.noPedometerText}>
                ⚠️ Pedometer not available
              </Text>
              <Text style={localStyles.noPedometerHint}>
                This device doesn't support step counting
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

// Local styles specific to this component
const localStyles = StyleSheet.create({
  stepCounterContainer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 20,
  },
  stepCounterTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 30,
    textAlign: 'center',
  },
  progressCircle: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    position: 'relative',
  },
  progressCircleInner: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: '#2a2a3e',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  progressRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 0,
    borderColor: 'transparent',
    transform: [{ rotate: '-90deg' }],
  },
  stepsText: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  stepsLabel: {
    fontSize: 20,
    color: '#888888',
    marginTop: 4,
  },
  progressBarContainer: {
    width: '80%',
    height: 12,
    backgroundColor: '#2a2a3e',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#ff4444',
    borderRadius: 6,
  },
  stepCounterHint: {
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
    marginTop: 10,
  },
  noPedometerText: {
    fontSize: 24,
    color: '#ffcc00',
    textAlign: 'center',
    marginBottom: 10,
  },
  noPedometerHint: {
    fontSize: 16,
    color: '#888888',
    textAlign: 'center',
  },
});

export default AlarmOverlay;

