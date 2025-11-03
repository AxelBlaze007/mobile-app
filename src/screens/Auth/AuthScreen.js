import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const AuthScreen = () => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>AttendEase</Text>
        <Text style={styles.subtitle}>Face Detection Attendance System</Text>
      </View>

      <View style={styles.content}>
        <TouchableOpacity
          style={[styles.roleButton, styles.adminButton]}
          onPress={() => navigation.navigate('Login', { role: 'admin' })}
        >
          <Text style={styles.roleButtonText}>Login as Admin</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleButton, styles.employeeButton]}
          onPress={() => navigation.navigate('Login', { role: 'employee' })}
        >
          <Text style={styles.roleButtonText}>Login as Employee</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.signupButton}
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.signupButtonText}>Create New Account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
    textAlign: 'center',
  },
  content: {
    gap: 16,
  },
  roleButton: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  adminButton: {
    backgroundColor: '#3b82f6',
  },
  employeeButton: {
    backgroundColor: '#10b981',
  },
  roleButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  signupButton: {
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  signupButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default AuthScreen;