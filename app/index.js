import React, { useState, useCallback } from "react";
import { ScrollView, Alert } from "react-native";
import { useAudioPlayer } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import { Platform, NativeModules } from "react-native";
import DynamicSoundModule from "../src/components/DynamicSoundModule";
// Componentsi
import {
  VoiceSelector,
  TextInputSection,
  AudioControls,
  AlarmScheduler,
  AlarmOverlay,
  VoiceRecorder,
} from "../src/components";

// Hooks
import { useAlarmPlayer, useNotifications, useStepCounter } from "../src/hooks";

// Config
import {
  requestNotificationPermissions,
  scheduleAlarmNotification,
  cancelNotifications,
} from "../src/config/notifications";

// Styles
import { styles } from "../src/styles";

// Services
import { textToSpeech, getAvailableVoices } from "../src/services/elevenLabs";

export default function HomeScreen() {
  // Voice and text state
  const [selectedVoice, setSelectedVoice] = useState("Navy Seal");
  const [messageText, setMessageText] = useState(
    "Hello, this is your custom ringtone!"
  );
  const [showRecorder, setShowRecorder] = useState(false);
  const [isUsingCustomRecording, setIsUsingCustomRecording] = useState(false);

  // Audio generation state
  const [audioUri, setAudioUri] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Alarm scheduling state
  const [alarmDate, setAlarmDate] = useState(new Date(Date.now() + 3600000));

  // Preview player
  const player = useAudioPlayer(audioUri || "");

  // Alarm player hook
  const {
    alarmAudioUri,
    isAlarmActive,
    scheduledAlarm,
    scheduledNotificationIds,
    setAlarmAudioUri,
    setScheduledAlarm,
    setScheduledNotificationIds,
    setScheduledAlarmInfo,
    stopAlarmSound,
    setupAudioMode,
  } = useAlarmPlayer();

  // Notification listeners
  useNotifications({
    onAlarmTrigger: setAlarmAudioUri,
    setupAudioMode,
  });

  // Step counter for alarm dismissal
  const {
    isPedometerAvailable,
    currentSteps,
    targetSteps,
    progress,
  } = useStepCounter(isAlarmActive, 10, stopAlarmSound);

  // Get available voices
  const availableVoices = getAvailableVoices();

  // Format date/time for display
  const formatDateTime = useCallback((date) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const alarmDay = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    );

    const timeStr = date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });

    if (alarmDay.getTime() === today.getTime()) {
      return `Today at ${timeStr}`;
    } else if (alarmDay.getTime() === today.getTime() + 86400000) {
      return `Tomorrow at ${timeStr}`;
    } else {
      return date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });
    }
  }, []);

  // Generate audio from text
  const generateAudio = async () => {
    if (!messageText.trim()) {
      Alert.alert("Error", "Please enter text to convert.");
      return;
    }

    setIsGenerating(true);
    try {
      const uri = await textToSpeech(messageText, selectedVoice);
      setAudioUri(uri);
      setIsUsingCustomRecording(false);
      Alert.alert("Success", "Audio generated successfully!");
    } catch (error) {
      console.error("Error generating audio:", error);
      Alert.alert("Error", error.message || "Failed to generate audio.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Play preview
  const playPreview = () => {
    if (!audioUri) {
      Alert.alert("Error", "Please generate audio first.");
      return;
    }
    try {
      player.play();
    } catch (error) {
      console.error("Error playing audio:", error);
      Alert.alert("Error", "Failed to play audio.");
    }
  };

  // Stop preview
  const stopPreview = () => {
    try {
      player.pause();
    } catch (error) {
      console.error("Error stopping audio:", error);
    }
  };

  // Handle custom recording complete
  const handleRecordingComplete = (recordingUri) => {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'index.js:162',message:'Recording completed',data:{recordingUri},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1,H4'})}).catch(()=>{});
    // #endregion
    setAudioUri(recordingUri);
    setIsUsingCustomRecording(true);
    setShowRecorder(false);
    Alert.alert(
      "Success",
      "Recording saved! You can now schedule it as your alarm."
    );
  };

  // Schedule alarm

  // Remove alarmSeconds state entirely — we can just use Date for everything
  const scheduleAlarm = async () => {
    if (!audioUri) {
      Alert.alert(
        "Error",
        "Please generate audio first before scheduling an alarm."
      );
      return;
    }

    // Clone alarmDate and zero milliseconds
    const finalAlarmDate = new Date(alarmDate);
    finalAlarmDate.setMilliseconds(0);

    const now = new Date();
    if (finalAlarmDate <= now) {
      Alert.alert("Error", "Please select a future time for the alarm.");
      return;
    }

    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      Alert.alert(
        "Permission Required",
        "Please enable notifications to set alarms."
      );
      return;
    }

    try {
      // Cancel existing alarms
      if (scheduledNotificationIds.length > 0) {
        await cancelNotifications(scheduledNotificationIds);
      }
      if (scheduledAlarm) {
        await cancelNotifications([scheduledAlarm]);
      }

      // Copy audio to permanent location
      const timestamp = Date.now();
      // #region agent log
      const originalFileInfo = await FileSystem.getInfoAsync(audioUri);
      fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'index.js:213',message:'Before copying audio file',data:{audioUri,originalExists:originalFileInfo.exists,originalSize:originalFileInfo.size,isUsingCustomRecording},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H4'})}).catch(()=>{});
      // #endregion
      const filename = `alarm_${timestamp}.mp3`;
      const savedAudioUri = `${FileSystem.documentDirectory}${filename}`;
      await FileSystem.copyAsync({ from: audioUri, to: savedAudioUri });
      // #region agent log
      const copiedFileInfo = await FileSystem.getInfoAsync(savedAudioUri);
      fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'index.js:222',message:'After copying audio file',data:{savedAudioUri,copiedExists:copiedFileInfo.exists,copiedSize:copiedFileInfo.size,filename},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H4'})}).catch(()=>{});
      // #endregion

      // ⬅ iOS: use native module to schedule notification with custom sound
      if (Platform.OS === "ios") {
        const delaySeconds = (finalAlarmDate.getTime() - Date.now()) / 1000;

        // Before scheduling
        if (!DynamicSoundModule) {
          console.error("DynamicSoundModule is not available");
          Alert.alert(
            "Error",
            "Notification module is not available. Please restart the app."
          );
          return;
        }
        await DynamicSoundModule.scheduleNotification(
          "⏰ AI Alarm",
          messageText,
          "yourfile.caf", // Use bundled CAF file for iOS notification sound
          delaySeconds
        );
      }

      // Expo notifications fallback / backups
      const notificationIds = await scheduleAlarmNotification({
        alarmDate: finalAlarmDate,
        audioUri: savedAudioUri,
        messageText,
        voiceName: selectedVoice,
        customSoundFilename: filename,

        backupCount: 10,
        backupIntervalSeconds: 30,
      });

      setScheduledNotificationIds(notificationIds);
      setScheduledAlarm(notificationIds[0]);
      setScheduledAlarmInfo({
        time: finalAlarmDate.getTime(),
        audioFilename: filename, // ✅ NEW - store filename only
        messageText,
      });

      Alert.alert(
        "Success",
        `Alarm scheduled for ${formatDateTime(
          finalAlarmDate
        )}\n\nYou MUST open the app to stop the alarm.`
      );
    } catch (error) {
      console.error("Error scheduling alarm:", error);
      Alert.alert("Error", "Failed to schedule alarm: " + error.message);
    }
  };

  const cancelAlarm = async () => {
    if (!scheduledAlarm && scheduledNotificationIds.length === 0) {
      Alert.alert("Info", "No alarm is currently scheduled.");
      return;
    }

    try {
      await cancelNotifications(scheduledNotificationIds);
      setScheduledNotificationIds([]);
      setScheduledAlarm(null);
      setScheduledAlarmInfo(null);
      setAlarmAudioUri(null);

      Alert.alert("Success", "Alarm cancelled.");
    } catch (error) {
      console.error("Error cancelling alarm:", error);
      Alert.alert("Error", "Failed to cancel alarm.");
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Step 1: Choose Voice */}
      <VoiceSelector
        voices={availableVoices}
        selectedVoice={selectedVoice}
        onSelectVoice={(voice) => {
          setSelectedVoice(voice);
          setIsUsingCustomRecording(false);
        }}
        onRecordPress={() => setShowRecorder(true)}
        showRecordOption={true}
      />

      {/* Voice Recorder (shown when record is pressed) */}
      {showRecorder && (
        <VoiceRecorder
          onRecordingComplete={handleRecordingComplete}
          onClose={() => setShowRecorder(false)}
        />
      )}

      {/* Step 2: Enter Text (hidden when using custom recording) */}
      {!isUsingCustomRecording && (
        <TextInputSection
          messageText={messageText}
          onSaveText={setMessageText}
        />
      )}

      {/* Step 3: Generate Audio (or show recording status) */}
      <AudioControls
        isGenerating={isGenerating}
        hasAudio={!!audioUri}
        onGenerate={generateAudio}
        onPlay={playPreview}
        onStop={stopPreview}
        showGenerateButton={!isUsingCustomRecording}
      />

      {/* Step 4: Schedule Alarm */}
      <AlarmScheduler
        alarmDate={alarmDate}
        onDateChange={setAlarmDate}
        hasAudio={!!audioUri}
        isScheduled={!!scheduledAlarm}
        onSchedule={scheduleAlarm}
        onCancel={cancelAlarm}
        isAlarmPlaying={!!alarmAudioUri}
        formatDateTime={formatDateTime}
      />

      {/* Full-screen Alarm Overlay */}
      <AlarmOverlay
        visible={isAlarmActive}
        messageText={messageText}
        currentSteps={currentSteps}
        targetSteps={targetSteps}
        progress={progress}
        isPedometerAvailable={isPedometerAvailable}
      />
    </ScrollView>
  );
}
