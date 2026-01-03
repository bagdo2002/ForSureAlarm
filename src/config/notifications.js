import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";

// ============================================
// BACKGROUND TASK DEFINITION
// ============================================
export const BACKGROUND_NOTIFICATION_TASK = "BACKGROUND_NOTIFICATION_TASK";

// Define the background task - this runs even when app is closed
TaskManager.defineTask(
  BACKGROUND_NOTIFICATION_TASK,
  async ({ data, error, executionInfo }) => {
    if (error) {
      console.error("Background notification task error:", error);
      return;
    }

    if (data) {
      console.log("Background task received notification:", data);
      const notification = data.notification;
      const soundFile = notification?.request?.content?.data?.soundFile;

      if (soundFile) {
        console.log("Background task: Sound file found:", soundFile);
        // The audio will be played when the app wakes up
        // Store the filename for when the app becomes active
        // Note: Direct audio playback in background task is limited on iOS
      }
    }
  }
);

// Register the background task for notifications
export const registerBackgroundTask = () => {
  Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK).catch((err) => {
    console.log(
      "Failed to register background task (may already be registered):",
      err.message
    );
  });
};

// ============================================
// NOTIFICATION HANDLER (Foreground notifications)
// ============================================
export const configureNotificationHandler = () => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
};

// ============================================
// NOTIFICATION PERMISSIONS
// ============================================
export const requestNotificationPermissions = async () => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === "granted";
};

export const scheduleAlarmNotification = async ({
  alarmDate,
  audioUri,
  customSoundFilename, // filename only, e.g. "alarm_123.mp3"
  messageText,
  voiceName,
  backupCount = 10,
  backupIntervalSeconds = 30,
}) => {
  const notificationIds = [];

  for (let i = 0; i < backupCount; i++) {
    const notificationTime = new Date(
      alarmDate.getTime() + i * backupIntervalSeconds * 1000
    );

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: i === 0 ? "⏰ AI Alarm" : "⏰ WAKE UP! Open app to stop alarm",
        body:
          i === 0
            ? messageText || "Time to wake up! Open app to stop alarm."
            : "Your alarm is still ringing! TAP to open app and stop it.",
        sound: "yourfile.caf", // Use the registered sound from app.json (yourfile.caf)
        sticky: true,
        autoDismiss: false,
        data: {
          soundFile: customSoundFilename, // Store generated voice filename for when app opens
          messageText,
          voiceName,
          isAlarm: true,
          backupIndex: i,
        },
        _displayInForeground: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: notificationTime,
      },
    });

    notificationIds.push(notificationId);
    console.log(
      `Scheduled backup notification ${
        i + 1
      }/${backupCount} for ${notificationTime.toLocaleTimeString()}`
    );
  }

  return notificationIds;
};

// ============================================
// CANCEL NOTIFICATIONS
// ============================================
export const cancelNotifications = async (notificationIds = []) => {
  for (const id of notificationIds) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch (e) {
      // Ignore errors for individual cancellations
    }
  }
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
};

// Initialize all notification config
export const initializeNotifications = () => {
  registerBackgroundTask();
  configureNotificationHandler();
};
