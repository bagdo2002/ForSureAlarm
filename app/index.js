import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useAudioPlayer, AudioSource } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { AppState } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { textToSpeech, getAvailableVoices } from '../services/elevenLabs';

// Configure notification handler for foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Define background notification task for when app is closed
const BACKGROUND_NOTIFICATION_TASK = 'BACKGROUND_NOTIFICATION_TASK';

TaskManager.defineTask(BACKGROUND_NOTIFICATION_TASK, ({ data, error, executionInfo }) => {
  if (error) {
    console.error('Background notification task error:', error);
    return;
  }
  
  if (data) {
    const { notification } = data;
    const audioUri = notification?.request?.content?.data?.audioUri;
    
    if (audioUri) {
      console.log('Background notification received, audio URI:', audioUri);
      // The audio will be played when the app opens via the notification response listener
      // For now, we just log it - the actual playback happens when user opens the app
    }
  }
});

// Register the background task
Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK);

export default function HomeScreen() {
  const [selectedVoice, setSelectedVoice] = useState('Navy Seal');
  const [messageText, setMessageText] = useState('Hello, this is your custom ringtone!');
  const [audioUri, setAudioUri] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showTextModal, setShowTextModal] = useState(false);
  const [tempMessageText, setTempMessageText] = useState('');
  const [alarmDate, setAlarmDate] = useState(new Date(Date.now() + 3600000)); // Default: 1 hour from now
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showSecondsPicker, setShowSecondsPicker] = useState(false);
  const [alarmSeconds, setAlarmSeconds] = useState(new Date(Date.now() + 3600000).getSeconds()); // Initialize with current seconds
  const [pickerMode, setPickerMode] = useState('datetime'); // 'date', 'time', or 'datetime'
  const [scheduledAlarm, setScheduledAlarm] = useState(null);
  const [notificationListener, setNotificationListener] = useState(null);
  const [responseListener, setResponseListener] = useState(null);
  const [alarmAudioUri, setAlarmAudioUri] = useState(null);
  const loopIntervalRef = React.useRef(null);
  const isPlayingRef = React.useRef(false);
  
  const player = useAudioPlayer(audioUri || '');
  // Only create alarm player when we have a URI
  const alarmPlayer = useAudioPlayer(alarmAudioUri || '');

  const availableVoices = getAvailableVoices();

  useEffect(() => {
    // Request notification permissions
    registerForPushNotificationsAsync();

    // Set up notification listeners
    const notificationSubscription = Notifications.addNotificationReceivedListener(notification => {
      // When notification is received, play the alarm sound
      console.log('Notification received:', notification);
      const notificationAudioUri = notification.request.content.data?.audioUri;
      console.log('Notification audio URI:', notificationAudioUri);
      if (notificationAudioUri) {
        console.log('Setting alarm audio URI to:', notificationAudioUri);
        setAlarmAudioUri(notificationAudioUri);
      } else {
        console.warn('No audio URI found in notification data');
      }
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      // When user taps the notification (or app opens from closed state), play the alarm sound
      console.log('Notification response received:', response);
      const notificationAudioUri = response.notification.request.content.data?.audioUri;
      console.log('Response audio URI:', notificationAudioUri);
      if (notificationAudioUri) {
        console.log('Setting alarm audio URI from response to:', notificationAudioUri);
        // Set the audio URI which will trigger playback
        setAlarmAudioUri(notificationAudioUri);
      } else {
        console.warn('No audio URI found in notification response data');
      }
    });
    
    // Also handle app state changes - if app comes to foreground and alarm is playing
    const handleAppStateChange = (nextAppState) => {
      if (nextAppState === 'active') {
        // App came to foreground - check if there's a pending alarm
        // This handles the case when app was closed and user opens it via notification
        console.log('App came to foreground');
      }
    };
    
    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    setNotificationListener(notificationSubscription);
    setResponseListener(responseSubscription);

    return () => {
      if (notificationSubscription) notificationSubscription.remove();
      if (responseSubscription) responseSubscription.remove();
      if (appStateSubscription) appStateSubscription.remove();
    };
  }, []);

  // Play alarm sound when alarmAudioUri is set - with continuous looping
  useEffect(() => {
    if (alarmAudioUri && alarmPlayer) {
      isPlayingRef.current = true;
      let lastPlayTime = 0;
      
      const playAlarm = async () => {
        try {
          console.log('Playing alarm sound from:', alarmAudioUri);
          // Check if file exists
          const fileInfo = await FileSystem.getInfoAsync(alarmAudioUri);
          if (!fileInfo.exists) {
            console.error('Alarm audio file does not exist:', alarmAudioUri);
            Alert.alert('Error', 'Alarm audio file not found');
            return;
          }
          
          console.log('File exists, preparing to play...');
          
          // Function to play/restart the alarm - always restart from beginning
          const playSound = async () => {
            if (!isPlayingRef.current) return;
            try {
              // Always seek to beginning before playing to ensure it loops
              try {
                await alarmPlayer.seekTo(0);
              } catch (seekError) {
                // If seek fails, just continue - play() might reset it
                console.log('Seek not available, continuing with play');
              }
              
              await alarmPlayer.play();
              lastPlayTime = Date.now();
              console.log('Alarm playing/restarted at', new Date().toLocaleTimeString());
            } catch (playError) {
              console.error('Error playing sound:', playError);
              // Retry after a short delay
              setTimeout(() => {
                if (isPlayingRef.current) {
                  playSound();
                }
              }, 100);
            }
          };
          
          // Start initial playback
          await playSound();
          console.log('Alarm sound started - will loop continuously until stopped');
          
          // Clear any existing interval
          if (loopIntervalRef.current) {
            clearInterval(loopIntervalRef.current);
          }
          
          // Get audio duration to estimate when to restart
          let audioDuration = 5000; // Default 5 seconds if we can't determine
          try {
            const status = alarmPlayer.status;
            if (status && status.duration) {
              audioDuration = status.duration * 1000; // Convert to milliseconds
              console.log('Audio duration detected:', audioDuration, 'ms');
            }
          } catch (e) {
            console.log('Could not get duration, using default');
          }
          
          // Set up interval to restart playback based on duration
          // Restart slightly before the end to ensure seamless looping
          const restartInterval = Math.max(100, audioDuration - 100);
          console.log('Setting restart interval to:', restartInterval, 'ms');
          
          loopIntervalRef.current = setInterval(async () => {
            if (!isPlayingRef.current) {
              return;
            }
            
            try {
              console.log('Restarting playback for continuous loop');
              await playSound();
            } catch (e) {
              console.error('Error in restart interval:', e);
              // Retry
              setTimeout(() => {
                if (isPlayingRef.current) {
                  playSound();
                }
              }, 100);
            }
          }, restartInterval); // Restart based on audio duration
          
          // Also set up a more frequent check as backup (every 500ms)
          // This ensures playback continues even if duration-based restart fails
          const backupInterval = setInterval(async () => {
            if (!isPlayingRef.current) {
              clearInterval(backupInterval);
              return;
            }
            try {
              // Check if playing, if not restart
              try {
                const status = alarmPlayer.status;
                if (!status || !status.isPlaying) {
                  console.log('Backup check: playback stopped, restarting');
                  await playSound();
                }
              } catch (e) {
                // Status check failed, restart to be safe
                console.log('Backup check: status unavailable, restarting');
                await playSound();
              }
            } catch (e) {
              console.error('Backup restart failed:', e);
            }
          }, 500); // Check every 500ms as backup
          
          // Store backup interval for cleanup
          if (typeof loopIntervalRef.current === 'object') {
            loopIntervalRef.current.backup = backupInterval;
          } else {
            // Store both intervals
            const intervals = { main: loopIntervalRef.current, backup: backupInterval };
            loopIntervalRef.current = intervals;
          }
          
        } catch (error) {
          console.error('Error in playAlarm:', error);
          Alert.alert('Error', 'Failed to play alarm sound: ' + error.message);
        }
      };
      
      // Small delay to ensure player is ready
      const timeoutId = setTimeout(playAlarm, 200);
      
      return () => {
        clearTimeout(timeoutId);
        isPlayingRef.current = false;
        if (loopIntervalRef.current) {
          // Handle both single interval and object with multiple intervals
          if (typeof loopIntervalRef.current === 'object' && loopIntervalRef.current.main) {
            clearInterval(loopIntervalRef.current.main);
            if (loopIntervalRef.current.backup) {
              clearInterval(loopIntervalRef.current.backup);
            }
          } else if (typeof loopIntervalRef.current === 'object' && loopIntervalRef.current.backup) {
            clearInterval(loopIntervalRef.current.backup);
          } else {
            clearInterval(loopIntervalRef.current);
          }
          loopIntervalRef.current = null;
        }
        // Stop playback when cleaning up
        try {
          alarmPlayer.pause();
        } catch (e) {
          // Ignore errors
        }
      };
    } else {
      // If alarmAudioUri is cleared, stop any playing
      isPlayingRef.current = false;
      if (loopIntervalRef.current) {
        clearInterval(loopIntervalRef.current);
        loopIntervalRef.current = null;
      }
    }
  }, [alarmAudioUri, alarmPlayer]);

  const registerForPushNotificationsAsync = async () => {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      Alert.alert('Permission Required', 'Please enable notifications to set alarms.');
      return false;
    }
    
    return true;
  };

  const playAlarmSound = () => {
    if (audioUri) {
      try {
        player.play();
        // Loop the sound for alarm
        player.setIsLoopingAsync(true);
      } catch (error) {
        console.error('Error playing alarm sound:', error);
      }
    }
  };


  const generateAudio = async () => {
    if (!messageText.trim()) {
      Alert.alert('Error', 'Please enter text to convert.');
      return;
    }

    setIsGenerating(true);
    try {
      const uri = await textToSpeech(messageText, selectedVoice);
      setAudioUri(uri);
      Alert.alert('Success', 'Audio generated successfully!');
    } catch (error) {
      console.error('Error generating audio:', error);
      Alert.alert('Error', error.message || 'Failed to generate audio. Please check your API key.');
    } finally {
      setIsGenerating(false);
    }
  };

  const playPreview = () => {
    if (!audioUri) {
      Alert.alert('Error', 'Please generate audio first.');
      return;
    }

    try {
      player.play();
    } catch (error) {
      console.error('Error playing audio:', error);
      Alert.alert('Error', 'Failed to play audio.');
    }
  };

  const stopPreview = () => {
    try {
      player.pause();
    } catch (error) {
      console.error('Error stopping audio:', error);
    }
  };


  const openTextModal = () => {
    setTempMessageText(messageText);
    setShowTextModal(true);
  };

  const saveMessageText = () => {
    if (tempMessageText.trim()) {
      setMessageText(tempMessageText.trim());
    }
    setShowTextModal(false);
  };

  const formatDateTime = (date) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const alarmDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    const timeStr = date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit',
      hour12: true 
    });
    
    if (alarmDay.getTime() === today.getTime()) {
      return `Today at ${timeStr}`;
    } else if (alarmDay.getTime() === today.getTime() + 86400000) {
      return `Tomorrow at ${timeStr}`;
    } else {
      return date.toLocaleDateString('en-US', { 
        weekday: 'short',
        month: 'short', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true 
      });
    }
  };

  const scheduleAlarm = async () => {
    if (!audioUri) {
      Alert.alert('Error', 'Please generate audio first before scheduling an alarm.');
      return;
    }

    // Ensure seconds are set correctly
    const finalAlarmDate = new Date(alarmDate);
    if (Platform.OS === 'android') {
      finalAlarmDate.setSeconds(alarmSeconds);
    }
    
    const now = new Date();
    if (finalAlarmDate <= now) {
      Alert.alert('Error', 'Please select a future time for the alarm.');
      return;
    }

    const hasPermission = await registerForPushNotificationsAsync();
    if (!hasPermission) {
      return;
    }

    try {
      // Cancel any existing scheduled alarm
      if (scheduledAlarm) {
        await Notifications.cancelScheduledNotificationAsync(scheduledAlarm);
      }

      // Copy audio file to a permanent location for the alarm
      const timestamp = Date.now();
      const filename = `alarm_${timestamp}.mp3`;
      const documentDir = FileSystem.documentDirectory;
      const alarmAudioUri = `${documentDir}${filename}`;

      await FileSystem.copyAsync({
        from: audioUri,
        to: alarmAudioUri,
      });

      // Schedule the notification with background task
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Alarm',
          body: messageText || 'Time to wake up!',
          sound: true,
          priority: Notifications.AndroidNotificationPriority.MAX,
          data: {
            audioUri: alarmAudioUri,
            messageText: messageText,
            voiceName: selectedVoice,
          },
        },
        trigger: {
          type: 'date',
          date: finalAlarmDate,
        },
      });

      setScheduledAlarm(notificationId);
      Alert.alert('Success', `Alarm scheduled for ${formatDateTime(finalAlarmDate)}`);
    } catch (error) {
      console.error('Error scheduling alarm:', error);
      Alert.alert('Error', 'Failed to schedule alarm. ' + error.message);
    }
  };

  const cancelAlarm = async () => {
    if (!scheduledAlarm) {
      Alert.alert('Info', 'No alarm is currently scheduled.');
      return;
    }

    try {
      await Notifications.cancelScheduledNotificationAsync(scheduledAlarm);
      setScheduledAlarm(null);
      // Stop any playing alarm sound
      try {
        alarmPlayer.pause();
        setAlarmAudioUri(null);
      } catch (e) {
        // Ignore errors
      }
      Alert.alert('Success', 'Alarm cancelled.');
    } catch (error) {
      console.error('Error cancelling alarm:', error);
      Alert.alert('Error', 'Failed to cancel alarm.');
    }
  };

  const stopAlarmSound = () => {
    try {
      // Stop the looping
      isPlayingRef.current = false;
      if (loopIntervalRef.current) {
        clearInterval(loopIntervalRef.current);
        loopIntervalRef.current = null;
      }
      // Pause the player
      alarmPlayer.pause();
      // Clear the audio URI to trigger cleanup
      setAlarmAudioUri(null);
      console.log('Alarm stopped by user');
    } catch (error) {
      console.error('Error stopping alarm sound:', error);
    }
  };

  const onDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      if (Platform.OS === 'ios' && pickerMode === 'datetime') {
        // iOS datetime picker returns the full date/time
        setAlarmDate(selectedDate);
      } else {
        // Android date picker - update date only
        const newDate = new Date(alarmDate);
        newDate.setFullYear(selectedDate.getFullYear());
        newDate.setMonth(selectedDate.getMonth());
        newDate.setDate(selectedDate.getDate());
        setAlarmDate(newDate);
      }
    }
  };

  const onTimeChange = (event, selectedTime) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    if (selectedTime) {
      if (Platform.OS === 'ios' && pickerMode === 'datetime') {
        // iOS datetime picker returns the full date/time
        setAlarmDate(selectedTime);
      } else {
        // Android time picker - update time including seconds
        const newDate = new Date(alarmDate);
        newDate.setHours(selectedTime.getHours());
        newDate.setMinutes(selectedTime.getMinutes());
        newDate.setSeconds(alarmSeconds); // Use the alarmSeconds state
        setAlarmDate(newDate);
      }
    }
  };

  const onDateTimeChange = (event, selectedDateTime) => {
    if (selectedDateTime) {
      setAlarmDate(selectedDateTime);
    }
    if (Platform.OS === 'ios' && event.type === 'set') {
      // Keep picker open on iOS until user taps Done
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Step 1: Choose Voice Character */}
      <View style={styles.stepContainer}>
        <View style={styles.stepHeader}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>1</Text>
          </View>
          <Text style={styles.stepTitle}>Choose Voice Character</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.voiceScroll}>
          {availableVoices.map((voice) => (
            <TouchableOpacity
              key={voice}
              style={[
                styles.voiceButton,
                selectedVoice === voice && styles.voiceButtonActive,
              ]}
              onPress={() => setSelectedVoice(voice)}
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

      {/* Step 2: Enter Text */}
      <View style={styles.stepContainer}>
        <View style={styles.stepHeader}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>2</Text>
          </View>
          <Text style={styles.stepTitle}>Enter Text</Text>
        </View>
        <TouchableOpacity
          style={styles.textInput}
          onPress={openTextModal}
        >
          <Text style={styles.textInputText} numberOfLines={3}>
            {messageText}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Step 3: Generate Audio */}
      <View style={styles.stepContainer}>
        <View style={styles.stepHeader}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>3</Text>
          </View>
          <Text style={styles.stepTitle}>Generate Audio</Text>
        </View>
        <TouchableOpacity
          style={[styles.actionButton, styles.generateButton, isGenerating && styles.actionButtonDisabled]}
          onPress={generateAudio}
          disabled={isGenerating}
        >
          <Text style={styles.actionButtonText}>
            {isGenerating ? 'Generating...' : 'Generate Audio'}
          </Text>
        </TouchableOpacity>
        {audioUri && (
          <View style={styles.previewButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.previewButton]}
              onPress={playPreview}
            >
              <Text style={styles.actionButtonText}>Play Preview</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.stopButton]}
              onPress={stopPreview}
            >
              <Text style={styles.actionButtonText}>Stop</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Step 4: Schedule Alarm */}
      <View style={styles.stepContainer}>
        <View style={styles.stepHeader}>
          <View style={styles.stepNumber}>
            <Text style={styles.stepNumberText}>4</Text>
          </View>
          <Text style={styles.stepTitle}>Schedule Alarm</Text>
        </View>
        <TouchableOpacity
          style={styles.dateTimeButton}
          onPress={() => {
            if (Platform.OS === 'ios') {
              setPickerMode('datetime');
              setShowDatePicker(true);
            } else {
              setShowDatePicker(true);
            }
          }}
        >
          <Text style={styles.dateTimeText}>{formatDateTime(alarmDate)}</Text>
        </TouchableOpacity>
        {Platform.OS === 'ios' && (
          <>
            <Modal
              visible={showDatePicker}
              transparent={true}
              animationType="slide"
              onRequestClose={() => {
                setShowDatePicker(false);
              }}
            >
              <View style={styles.pickerModalOverlay}>
                <View style={styles.pickerModalContent}>
                  <View style={styles.pickerHeader}>
                    <TouchableOpacity
                      style={styles.pickerDoneButton}
                      onPress={() => {
                        setShowDatePicker(false);
                      }}
                    >
                      <Text style={styles.pickerDoneButtonText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={alarmDate}
                    mode="datetime"
                    display="spinner"
                    onChange={onDateTimeChange}
                    minimumDate={new Date()}
                    is24Hour={false}
                    minuteInterval={1}
                  />
                </View>
              </View>
            </Modal>
            <View style={styles.secondsContainer}>
              <Text style={styles.secondsLabel}>Seconds:</Text>
              <TouchableOpacity
                style={styles.secondsInput}
                onPress={() => setShowSecondsPicker(true)}
              >
                <Text style={styles.secondsInputText}>{alarmSeconds.toString().padStart(2, '0')}</Text>
              </TouchableOpacity>
            </View>
            {showSecondsPicker && (
              <Modal
                visible={showSecondsPicker}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowSecondsPicker(false)}
              >
                <View style={styles.pickerModalOverlay}>
                  <View style={styles.pickerModalContent}>
                    <View style={styles.pickerHeader}>
                      <TouchableOpacity
                        style={styles.pickerDoneButton}
                        onPress={() => setShowSecondsPicker(false)}
                      >
                        <Text style={styles.pickerDoneButtonText}>Done</Text>
                      </TouchableOpacity>
                    </View>
                    <ScrollView style={styles.secondsScrollView}>
                      {Array.from({ length: 60 }, (_, i) => (
                        <TouchableOpacity
                          key={i}
                          style={[
                            styles.secondOption,
                            alarmSeconds === i && styles.secondOptionSelected
                          ]}
                          onPress={() => {
                            setAlarmSeconds(i);
                            const newDate = new Date(alarmDate);
                            newDate.setSeconds(i);
                            setAlarmDate(newDate);
                            setShowSecondsPicker(false);
                          }}
                        >
                          <Text style={[
                            styles.secondOptionText,
                            alarmSeconds === i && styles.secondOptionTextSelected
                          ]}>
                            {i.toString().padStart(2, '0')}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                </View>
              </Modal>
            )}
          </>
        )}
        {(Platform.OS === 'android' && showDatePicker) && (
          <DateTimePicker
            value={alarmDate}
            mode="date"
            display="default"
            onChange={onDateChange}
            minimumDate={new Date()}
          />
        )}
        {(Platform.OS === 'android' && showTimePicker) && (
          <DateTimePicker
            value={alarmDate}
            mode="time"
            display="default"
            onChange={onTimeChange}
          />
        )}
        {Platform.OS === 'android' && (
          <>
            <View style={styles.pickerButtons}>
              <TouchableOpacity
                style={[styles.actionButton, styles.pickerButton]}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.actionButtonText}>Pick Date</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.pickerButton]}
                onPress={() => setShowTimePicker(true)}
              >
                <Text style={styles.actionButtonText}>Pick Time</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.secondsContainer}>
              <Text style={styles.secondsLabel}>Seconds:</Text>
              <TextInput
                style={styles.secondsInput}
                value={alarmSeconds.toString()}
                onChangeText={(text) => {
                  const seconds = parseInt(text) || 0;
                  if (seconds >= 0 && seconds < 60) {
                    setAlarmSeconds(seconds);
                    const newDate = new Date(alarmDate);
                    newDate.setSeconds(seconds);
                    setAlarmDate(newDate);
                  }
                }}
                keyboardType="numeric"
                maxLength={2}
                placeholder="0"
              />
            </View>
          </>
        )}
        <TouchableOpacity
          style={[styles.actionButton, styles.scheduleButton, (!audioUri || !!scheduledAlarm) && styles.actionButtonDisabled]}
          onPress={scheduleAlarm}
          disabled={!audioUri || !!scheduledAlarm}
        >
          <Text style={styles.actionButtonText}>
            {scheduledAlarm ? 'Alarm Scheduled' : 'Schedule Alarm'}
          </Text>
        </TouchableOpacity>
        {scheduledAlarm && (
          <View style={styles.scheduledAlarmInfo}>
            <Text style={styles.scheduledAlarmText}>
              Scheduled for: {formatDateTime(alarmDate)}
            </Text>
            <TouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={cancelAlarm}
            >
              <Text style={styles.actionButtonText}>Cancel Alarm</Text>
            </TouchableOpacity>
          </View>
        )}
        {alarmAudioUri && (
          <View style={styles.playingAlarmInfo}>
            <Text style={styles.playingAlarmText}>
              🔔 Alarm is playing...
            </Text>
            <TouchableOpacity
              style={[styles.actionButton, styles.stopAlarmButton]}
              onPress={stopAlarmSound}
            >
              <Text style={styles.actionButtonText}>Stop Alarm</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <Modal
        visible={showTextModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowTextModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Enter Text</Text>
            <TextInput
              style={styles.modalTextInput}
              value={tempMessageText}
              onChangeText={setTempMessageText}
              placeholder="Enter text to convert to speech..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={6}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowTextModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSave]}
                onPress={saveMessageText}
              >
                <Text style={styles.modalButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  stepContainer: {
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#000000',
  },
  voiceScroll: {
    marginHorizontal: -4,
  },
  voiceButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#d0d0d0',
  },
  voiceButtonActive: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  voiceButtonText: {
    color: '#666666',
    fontSize: 14,
    fontWeight: '600',
  },
  voiceButtonTextActive: {
    color: '#ffffff',
  },
  textInput: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d0d0d0',
    minHeight: 80,
    justifyContent: 'center',
  },
  textInputText: {
    color: '#000000',
    fontSize: 16,
    lineHeight: 22,
  },
  actionButton: {
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  generateButton: {
    backgroundColor: '#000000',
  },
  previewButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  previewButton: {
    backgroundColor: '#808080',
    flex: 1,
  },
  stopButton: {
    backgroundColor: '#666666',
    flex: 1,
  },
  actionButtonDisabled: {
    backgroundColor: '#d0d0d0',
    opacity: 0.6,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 100,
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#d0d0d0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 16,
  },
  modalTextInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 16,
    color: '#000000',
    fontSize: 16,
    minHeight: 120,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#d0d0d0',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 20,
    gap: 12,
  },
  modalButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  modalButtonCancel: {
    backgroundColor: '#808080',
  },
  modalButtonSave: {
    backgroundColor: '#000000',
  },
  modalButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  dateTimeButton: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d0d0d0',
    alignItems: 'center',
  },
  dateTimeText: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '600',
  },
  pickerButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  pickerButton: {
    backgroundColor: '#808080',
    flex: 1,
  },
  scheduleButton: {
    backgroundColor: '#000000',
    marginTop: 12,
  },
  cancelButton: {
    backgroundColor: '#ff4444',
    marginTop: 12,
  },
  scheduledAlarmInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#e8f5e9',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c8e6c9',
  },
  scheduledAlarmText: {
    color: '#2e7d32',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  playingAlarmInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#fff3e0',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffcc80',
  },
  playingAlarmText: {
    color: '#e65100',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  stopAlarmButton: {
    backgroundColor: '#ff4444',
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  pickerDoneButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  pickerDoneButtonText: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '600',
  },
  secondsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 12,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d0d0d0',
  },
  secondsLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginRight: 12,
  },
  secondsInput: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d0d0d0',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
  secondsInputText: {
    fontSize: 16,
    color: '#000000',
    fontWeight: '600',
  },
  secondsScrollView: {
    maxHeight: 300,
  },
  secondOption: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  secondOptionSelected: {
    backgroundColor: '#000000',
  },
  secondOptionText: {
    fontSize: 18,
    color: '#000000',
    textAlign: 'center',
  },
  secondOptionTextSelected: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
});

