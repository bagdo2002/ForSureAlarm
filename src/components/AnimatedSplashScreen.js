import React, { useEffect, useRef, useState } from 'react';
import { View, Image, Animated, StyleSheet, Dimensions } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

const { width, height } = Dimensions.get('window');

// Keep the native splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function AnimatedSplashScreen({ children, onFinish }) {
  const [isReady, setIsReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  
  const fadeAnim1 = useRef(new Animated.Value(1)).current;
  const fadeAnim2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    async function prepare() {
      try {
        // Wait a brief moment for the app to load
        await new Promise(resolve => setTimeout(resolve, 500));
        setIsReady(true);
      } catch (e) {
        console.warn(e);
        setIsReady(true);
      }
    }

    prepare();
  }, []);

  useEffect(() => {
    if (isReady) {
      // Hide the native splash screen
      SplashScreen.hideAsync();
      
      // Start the animation sequence
      startAnimation();
    }
  }, [isReady]);

  const startAnimation = () => {
    // Wait a moment before starting the transition
    setTimeout(() => {
      // Fade out first splash screen
      Animated.timing(fadeAnim1, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }).start();

      // Fade in second splash screen
      Animated.timing(fadeAnim2, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }).start();

      // After showing the second splash for a moment, hide everything
      setTimeout(() => {
        Animated.timing(fadeAnim2, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }).start(() => {
          setShowSplash(false);
          if (onFinish) onFinish();
        });
      }, 1200); // Show second splash for 1.2 seconds
    }, 300);
  };

  if (!showSplash) {
    return <>{children}</>;
  }

  return (
    <View style={styles.container}>
      {/* First Splash Screen */}
      <Animated.View
        style={[
          styles.splashContainer,
          {
            opacity: fadeAnim1,
          },
        ]}
      >
        <Image
          source={require('../../assets/splashscreen1.png')}
          style={styles.splashImage}
          resizeMode="cover"
        />
      </Animated.View>

      {/* Second Splash Screen */}
      <Animated.View
        style={[
          styles.splashContainer,
          {
            opacity: fadeAnim2,
          },
        ]}
      >
        <Image
          source={require('../../assets/splashscreen2.png')}
          style={styles.splashImage}
          resizeMode="cover"
        />
      </Animated.View>

      {/* Hidden children during splash */}
      <View style={styles.hiddenContent}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  splashContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: width,
    height: height,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashImage: {
    width: width,
    height: height,
  },
  hiddenContent: {
    flex: 1,
    opacity: 0,
  },
});

