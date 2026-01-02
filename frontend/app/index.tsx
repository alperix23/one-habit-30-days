import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

export default function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* App Title */}
        <Text style={styles.title}>Bir Alışkanlık{"\n"}30 Gün</Text>
        
        {/* Philosophy */}
        <View style={styles.philosophyContainer}>
          <Text style={styles.philosophy}>
            Aynı anda sadece bir alışkanlığa odaklan.{"\n"}
            30 gün boyunca sürdür.{"\n"}
            Dikkat dağınıklığı yok. Aşırı yük yok.
          </Text>
        </View>
        
        {/* Tagline */}
        <Text style={styles.tagline}>
          Alışkanlıklar başarısız olmaz.{"\n"}Aşırı yüklenirler.
        </Text>
        
        {/* CTA Button */}
        <TouchableOpacity 
          style={styles.button}
          onPress={() => router.push('/select-habit')}
          activeOpacity={0.8}
        >
          <Text style={styles.buttonText}>Başla</Text>
        </TouchableOpacity>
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: '700',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 48,
    letterSpacing: -1,
  },
  philosophyContainer: {
    marginBottom: 32,
  },
  philosophy: {
    fontSize: 20,
    lineHeight: 32,
    color: '#2C2C2C',
    textAlign: 'center',
    fontWeight: '400',
  },
  tagline: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 64,
    lineHeight: 24,
  },
  button: {
    backgroundColor: '#2C2C2C',
    paddingVertical: 18,
    paddingHorizontal: 48,
    borderRadius: 8,
    minWidth: width - 64,
    minHeight: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '600',
  },
});
