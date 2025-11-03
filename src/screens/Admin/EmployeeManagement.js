import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { employeeAPI, faceAPI } from '../../services/api';
import Toast from 'react-native-toast-message';
import FaceCapture from '../../components/FaceCapture';

const EmployeeManagement = () => {
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFaceCapture, setShowFaceCapture] = useState(false);

  const [newEmployeeForm, setNewEmployeeForm] = useState({
    name: '',
    email: '',
    password: '',
    post: '',
    phone: '',
  });
  const [employeeFaceFile, setEmployeeFaceFile] = useState(null);

  const fetchEmployees = async () => {
    try {
      setIsLoading(true);
      const response = await employeeAPI.getAllEmployees();
      
      if (response.success) {
        setEmployees(response.employees);
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Failed to load employees',
        });
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load employees',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchEmployees();
    setIsRefreshing(false);
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleFaceCapture = (faceFile) => {
    setEmployeeFaceFile(faceFile);
    setShowFaceCapture(false);
  };

  const openFaceCapture = () => {
    setShowFaceCapture(true);
  };

  const testConnection = async () => {
    try {
      console.log('Testing backend connection...');
      const response = await fetch('http://192.168.1.2:5000/health');
      const data = await response.json();
      console.log('Backend connection test:', data);
      Alert.alert('Connection Test', `Backend is reachable: ${data.status}`);
    } catch (error) {
      console.error('Connection test failed:', error);
      Alert.alert('Connection Test', `Backend is NOT reachable: ${error.message}`);
    }
  };

  const handleAddEmployee = async () => {
    if (!newEmployeeForm.name || !newEmployeeForm.email || !newEmployeeForm.password) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please fill in all required fields',
      });
      return;
    }

    if (!employeeFaceFile) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Employee face photo is required',
      });
      return;
    }

    try {
      setIsLoading(true);

      // First create the employee
      const employeeResponse = await employeeAPI.createEmployee(newEmployeeForm);
      
      if (!employeeResponse.success) {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: employeeResponse.message || 'Failed to create employee',
        });
        return;
      }

      // Then upload the face image
      const faceFormData = new FormData();
      faceFormData.append('file1', employeeFaceFile);
      faceFormData.append('employee_id', employeeResponse.employee.id);
      faceFormData.append('name', newEmployeeForm.name);

      console.log('Registering face for employee:', newEmployeeForm.name);
      console.log('Face file details:', {
        name: employeeFaceFile.name,
        type: employeeFaceFile.type,
        uri: employeeFaceFile.uri ? 'present' : 'missing'
      });

      // Test the endpoint directly first
      try {
        console.log('Testing /add_face endpoint...');
        const testResponse = await fetch('http://192.168.1.2:5000/add_face', {
          method: 'GET'
        });
        console.log('add_face endpoint test response:', testResponse.status);
      } catch (testError) {
        console.log('add_face endpoint test failed:', testError.message);
      }
      
      // Try with native fetch instead of axios
      console.log('Attempting face registration with fetch...');
      try {
        const faceResponse = await fetch('http://192.168.1.2:5000/add_face', {
          method: 'POST',
          body: faceFormData,
          // Don't set Content-Type header - let browser set it with boundary
        });
        
        const faceResult = await faceResponse.json();
        console.log('Face registration response:', faceResult);
        
        if (!faceResult.success) {
          Toast.show({
            type: 'warning',
            text1: 'Warning',
            text2: 'Employee created but face registration failed: ' + (faceResult.message || 'Unknown error'),
          });
        } else {
          Toast.show({
            type: 'success',
            text1: 'Success',
            text2: 'Employee and face data registered successfully',
          });
        }
      } catch (fetchError) {
        console.log('Fetch face registration failed, trying axios...');
        const faceResponse = await faceAPI.addFace(faceFormData);
        console.log('Axios face registration response:', faceResponse);
        
        if (!faceResponse.success) {
          Toast.show({
            type: 'warning',
            text1: 'Warning',
            text2: 'Employee created but face registration failed: ' + (faceResponse.message || 'Unknown error'),
          });
        } else {
          Toast.show({
            type: 'success',
            text1: 'Success',
            text2: 'Employee and face data registered successfully',
          });
        }
      }

      // Reset form and refresh list
      setNewEmployeeForm({ name: '', email: '', password: '', post: '', phone: '' });
      setEmployeeFaceFile(null);
      setShowAddModal(false);
      await fetchEmployees();

    } catch (error) {
      console.error('Error adding employee:', error);
      console.error('Error details:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          headers: error.config?.headers
        }
      });
      
      let errorMessage = 'Failed to add employee';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.status === 400) {
        errorMessage = 'Bad request - please check all fields are filled correctly';
      }
      
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditEmployee = async () => {
    if (!selectedEmployee) return;

    try {
      setIsLoading(true);
      const response = await employeeAPI.updateEmployee(selectedEmployee.id, selectedEmployee);
      
      if (response.success) {
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: 'Employee updated successfully',
        });
        setShowEditModal(false);
        setSelectedEmployee(null);
        await fetchEmployees();
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: response.message || 'Failed to update employee',
        });
      }
    } catch (error) {
      console.error('Error updating employee:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to update employee',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteEmployee = (employee) => {
    Alert.alert(
      'Delete Employee',
      `Are you sure you want to delete ${employee.name}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              const response = await employeeAPI.deleteEmployee(employee.id);
              
              if (response.success) {
                Toast.show({
                  type: 'success',
                  text1: 'Success',
                  text2: 'Employee deleted successfully',
                });
                await fetchEmployees();
              } else {
                Toast.show({
                  type: 'error',
                  text1: 'Error',
                  text2: response.message || 'Failed to delete employee',
                });
              }
            } catch (error) {
              console.error('Error deleting employee:', error);
              Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to delete employee',
              });
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  const filteredEmployees = employees.filter(employee =>
    employee.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    employee.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (employee.post && employee.post.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const EmployeeItem = ({ item }) => (
    <View style={styles.employeeItem}>
      <View style={styles.employeeInfo}>
        <View style={styles.employeeAvatar}>
          <Text style={styles.employeeAvatarText}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.employeeDetails}>
          <Text style={styles.employeeName}>{item.name}</Text>
          <Text style={styles.employeeEmail}>{item.email}</Text>
          {item.post && <Text style={styles.employeePost}>{item.post}</Text>}
        </View>
      </View>
      
      <View style={styles.employeeActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            setSelectedEmployee(item);
            setShowEditModal(true);
          }}
        >
          <MaterialIcons name="edit" size={20} color="#3b82f6" />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleDeleteEmployee(item)}
        >
          <MaterialIcons name="delete" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color="#6b7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search employees..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        
        <TouchableOpacity
          style={styles.testButton}
          onPress={testConnection}
        >
          <MaterialIcons name="wifi" size={20} color="#3b82f6" />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddModal(true)}
        >
          <MaterialIcons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Employee List */}
      <FlatList
        data={filteredEmployees}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <EmployeeItem item={item} />}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <MaterialIcons name="people-outline" size={64} color="#9ca3af" />
            <Text style={styles.emptyStateText}>No employees found</Text>
            <Text style={styles.emptyStateSubtext}>
              {searchQuery ? 'Try adjusting your search' : 'Add your first employee'}
            </Text>
          </View>
        }
      />

      {/* Add Employee Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add New Employee</Text>
            <TouchableOpacity onPress={() => setShowAddModal(false)}>
              <MaterialIcons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Full Name *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter full name"
                value={newEmployeeForm.name}
                onChangeText={(text) => setNewEmployeeForm({...newEmployeeForm, name: text})}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Email *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter email"
                value={newEmployeeForm.email}
                onChangeText={(text) => setNewEmployeeForm({...newEmployeeForm, email: text})}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Password *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter password"
                value={newEmployeeForm.password}
                onChangeText={(text) => setNewEmployeeForm({...newEmployeeForm, password: text})}
                secureTextEntry
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Position/Post</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter position"
                value={newEmployeeForm.post}
                onChangeText={(text) => setNewEmployeeForm({...newEmployeeForm, post: text})}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Phone</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Enter phone number"
                value={newEmployeeForm.phone}
                onChangeText={(text) => setNewEmployeeForm({...newEmployeeForm, phone: text})}
                keyboardType="phone-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Employee Face Photo *</Text>
              <TouchableOpacity style={styles.facePickerButton} onPress={openFaceCapture}>
                {employeeFaceFile ? (
                  <View style={styles.facePickerContent}>
                    <MaterialIcons name="check-circle" size={24} color="#10b981" />
                    <Text style={styles.facePickerTextSuccess}>Face Captured ✓</Text>
                  </View>
                ) : (
                  <View style={styles.facePickerContent}>
                    <MaterialIcons name="camera-alt" size={24} color="#6b7280" />
                    <Text style={styles.facePickerText}>Tap to capture face</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
              onPress={handleAddEmployee}
              disabled={isLoading}
            >
              <Text style={styles.submitButtonText}>
                {isLoading ? 'Adding...' : 'Add Employee'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Employee</Text>
            <TouchableOpacity onPress={() => setShowEditModal(false)}>
              <MaterialIcons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            {selectedEmployee && (
              <>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Full Name</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter full name"
                    value={selectedEmployee.name}
                    onChangeText={(text) => setSelectedEmployee({...selectedEmployee, name: text})}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Email (Read-only)</Text>
                  <TextInput
                    style={[styles.formInput, styles.formInputDisabled]}
                    value={selectedEmployee.email}
                    editable={false}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Position/Post</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter position"
                    value={selectedEmployee.post || ''}
                    onChangeText={(text) => setSelectedEmployee({...selectedEmployee, post: text})}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Phone</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Enter phone number"
                    value={selectedEmployee.phone || ''}
                    onChangeText={(text) => setSelectedEmployee({...selectedEmployee, phone: text})}
                    keyboardType="phone-pad"
                  />
                </View>

                <TouchableOpacity
                  style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                  onPress={handleEditEmployee}
                  disabled={isLoading}
                >
                  <Text style={styles.submitButtonText}>
                    {isLoading ? 'Updating...' : 'Update Employee'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </Modal>

      {/* Face Capture Modal */}
      <FaceCapture
        visible={showFaceCapture}
        onClose={() => setShowFaceCapture(false)}
        onCapture={handleFaceCapture}
        title="Register Employee Face"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    gap: 12,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#1f2937',
  },
  testButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 20,
    paddingTop: 0,
  },
  employeeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  employeeInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  employeeAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  employeeAvatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  employeeDetails: {
    flex: 1,
  },
  employeeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  employeeEmail: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  employeePost: {
    fontSize: 12,
    color: '#9ca3af',
  },
  employeeActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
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
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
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
  facePickerButton: {
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    borderRadius: 8,
    paddingVertical: 20,
    alignItems: 'center',
  },
  facePickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  facePickerText: {
    fontSize: 16,
    color: '#6b7280',
  },
  facePickerTextSuccess: {
    fontSize: 16,
    color: '#10b981',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#3b82f6',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EmployeeManagement;