import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { styles } from '../styles';

/**
 * Alarm scheduler component with date/time picker
 * @param {Object} props
 * @param {Date} props.alarmDate - Selected alarm date
 * @param {Function} props.onDateChange - Callback when date changes
 * @param {boolean} props.hasAudio - Whether audio is ready
 * @param {boolean} props.isScheduled - Whether alarm is scheduled
 * @param {Function} props.onSchedule - Callback to schedule alarm
 * @param {Function} props.onCancel - Callback to cancel alarm
 * @param {boolean} props.isAlarmPlaying - Whether alarm is currently playing
 * @param {Function} props.formatDateTime - Function to format date/time
 */
export function AlarmScheduler({
  alarmDate,
  onDateChange,
  hasAudio,
  isScheduled,
  onSchedule,
  onCancel,
  isAlarmPlaying,
  formatDateTime,
}) {
  const [showDatePicker, setShowDatePicker] = useState(false);

  const handleDateTimeChange = (event, selectedDateTime) => {
    if (selectedDateTime) {
      onDateChange(selectedDateTime);
    }
  };

  return (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>4</Text>
        </View>
        <Text style={styles.stepTitle}>Schedule Alarm</Text>
      </View>
      
      <TouchableOpacity
        style={styles.dateTimeButton}
        onPress={() => setShowDatePicker(true)}
      >
        <Text style={styles.dateTimeText}>{formatDateTime(alarmDate)}</Text>
      </TouchableOpacity>
      
      <Modal
        visible={showDatePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDatePicker(false)}
      >
        <View style={styles.pickerModalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerHeader}>
              <TouchableOpacity
                style={styles.pickerDoneButton}
                onPress={() => setShowDatePicker(false)}
              >
                <Text style={styles.pickerDoneButtonText}>Done</Text>
              </TouchableOpacity>
            </View>
            <DateTimePicker
              value={alarmDate}
              mode="datetime"
              display="spinner"
              onChange={handleDateTimeChange}
              minimumDate={new Date()}
              is24Hour={false}
              minuteInterval={1}
            />
            <View style={styles.secondsPickerContainer}>
              <Text style={styles.secondsPickerLabel}>Seconds</Text>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.secondsPickerScroll}
              >
                {Array.from({ length: 60 }, (_, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[
                      styles.secondsPickerOption,
                   
                    ]}
                    onPress={() => {
                   
                      const newDate = new Date(alarmDate);
                      newDate.setSeconds(i);
                      onDateChange(newDate);
                    }}
                  >
                    <Text style={[
                      styles.secondsPickerOptionText,
                
                    ]}>
                      {i.toString().padStart(2, '0')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </View>
      </Modal>
      
      <TouchableOpacity
        style={[
          styles.actionButton, 
          styles.scheduleButton, 
          (!hasAudio || isScheduled) && styles.actionButtonDisabled
        ]}
        onPress={onSchedule}
        disabled={!hasAudio || isScheduled}
      >
        <Text style={styles.actionButtonText}>
          {isScheduled ? 'Alarm Scheduled' : 'Schedule Alarm'}
        </Text>
      </TouchableOpacity>
      
      {isScheduled && (
        <View style={styles.scheduledAlarmInfo}>
          <Text style={styles.scheduledAlarmText}>
            Scheduled for: {formatDateTime(alarmDate)}
          </Text>
          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={onCancel}
          >
            <Text style={styles.actionButtonText}>Cancel Alarm</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {isAlarmPlaying && (
        <View style={styles.playingAlarmInfo}>
          <Text style={styles.playingAlarmText}>
            🔔 Alarm is ringing! Walk 20 steps to stop it.
          </Text>
        </View>
      )}
    </View>
  );
}

export default AlarmScheduler;

