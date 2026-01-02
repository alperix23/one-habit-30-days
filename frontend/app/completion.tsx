import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

interface Habit {
  id: string;
  name: string;
  completed_days: string[];
}

export default function CompletionScreen() {
  const [habit, setHabit] = useState<Habit | null>(null);
  const [completionRate, setCompletionRate] = useState(0);

  useEffect(() => {
    loadCompletedHabit();
  }, []);

  const loadCompletedHabit = async () => {
    try {
      const storedHabit = await AsyncStorage.getItem('active_habit');
      if (storedHabit) {
        const habitData = JSON.parse(storedHabit);
        setHabit(habitData);
        setCompletionRate(habitData.completed_days?.length || 0);
      }
    } catch (error) {
      console.error('Error loading habit:', error);
    }
  };

  const handleRestartSameHabit = async () => {
    if (!habit) return;
    
    // Clear active habit and go back to selection with same habit name
    await AsyncStorage.removeItem('active_habit');
    router.replace('/select-habit');
  };

  const handleChooseNewHabit = async () => {
    // Clear active habit and go to selection
    await AsyncStorage.removeItem('active_habit');
    router.replace('/select-habit');
  };

  if (!habit) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Success Message */}
        <View style={styles.celebrationSection}>
          <Text style={styles.celebrationEmoji}>🎉</Text>
          <Text style={styles.celebrationTitle}>Başardın!</Text>
          <Text style={styles.celebrationSubtitle}>30 gün tamamlandı</Text>
        </View>

        {/* Habit Summary */}
        <View style={styles.summarySection}>
          <Text style={styles.habitName}>{habit.name}</Text>
          <View style={styles.statsContainer}>
            <Text style={styles.statsText}>
              <Text style={styles.statsHighlight}>{completionRate} günde</Text>
              {' '}30 günün{' '}
              <Text style={styles.statsHighlight}>{completionRate}</Text> gününü tamamladın
            </Text>
          </View>
        </View>

        {/* Message */}
        <View style={styles.messageSection}>
          <Text style={styles.message}>
            Tutarlılık mükemmellikten önemlidir.{"\n"}
            Bir temel oluşturdun.
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonSection}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleChooseNewHabit}
            activeOpacity={0.8}
          >
            <Text style={styles.primaryButtonText}>Yeni Alışkanlık Seç</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={handleRestartSameHabit}
            activeOpacity={0.8}
          >
            <Text style={styles.secondaryButtonText}>Aynı Alışkanlığa Devam Et</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 48,
    paddingBottom: 32,
  },
  celebrationSection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  celebrationEmoji: {
    fontSize: 80,
    marginBottom: 24,
  },
  celebrationTitle: {
    fontSize: 40,
    fontWeight: '700',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  celebrationSubtitle: {
    fontSize: 20,
    color: '#666666',
  },
  summarySection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    marginBottom: 32,
  },
  habitName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 16,
  },
  statsContainer: {
    alignItems: 'center',
  },
  statsText: {
    fontSize: 18,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 28,
  },
  statsHighlight: {
    fontWeight: '700',
    color: '#2C2C2C',
  },
  messageSection: {
    marginBottom: 48,
  },
  message: {
    fontSize: 18,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 28,
    fontStyle: 'italic',
  },
  buttonSection: {
    marginTop: 'auto',
  },
  primaryButton: {
    backgroundColor: '#2C2C2C',
    paddingVertical: 18,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 56,
    justifyContent: 'center',
    marginBottom: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#2C2C2C',
    paddingVertical: 18,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 56,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#2C2C2C',
    fontSize: 20,
    fontWeight: '600',
  },
});
