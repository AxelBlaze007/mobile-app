import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { attendanceAPI, employeeAPI } from "../../services/api";
import Toast from "react-native-toast-message";

const AttendanceReport = () => {
  const [attendanceData, setAttendanceData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [filterDate, setFilterDate] = useState("today");
  const [stats, setStats] = useState({
    totalPresent: 0,
    totalAbsent: 0,
    totalEmployees: 0,
    attendancePercentage: 0,
  });

  const fetchData = async () => {
    try {
      setIsLoading(true);

      // Fetch employees and attendance
      const [employeesResponse, attendanceResponse] = await Promise.all([
        employeeAPI.getAllEmployees(),
        attendanceAPI.getAttendance(),
      ]);

      if (employeesResponse.success) {
        setEmployees(employeesResponse.employees);
        console.log("Employees data:", employeesResponse.employees);
      }

      if (attendanceResponse.success) {
        setAttendanceData(attendanceResponse.attendance);
        console.log("Attendance data:", attendanceResponse.attendance);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to load attendance data",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getFilteredData = () => {
    const today = new Date();
    const todayStr = today.toLocaleDateString("en-GB").replace(/\//g, "/");

    switch (filterDate) {
      case "today":
        return attendanceData.filter((item) => item.date === todayStr);

      case "thisWeek":
        const oneWeekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        return attendanceData.filter((item) => {
          const itemDate = new Date(item.date.split("/").reverse().join("-"));
          return itemDate >= oneWeekAgo && itemDate <= today;
        });

      case "thisMonth":
        const currentMonth = today.getMonth();
        const currentYear = today.getFullYear();
        return attendanceData.filter((item) => {
          const itemDate = new Date(item.date.split("/").reverse().join("-"));
          return (
            itemDate.getMonth() === currentMonth &&
            itemDate.getFullYear() === currentYear
          );
        });

      default:
        return attendanceData;
    }
  };

  const getPresentEmployees = () => {
    if (filterDate === "today") {
      const today = new Date();
      const todayStr = today.toLocaleDateString("en-GB").replace(/\//g, "/");
      const todayRecords = attendanceData.filter((item) => item.date === todayStr);
      const presentRecords = todayRecords.filter((item) => 
        item.status?.toLowerCase() === "present"
      );
      console.log("Today string:", todayStr);
      console.log("Today records:", todayRecords);
      console.log("Present records:", presentRecords);
      return presentRecords;
    } else {
      const filteredData = getFilteredData();
      return filteredData.filter((item) => item.status?.toLowerCase() === "present");
    }
  };

  const getAbsentEmployees = () => {
    if (filterDate === "today") {
      const today = new Date();
      const todayStr = today.toLocaleDateString("en-GB").replace(/\//g, "/");
      const todayRecords = attendanceData.filter((item) => item.date === todayStr);
      const presentEmployeeIds = new Set(
        todayRecords
          .filter((item) => item.status?.toLowerCase() === "present")
          .map((item) => item.id || item.employeeId || item.employee_id || item.name)
      );
      
      // Get all employees who haven't checked in today - check multiple field names
      return employees.filter((emp) => 
        !presentEmployeeIds.has(emp.id) && 
        !presentEmployeeIds.has(emp.employee_id) && 
        !presentEmployeeIds.has(emp.name) &&
        !presentEmployeeIds.has(emp.email)
      );
    } else {
      const filteredData = getFilteredData();
      return filteredData.filter((item) => item.status?.toLowerCase() === "absent");
    }
  };

  const calculateStats = (data) => {
    const today = new Date();
    const todayStr = today.toLocaleDateString("en-GB").replace(/\//g, "/");

    // For today's stats, calculate based on all employees vs who checked in
    if (filterDate === "today") {
      const todayRecords = data.filter((item) => item.date === todayStr);
      const presentToday = todayRecords.filter(
        (item) => item.status?.toLowerCase() === "present"
      ).length;
      const totalEmployees = employees.length;
      const absentToday = totalEmployees - presentToday;
      const attendancePercentage =
        totalEmployees > 0
          ? Math.round((presentToday / totalEmployees) * 100)
          : 0;

      setStats({
        totalPresent: presentToday,
        totalAbsent: absentToday,
        totalEmployees,
        attendancePercentage,
      });
    } else {
      // For other periods, calculate based on records
      const employeeAttendance = {};

      data.forEach((record) => {
        const empId = record.id || record.employeeId || record.employee_id || record.name;
        if (!employeeAttendance[empId]) {
          employeeAttendance[empId] = {
            present: 0,
            total: 0,
          };
        }

        employeeAttendance[empId].total++;
        if (record.status?.toLowerCase() === "present") {
          employeeAttendance[empId].present++;
        }
      });

      const totalEmployees =
        Object.keys(employeeAttendance).length || employees.length;
      const totalPresent = Object.values(employeeAttendance).reduce(
        (sum, emp) => sum + emp.present,
        0
      );
      const totalRecords = Object.values(employeeAttendance).reduce(
        (sum, emp) => sum + emp.total,
        0
      );
      const totalAbsent = totalRecords - totalPresent;
      const attendancePercentage =
        totalRecords > 0 ? Math.round((totalPresent / totalRecords) * 100) : 0;

      setStats({
        totalPresent,
        totalAbsent,
        totalEmployees,
        attendancePercentage,
      });
    }
  };

  const exportReport = () => {
    Alert.alert("Export Report", "Choose export format", [
      { text: "CSV", onPress: () => exportToCSV() },
      { text: "PDF", onPress: () => exportToPDF() },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const exportToCSV = () => {
    Toast.show({
      type: "info",
      text1: "Export",
      text2: "CSV export feature will be implemented soon",
    });
  };

  const exportToPDF = () => {
    Toast.show({
      type: "info",
      text1: "Export",
      text2: "PDF export feature will be implemented soon",
    });
  };

  const onRefresh = () => {
    fetchData();
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const filteredData = getFilteredData();
    calculateStats(filteredData);
  }, [attendanceData, filterDate]);

  const filteredData = getFilteredData();
  const presentEmployees = getPresentEmployees();
  const absentEmployees = getAbsentEmployees();

  const FilterButton = ({ title, value, isActive }) => (
    <TouchableOpacity
      style={[styles.filterButton, isActive && styles.filterButtonActive]}
      onPress={() => setFilterDate(value)}
    >
      <Text
        style={[
          styles.filterButtonText,
          isActive && styles.filterButtonTextActive,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );

  const renderPresentEmployee = ({ item }) => {
    const employeeId = item.id || item.employeeId || item.employee_id || item.name;
    const employee = getEmployee(employeeId);

    return (
      <View style={styles.presentEmployeeItem}>
        <View style={styles.presentEmployeeAvatar}>
          <Text style={styles.presentEmployeeInitial}>
            {employee.name ? employee.name.charAt(0).toUpperCase() : "U"}
          </Text>
        </View>
        <View style={styles.presentEmployeeInfo}>
          <Text style={styles.presentEmployeeName}>{employee.name}</Text>
          <Text style={styles.presentEmployeeTime}>
            In: {formatTime(item.time || item.checkInTime)}
          </Text>
        </View>
        <View style={styles.presentStatusBadge}>
          <MaterialIcons name="check-circle" size={16} color="#10b981" />
        </View>
      </View>
    );
  };

  const renderAbsentEmployee = ({ item }) => {
    return (
      <View style={styles.absentEmployeeItem}>
        <View style={styles.absentEmployeeAvatar}>
          <Text style={styles.absentEmployeeInitial}>
            {item.name ? item.name.charAt(0).toUpperCase() : "U"}
          </Text>
        </View>
        <View style={styles.absentEmployeeInfo}>
          <Text style={styles.absentEmployeeName}>{item.name}</Text>
          <Text style={styles.absentEmployeeStatus}>No check-in today</Text>
        </View>
        <View style={styles.absentStatusBadge}>
          <MaterialIcons name="cancel" size={16} color="#ef4444" />
        </View>
      </View>
    );
  };

  const getEmployee = (employeeId) => {
    // Try multiple field names to match employee
    const employee = employees.find((emp) => 
      emp.id === employeeId || 
      emp.employee_id === employeeId || 
      emp.name === employeeId ||
      emp.email === employeeId
    );
    
    return employee || {
      name: "Unknown",
      email: "",
    };
  };

  const formatTime = (timeString) => {
    if (!timeString) return "--";
    return timeString;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "present":
        return "#10b981";
      case "absent":
        return "#ef4444";
      case "late":
        return "#f59e0b";
      default:
        return "#6b7280";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "present":
        return "check-circle";
      case "absent":
        return "cancel";
      case "late":
        return "schedule";
      default:
        return "help";
    }
  };

  const renderAttendanceItem = ({ item }) => {
    const employee = getEmployee(item.employeeId);

    return (
      <View style={styles.attendanceItem}>
        <View style={styles.attendanceHeader}>
          <View style={styles.employeeSection}>
            <View style={styles.employeeAvatar}>
              <Text style={styles.employeeInitial}>
                {employee.name ? employee.name.charAt(0).toUpperCase() : "U"}
              </Text>
            </View>
            <View style={styles.employeeInfo}>
              <Text style={styles.employeeName}>{employee.name}</Text>
              <Text style={styles.employeeEmail}>{employee.email}</Text>
            </View>
          </View>
          <View style={styles.statusContainer}>
            <MaterialIcons
              name={getStatusIcon(item.status)}
              size={20}
              color={getStatusColor(item.status)}
            />
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(item.status) },
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.attendanceDetails}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <MaterialIcons name="event" size={16} color="#6b7280" />
              <Text style={styles.detailText}>{item.date}</Text>
            </View>
            <View style={styles.detailItem}>
              <MaterialIcons name="access-time" size={16} color="#6b7280" />
              <Text style={styles.detailText}>
                In: {formatTime(item.checkInTime)}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <MaterialIcons name="access-time" size={16} color="#6b7280" />
              <Text style={styles.detailText}>
                Out: {formatTime(item.checkOutTime)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header with Export */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Attendance Report</Text>
        
        <TouchableOpacity style={styles.exportButton} onPress={exportReport}>
          <MaterialIcons name="download" size={20} color="#fff" />
          <Text style={styles.exportButtonText}>Export</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={[]}
        renderItem={() => null}
        ListHeaderComponent={
          <>
            {/* Stats Card */}
            <View style={styles.statsCard}>
              <Text style={styles.statsTitle}>Attendance Overview</Text>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: "#3b82f6" }]}>
                    {stats.totalEmployees}
                  </Text>
                  <Text style={styles.statLabel}>Total Employee</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: "#10b981" }]}>
                    {stats.totalPresent}
                  </Text>
                  <Text style={styles.statLabel}>Present</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={[styles.statValue, { color: "#ef4444" }]}>
                    {stats.totalAbsent}
                  </Text>
                  <Text style={styles.statLabel}>Absent</Text>
                </View>
              </View>
            </View>

            {/* Filter Controls */}
            <View style={styles.filterControlsContainer}>
              <View style={styles.filterContainer}>
                <FilterButton
                  title="Today"
                  value="today"
                  isActive={filterDate === "today"}
                />
                <FilterButton
                  title="Week"
                  value="thisWeek"
                  isActive={filterDate === "thisWeek"}
                />
                <FilterButton
                  title="Month"
                  value="thisMonth"
                  isActive={filterDate === "thisMonth"}
                />
                <FilterButton
                  title="All"
                  value="all"
                  isActive={filterDate === "all"}
                />
              </View>
            </View>

            {/* Present Employees Section */}
            {presentEmployees.length > 0 && (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons
                    name="check-circle"
                    size={20}
                    color="#10b981"
                  />
                  <Text style={styles.sectionTitle}>
                    Present Today ({presentEmployees.length})
                  </Text>
                </View>
                <View style={styles.employeeGrid}>
                  {presentEmployees.map((item, index) => (
                    <View key={`present-${item.id || item.employeeId || item.name}-${index}`}>
                      {renderPresentEmployee({ item })}
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Absent Employees Section */}
            {absentEmployees.length > 0 && filterDate === "today" && (
              <View style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <MaterialIcons name="cancel" size={20} color="#ef4444" />
                  <Text style={styles.sectionTitle}>
                    Absent Today ({absentEmployees.length})
                  </Text>
                </View>
                <View style={styles.employeeGrid}>
                  {absentEmployees.map((item, index) => (
                    <View key={`absent-${item.id}-${index}`}>
                      {renderAbsentEmployee({ item })}
                    </View>
                  ))}
                </View>
              </View>
            )}

          </>
        }
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  statsCard: {
    margin: 20,
    padding: 20,
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 16,
    textAlign: "center",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
  },
  statItem: {
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#1f2937",
  },
  filterControlsContainer: {
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  filterContainer: {
    flexDirection: "row",
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  filterButtonActive: {
    backgroundColor: "#3b82f6",
    borderColor: "#3b82f6",
  },
  filterButtonText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6b7280",
  },
  filterButtonTextActive: {
    color: "#fff",
  },
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#3b82f6",
  },
  exportButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#fff",
  },
  statsContainer: {
    flexDirection: "row",
    padding: 20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    gap: 8,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1f2937",
  },
  statLabel: {
    fontSize: 14,
    color: "#6b7280",
    fontWeight: "500",
  },
  listContainer: {
    padding: 20,
    gap: 12,
  },
  sectionContainer: {
    margin: 20,
    marginBottom: 0,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1f2937",
  },
  employeeGrid: {
    gap: 12,
  },
  presentEmployeeItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#10b981",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    marginBottom: 8,
  },
  presentEmployeeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#dcfce7",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  presentEmployeeInitial: {
    fontSize: 16,
    fontWeight: "600",
    color: "#10b981",
  },
  presentEmployeeInfo: {
    flex: 1,
  },
  presentEmployeeName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 2,
  },
  presentEmployeeTime: {
    fontSize: 12,
    color: "#6b7280",
  },
  presentStatusBadge: {
    padding: 4,
  },
  absentEmployeeItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#ef4444",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    marginBottom: 8,
  },
  absentEmployeeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fef2f2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  absentEmployeeInitial: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ef4444",
  },
  absentEmployeeInfo: {
    flex: 1,
  },
  absentEmployeeName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 2,
  },
  absentEmployeeStatus: {
    fontSize: 12,
    color: "#6b7280",
    fontStyle: "italic",
  },
  absentStatusBadge: {
    padding: 4,
  },
  detailedRecordsContainer: {
    padding: 20,
    gap: 12,
  },
  attendanceItem: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  attendanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  employeeSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  employeeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  employeeInitial: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 2,
  },
  employeeEmail: {
    fontSize: 14,
    color: "#6b7280",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  attendanceDetails: {
    marginTop: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 16,
  },
  detailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  detailText: {
    fontSize: 13,
    color: "#6b7280",
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#6b7280",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
  },
});

export default AttendanceReport;
