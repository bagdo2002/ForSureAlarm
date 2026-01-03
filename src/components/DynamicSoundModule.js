import { NativeModules, Platform } from "react-native";

const { DynamicSoundModule } = NativeModules;

if (!DynamicSoundModule) {
  console.error("❌ DynamicSoundModule native module not found!");
  console.error("Make sure you have:");
  console.error(
    "1. Created ios/DynamicSoundModule.h and ios/DynamicSoundModule.m"
  );
  console.error("2. Rebuilt the iOS app");
}

const scheduleNotification = async (title, body, filename, delaySeconds) => {
  if (!DynamicSoundModule) {
    throw new Error(
      "DynamicSoundModule is not available. Did you rebuild the iOS app?"
    );
  }

  try {
    const notificationId = await DynamicSoundModule.scheduleNotification(
      title,
      body,
      filename,
      delaySeconds
    );

    console.log(`✓ JS: Scheduled native notification: ${notificationId}`);
    return notificationId;
  } catch (error) {
    console.error("Failed to schedule native notification:", error);
    throw error;
  }
};

export default {
  scheduleNotification,
};
