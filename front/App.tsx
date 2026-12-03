import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { registerRootComponent } from 'expo';
import { DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/auth/AuthContext';
import { FeedbackProvider } from './src/components/Feedback';
import { LoadingView } from './src/components/StateViews';
import { RootNavigator } from './src/navigation/RootNavigator';
import { colors } from './src/theme/theme';

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};

function App() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_700Bold });

  if (!fontsLoaded) return <LoadingView />;

  return (
    <SafeAreaProvider>
      <FeedbackProvider>
        <AuthProvider>
          <NavigationContainer theme={navigationTheme}>
            <StatusBar style="light" backgroundColor={colors.primary} />
            <RootNavigator />
          </NavigationContainer>
        </AuthProvider>
      </FeedbackProvider>
    </SafeAreaProvider>
  );
}

registerRootComponent(App);
