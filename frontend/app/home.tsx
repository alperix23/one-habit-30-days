import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');
const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL || '';

interface Habit {
  id: string;
  name: string;
  start_date: string;
  current_day: number;
  completed_days: string[];
  status: string;
}

export default function HomeScreen() {
  const [habit, setHabit] = useState<Habit | null>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [todayCompleted, setTodayCompleted] = useState(false);

  useEffect(() => {
    console.log('HomeScreen mounted, loading habit...');
    loadHabit();
  }, []);

  const loadHabit = async () => {
    console.log('loadHabit called');
    try {
      const storedHabit = await AsyncStorage.getItem('active_habit');
      console.log('Stored habit from AsyncStorage:', storedHabit);
      
      if (storedHabit) {
        const habitData = JSON.parse(storedHabit);
        console.log('Parsed habit data:', habitData);
        setHabit(habitData);
        
        // Check if today is already completed
        const today = new Date().toISOString().split('T')[0];
        const completed = habitData.completed_days?.includes(today) || false;
        console.log('Today completed?', completed);
        setTodayCompleted(completed);
      } else {
        // No active habit, go back to selection
        console.log('No active habit found, redirecting to select-habit');
        router.replace('/select-habit');
      }
    } catch (error) {
      console.error('Error loading habit:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteDay = async () => {
    if (!habit || todayCompleted) return;

    setCompleting(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const response = await fetch(`${BACKEND_URL}/api/habits/${habit.id}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ date: today }),
      });

      const data = await response.json();

      if (!response.ok) {
        Alert.alert('Error', data.detail || 'Failed to mark day as complete');
        setCompleting(false);
        return;
      }

      // Update local state
      const updatedHabit = {
        ...habit,
        current_day: data.current_day,
        completed_days: [...habit.completed_days, today],
        status: data.status,
      };

      setHabit(updatedHabit);
      await AsyncStorage.setItem('active_habit', JSON.stringify(updatedHabit));
      setTodayCompleted(true);

      // Check if 30 days completed
      if (data.status === 'completed') {
        setTimeout(() => {
          router.replace('/completion');
        }, 1000);
      }
    } catch (error) {
      console.error('Error completing day:', error);
      Alert.alert('Error', 'Failed to mark day as complete. Please try again.');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2C2C2C" />
        </View>
      </SafeAreaView>
    );
  }

  if (!habit) {
    return null;
  }

  const progress = (habit.completed_days?.length || 0) / 30;
  const progressPercentage = Math.round(progress * 100);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Habit Name */}
        <View style={styles.habitSection}>
          <Text style={styles.habitName}>{habit.name}</Text>
        </View>

        {/* Day Counter */}
        <View style={styles.daySection}>
          <Text style={styles.dayLabel}>Day</Text>
          <Text style={styles.dayNumber}>{habit.current_day}</Text>
          <Text style={styles.dayTotal}>of 30</Text>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${progressPercentage}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {habit.completed_days?.length || 0} days completed
          </Text>
        </View>

        {/* Complete Button */}
        <View style={styles.buttonSection}>
          <TouchableOpacity
            style={[
              styles.completeButton,
              todayCompleted && styles.completeButtonDisabled,
            ]}
            onPress={handleCompleteDay}
            disabled={completing || todayCompleted}
            activeOpacity={0.8}
          >
            {completing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.completeButtonText}>
                {todayCompleted ? 'Done Today ✓' : 'Done Today'}
              </Text>
            )}
          </TouchableOpacity>

          {todayCompleted && (
            <Text style={styles.completedMessage}>
              Great job! See you tomorrow.
            </Text>
          )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 48,
    paddingBottom: 48,
  },
  habitSection: {
    marginBottom: 48,
    alignItems: 'center',
  },
  habitName: {
    fontSize: 28,
    fontWeight: '600',
    color: '#1A1A1A',
    textAlign: 'center',
  },
  daySection: {
    alignItems: 'center',
    marginBottom: 48,
  },
  dayLabel: {
    fontSize: 18,
    color: '#666666',
    marginBottom: 8,
  },
  dayNumber: {
    fontSize: 96,
    fontWeight: '700',
    color: '#2C2C2C',
    lineHeight: 96,
  },
  dayTotal: {
    fontSize: 24,
    color: '#666666',
    marginTop: 4,
  },
  progressSection: {
    marginBottom: 48,
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#4A4A4A',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
  },
  buttonSection: {
    marginTop: 'auto',
  },
  completeButton: {
    backgroundColor: '#2C2C2C',
    paddingVertical: 20,
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 64,
    justifyContent: 'center',
  },
  completeButtonDisabled: {
    backgroundColor: '#4A4A4A',
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
  },
  completedMessage: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginTop: 16,
    fontStyle: 'italic',
  },
});
