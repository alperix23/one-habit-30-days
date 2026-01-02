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
  { id: 'quit_smoking', name: 'Sigarayı bırak', icon: '🚭' },
  { id: 'drink_water', name: 'Su iç', icon: '💧' },
  { id: 'run', name: '10 dakika koş', icon: '🏃' },
  { id: 'pushups', name: '20 şınav çek', icon: '💪' },
  { id: 'read', name: '10 sayfa kitap oku', icon: '📖' },
  { id: 'quit_gambling', name: 'Kumarı bırak', icon: '🎰' },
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
    // Prevent multiple clicks
    if (loading) {
      console.log('Already loading, ignoring click');
      return;
    }

    const habitName = customHabit.trim() || (selectedPreset ? PRESET_HABITS.find(h => h.id === selectedPreset)?.name : '');
    
    console.log('handleStartHabit called with:', { habitName, customHabit, selectedPreset });
    
    if (!habitName) {
      Alert.alert('Alışkanlık Seçilmedi', 'Lütfen özel bir alışkanlık girin veya hazır seçeneklerden birini seçin.');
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
        if (data.detail && data.detail.includes('already have an active habit')) {
          Alert.alert('Hata', 'Zaten aktif bir alışkanlığınız var. Önce mevcut 30 günlük döngüyü tamamlayın.');
        } else {
          Alert.alert('Hata', data.detail || 'Alışkanlık oluşturulamadı');
        }
        setLoading(false);
        return;
      }

      // Store habit locally with verification
      try {
        await AsyncStorage.setItem('active_habit', JSON.stringify(data));
        
        // Verify storage was successful
        const stored = await AsyncStorage.getItem('active_habit');
        if (!stored) {
          throw new Error('AsyncStorage verification failed');
        }
        console.log('Habit stored and verified in AsyncStorage');
      } catch (storageError) {
        console.error('AsyncStorage error:', storageError);
        Alert.alert('Hata', 'Alışkanlık kaydedilemedi. Lütfen tekrar deneyin.');
        setLoading(false);
        return;
      }
      
      // Small delay to ensure all state updates are processed
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Navigate to home
      console.log('Navigating to home...');
      try {
        router.replace('/home');
        console.log('Navigation triggered successfully');
      } catch (navError) {
        console.error('Navigation error:', navError);
        // Fallback: try router.push instead
        router.push('/home');
      }
      
    } catch (error) {
      console.error('Error creating habit:', error);
      Alert.alert('Hata', `Alışkanlık oluşturulamadı: ${error.message || 'Bilinmeyen hata'}`);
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
            <Text style={styles.title}>Alışkanlığını Seç</Text>
            <Text style={styles.subtitle}>
              Önümüzdeki 30 gün boyunca odaklanacağın bir alışkanlık seç.
            </Text>

            {/* Custom Input */}
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Kendin oluştur</Text>
              <TextInput
                style={styles.input}
                placeholder="Örneğin: Her gün 5 sayfa oku"
                placeholderTextColor="#999999"
                value={customHabit}
                onChangeText={handleCustomInputChange}
                maxLength={50}
              />
            </View>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>veya hazır seçeneklerden seç</Text>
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
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color="#FFFFFF" size="large" />
                  <Text style={styles.loadingText}>Yükleniyor...</Text>
                </View>
              ) : (
                <Text style={styles.startButtonText}>30 Günlük Yolculuğa Başla</Text>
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
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
});
