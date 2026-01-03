import * as FileSystem from "expo-file-system/legacy";
export async function prepareNotificationSound(audioUri) {
  try {
    const filename = audioUri.split("/").pop();
    // CHANGE THIS: Move to Library/Sounds/
    const destDir = `${FileSystem.documentDirectory}../Library/Sounds/`;
    const destPath = `${destDir}${filename}`;

    const dirInfo = await FileSystem.getInfoAsync(destDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(destDir, { intermediates: true });
    }

    await FileSystem.copyAsync({ from: audioUri, to: destPath });
    return filename; // iOS needs the raw filename
  } catch (err) {
    console.error("Error preparing notification sound:", err);
    return null;
  }
}
