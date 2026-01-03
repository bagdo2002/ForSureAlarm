import { useState, useEffect, useRef, useCallback } from "react";
import { Alert, AppState } from "react-native";
import { useAudioPlayer, AudioModule } from "expo-audio";
import * as FileSystem from "expo-file-system/legacy";
import * as Notifications from "expo-notifications";

/**
 * Hook to manage alarm playback
 * @returns {Object} - Alarm player state and controls
 */
export function useAlarmPlayer() {
  const [alarmAudioUri, setAlarmAudioUri] = useState(null);
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [scheduledAlarm, setScheduledAlarm] = useState(null);
  const [scheduledNotificationIds, setScheduledNotificationIds] = useState([]);
  const [scheduledAlarmInfo, setScheduledAlarmInfo] = useState(null);

  const loopIntervalRef = useRef(null);
  const isPlayingRef = useRef(false);
  const alarmPlayerRef = useRef(null);
  const audioSetupCompleteRef = useRef(false);

  // Create alarm player with hook
  const alarmPlayer = useAudioPlayer(alarmAudioUri || "");

  // Keep ref in sync with current player
  useEffect(() => {
    alarmPlayerRef.current = alarmPlayer;
  }, [alarmPlayer]);

  // Configure audio mode for background playback
  const setupAudioMode = useCallback(async () => {
    try {
      await AudioModule.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
      });
      console.log("Audio mode configured for background playback");
      audioSetupCompleteRef.current = true;
    } catch (error) {
      console.error("Failed to configure audio mode:", error);
      audioSetupCompleteRef.current = false;
    }
  }, []);

  // Setup audio mode on mount and when app comes to foreground
  useEffect(() => {
    setupAudioMode();

    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        // Re-setup audio mode when app comes to foreground
        setupAudioMode();
      }
    });

    return () => {
      subscription?.remove();
    };
  }, [setupAudioMode]);

  // Play alarm sound when alarmAudioUri is set
  useEffect(() => {
    if (alarmAudioUri && alarmPlayer) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:63',message:'Play alarm effect triggered',data:{alarmAudioUri,hasPlayer:!!alarmPlayer},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H3'})}).catch(()=>{});
      // #endregion
      isPlayingRef.current = true;
      setIsAlarmActive(true);

      const playAlarm = async () => {
        try {
          console.log("Playing alarm sound from:", alarmAudioUri);
          const fileInfo = await FileSystem.getInfoAsync(alarmAudioUri);
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:72',message:'File info check in playAlarm',data:{alarmAudioUri,fileExists:fileInfo.exists,fileSize:fileInfo.size,uri:fileInfo.uri},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1,H5'})}).catch(()=>{});
          // #endregion
          if (!fileInfo.exists) {
            console.error("Alarm audio file does not exist:", alarmAudioUri);
            Alert.alert("Error", "Alarm audio file not found");
            return;
          }

          const currentPlayer = alarmPlayerRef.current;
          if (!currentPlayer) {
            console.log("No valid player available");
            return;
          }

          // CRITICAL: Ensure audio mode is set up before playing
          if (!audioSetupCompleteRef.current) {
            console.log("Setting up audio mode before playback...");
            await setupAudioMode();
            // Wait a bit for audio session to activate
            await new Promise((resolve) => setTimeout(resolve, 150));
          }

          // Re-activate audio session right before playing (critical for real devices)
          try {
            // #region agent log
            fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:99',message:'Before audio mode setup',data:{audioSetupComplete:audioSetupCompleteRef.current},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H2'})}).catch(()=>{});
            // #endregion
            await AudioModule.setAudioModeAsync({
              playsInSilentModeIOS: true,
              staysActiveInBackground: true,
            });
            console.log("Audio session re-activated");
            // #region agent log
            fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:108',message:'After audio mode setup success',data:{},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H2'})}).catch(()=>{});
            // #endregion
            // Small delay to let iOS activate the session
            await new Promise((resolve) => setTimeout(resolve, 100));
          } catch (sessionError) {
            // #region agent log
            fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:116',message:'Audio mode setup failed',data:{error:sessionError?.message||String(sessionError)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H2'})}).catch(()=>{});
            // #endregion
            console.error("Failed to re-activate audio session:", sessionError);
          }

          // Enable looping
          try {
            currentPlayer.loop = true;
            console.log("Looping enabled on player");
          } catch (e) {
            console.log("Could not set loop property:", e);
          }

          // Start playback with retry logic
          const attemptPlay = async (retryCount = 0) => {
            try {
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:116',message:'Attempting to play',data:{retryCount,alarmAudioUri,playerStatus:currentPlayer?.status},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H3,H4'})}).catch(()=>{});
              // #endregion
              await currentPlayer.play();
              console.log("Alarm playing at", new Date().toLocaleTimeString());
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:124',message:'Play successful',data:{playerStatus:currentPlayer?.status},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H3'})}).catch(()=>{});
              // #endregion
            } catch (playError) {
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:130',message:'Play failed',data:{retryCount,error:playError?.message||String(playError),alarmAudioUri},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H3,H4,H5'})}).catch(()=>{});
              // #endregion
              console.error(
                `Error starting playback (attempt ${retryCount + 1}):`,
                playError
              );

              // Retry once after resetting audio session
              if (retryCount === 0) {
                console.log("Retrying after audio session reset...");
                try {
                  await AudioModule.setAudioModeAsync({
                    playsInSilentModeIOS: true,
                    staysActiveInBackground: true,
                  });
                  await new Promise((resolve) => setTimeout(resolve, 200));
                  await attemptPlay(1);
                } catch (retryError) {
                  // #region agent log
                  fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:152',message:'Retry also failed',data:{error:retryError?.message||String(retryError)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H2,H3,H4'})}).catch(()=>{});
                  // #endregion
                  console.error("Retry failed:", retryError);
                  Alert.alert(
                    "Error",
                    "Failed to play alarm sound. Please ensure notifications are enabled."
                  );
                }
              } else {
                Alert.alert("Error", "Failed to play alarm sound after retry.");
              }
            }
          };

          await attemptPlay();

          // Clear any existing interval
          if (loopIntervalRef.current) {
            clearInterval(loopIntervalRef.current);
            loopIntervalRef.current = null;
          }

          // Fallback restart interval
          let audioDuration = 30000;
          try {
            const status = currentPlayer.status;
            if (status && status.duration) {
              audioDuration = status.duration * 1000;
              console.log("Audio duration detected:", audioDuration, "ms");
            }
          } catch (e) {
            console.log("Could not get duration, using default 30s");
          }

          const restartInterval = audioDuration + 1000;
          console.log(
            "Setting fallback restart interval to:",
            restartInterval,
            "ms"
          );

          loopIntervalRef.current = setInterval(async () => {
            if (!isPlayingRef.current) return;

            const player = alarmPlayerRef.current;
            if (!player) return;

            try {
              const status = player.status;
              if (status && !status.isPlaying) {
                console.log("Audio stopped, restarting for loop");

                // Re-activate audio session before restarting
                try {
                  await AudioModule.setAudioModeAsync({
                    playsInSilentModeIOS: true,
                    staysActiveInBackground: true,
                  });
                } catch (e) {
                  // Ignore
                }

                await player.seekTo(0);
                await player.play();
              }
            } catch (e) {
              console.log("Fallback restart attempt");
              try {
                await player.play();
              } catch (err) {
                console.error("Fallback play failed:", err);
              }
            }
          }, restartInterval);
        } catch (error) {
          console.error("Error in playAlarm:", error);
          Alert.alert("Error", "Failed to play alarm sound: " + error.message);
        }
      };

      // Delay playback slightly to ensure everything is set up
      const timeoutId = setTimeout(playAlarm, 300);

      return () => {
        clearTimeout(timeoutId);
        isPlayingRef.current = false;
        if (loopIntervalRef.current) {
          clearInterval(loopIntervalRef.current);
          loopIntervalRef.current = null;
        }
        try {
          const player = alarmPlayerRef.current;
          if (player) {
            player.loop = false;
            player.pause();
          }
        } catch (e) {
          // Ignore errors
        }
      };
    } else {
      isPlayingRef.current = false;
      if (loopIntervalRef.current) {
        clearInterval(loopIntervalRef.current);
        loopIntervalRef.current = null;
      }
    }
  }, [alarmAudioUri, alarmPlayer, setupAudioMode]);

  // Check if alarm should trigger based on scheduled time
  useEffect(() => {
    if (!scheduledAlarmInfo) return;

    const checkAlarmTime = async () => {
      const now = new Date();
      const alarmTime = new Date(scheduledAlarmInfo.time);

      const timeDiff = now.getTime() - alarmTime.getTime();
      if (
        timeDiff >= 0 &&
        timeDiff < 5 * 60 * 1000 &&
        !isAlarmActive &&
        !alarmAudioUri
      ) {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:255',message:'Alarm trigger detected',data:{timeDiff,scheduledAlarmInfo},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1'})}).catch(()=>{});
        // #endregion
        console.log("[DEBUG] Alarm time has passed, triggering alarm!");

        // ✅ FIX: Reconstruct the full path from filename
        const fullAudioUri = `${FileSystem.documentDirectory}${scheduledAlarmInfo.audioFilename}`;
        console.log("[DEBUG] Reconstructed audio path:", fullAudioUri);

        // #region agent log
        const fileInfo = await FileSystem.getInfoAsync(fullAudioUri);
        fetch('http://127.0.0.1:7242/ingest/96e90f6a-bf4e-495f-b76f-353a0b9674ed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'useAlarmPlayer.js:267',message:'File check before setting alarm URI',data:{fullAudioUri,fileExists:fileInfo.exists,fileSize:fileInfo.size,fileInfo},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'H1'})}).catch(()=>{});
        // #endregion

        setAlarmAudioUri(fullAudioUri);
      }
    };

    checkAlarmTime();
    const interval = setInterval(checkAlarmTime, 1000);

    return () => clearInterval(interval);
  }, [scheduledAlarmInfo, isAlarmActive, alarmAudioUri]);
  // Stop alarm sound
  const stopAlarmSound = useCallback(async () => {
    try {
      isPlayingRef.current = false;
      if (loopIntervalRef.current) {
        clearInterval(loopIntervalRef.current);
        loopIntervalRef.current = null;
      }

      try {
        const player = alarmPlayerRef.current;
        if (player) {
          player.loop = false;
          player.pause();
        }
      } catch (e) {
        // Ignore errors
      }

      setAlarmAudioUri(null);
      setIsAlarmActive(false);
      setScheduledAlarm(null);
      setScheduledAlarmInfo(null);

      // Cancel all notifications
      if (scheduledNotificationIds.length > 0) {
        console.log(
          `Cancelling ${scheduledNotificationIds.length} scheduled notifications...`
        );
        for (const id of scheduledNotificationIds) {
          try {
            await Notifications.cancelScheduledNotificationAsync(id);
          } catch (e) {
            // Ignore
          }
        }
        setScheduledNotificationIds([]);
      }

      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.dismissAllNotificationsAsync();
      console.log("Alarm stopped by user");
    } catch (error) {
      console.error("Error stopping alarm sound:", error);
    }
  }, [scheduledNotificationIds]);

  return {
    // State
    alarmAudioUri,
    isAlarmActive,
    scheduledAlarm,
    scheduledNotificationIds,
    scheduledAlarmInfo,
    alarmPlayer,

    // Setters
    setAlarmAudioUri,
    setIsAlarmActive,
    setScheduledAlarm,
    setScheduledNotificationIds,
    setScheduledAlarmInfo,

    // Actions
    stopAlarmSound,
    setupAudioMode,
  };
}

export default useAlarmPlayer;
