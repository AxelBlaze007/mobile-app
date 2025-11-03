import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import MapView, { Marker, Circle } from 'react-native-maps';
import { useAuthStore } from '../../store/authStore';
import { getCurrentLocation, isWithinGeofence, watchLocation, stopLocationWatch } from '../../utils/location';
import { geofenceAPI, attendanceAPI } from '../../services/api';
import Toast from 'react-native-toast-message';
import { useFocusEffect } from '@react-navigation/native';

const EmployeeDashboard = ({ navigation }) => {
  const { user } = useAuthStore();
  const [currentLocation, setCurrentLocation] = useState(null);
  const [geofence, setGeofence] = useState(null);
  const [isWithinOffice, setIsWithinOffice] = useState(false);
  const [distance, setDistance] = useState(null);
  const [locationWatcher, setLocationWatcher] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [todayAttendanceMarked, setTodayAttendanceMarked] = useState(false);
  const [todayAttendanceTime, setTodayAttendanceTime] = useState(null);

  const fetchGeofence = async () => {
    try {
      const response = await geofenceAPI.getGeofence();
      if (response.success && response.geofence) {
        setGeofence(response.geofence);
      }
    } catch (error) {
      console.error('Error fetching geofence:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load office location',
      });
    }
  };

  const startLocationTracking = async () => {
    try {
      // Get initial location
      const location = await getCurrentLocation();
      setCurrentLocation(location);

      // Start watching location changes
      const watcher = await watchLocation(
        (newLocation) => {
          setCurrentLocation(newLocation);
          checkGeofenceStatus(newLocation);
        },
        (error) => {
          console.error('Location watch error:', error);
          Toast.show({
            type: 'error',
            text1: 'Location Error',
            text2: 'Failed to track location',
          });
        }
      );

      setLocationWatcher(watcher);
      
      // Check initial geofence status
      if (geofence) {
        checkGeofenceStatus(location);
      }
    } catch (error) {
      console.error('Error starting location tracking:', error);
      Alert.alert(
        'Location Permission',
        'Location access is required to mark attendance. Please enable location services.',
        [
          { text: 'OK', onPress: () => {} }
        ]
      );
    }
  };

  const checkGeofenceStatus = (location) => {
    if (!geofence || !location) return;

    const result = isWithinGeofence(
      location.latitude,
      location.longitude,
      geofence.latitude,
      geofence.longitude,
      geofence.radius
    );

    setIsWithinOffice(result.isInside);
    setDistance(Math.round(result.distance));
  };

  const checkTodayAttendance = async () => {
    try {
      const today = new Date();
      const todayFormatted = today.toLocaleDateString('en-GB'); // DD/MM/YYYY format
      
      console.log('=== CHECKING TODAY ATTENDANCE ===');
      console.log('Today formatted:', todayFormatted);
      console.log('User ID:', user.id);
      console.log('User name:', user.name);
      
      // The backend stores attendance with employee name, not user ID
      const response = await attendanceAPI.getAttendance(user.name);
      console.log('Attendance response:', response);
      
      if (response.success && response.attendance) {
        console.log('All attendance records:', response.attendance);
        
        // Backend stores attendance with employee name (from face recognition result)
        const todayRecord = response.attendance.find(record => {
          console.log(`Checking record: date=${record.date}, id=${record.id}`);
          return record.date === todayFormatted && record.id === user.name;
        });
        
        console.log('Today record found:', todayRecord);
        
        if (todayRecord) {
          setTodayAttendanceMarked(true);
          setTodayAttendanceTime(todayRecord.time);
          console.log('Attendance marked at:', todayRecord.time);
        } else {
          setTodayAttendanceMarked(false);
          setTodayAttendanceTime(null);
          console.log('No attendance record found for today');
        }
      }
      console.log('================================');
    } catch (error) {
      console.error('Error checking today attendance:', error);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchGeofence();
    await checkTodayAttendance();
    if (currentLocation && geofence) {
      checkGeofenceStatus(currentLocation);
    }
    setIsRefreshing(false);
  };

  const handleMarkAttendance = () => {
    if (!isWithinOffice) {
      Alert.alert(
        'Outside Office Area',
        `You are ${distance}m away from the office. You need to be within ${geofence?.radius}m to mark attendance.`,
        [{ text: 'OK' }]
      );
      return;
    }

    navigation.navigate('AttendanceCamera');
  };

  useEffect(() => {
    fetchGeofence();
    checkTodayAttendance();
  }, []);

  useEffect(() => {
    if (geofence) {
      startLocationTracking();
    }

    return () => {
      if (locationWatcher) {
        stopLocationWatch(locationWatcher);
      }
    };
  }, [geofence]);

  // Refresh attendance status when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      checkTodayAttendance();
    }, [])
  );

  const getStatusColor = () => {
    if (!currentLocation) return '#6b7280';
    return isWithinOffice ? '#10b981' : '#ef4444';
  };

  const getStatusText = () => {
    if (!currentLocation) return 'Getting location...';
    if (isWithinOffice) return 'You are in the office area';
    return `You are ${distance}m away from office`;
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>Hello, {user?.name}!</Text>
        <Text style={styles.subGreeting}>Ready to mark your attendance?</Text>
      </View>

      {/* Location Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <MaterialIcons 
            name="location-on" 
            size={24} 
            color={getStatusColor()} 
          />
          <Text style={styles.statusTitle}>Location Status</Text>
        </View>
        <Text style={[styles.statusText, { color: getStatusColor() }]}>
          {getStatusText()}
        </Text>
        {distance && (
          <Text style={styles.distanceText}>
            Distance from office: {distance}m (Max allowed: {geofence?.radius || 0}m)
          </Text>
        )}
      </View>

      {/* Map - Only show if attendance not marked today */}
      {!todayAttendanceMarked && (
        <View style={styles.mapContainer}>
          <Text style={styles.sectionTitle}>Office Location</Text>
          {currentLocation && geofence ? (
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: geofence.latitude,
                longitude: geofence.longitude,
                latitudeDelta: 0.01,
                longitudeDelta: 0.01,
              }}
              showsUserLocation={true}
              showsMyLocationButton={true}
            >
              {/* Office Marker */}
              <Marker
                coordinate={{
                  latitude: geofence.latitude,
                  longitude: geofence.longitude,
                }}
                title="Office Location"
                description="AttendEase Office"
                pinColor="#3b82f6"
              />
              
              {/* Geofence Circle */}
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
              
              {/* User Location Marker */}
              <Marker
                coordinate={{
                  latitude: currentLocation.latitude,
                  longitude: currentLocation.longitude,
                }}
                title="Your Location"
                pinColor={isWithinOffice ? "#10b981" : "#ef4444"}
              />
            </MapView>
          ) : (
            <View style={styles.mapPlaceholder}>
              <MaterialIcons name="location-off" size={48} color="#9ca3af" />
              <Text style={styles.mapPlaceholderText}>Loading map...</Text>
            </View>
          )}
        </View>
      )}

      {/* Attendance Button */}
      <View style={styles.attendanceContainer}>
        {todayAttendanceMarked ? (
          <View style={styles.attendanceMarkedContainer}>
            <MaterialIcons 
              name="check-circle" 
              size={32} 
              color="#10b981" 
            />
            <Text style={styles.attendanceMarkedText}>
              Your today's attendance has been marked
            </Text>
            <Text style={styles.attendanceTimeText}>
              Marked at: {todayAttendanceTime}
            </Text>
          </View>
        ) : (
          <>
            <TouchableOpacity
              style={[
                styles.attendanceButton,
                {
                  backgroundColor: isWithinOffice ? '#10b981' : '#9ca3af',
                },
              ]}
              onPress={handleMarkAttendance}
              disabled={!isWithinOffice}
            >
              <MaterialIcons 
                name="camera" 
                size={24} 
                color="white" 
              />
              <Text style={styles.attendanceButtonText}>
                {isWithinOffice ? 'Mark Attendance' : 'Not in Office Area'}
              </Text>
            </TouchableOpacity>
            
            {!isWithinOffice && (
              <Text style={styles.attendanceHint}>
                Move closer to the office to enable attendance marking
              </Text>
            )}
          </>
        )}
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Attendance')}
        >
          <MaterialIcons name="history" size={24} color="#3b82f6" />
          <Text style={styles.actionButtonText}>View My Attendance</Text>
          <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Profile')}
        >
          <MaterialIcons name="person" size={24} color="#3b82f6" />
          <Text style={styles.actionButtonText}>Update Profile</Text>
          <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
        </TouchableOpacity>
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
    borderBottomColor: '#e2e8f0',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  subGreeting: {
    fontSize: 16,
    color: '#6b7280',
  },
  statusCard: {
    margin: 20,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  distanceText: {
    fontSize: 14,
    color: '#6b7280',
  },
  mapContainer: {
    margin: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  map: {
    height: 200,
    borderRadius: 12,
  },
  mapPlaceholder: {
    height: 200,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapPlaceholderText: {
    marginTop: 8,
    fontSize: 16,
    color: '#9ca3af',
  },
  attendanceContainer: {
    margin: 20,
    alignItems: 'center',
  },
  attendanceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    marginBottom: 8,
  },
  attendanceButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  attendanceHint: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  attendanceMarkedContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  attendanceMarkedText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#15803d',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  attendanceTimeText: {
    fontSize: 14,
    color: '#16a34a',
    textAlign: 'center',
  },
  quickActions: {
    margin: 20,
  },
  actionButton: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#1f2937',
    marginLeft: 12,
  },
});

export default EmployeeDashboard;