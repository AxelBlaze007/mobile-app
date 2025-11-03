import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { employeeAPI, attendanceAPI, healthAPI } from '../../services/api';
import Toast from 'react-native-toast-message';

const AdminDashboard = ({ navigation }) => {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    systemHealth: 'Unknown',
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      // Fetch employees count
      const employeesResponse = await employeeAPI.getAllEmployees();
      const totalEmployees = employeesResponse.employees?.length || 0;

      // Fetch today's attendance
      const today = new Date().toISOString().split('T')[0];
      const attendanceResponse = await attendanceAPI.getAttendance(null, today, today);
      const presentToday = attendanceResponse.attendance?.length || 0;
      const absentToday = totalEmployees - presentToday;

      // Check system health
      const healthResponse = await healthAPI.check();
      const systemHealth = healthResponse.status || 'Unknown';

      setStats({
        totalEmployees,
        presentToday,
        absentToday,
        systemHealth,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load dashboard data',
      });
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchDashboardData();
    setIsRefreshing(false);
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const StatCard = ({ title, value, icon, color, onPress }) => (
    <TouchableOpacity style={[styles.statCard, { borderLeftColor: color }]} onPress={onPress}>
      <View style={styles.statContent}>
        <View style={styles.statTextContainer}>
          <Text style={styles.statTitle}>{title}</Text>
          <Text style={[styles.statValue, { color }]}>{value}</Text>
        </View>
        <MaterialIcons name={icon} size={32} color={color} />
      </View>
    </TouchableOpacity>
  );

  const QuickActionCard = ({ title, description, icon, color, onPress }) => (
    <TouchableOpacity style={styles.actionCard} onPress={onPress}>
      <View style={[styles.actionIcon, { backgroundColor: `${color}20` }]}>
        <MaterialIcons name={icon} size={24} color={color} />
      </View>
      <View style={styles.actionContent}>
        <Text style={styles.actionTitle}>{title}</Text>
        <Text style={styles.actionDescription}>{description}</Text>
      </View>
      <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome back, {user?.name}!</Text>
        <Text style={styles.subGreeting}>Here's what's happening at your office today</Text>
      </View>

      <View style={styles.statsContainer}>
        <StatCard
          title="Total Employees"
          value={stats.totalEmployees}
          icon="people"
          color="#3b82f6"
          onPress={() => navigation.navigate('Employees')}
        />
        <StatCard
          title="Present Today"
          value={stats.presentToday}
          icon="check-circle"
          color="#10b981"
          onPress={() => navigation.navigate('Attendance')}
        />
        <StatCard
          title="Absent Today"
          value={stats.absentToday}
          icon="cancel"
          color="#ef4444"
          onPress={() => navigation.navigate('Attendance')}
        />
        <StatCard
          title="System Health"
          value={stats.systemHealth}
          icon="health-and-safety"
          color={stats.systemHealth === 'OK' ? '#10b981' : '#f59e0b'}
        />
      </View>

      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        
        <QuickActionCard
          title="Manage Employees"
          description="Add, edit, or remove employees"
          icon="people"
          color="#3b82f6"
          onPress={() => navigation.navigate('Employees')}
        />
        
        <QuickActionCard
          title="View Attendance"
          description="Check attendance reports and analytics"
          icon="assessment"
          color="#10b981"
          onPress={() => navigation.navigate('Attendance')}
        />
        
        <QuickActionCard
          title="Set Geofence"
          description="Configure office location boundaries"
          icon="location-on"
          color="#f59e0b"
          onPress={() => navigation.navigate('Geofence')}
        />
        
        <QuickActionCard
          title="Admin Profile"
          description="Update your profile and settings"
          icon="account-circle"
          color="#8b5cf6"
          onPress={() => navigation.navigate('Profile')}
        />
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
  statsContainer: {
    padding: 20,
    gap: 16,
  },
  statCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statTextContainer: {
    flex: 1,
  },
  statTitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  quickActions: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  actionCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  actionDescription: {
    fontSize: 14,
    color: '#6b7280',
  },
});

export default AdminDashboard;