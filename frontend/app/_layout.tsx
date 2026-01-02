import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#F5F5F5' },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="select-habit" />
        <Stack.Screen name="home" />
        <Stack.Screen name="completion" />
      </Stack>
    </>
  );
}
