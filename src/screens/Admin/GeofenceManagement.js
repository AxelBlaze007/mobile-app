import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import MapView, { Marker, Circle } from 'react-native-maps';
import { getCurrentLocation } from '../../utils/location';
import { geofenceAPI } from '../../services/api';
import Toast from 'react-native-toast-message';

const GeofenceManagement = () => {
  const [geofence, setGeofence] = useState({
    latitude: 28.6139,
    longitude: 77.2090,
    radius: 100,
    name: 'Office Location'
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [mapRegion, setMapRegion] = useState({
    latitude: 28.6139,
    longitude: 77.2090,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  const fetchGeofence = async () => {
    try {
      setIsLoading(true);
      const response = await geofenceAPI.getGeofence();
      
      if (response.success && response.geofence) {
        setGeofence(response.geofence);
        setMapRegion({
          latitude: response.geofence.latitude,
          longitude: response.geofence.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      }
    } catch (error) {
      console.error('Error fetching geofence:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load geofence data',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveGeofence = async () => {
    try {
      setIsLoading(true);
      
      const response = await geofenceAPI.updateGeofence({
        latitude: geofence.latitude,
        longitude: geofence.longitude,
        radius: geofence.radius,
        name: geofence.name,
      });
      
      if (response.success) {
        setIsEditing(false);
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: 'Geofence updated successfully',
        });
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: response.message || 'Failed to update geofence',
        });
      }
    } catch (error) {
      console.error('Error updating geofence:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to update geofence',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    try {
      const location = await getCurrentLocation();
      setGeofence(prev => ({
        ...prev,
        latitude: location.latitude,
        longitude: location.longitude,
      }));
      setMapRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Current location set as geofence center',
      });
    } catch (error) {
      Alert.alert(
        'Location Error',
        'Failed to get current location. Please ensure location services are enabled.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleMapPress = (event) => {
    if (isEditing) {
      const { latitude, longitude } = event.nativeEvent.coordinate;
      setGeofence(prev => ({
        ...prev,
        latitude,
        longitude,
      }));
    }
  };

  useEffect(() => {
    fetchGeofence();
  }, []);

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Geofence Configuration</Text>
        <Text style={styles.headerSubtitle}>
          Define the office area where employees can mark attendance
        </Text>
      </View>

      {/* Map */}
      <View style={styles.mapContainer}>
        <MapView
          style={styles.map}
          region={mapRegion}
          onRegionChangeComplete={setMapRegion}
          onPress={handleMapPress}
        >
          <Marker
            coordinate={{
              latitude: geofence.latitude,
              longitude: geofence.longitude,
            }}
            title={geofence.name}
            description="Office Location"
            draggable={isEditing}
            onDragEnd={(event) => {
              const { latitude, longitude } = event.nativeEvent.coordinate;
              setGeofence(prev => ({
                ...prev,
                latitude,
                longitude,
              }));
            }}
          />
          
          <Circle
            center={{
              latitude: geofence.latitude,
              longitude: geofence.longitude,
            }}
            radius={geofence.radius}
            fillColor="rgba(59, 130, 246, 0.2)"
            strokeColor="#3b82f6"
            strokeWidth={2}
          />
        </MapView>
        
        {isEditing && (
          <View style={styles.mapInstructions}>
            <Text style={styles.instructionText}>
              Tap on the map or drag the marker to set location
            </Text>
          </View>
        )}
      </View>

      {/* Configuration Form */}
      <View style={styles.configContainer}>
        <View style={styles.configHeader}>
          <Text style={styles.configTitle}>Geofence Settings</Text>
          {!isEditing ? (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setIsEditing(true)}
            >
              <MaterialIcons name="edit" size={20} color="#3b82f6" />
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setIsEditing(false);
                  fetchGeofence(); // Reset changes
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, isLoading && styles.saveButtonDisabled]}
                onPress={handleSaveGeofence}
                disabled={isLoading}
              >
                <Text style={styles.saveButtonText}>
                  {isLoading ? 'Saving...' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.formContainer}>
          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Location Name</Text>
            <TextInput
              style={[styles.formInput, !isEditing && styles.formInputDisabled]}
              value={geofence.name}
              onChangeText={(text) => setGeofence(prev => ({ ...prev, name: text }))}
              editable={isEditing}
              placeholder="Enter location name"
            />
          </View>

          <View style={styles.formRow}>
            <View style={styles.formGroupHalf}>
              <Text style={styles.formLabel}>Latitude</Text>
              <TextInput
                style={[styles.formInput, !isEditing && styles.formInputDisabled]}
                value={geofence.latitude.toString()}
                onChangeText={(text) => setGeofence(prev => ({ 
                  ...prev, 
                  latitude: parseFloat(text) || 0 
                }))}
                editable={isEditing}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.formGroupHalf}>
              <Text style={styles.formLabel}>Longitude</Text>
              <TextInput
                style={[styles.formInput, !isEditing && styles.formInputDisabled]}
                value={geofence.longitude.toString()}
                onChangeText={(text) => setGeofence(prev => ({ 
                  ...prev, 
                  longitude: parseFloat(text) || 0 
                }))}
                editable={isEditing}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.formLabel}>Radius (meters)</Text>
            <TextInput
              style={[styles.formInput, !isEditing && styles.formInputDisabled]}
              value={geofence.radius.toString()}
              onChangeText={(text) => setGeofence(prev => ({ 
                ...prev, 
                radius: parseFloat(text) || 0 
              }))}
              editable={isEditing}
              keyboardType="numeric"
              placeholder="Enter radius in meters"
            />
          </View>

          {isEditing && (
            <TouchableOpacity
              style={styles.locationButton}
              onPress={handleUseCurrentLocation}
            >
              <MaterialIcons name="my-location" size={20} color="#3b82f6" />
              <Text style={styles.locationButtonText}>Use Current Location</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoContainer}>
          <MaterialIcons name="info" size={20} color="#6b7280" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>How it works:</Text>
            <Text style={styles.infoText}>
              • Employees can only mark attendance when they are within the defined radius
            </Text>
            <Text style={styles.infoText}>
              • The system uses GPS to verify employee location
            </Text>
            <Text style={styles.infoText}>
              • Recommended radius: 50-200 meters depending on office size
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6b7280',
  },
  mapContainer: {
    height: 300,
    margin: 20,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapInstructions: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    backgroundColor: 'rgba(59, 130, 246, 0.9)',
    padding: 8,
    borderRadius: 8,
  },
  instructionText: {
    color: '#fff',
    fontSize: 14,
    textAlign: 'center',
  },
  configContainer: {
    margin: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  configHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  configTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },
  cancelButtonText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  saveButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#3b82f6',
  },
  saveButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  formContainer: {
    gap: 16,
  },
  formGroup: {
    gap: 8,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  formGroupHalf: {
    flex: 1,
    gap: 8,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1f2937',
  },
  formInputDisabled: {
    backgroundColor: '#f9fafb',
    color: '#6b7280',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3b82f6',
    backgroundColor: 'transparent',
    marginTop: 8,
  },
  locationButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: '500',
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginTop: 24,
    padding: 16,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 4,
  },
});

export default GeofenceManagement;