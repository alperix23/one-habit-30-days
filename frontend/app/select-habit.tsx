import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

const PRESET_HABITS = [
  { id: 'water', name: 'Drink water', icon: '💧' },
  { id: 'walk', name: 'Walk 10 minutes', icon: '🚶' },
  { id: 'stretch', name: 'Stretch', icon: '🧘' },
  { id: 'read', name: 'Read', icon: '📖' },
  { id: 'meditate', name: 'Meditate', icon: '🧠' },
];

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

export default function SelectHabitScreen() {
  const [customHabit, setCustomHabit] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const getDeviceId = async () => {
    let deviceId = await AsyncStorage.getItem('device_id');
    if (!deviceId) {
      deviceId = Constants.sessionId || `device_${Date.now()}_${Math.random()}`;
      await AsyncStorage.setItem('device_id', deviceId);
    }
    return deviceId;
  };

  const handleStartHabit = async () => {
    const habitName = customHabit.trim() || (selectedPreset ? PRESET_HABITS.find(h => h.id === selectedPreset)?.name : '');
    
    console.log('handleStartHabit called with:', { habitName, customHabit, selectedPreset });
    
    if (!habitName) {
      Alert.alert('No Habit Selected', 'Please enter a custom habit or select a preset.');
      return;
    }

    setLoading(true);
    try {
      const deviceId = await getDeviceId();
      console.log('Device ID:', deviceId);
      console.log('Backend URL:', BACKEND_URL);
      console.log('Full URL:', `${BACKEND_URL}/api/habits`);
      
      const requestBody = {
        device_id: deviceId,
        name: habitName,
        is_custom: !selectedPreset,
        preset_type: selectedPreset,
      };
      console.log('Request body:', requestBody);
      
      const response = await fetch(`${BACKEND_URL}/api/habits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (!response.ok) {
        Alert.alert('Error', data.detail || 'Failed to create habit');
        setLoading(false);
        return;
      }

      // Store habit locally
      await AsyncStorage.setItem('active_habit', JSON.stringify(data));
      console.log('Habit stored in AsyncStorage, navigating to home...');
      
      // Navigate to home
      router.replace('/home');
      console.log('Navigation triggered');
    } catch (error) {
      console.error('Error creating habit:', error);
      Alert.alert('Error', `Failed to create habit: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetSelect = (presetId: string) => {
    setSelectedPreset(selectedPreset === presetId ? null : presetId);
    setCustomHabit(''); // Clear custom input when preset selected
  };

  const handleCustomInputChange = (text: string) => {
    setCustomHabit(text);
    setSelectedPreset(null); // Clear preset when typing custom
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            {/* Header */}
            <Text style={styles.title}>Choose Your Habit</Text>
            <Text style={styles.subtitle}>
              Pick one habit to focus on for the next 30 days.
            </Text>

            {/* Custom Input */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Create your own</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g., Read 5 pages"
                placeholderTextColor="#999999"
                value={customHabit}
                onChangeText={handleCustomInputChange}
                maxLength={50}
              />
            </View>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or choose a preset</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Preset Buttons */}
            <View style={styles.presetsContainer}>
              {PRESET_HABITS.map((habit) => (
                <TouchableOpacity
                  key={habit.id}
                  style={[
                    styles.presetButton,
                    selectedPreset === habit.id && styles.presetButtonSelected,
                  ]}
                  onPress={() => handlePresetSelect(habit.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.presetIcon}>{habit.icon}</Text>
                  <Text
                    style={[
                      styles.presetText,
                      selectedPreset === habit.id && styles.presetTextSelected,
                    ]}
                  >
                    {habit.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Start Button */}
            <TouchableOpacity
              style={[
                styles.startButton,
                (!customHabit.trim() && !selectedPreset) && styles.startButtonDisabled,
              ]}
              onPress={handleStartHabit}
              disabled={loading || (!customHabit.trim() && !selectedPreset)}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.startButtonText}>Start 30-Day Journey</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    marginBottom: 32,
    lineHeight: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 18,
    color: '#1A1A1A',
    minHeight: 56,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  dividerText: {
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#999999',
  },
  presetsContainer: {
    marginBottom: 32,
  },
  presetButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
  },
  presetButtonSelected: {
    borderColor: '#2C2C2C',
    backgroundColor: '#F8F8F8',
  },
  presetIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  presetText: {
    fontSize: 18,
    color: '#2C2C2C',
    fontWeight: '500',
  },
  presetTextSelected: {
    color: '#1A1A1A',
    fontWeight: '600',
  },
  startButton: {
    backgroundColor: '#2C2C2C',
    paddingVertical: 18,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 56,
    justifyContent: 'center',
    marginTop: 'auto',
  },
  startButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
});
