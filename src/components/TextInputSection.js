import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, TextInput } from 'react-native';
import { styles } from '../styles';

/**
 * Text input section with modal for entering alarm text
 * @param {Object} props
 * @param {string} props.messageText - Current message text
 * @param {Function} props.onSaveText - Callback when text is saved
 */
export function TextInputSection({ messageText, onSaveText }) {
  const [showModal, setShowModal] = useState(false);
  const [tempText, setTempText] = useState('');

  const openModal = () => {
    setTempText(messageText);
    setShowModal(true);
  };

  const saveText = () => {
    if (tempText.trim()) {
      onSaveText(tempText.trim());
    }
    setShowModal(false);
  };

  return (
    <View style={styles.stepContainer}>
      <View style={styles.stepHeader}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>2</Text>
        </View>
        <Text style={styles.stepTitle}>Enter Text</Text>
      </View>
      <TouchableOpacity style={styles.textInput} onPress={openModal}>
        <Text style={styles.textInputText} numberOfLines={3}>
          {messageText}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={showModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Enter Text</Text>
            <TextInput
              style={styles.modalTextInput}
              value={tempText}
              onChangeText={setTempText}
              placeholder="Enter text to convert to speech..."
              placeholderTextColor="#999"
              multiline
              numberOfLines={6}
              autoFocus
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonCancel]}
                onPress={() => setShowModal(false)}
              >
                <Text style={styles.modalButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSave]}
                onPress={saveText}
              >
                <Text style={styles.modalButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default TextInputSection;

