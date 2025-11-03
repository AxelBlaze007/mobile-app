import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { faceAPI } from '../../services/api';
import Toast from 'react-native-toast-message';

const AttendanceCamera = ({ navigation }) => {
  const { user } = useAuthStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState('front');
  const [isProcessing, setIsProcessing] = useState(false);
  const cameraRef = useRef(null);

  useEffect(() => {
    if (!permission) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  // Debug logging
  useEffect(() => {
    console.log('Camera permission:', permission);
  }, [permission]);

  const takePicture = async () => {
    if (cameraRef.current && !isProcessing) {
      try {
        setIsProcessing(true);
        
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
          base64: false,
        });

        await processAttendance(photo);
      } catch (error) {
        console.error('Error taking picture:', error);
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to capture image',
        });
        setIsProcessing(false);
      }
    }
  };

  const processAttendance = async (photo) => {
    try {
      const formData = new FormData();
      
      // Use 'file1' to match your existing backend endpoint
      formData.append('file1', {
        uri: photo.uri,
        type: 'image/jpeg',
        name: `attendance_${Date.now()}.jpg`,
      });

      console.log('=== SENDING FACE MATCH REQUEST ===');
      console.log('User:', user.name);
      console.log('User ID:', user.id);
      console.log('FormData contents:');
      console.log('- file1: present');
      console.log('- filename:', formData._parts ? formData._parts[0][1].name : 'unknown');
      console.log('=====================================');
      
      // Try with native fetch first (same as face registration)
      try {
        console.log('Attempting face match with fetch...');
        const response = await fetch('http://192.168.1.2:5000/face_match', {
          method: 'POST',
          body: formData,
          // Don't set Content-Type header - let browser set it with boundary
        });
        
        const result = await response.json();
        console.log('=== FACE MATCH RESPONSE DETAILS ===');
        console.log('Full response object:', JSON.stringify(result, null, 2));
        console.log('Response status code:', response.status);
        console.log('result.success:', result.success, '(type:', typeof result.success, ')');
        console.log('result.message:', result.message);
        console.log('result.employee_name:', result.employee_name);
        console.log('===================================');

        // Check if face was recognized - simplified and correct checking
        const isSuccess = result.success === true;
        
        console.log('Final success evaluation:', isSuccess);
        console.log('Backend says success:', result.success);
        console.log('Employee name returned:', result.employee_name);

        if (isSuccess) {
          Toast.show({
            type: 'success',
            text1: 'Success!',
            text2: `Attendance marked successfully for ${result.employee_name || user.name}`,
          });
          
          // Navigate back to dashboard and refresh attendance status
          navigation.navigate('EmployeeTabs', { 
            screen: 'Dashboard',
            params: { refreshAttendance: Date.now() }
          });
        } else {
          Alert.alert(
            'Face Not Recognized',
            `Your face was not recognized in our system. Please ensure:\n\n• Good lighting conditions\n• Face clearly visible\n• Try again or contact admin if issue persists`,
            [
              {
                text: 'Retry',
                onPress: () => setIsProcessing(false),
              },
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => navigation.goBack(),
              },
            ]
          );
        }
      } catch (fetchError) {
        console.log('Fetch face match failed, trying axios...', fetchError.message);
        
        // Fallback to axios
        const response = await faceAPI.matchFace(formData);
        console.log('Axios face match response:', response);

        // Check if face was recognized - simplified checking
        if (response.success === true) {
          Toast.show({
            type: 'success',
            text1: 'Success!',
            text2: `Attendance marked successfully for ${response.employee_name || user.name}`,
          });
          
          // Navigate back to dashboard and refresh attendance status
          navigation.navigate('EmployeeTabs', { 
            screen: 'Dashboard',
            params: { refreshAttendance: Date.now() }
          });
        } else {
          Alert.alert(
            'Face Not Recognized',
            `Your face was not recognized in our system. Please ensure:\n\n• Good lighting conditions\n• Face clearly visible\n• Try again or contact admin if issue persists`,
            [
              {
                text: 'Retry',
                onPress: () => setIsProcessing(false),
              },
              {
                text: 'Cancel',
                style: 'cancel',
                onPress: () => navigation.goBack(),
              },
            ]
          );
        }
      }
    } catch (error) {
      console.error('Error processing attendance:', error);
      Alert.alert(
        'Error',
        'Failed to process attendance. Please check your internet connection and try again.',
        [
          {
            text: 'Retry',
            onPress: () => setIsProcessing(false),
          },
          {
            text: 'Cancel',
            style: 'cancel',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    }
  };

  const flipCamera = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#10b981" />
        <Text style={styles.loadingText}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <MaterialIcons name="camera-alt" size={64} color="#9ca3af" />
        <Text style={styles.errorText}>No access to camera</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {isProcessing && (
        <View style={styles.processingOverlay}>
          <ActivityIndicator size="large" color="#10b981" />
          <Text style={styles.processingText}>Processing attendance...</Text>
        </View>
      )}

      <View style={styles.container}>
        <CameraView
          style={styles.camera}
          facing={facing}
          ref={cameraRef}
        />
      </View>
      
      {/* Controls positioned absolutely over the camera */}
      <View style={styles.header}>
        <Text style={styles.headerText}>Position your face in the frame</Text>
        <Text style={styles.subHeaderText}>Make sure your face is clearly visible</Text>
      </View>

      <View style={styles.faceFrame} />

      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => navigation.goBack()}
          disabled={isProcessing}
        >
          <MaterialIcons name="close" size={32} color="white" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.captureButton, isProcessing && styles.captureButtonDisabled]}
          onPress={takePicture}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <MaterialIcons name="camera" size={32} color="white" />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={flipCamera}
          disabled={isProcessing}
        >
          <MaterialIcons name="flip-camera-ios" size={32} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  header: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 1,
  },
  headerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  subHeaderText: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginTop: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: -1, height: 1 },
    textShadowRadius: 10,
  },
  faceFrame: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 200,
    height: 250,
    marginTop: -125,
    marginLeft: -100,
    borderWidth: 2,
    borderColor: '#10b981',
    borderRadius: 20,
    backgroundColor: 'transparent',
    zIndex: 1,
  },
  controls: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
    zIndex: 1,
  },
  controlButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonDisabled: {
    backgroundColor: '#6b7280',
  },
  processingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  processingText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  loadingText: {
    color: '#6b7280',
    fontSize: 16,
    marginTop: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#10b981',
    borderRadius: 8,
  },
  backButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AttendanceCamera;