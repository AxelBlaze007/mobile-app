import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/authStore';
import { attendanceAPI } from '../../services/api';
import Toast from 'react-native-toast-message';

const EmployeeAttendance = () => {
  const { user } = useAuthStore();
  const [attendanceData, setAttendanceData] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filterDate, setFilterDate] = useState('all');
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'calendar'
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [attendanceMap, setAttendanceMap] = useState(new Map());

  const fetchAttendance = async () => {
    try {
      setIsLoading(true);
      // Use employee name instead of user ID (same fix as dashboard)
      const response = await attendanceAPI.getAttendance(user.name);
      
      if (response.success) {
        // Sort by date (newest first)
        const sortedData = response.attendance.sort((a, b) => {
          const dateA = new Date(a.date.split('/').reverse().join('-'));
          const dateB = new Date(b.date.split('/').reverse().join('-'));
          return dateB - dateA;
        });
        setAttendanceData(sortedData);
        
        // Create attendance map for calendar view
        const attendanceMap = new Map();
        response.attendance.forEach(record => {
          // Convert DD/MM/YYYY to YYYY-MM-DD for easier processing
          const dateParts = record.date.split('/');
          const dateKey = `${dateParts[2]}-${dateParts[1].padStart(2, '0')}-${dateParts[0].padStart(2, '0')}`;
          attendanceMap.set(dateKey, record);
        });
        setAttendanceMap(attendanceMap);
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to load attendance data',
        });
      }
    } catch (error) {
      console.error('Error fetching attendance:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load attendance data',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    await fetchAttendance();
  };

  useEffect(() => {
    fetchAttendance();
    
    // Set initial month to current month, but if employee joined recently, 
    // we can navigate back to their joining month
    if (user.created_at) {
      const joiningDate = new Date(user.created_at);
      const today = new Date();
      
      // If employee joined in the current month or recently, start from current month
      // User can navigate back to see their joining month if needed
      setSelectedMonth(today);
    }
  }, []);

  // Calendar helper functions
  const getDaysInMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getMonthName = (date) => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(selectedMonth);
    newDate.setMonth(newDate.getMonth() + direction);
    
    // Limit from employee joining date to today
    const joiningDate = user.created_at ? new Date(user.created_at) : new Date();
    const today = new Date();
    
    if (newDate >= joiningDate && newDate <= today) {
      setSelectedMonth(newDate);
    }
  };

  const getAttendanceForDate = (date) => {
    const dateKey = date.toISOString().split('T')[0]; // YYYY-MM-DD format
    return attendanceMap.get(dateKey);
  };

  const isDateInRange = (date) => {
    const joiningDate = user.created_at ? new Date(user.created_at) : new Date();
    const today = new Date();
    
    // Only show dates from joining date onwards, not before
    return date >= joiningDate && date <= today;
  };

  const getFilteredData = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();

    switch (filterDate) {
      case 'today':
        const todayStr = today.toLocaleDateString('en-GB').replace(/\//g, '/');
        return attendanceData.filter(item => item.date === todayStr);
      
      case 'thisWeek':
        const oneWeekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        return attendanceData.filter(item => {
          const itemDate = new Date(item.date.split('/').reverse().join('-'));
          return itemDate >= oneWeekAgo && itemDate <= today;
        });
      
      case 'thisMonth':
        return attendanceData.filter(item => {
          const itemDate = new Date(item.date.split('/').reverse().join('-'));
          return itemDate.getMonth() === currentMonth && itemDate.getFullYear() === currentYear;
        });
      
      default:
        return attendanceData;
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'present':
        return '#10b981';
      case 'absent':
        return '#ef4444';
      case 'late':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  const getStatusIcon = (status) => {
    switch (status.toLowerCase()) {
      case 'present':
        return 'check-circle';
      case 'absent':
        return 'cancel';
      case 'late':
        return 'schedule';
      default:
        return 'help';
    }
  };

  const AttendanceItem = ({ item }) => (
    <View style={styles.attendanceItem}>
      <View style={styles.dateContainer}>
        <Text style={styles.dateText}>{item.date}</Text>
        <Text style={styles.timeText}>{item.time}</Text>
      </View>
      
      <View style={styles.statusContainer}>
        <MaterialIcons
          name={getStatusIcon(item.status)}
          size={24}
          color={getStatusColor(item.status)}
        />
        <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
          {item.status}
        </Text>
      </View>
    </View>
  );

  const FilterButton = ({ title, value, isActive }) => (
    <TouchableOpacity
      style={[styles.filterButton, isActive && styles.filterButtonActive]}
      onPress={() => setFilterDate(value)}
    >
      <Text style={[styles.filterButtonText, isActive && styles.filterButtonTextActive]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const CalendarDay = ({ date, attendance }) => {
    const today = new Date();
    const isToday = date.toDateString() === today.toDateString();
    const isInRange = isDateInRange(date);
    const dayNumber = date.getDate();
    
    return (
      <TouchableOpacity 
        style={[
          styles.calendarDay,
          !isInRange && styles.calendarDayDisabled,
          isToday && styles.calendarDayToday,
          attendance && styles.calendarDayPresent,
          !attendance && isInRange && date < today && styles.calendarDayAbsent
        ]}
        disabled={!isInRange}
      >
        <Text style={[
          styles.calendarDayText,
          !isInRange && styles.calendarDayTextDisabled,
          isToday && styles.calendarDayTextToday,
          attendance && styles.calendarDayTextPresent
        ]}>
          {dayNumber}
        </Text>
        {attendance && (
          <View style={styles.attendanceIndicator}>
            <MaterialIcons 
              name="check-circle" 
              size={12} 
              color="#10b981" 
            />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderCalendar = () => {
    const daysInMonth = getDaysInMonth(selectedMonth);
    const firstDay = getFirstDayOfMonth(selectedMonth);
    const days = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.calendarDay} />);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(selectedMonth.getFullYear(), selectedMonth.getMonth(), day);
      const attendance = getAttendanceForDate(date);
      
      days.push(
        <CalendarDay 
          key={day} 
          date={date} 
          attendance={attendance}
        />
      );
    }
    
    return days;
  };

  const filteredData = getFilteredData();
  const presentDays = filteredData.filter(item => item.status.toLowerCase() === 'present').length;
  const totalDays = filteredData.length;

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={<RefreshControl refreshing={isLoading} onRefresh={onRefresh} />}
    >
      {/* Stats Card */}
      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>Attendance Summary</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{presentDays}</Text>
            <Text style={styles.statLabel}>Present</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalDays - presentDays}</Text>
            <Text style={styles.statLabel}>Absent</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0}%</Text>
            <Text style={styles.statLabel}>Attendance</Text>
          </View>
        </View>
      </View>

      {/* View Toggle Buttons */}
      <View style={styles.viewToggleContainer}>
        <TouchableOpacity
          style={[styles.viewToggleButton, viewMode === 'list' && styles.viewToggleButtonActive]}
          onPress={() => setViewMode('list')}
        >
          <MaterialIcons name="list" size={20} color={viewMode === 'list' ? '#fff' : '#6b7280'} />
          <Text style={[styles.viewToggleText, viewMode === 'list' && styles.viewToggleTextActive]}>
            List
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.viewToggleButton, viewMode === 'calendar' && styles.viewToggleButtonActive]}
          onPress={() => setViewMode('calendar')}
        >
          <MaterialIcons name="calendar-today" size={20} color={viewMode === 'calendar' ? '#fff' : '#6b7280'} />
          <Text style={[styles.viewToggleText, viewMode === 'calendar' && styles.viewToggleTextActive]}>
            Calendar
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'calendar' ? (
        /* Calendar View */
        <View style={styles.calendarContainer}>
          {/* Month Navigation */}
          <View style={styles.monthNavigation}>
            <TouchableOpacity
              style={styles.monthNavButton}
              onPress={() => navigateMonth(-1)}
            >
              <MaterialIcons name="chevron-left" size={24} color="#6b7280" />
            </TouchableOpacity>
            <Text style={styles.monthTitle}>{getMonthName(selectedMonth)}</Text>
            <TouchableOpacity
              style={styles.monthNavButton}
              onPress={() => navigateMonth(1)}
            >
              <MaterialIcons name="chevron-right" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {/* Week Days Header */}
          <View style={styles.weekDaysHeader}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <Text key={day} style={styles.weekDayText}>{day}</Text>
            ))}
          </View>

          {/* Calendar Grid */}
          <View style={styles.calendarGrid}>
            {renderCalendar()}
          </View>

          {/* Calendar Legend */}
          <View style={styles.calendarLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#10b981' }]} />
              <Text style={styles.legendText}>Present</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#ef4444' }]} />
              <Text style={styles.legendText}>Absent</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, { backgroundColor: '#3b82f6' }]} />
              <Text style={styles.legendText}>Today</Text>
            </View>
          </View>
        </View>
      ) : (
        /* List View */
        <View>
          {/* Filter Buttons */}
          <View style={styles.filterContainer}>
            <FilterButton title="All" value="all" isActive={filterDate === 'all'} />
            <FilterButton title="Today" value="today" isActive={filterDate === 'today'} />
            <FilterButton title="This Week" value="thisWeek" isActive={filterDate === 'thisWeek'} />
            <FilterButton title="This Month" value="thisMonth" isActive={filterDate === 'thisMonth'} />
          </View>

      {/* Attendance List */}
      <View style={styles.listContainer}>
        <Text style={styles.listTitle}>Attendance Records</Text>
        
        {filteredData.length > 0 ? (
          <FlatList
            data={filteredData}
            keyExtractor={(item, index) => `${item.date}_${item.time}_${index}`}
            renderItem={({ item }) => <AttendanceItem item={item} />}
            refreshControl={
              <RefreshControl refreshing={isLoading} onRefresh={onRefresh} />
            }
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <View style={styles.emptyState}>
            <MaterialIcons name="event-busy" size={64} color="#9ca3af" />
            <Text style={styles.emptyStateText}>No attendance records found</Text>
            <Text style={styles.emptyStateSubtext}>
              {filterDate === 'all' 
                ? 'Start marking your attendance to see records here'
                : 'No records found for the selected filter'
              }
            </Text>
          </View>
        )}
        </View>
      </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  statsCard: {
    margin: 20,
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  filterButtonActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: '#fff',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 16,
  },
  attendanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  dateContainer: {
    flex: 1,
  },
  dateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  timeText: {
    fontSize: 14,
    color: '#6b7280',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  // View Toggle Styles
  viewToggleContainer: {
    flexDirection: 'row',
    margin: 20,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 4,
  },
  viewToggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    gap: 8,
  },
  viewToggleButtonActive: {
    backgroundColor: '#10b981',
  },
  viewToggleText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  viewToggleTextActive: {
    color: '#fff',
  },
  // Calendar Styles
  calendarContainer: {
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
  monthNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  monthNavButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  weekDaysHeader: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    paddingVertical: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: '14.28%', // 100% / 7 days
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    marginBottom: 4,
    position: 'relative',
  },
  calendarDayDisabled: {
    opacity: 0.3,
  },
  calendarDayToday: {
    backgroundColor: '#3b82f6',
  },
  calendarDayPresent: {
    backgroundColor: '#dcfce7',
    borderWidth: 1,
    borderColor: '#10b981',
  },
  calendarDayAbsent: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  calendarDayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
  },
  calendarDayTextDisabled: {
    color: '#9ca3af',
  },
  calendarDayTextToday: {
    color: '#fff',
    fontWeight: '600',
  },
  calendarDayTextPresent: {
    color: '#15803d',
    fontWeight: '600',
  },
  attendanceIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
  },
  calendarLegend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#6b7280',
  },
});

export default EmployeeAttendance;