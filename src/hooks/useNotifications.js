import { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";
import * as FileSystem from "expo-file-system/legacy";
import { AppState } from "react-native";
import { AudioModule } from "expo-audio";
import { initializeNotifications } from "../config/notifications";

/**
 * Hook to manage notification listeners and app state changes
 * @param {Object} options
 * @param {Function} options.onAlarmTrigger - Callback when alarm notification arrives
 * @param {Function} options.setupAudioMode - Function to configure audio mode
 * @returns {Object} - Notification state and handlers
 */
export function useNotifications({ onAlarmTrigger, setupAudioMode }) {
  const previousAppStateRef = useRef(AppState.currentState);

  // Helper to reconstruct full audio path from filename
  const getFullAudioPath = (soundFile) => {
    if (!soundFile) return null;
    return `${FileSystem.documentDirectory}${soundFile}`;
  };

  useEffect(() => {
    // Initialize notification config
    initializeNotifications();

    // Check for cold start (app opened from notification when killed)
    const checkInitialNotification = async () => {
      try {
        const response = await Notifications.getLastNotificationResponseAsync();
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useNotifications.js:30',message:'Cold start check',data:{hasResponse:!!response,soundFile:response?.notification?.request?.content?.data?.soundFile},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1'})}).catch(()=>{});
        // #endregion
        if (response) {
          console.log("App opened from notification (cold start):", response);

          // ✅ FIX: Use soundFile instead of audioUri
          const soundFile =
            response.notification.request.content.data?.soundFile;
          if (soundFile) {
            const fullPath = getFullAudioPath(soundFile);
            console.log("Cold start: Setting alarm audio URI to:", fullPath);
            // #region agent log
            const fileInfo = await FileSystem.getInfoAsync(fullPath);
            fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useNotifications.js:46',message:'Cold start - about to trigger alarm',data:{fullPath,soundFile,fileExists:fileInfo.exists},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1,H5'})}).catch(()=>{});
            // #endregion
            setTimeout(() => {
              onAlarmTrigger(fullPath);
              // Dismiss notifications to stop notification sound
              Notifications.dismissAllNotificationsAsync();
            }, 500);
          }
        }
      } catch (error) {
        console.error("Error checking initial notification:", error);
      }
    };
    checkInitialNotification();

    // Listener for notifications received while app is in FOREGROUND
    const notificationSubscription =
      Notifications.addNotificationReceivedListener(async (notification) => {
        console.log("Notification received (foreground):", notification);

        // ✅ FIX: Use soundFile instead of audioUri
        const soundFile = notification.request.content.data?.soundFile;
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useNotifications.js:58',message:'Foreground notification received',data:{soundFile,hasData:!!notification.request.content.data},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1'})}).catch(()=>{});
        // #endregion
        if (soundFile) {
          const fullPath = getFullAudioPath(soundFile);
          console.log("Foreground: Setting alarm audio URI to:", fullPath);
          // #region agent log
          const fileInfo = await FileSystem.getInfoAsync(fullPath);
          fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useNotifications.js:68',message:'Foreground - about to trigger alarm',data:{fullPath,fileExists:fileInfo.exists},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1,H5'})}).catch(()=>{});
          // #endregion
          onAlarmTrigger(fullPath);
          // Dismiss notifications to stop notification sound
          await Notifications.dismissAllNotificationsAsync();
        }
      });

    // Listener for when user TAPS on notification
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        console.log("Notification tapped:", response);

        // ✅ FIX: Use soundFile instead of audioUri
        const soundFile = response.notification.request.content.data?.soundFile;
        if (soundFile) {
          const fullPath = getFullAudioPath(soundFile);
          console.log(
            "Notification tap: Setting alarm audio URI to:",
            fullPath
          );
          onAlarmTrigger(fullPath);
          // Dismiss notifications to stop notification sound
          Notifications.dismissAllNotificationsAsync();
        }
      });

    // App state monitoring
    const handleAppStateChange = async (nextAppState) => {
      console.log(
        "[DEBUG] App state changed:",
        previousAppStateRef.current,
        "->",
        nextAppState
      );

      if (
        nextAppState === "active" &&
        previousAppStateRef.current !== "active"
      ) {
        console.log("[DEBUG] App came to foreground");

        // Re-configure audio mode
        if (setupAudioMode) {
          await setupAudioMode();
        }

        // Check for pending alarm notifications
        try {
          const presentedNotifications =
            await Notifications.getPresentedNotificationsAsync();
          console.log(
            "[DEBUG] Found",
            presentedNotifications.length,
            "presented notifications"
          );

          const alarmNotification = presentedNotifications.find(
            (n) =>
              n.request.content.data?.isAlarm &&
              n.request.content.data?.soundFile
          );

          if (alarmNotification) {
            // ✅ FIX: Use soundFile instead of audioUri
            const soundFile = alarmNotification.request.content.data.soundFile;
            const fullPath = getFullAudioPath(soundFile);
            console.log(
              "[DEBUG] Found pending alarm notification, playing audio:",
              fullPath
            );
            onAlarmTrigger(fullPath);
            // Dismiss notifications to stop notification sound
            await Notifications.dismissAllNotificationsAsync();
          }
        } catch (error) {
          console.error("[DEBUG] Error checking pending notifications:", error);
        }
      }

      previousAppStateRef.current = nextAppState;
    };

    const appStateSubscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );

    return () => {
      notificationSubscription.remove();
      responseSubscription.remove();
      if (appStateSubscription) appStateSubscription.remove();
    };
  }, [onAlarmTrigger, setupAudioMode]);
}

export default useNotifications;
