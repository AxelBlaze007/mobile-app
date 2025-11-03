import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { useAuthStore } from '../../store/authStore';
import { authAPI, faceAPI } from '../../services/api';

const SignupScreen = () => {
  const navigation = useNavigation();
  const { login, setLoading } = useAuthStore();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    post: '',
  });
  const [faceImage, setFaceImage] = useState(null);

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Permission to access camera roll is required!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setFaceImage(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    
    if (permissionResult.granted === false) {
      Alert.alert('Permission Required', 'Permission to access camera is required!');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setFaceImage(result.assets[0]);
    }
  };

  const showImagePicker = () => {
    Alert.alert(
      'Select Image',
      'Choose how you want to add your photo',
      [
        { text: 'Camera', onPress: takePhoto },
        { text: 'Gallery', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleSignup = async () => {
    if (!formData.name || !formData.email || !formData.password) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please fill in all required fields',
      });
      return;
    }

    if (formData.role === 'employee' && !faceImage) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Face image is required for employee registration',
      });
      return;
    }

    try {
      setLoading(true);

      // First, register the user
      const signupResponse = await authAPI.signup(formData);
      
      if (!signupResponse.success) {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: signupResponse.message || 'Signup failed',
        });
        return;
      }

      // If employee with face image, upload face data
      if (formData.role === 'employee' && faceImage) {
        const faceFormData = new FormData();
        faceFormData.append('image', {
          uri: faceImage.uri,
          type: 'image/jpeg',
          name: 'face.jpg',
        });
        faceFormData.append('employee_id', signupResponse.user.id);
        faceFormData.append('name', formData.name);

        const faceResponse = await faceAPI.addFace(faceFormData);
        
        if (!faceResponse.success) {
          Toast.show({
            type: 'warning',
            text1: 'Warning',
            text2: 'Account created but face registration failed. Please contact admin.',
          });
        }
      }

      // Auto login after successful signup
      await login(signupResponse.user, signupResponse.token);
      
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Account created successfully',
      });

    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.response?.data?.message || 'Signup failed',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join AttendEase today</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              value={formData.email}
              onChangeText={(text) => setFormData({ ...formData, email: text })}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              value={formData.password}
              onChangeText={(text) => setFormData({ ...formData, password: text })}
              secureTextEntry
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Role *</Text>
            <View style={styles.roleContainer}>
              <TouchableOpacity
                style={[
                  styles.roleOption,
                  formData.role === 'admin' && styles.roleOptionSelected,
                ]}
                onPress={() => setFormData({ ...formData, role: 'admin' })}
              >
                <Text
                  style={[
                    styles.roleOptionText,
                    formData.role === 'admin' && styles.roleOptionTextSelected,
                  ]}
                >
                  Admin
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.roleOption,
                  formData.role === 'employee' && styles.roleOptionSelected,
                ]}
                onPress={() => setFormData({ ...formData, role: 'employee' })}
              >
                <Text
                  style={[
                    styles.roleOptionText,
                    formData.role === 'employee' && styles.roleOptionTextSelected,
                  ]}
                >
                  Employee
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {formData.role === 'employee' && (
            <>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Post/Position</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your position"
                  value={formData.post}
                  onChangeText={(text) => setFormData({ ...formData, post: text })}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Face Image *</Text>
                <TouchableOpacity style={styles.imagePickerButton} onPress={showImagePicker}>
                  {faceImage ? (
                    <Image source={{ uri: faceImage.uri }} style={styles.previewImage} />
                  ) : (
                    <Text style={styles.imagePickerText}>Tap to add your photo</Text>
                  )}
                </TouchableOpacity>
              </View>
            </>
          )}

          <TouchableOpacity style={styles.signupButton} onPress={handleSignup}>
            <Text style={styles.signupButtonText}>Create Account</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Already have an account? Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#64748b',
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  roleContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  roleOption: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  roleOptionSelected: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  roleOptionText: {
    fontSize: 16,
    color: '#374151',
  },
  roleOptionTextSelected: {
    color: 'white',
  },
  imagePickerButton: {
    height: 120,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  imagePickerText: {
    color: '#6b7280',
    fontSize: 16,
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  signupButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  signupButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  backButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  backButtonText: {
    color: '#6b7280',
    fontSize: 16,
  },
});

export default SignupScreen;