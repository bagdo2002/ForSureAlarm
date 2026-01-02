import '../polyfills';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LogBox } from 'react-native';

// Suppress LogBox errors related to React Native 0.81.5 New Architecture compatibility
LogBox.ignoreLogs([
  'Cannot read property \'default\' of undefined',
  'An error was thrown when attempting to render log messages via LogBox',
]);

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#ffffff',
          },
          headerTintColor: '#000000',
          headerTitleStyle: {
            fontWeight: 'bold',
            color: '#000000',
          },
        }}
      >
        <Stack.Screen
          name="index"
          options={{
            title: 'RingToneAlarm',
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}

