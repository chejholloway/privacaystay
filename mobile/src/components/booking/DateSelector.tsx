import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";

interface DateSelectorProps {
  checkInDate: Date | null;
  checkOutDate: Date | null;
  onCheckInChange: (date: Date | null) => void;
  onCheckOutChange: (date: Date | null) => void;
  minDate?: Date;
}

export const DateSelector: React.FC<DateSelectorProps> = ({
  checkInDate,
  checkOutDate,
  onCheckInChange,
  onCheckOutChange,
  minDate = new Date(),
}) => {
  const [showCheckInPicker, setShowCheckInPicker] = useState(false);
  const [showCheckOutPicker, setShowCheckOutPicker] = useState(false);

  const formatDate = (date: Date | null) => {
    if (!date) return "Select date";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleCheckInChange = (_event: any, selectedDate?: Date) => {
    setShowCheckInPicker(Platform.OS === "ios");
    if (selectedDate) {
      onCheckInChange(selectedDate);

      // If check-out date is before or same as new check-in date, clear it
      if (checkOutDate && selectedDate >= checkOutDate) {
        onCheckOutChange(null);
      }
    }
  };

  const handleCheckOutChange = (_event: any, selectedDate?: Date) => {
    setShowCheckOutPicker(Platform.OS === "ios");
    if (selectedDate) {
      onCheckOutChange(selectedDate);
    }
  };

  const getMinCheckOutDate = () => {
    if (checkInDate) {
      const nextDay = new Date(checkInDate);
      nextDay.setDate(nextDay.getDate() + 1);
      return nextDay;
    }
    return minDate;
  };

  const getNights = () => {
    if (checkInDate && checkOutDate) {
      const diffTime = checkOutDate.getTime() - checkInDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    }
    return 0;
  };

  return (
    <View style={styles.container}>
      <View style={styles.dateRow}>
        {/* Check-in Date */}
        <TouchableOpacity
          style={[styles.dateButton, styles.checkInButton]}
          onPress={() => setShowCheckInPicker(true)}
        >
          <Text style={styles.dateLabel}>CHECK-IN</Text>
          <Text
            style={[styles.dateText, !checkInDate && styles.placeholderText]}
          >
            {formatDate(checkInDate)}
          </Text>
        </TouchableOpacity>

        {/* Nights indicator */}
        {checkInDate && checkOutDate && (
          <View style={styles.nightsIndicator}>
            <Text style={styles.nightsText}>
              {getNights()} night{getNights() !== 1 ? "s" : ""}
            </Text>
            <Ionicons name="arrow-forward" size={16} color="#007AFF" />
          </View>
        )}

        {/* Check-out Date */}
        <TouchableOpacity
          style={[styles.dateButton, styles.checkOutButton]}
          onPress={() => setShowCheckOutPicker(true)}
          disabled={!checkInDate}
        >
          <Text style={styles.dateLabel}>CHECK-OUT</Text>
          <Text
            style={[
              styles.dateText,
              !checkOutDate && styles.placeholderText,
              !checkInDate && styles.disabledText,
            ]}
          >
            {formatDate(checkOutDate)}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Date validation message */}
      {checkInDate && checkOutDate && getNights() < 1 && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={16} color="#FF3B30" />
          <Text style={styles.errorText}>
            Check-out date must be after check-in date
          </Text>
        </View>
      )}

      {/* Check-in Date Picker */}
      {showCheckInPicker && (
        <Modal
          transparent={true}
          animationType="slide"
          visible={showCheckInPicker}
          onRequestClose={() => setShowCheckInPicker(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.pickerContainer}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowCheckInPicker(false)}>
                  <Text style={styles.cancelButton}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.pickerTitle}>Check-in Date</Text>
                <TouchableOpacity onPress={() => setShowCheckInPicker(false)}>
                  <Text style={styles.doneButton}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={checkInDate || minDate}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleCheckInChange}
                minimumDate={minDate}
                style={styles.datePicker}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Check-out Date Picker */}
      {showCheckOutPicker && (
        <Modal
          transparent={true}
          animationType="slide"
          visible={showCheckOutPicker}
          onRequestClose={() => setShowCheckOutPicker(false)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.pickerContainer}>
              <View style={styles.pickerHeader}>
                <TouchableOpacity onPress={() => setShowCheckOutPicker(false)}>
                  <Text style={styles.cancelButton}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.pickerTitle}>Check-out Date</Text>
                <TouchableOpacity onPress={() => setShowCheckOutPicker(false)}>
                  <Text style={styles.doneButton}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={checkOutDate || getMinCheckOutDate()}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={handleCheckOutChange}
                minimumDate={getMinCheckOutDate()}
                style={styles.datePicker}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Android Date Pickers */}
      {Platform.OS === "android" && showCheckInPicker && (
        <DateTimePicker
          value={checkInDate || minDate}
          mode="date"
          display="default"
          onChange={handleCheckInChange}
          minimumDate={minDate}
        />
      )}

      {Platform.OS === "android" && showCheckOutPicker && (
        <DateTimePicker
          value={checkOutDate || getMinCheckOutDate()}
          mode="date"
          display="default"
          onChange={handleCheckOutChange}
          minimumDate={getMinCheckOutDate()}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dateButton: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#e0e0e0",
  },
  checkInButton: {
    marginRight: 8,
  },
  checkOutButton: {
    marginLeft: 8,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: 16,
    fontWeight: "500",
    color: "#333",
  },
  placeholderText: {
    color: "#999",
  },
  disabledText: {
    color: "#ccc",
  },
  nightsIndicator: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  nightsText: {
    fontSize: 12,
    color: "#007AFF",
    fontWeight: "500",
    marginBottom: 2,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 4,
  },
  errorText: {
    fontSize: 14,
    color: "#FF3B30",
    marginLeft: 6,
  },
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  pickerContainer: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 34, // Safe area padding
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  cancelButton: {
    fontSize: 16,
    color: "#666",
  },
  doneButton: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
  datePicker: {
    height: 200,
  },
});
