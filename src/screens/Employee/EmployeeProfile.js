import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useAuthStore } from "../../store/authStore";
import { employeeAPI } from "../../services/api";
import Toast from "react-native-toast-message";

const EmployeeProfile = () => {
  const { user, updateUser, logout } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    post: user?.post || "",
    phone: user?.phone || "",
  });
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleSave = async () => {
    try {
      setIsLoading(true);

      // Only send editable fields
      const updateData = {
        name: formData.name,
        post: formData.post,
        phone: formData.phone,
      };

      const response = await employeeAPI.updateEmployee(user.id, updateData);

      if (response.success) {
        await updateUser(response.employee);
        setIsEditing(false);
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Profile updated successfully",
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Error",
          text2: response.message || "Failed to update profile",
        });
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Failed to update profile",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || "",
      email: user?.email || "",
      post: user?.post || "",
      phone: user?.phone || "",
    });
    setIsEditing(false);
  };

  const handlePasswordChange = async () => {
    // Validate password fields
    if (
      !passwordData.currentPassword ||
      !passwordData.newPassword ||
      !passwordData.confirmPassword
    ) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Please fill in all password fields",
      });
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "New passwords do not match",
      });
      return;
    }

    if (passwordData.newPassword.length < 6) {
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "New password must be at least 6 characters long",
      });
      return;
    }

    try {
      setIsLoading(true);

      // Call password change API
      const response = await employeeAPI.changePassword(user.id, {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });

      if (response.success) {
        Toast.show({
          type: "success",
          text1: "Success",
          text2: "Password changed successfully",
        });

        // Reset password form
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        setShowPasswordSection(false);
      } else {
        Toast.show({
          type: "error",
          text1: "Error",
          text2: response.message || "Failed to change password",
        });
      }
    } catch (error) {
      console.error("Error changing password:", error);
      Toast.show({
        type: "error",
        text1: "Error",
        text2: error.response?.data?.message || "Failed to change password",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const ProfileField = ({
    label,
    value,
    onChangeText,
    editable = true,
    keyboardType = "default",
  }) => (
    <View style={styles.fieldContainer}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.fieldInputContainer,
          !editable && styles.fieldInputDisabled,
        ]}
      >
        <TextInput
          style={[
            styles.fieldInput,
            !editable && styles.fieldInputTextDisabled,
          ]}
          value={value}
          onChangeText={onChangeText}
          editable={isEditing && editable}
          keyboardType={keyboardType}
          placeholder={`Enter ${label.toLowerCase()}`}
        />
        {!editable && (
          <MaterialIcons
            name="lock"
            size={20}
            color="#9ca3af"
            style={styles.lockIcon}
          />
        )}
      </View>
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user?.name?.charAt(0).toUpperCase() || "E"}
          </Text>
        </View>
        <Text style={styles.userName}>{user?.name}</Text>
        <Text style={styles.userRole}>{user?.role}</Text>
      </View>

      {/* Profile Form */}
      <View style={styles.formContainer}>
        <View style={styles.formHeader}>
          <Text style={styles.formTitle}>Profile Information</Text>
          {!isEditing ? (
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => setIsEditing(true)}
            >
              <MaterialIcons name="edit" size={20} color="#10b981" />
              <Text style={styles.editButtonText}>Edit</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCancel}
                disabled={isLoading}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveButton,
                  isLoading && styles.saveButtonDisabled,
                ]}
                onPress={handleSave}
                disabled={isLoading}
              >
                <Text style={styles.saveButtonText}>
                  {isLoading ? "Saving..." : "Save"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.fieldsContainer}>
          <ProfileField
            label="Full Name"
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
          />

          <ProfileField
            label="Email"
            value={formData.email}
            onChangeText={(text) => setFormData({ ...formData, email: text })}
            editable={false}
            keyboardType="email-address"
          />

          <ProfileField
            label="Position/Post"
            value={formData.post}
            onChangeText={(text) => setFormData({ ...formData, post: text })}
          />

          <ProfileField
            label="Phone Number"
            value={formData.phone}
            onChangeText={(text) => setFormData({ ...formData, phone: text })}
            keyboardType="phone-pad"
          />
        </View>

        {/* Info Note */}
        <View style={styles.infoContainer}>
          <MaterialIcons name="info" size={20} color="#6b7280" />
          <Text style={styles.infoText}>
            Email and face data cannot be changed. Contact your administrator
            for these changes.
          </Text>
        </View>
      </View>

      {/* Password Management */}
      <View style={styles.passwordContainer}>
        <Text style={styles.sectionTitle}>Password & Security</Text>
        
        {!showPasswordSection && (
          <TouchableOpacity
            style={styles.passwordChangeButton}
            onPress={() => setShowPasswordSection(true)}
          >
            <MaterialIcons name="lock" size={20} color="#3b82f6" />
            <Text style={styles.passwordChangeButtonText}>Change Password</Text>
            <MaterialIcons name="chevron-right" size={20} color="#9ca3af" />
          </TouchableOpacity>
        )}

        {showPasswordSection ? (
          <View style={styles.passwordForm}>
            <View style={styles.passwordFormHeader}>
              <Text style={styles.passwordFormTitle}>Change Password</Text>
              <TouchableOpacity
                style={styles.closePasswordButton}
                onPress={() => {
                  setShowPasswordSection(false);
                  setPasswordData({
                    currentPassword: "",
                    newPassword: "",
                    confirmPassword: "",
                  });
                }}
              >
                <MaterialIcons name="close" size={20} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.passwordFields}>
              <View style={styles.fieldContainer}>
                <Text style={styles.fieldLabel}>Current Password</Text>
                <View style={styles.fieldInputContainer}>
                  <TextInput
                    style={styles.fieldInput}
                    value={passwordData.currentPassword}
                    onChangeText={(text) =>
                      setPasswordData({
                        ...passwordData,
                        currentPassword: text,
                      })
                    }
                    secureTextEntry
                    placeholder="Enter current password"
                  />
                </View>
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.fieldLabel}>New Password</Text>
                <View style={styles.fieldInputContainer}>
                  <TextInput
                    style={styles.fieldInput}
                    value={passwordData.newPassword}
                    onChangeText={(text) =>
                      setPasswordData({ ...passwordData, newPassword: text })
                    }
                    secureTextEntry
                    placeholder="Enter new password (min 6 characters)"
                  />
                </View>
              </View>

              <View style={styles.fieldContainer}>
                <Text style={styles.fieldLabel}>Confirm New Password</Text>
                <View style={styles.fieldInputContainer}>
                  <TextInput
                    style={styles.fieldInput}
                    value={passwordData.confirmPassword}
                    onChangeText={(text) =>
                      setPasswordData({
                        ...passwordData,
                        confirmPassword: text,
                      })
                    }
                    secureTextEntry
                    placeholder="Confirm new password"
                  />
                </View>
              </View>
            </View>

            <View style={styles.passwordFormActions}>
              <TouchableOpacity
                style={styles.cancelPasswordButton}
                onPress={() => {
                  setShowPasswordSection(false);
                  setPasswordData({
                    currentPassword: "",
                    newPassword: "",
                    confirmPassword: "",
                  });
                }}
                disabled={isLoading}
              >
                <Text style={styles.cancelPasswordButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.changePasswordButton,
                  isLoading && styles.changePasswordButtonDisabled,
                ]}
                onPress={handlePasswordChange}
                disabled={isLoading}
              >
                <Text style={styles.changePasswordButtonText}>
                  {isLoading ? "Changing..." : "Change Password"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>

      {/* Account Actions */}
      <View style={styles.actionsContainer}>
        <Text style={styles.sectionTitle}>Account</Text>

        <TouchableOpacity style={styles.actionItem} onPress={handleLogout}>
          <MaterialIcons name="logout" size={24} color="#ef4444" />
          <Text style={styles.actionItemText}>Logout</Text>
          <MaterialIcons name="chevron-right" size={24} color="#9ca3af" />
        </TouchableOpacity>
      </View>

      {/* App Info */}
      <View style={styles.appInfoContainer}>
        <Text style={styles.appInfoText}>AttendEase v1.0.0</Text>
        <Text style={styles.appInfoSubtext}>
          Face Detection Attendance System
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    alignItems: "center",
    padding: 30,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#10b981",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
  },
  userName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 4,
  },
  userRole: {
    fontSize: 16,
    color: "#6b7280",
    textTransform: "capitalize",
  },
  formContainer: {
    margin: 20,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  formHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1f2937",
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  editButtonText: {
    color: "#10b981",
    fontSize: 16,
    fontWeight: "500",
  },
  actionButtons: {
    flexDirection: "row",
    gap: 12,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#d1d5db",
  },
  cancelButtonText: {
    color: "#6b7280",
    fontSize: 14,
    fontWeight: "500",
  },
  saveButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: "#10b981",
  },
  saveButtonDisabled: {
    backgroundColor: "#9ca3af",
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "500",
  },
  fieldsContainer: {
    gap: 20,
  },
  fieldContainer: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: "500",
    color: "#374151",
  },
  fieldInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  fieldInputDisabled: {
    backgroundColor: "#f9fafb",
    borderColor: "#e5e7eb",
  },
  fieldInput: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#1f2937",
  },
  fieldInputTextDisabled: {
    color: "#6b7280",
  },
  lockIcon: {
    marginRight: 12,
  },
  infoContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginTop: 20,
    padding: 12,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: "#6b7280",
    lineHeight: 20,
  },
  actionsContainer: {
    margin: 20,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1f2937",
    marginBottom: 16,
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 16,
  },
  actionItemText: {
    flex: 1,
    fontSize: 16,
    color: "#ef4444",
    fontWeight: "500",
  },
  appInfoContainer: {
    alignItems: "center",
    padding: 20,
    marginBottom: 20,
  },
  appInfoText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#6b7280",
    marginBottom: 4,
  },
  appInfoSubtext: {
    fontSize: 12,
    color: "#9ca3af",
  },
  // Password Management Styles
  passwordContainer: {
    margin: 20,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  passwordHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  passwordForm: {
    gap: 20,
  },
  passwordActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 20,
  },
  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#f59e0b",
    backgroundColor: "transparent",
  },
  resetButtonText: {
    color: "#f59e0b",
    fontSize: 14,
    fontWeight: "500",
  },
  // Enhanced Password Form Styles
  passwordFormHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  passwordFormTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f2937",
  },
  closePasswordButton: {
    padding: 4,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
  },
  passwordFields: {
    gap: 20,
    marginBottom: 24,
  },
  passwordFormActions: {
    flexDirection: "row",
    gap: 12,
  },
  cancelPasswordButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#fff",
    alignItems: "center",
  },
  cancelPasswordButtonText: {
    color: "#6b7280",
    fontSize: 14,
    fontWeight: "500",
  },
  changePasswordButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: "#10b981",
    alignItems: "center",
  },
  changePasswordButtonDisabled: {
    backgroundColor: "#9ca3af",
  },
  changePasswordButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  // Password Change Button Styles
  passwordChangeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 4,
    marginTop: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  passwordChangeButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#3b82f6',
    marginLeft: 12,
  },
});

export default EmployeeProfile;
