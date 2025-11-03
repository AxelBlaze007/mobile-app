import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { useAuthStore } from './src/store/authStore';
import AuthScreen from './src/screens/Auth/AuthScreen';
import LoginScreen from './src/screens/Auth/LoginScreen';
import SignupScreen from './src/screens/Auth/SignupScreen';
import AdminNavigator from './src/navigation/AdminNavigator';
import EmployeeNavigator from './src/navigation/EmployeeNavigator';

const Stack = createStackNavigator();

export default function App() {
  const { user, initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, []);

  return (
    <PaperProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {user ? (
            user.role === 'admin' ? (
              <Stack.Screen name="Admin" component={AdminNavigator} />
            ) : (
              <Stack.Screen name="Employee" component={EmployeeNavigator} />
            )
          ) : (
            <>
              <Stack.Screen name="Auth" component={AuthScreen} />
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="Signup" component={SignupScreen} />
            </>
          )}
        </Stack.Navigator>
        <Toast />
      </NavigationContainer>
    </PaperProvider>
  );
}