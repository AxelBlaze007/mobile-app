import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { MaterialIcons } from '@expo/vector-icons';
import EmployeeDashboard from '../screens/Employee/EmployeeDashboard';
import EmployeeAttendance from '../screens/Employee/EmployeeAttendance';
import EmployeeProfile from '../screens/Employee/EmployeeProfile';
import AttendanceCamera from '../screens/Employee/AttendanceCamera';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const EmployeeTabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: '#10b981',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
        tabBarActiveTintColor: '#10b981',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={EmployeeDashboard}
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="dashboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Attendance"
        component={EmployeeAttendance}
        options={{
          title: 'My Attendance',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="event-note" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={EmployeeProfile}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => (
            <MaterialIcons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const EmployeeNavigator = () => {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="EmployeeTabs" 
        component={EmployeeTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="AttendanceCamera"
        component={AttendanceCamera}
        options={{
          title: 'Mark Attendance',
          headerStyle: {
            backgroundColor: '#10b981',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
        }}
      />
    </Stack.Navigator>
  );
};

export default EmployeeNavigator;