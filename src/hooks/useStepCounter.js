import { useState, useEffect, useRef } from 'react';
import { Pedometer } from 'expo-sensors';
import { Platform, AppState } from 'react-native';

// Enable mock mode for simulators
const ENABLE_MOCK_STEPS = __DEV__ && Platform.OS === 'ios';

export function useStepCounter(isActive, targetSteps = 20, onTargetReached) {
  const [isPedometerAvailable, setIsPedometerAvailable] = useState(false);
  const [currentSteps, setCurrentSteps] = useState(0);
  const [isTargetReached, setIsTargetReached] = useState(false);
  const subscriptionRef = useRef(null);
  const initialStepCountRef = useRef(null);
  const mockIntervalRef = useRef(null);
  const targetReachedRef = useRef(false); // Use ref to avoid dependency issues
  const onTargetReachedRef = useRef(onTargetReached);
  const currentStepsRef = useRef(0); // Keep track of steps in ref for app state changes
  const isActiveRef = useRef(isActive);

  // Keep refs up to date
  useEffect(() => {
    onTargetReachedRef.current = onTargetReached;
    isActiveRef.current = isActive;
  }, [onTargetReached, isActive]);

  // Update currentStepsRef whenever currentSteps changes
  useEffect(() => {
    currentStepsRef.current = currentSteps;
  }, [currentSteps]);

  // Check if pedometer is available on mount
  useEffect(() => {
    const checkAvailability = async () => {
      const available = await Pedometer.isAvailableAsync();
      setIsPedometerAvailable(available);
      
      if (!available) {
        console.warn('Pedometer is not available on this device');
        // Enable mock mode for simulators in dev
        if (ENABLE_MOCK_STEPS) {
          console.log('🔧 Mock step counter enabled for simulator testing');
          setIsPedometerAvailable(true); // Fake it for UI testing
        }
      }
    };
    checkAvailability();
  }, []);

  // Handle app state changes - restart pedometer if needed
  useEffect(() => {
    const handleAppStateChange = (nextAppState) => {
      console.log(`[StepCounter] App state changed to: ${nextAppState}`);
      
      // If app comes back to active and alarm is still active, restart pedometer
      if (nextAppState === 'active' && isActiveRef.current && !subscriptionRef.current) {
        console.log('[StepCounter] Restarting pedometer after app state change...');
        // Trigger a re-subscription by briefly toggling isPedometerAvailable
        setIsPedometerAvailable(prev => {
          setTimeout(() => setIsPedometerAvailable(prev), 100);
          return false;
        });
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription?.remove();
    };
  }, []);

  // Start/stop step counting based on isActive
  useEffect(() => {
    if (!isPedometerAvailable || !isActive) {
      // Clean up subscriptions
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
      if (mockIntervalRef.current) {
        clearInterval(mockIntervalRef.current);
        mockIntervalRef.current = null;
      }
      return;
    }

    // Reset steps when starting
    setCurrentSteps(0);
    setIsTargetReached(false);
    initialStepCountRef.current = null;
    targetReachedRef.current = false; // Reset the ref too

    console.log('Starting step counter...');

    // Check if we should use real pedometer or mock
    const useRealPedometer = async () => {
      const available = await Pedometer.isAvailableAsync();
      return available;
    };

    useRealPedometer().then((realPedometerAvailable) => {
      if (realPedometerAvailable) {
        // Real pedometer (physical device)
        const subscription = Pedometer.watchStepCount((result) => {
          if (initialStepCountRef.current === null) {
            initialStepCountRef.current = result.steps;
            console.log('[StepCounter] Initial step count:', result.steps);
          }

          const stepsTaken = result.steps - initialStepCountRef.current;
          setCurrentSteps(stepsTaken);
          console.log(`[StepCounter] Steps taken: ${stepsTaken}/${targetSteps}`);

          if (stepsTaken >= targetSteps && !targetReachedRef.current) {
            console.log('[StepCounter] Target steps reached!');
            targetReachedRef.current = true;
            setIsTargetReached(true);
            if (onTargetReachedRef.current) {
              onTargetReachedRef.current();
            }
          }
        });

        subscriptionRef.current = subscription;
        console.log('[StepCounter] Pedometer subscription active');
      } else if (ENABLE_MOCK_STEPS) {
        // Mock step counter for simulator (adds 1 step every second)
        console.log('[StepCounter] 🔧 Using mock step counter for simulator');
        mockIntervalRef.current = setInterval(() => {
          setCurrentSteps((prev) => {
            const newSteps = prev + 1;
            console.log(`[StepCounter] 🔧 Mock steps: ${newSteps}/${targetSteps}`);
            
            if (newSteps >= targetSteps && !targetReachedRef.current) {
              console.log('[StepCounter] 🔧 Mock target steps reached!');
              targetReachedRef.current = true;
              setIsTargetReached(true);
              if (onTargetReachedRef.current) {
                onTargetReachedRef.current();
              }
            }
            
            return newSteps;
          });
        }, 1000); // Add 1 step per second
      }
    }).catch((error) => {
      console.error('[StepCounter] Error setting up pedometer:', error);
    });

    // Cleanup
    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.remove();
        subscriptionRef.current = null;
      }
      if (mockIntervalRef.current) {
        clearInterval(mockIntervalRef.current);
        mockIntervalRef.current = null;
      }
    };
  }, [isActive, isPedometerAvailable, targetSteps]);

  return {
    isPedometerAvailable,
    currentSteps: Math.min(currentSteps, targetSteps),
    targetSteps,
    isTargetReached,
    progress: Math.min((currentSteps / targetSteps) * 100, 100),
  };
}

export default useStepCounter;