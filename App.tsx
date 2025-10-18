import React, { Children } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// 1. YENİ: Departman Yöneticimizi (AuthProvider) ve Kimliğimizi (useAuth) import et
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { TransactionsProvider } from './src/context/TransactionsContext';

// Ekranları import et
import AuthScreen from './src/screens/AuthScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import HomeScreen from './src/screens/HomeScreen';

const Stack = createNativeStackNavigator();

// 2. YENİ: Ayrı bir 'AppNavigator' bileşeni oluşturduk.
// Neden? Çünkü 'useAuth' kimliği, 'AuthProvider'ın *içinde* kullanılmak zorundadır.
function AppNavigator() {
  // 3. 'useAuth' kimliğimizi kullanarak merkezi arşivden 'session' verisini çektik
  const { session } = useAuth();

  // App.tsx'teki eski 'if (loading)' satırı artık yok, çünkü o işi AuthProvider yapıyor.
  
  return (
    <Stack.Navigator>
      {session && session.user ? (
        // Kullanıcı giriş yapmışsa
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'Harcamalarım' }}
        />
      ) : (
        // Kullanıcı giriş yapmamışsa
        <>
          <Stack.Screen
            name="Auth"
            component={AuthScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Register"
            component={RegisterScreen}
            options={{ title: 'Kayıt Ol' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}

// 4. Ana App bileşeni artık TERTEMİZ ("aptal").
// Tek işi, 'Vatandaşlık İşleri Dairesi' (AuthProvider) ile tüm uygulamayı sarmalamak.
export default function App() {
  return (
    <AuthProvider>
      {/* 2. Emlak/Vergi Dairesi (İçeride) */}
      <TransactionsProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </TransactionsProvider>
    </AuthProvider>
  );
}