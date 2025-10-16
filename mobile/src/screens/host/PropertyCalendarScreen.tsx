import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Modal,
  TextInput,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import { hostService } from "../../services/hostService";
import { CalendarEvent, PropertyAvailability } from "../../types/host";

export const PropertyCalendarScreen: React.FC = () => {
  const route = useRoute();
  const { propertyId } = route.params as { propertyId: string };

  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [availability, setAvailability] = useState<PropertyAvailability[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [customPrice, setCustomPrice] = useState("");

  useEffect(() => {
    loadCalendarData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMonth]);

  const loadCalendarData = async () => {
    try {
      const startDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth(),
        1
      );
      const endDate = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1,
        0
      );

      const [eventsData, availabilityData] = await Promise.all([
        hostService.getCalendarEvents(
          propertyId,
          startDate.toISOString(),
          endDate.toISOString()
        ),
        hostService.getPropertyAvailability(
          propertyId,
          startDate.toISOString(),
          endDate.toISOString()
        ),
      ]);

      setEvents(eventsData);
      setAvailability(availabilityData);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load calendar data:", error);
      Alert.alert("Error", "Failed to load calendar data");
    } finally {
      setLoading(false);
    }
  };

  const handlePreviousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  const handleDatePress = (dateString: string) => {
    setSelectedDate(dateString);
    const dateAvailability = availability.find((a) => a.date === dateString);
    if (dateAvailability?.price) {
      setCustomPrice(dateAvailability.price.toString());
    }
    setShowPriceModal(true);
  };

  const handleToggleAvailability = async (dateString: string) => {
    const dateAvailability = availability.find((a) => a.date === dateString);
    const newAvailable = !dateAvailability?.available;

    try {
      await hostService.updateAvailability(propertyId, [
        { date: dateString, available: newAvailable },
      ]);
      loadCalendarData();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to update availability:", error);
      Alert.alert("Error", "Failed to update availability");
    }
  };

  const handleSaveCustomPrice = async () => {
    if (!selectedDate) return;

    const price = parseFloat(customPrice);
    if (isNaN(price) || price <= 0) {
      Alert.alert("Error", "Please enter a valid price");
      return;
    }

    try {
      await hostService.updateAvailability(propertyId, [
        { date: selectedDate, available: true, price },
      ]);
      setShowPriceModal(false);
      setSelectedDate(null);
      setCustomPrice("");
      loadCalendarData();
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to update price:", error);
      Alert.alert("Error", "Failed to update price");
    }
  };

  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    // Week day headers
    const headers = weekDays.map((day) => (
      <View key={day} style={styles.dayHeader}>
        <Text style={styles.dayHeaderText}>{day}</Text>
      </View>
    ));

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.dayCell} />);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateString = `${year}-${String(month + 1).padStart(2, "0")}-${String(
        day
      ).padStart(2, "0")}`;
      const dateAvailability = availability.find((a) => a.date === dateString);
      const dateEvent = events.find(
        (e) => e.startDate <= dateString && e.endDate >= dateString
      );

      const isAvailable = dateAvailability?.available ?? true;
      const hasCustomPrice = dateAvailability?.price !== undefined;
      const isBooked = dateEvent?.type === "booking";
      const isBlocked = dateEvent?.type === "blocked";

      days.push(
        <TouchableOpacity
          key={day}
          style={[
            styles.dayCell,
            !isAvailable && styles.unavailableDay,
            isBooked && styles.bookedDay,
            isBlocked && styles.blockedDay,
          ]}
          onPress={() => handleDatePress(dateString)}
          onLongPress={() => handleToggleAvailability(dateString)}
        >
          <Text
            style={[
              styles.dayText,
              !isAvailable && styles.unavailableDayText,
              (isBooked || isBlocked) && styles.bookedDayText,
            ]}
          >
            {day}
          </Text>
          {hasCustomPrice && <View style={styles.customPriceIndicator} />}
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.calendar}>
        <View style={styles.weekDaysRow}>{headers}</View>
        <View style={styles.daysGrid}>{days}</View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        {/* Month Navigation */}
        <View style={styles.monthNavigation}>
          <TouchableOpacity
            style={styles.navButton}
            onPress={handlePreviousMonth}
          >
            <Text style={styles.navButtonText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {currentMonth.toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </Text>
          <TouchableOpacity style={styles.navButton} onPress={handleNextMonth}>
            <Text style={styles.navButtonText}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Calendar */}
        {renderCalendar()}

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>Legend</Text>
          <View style={styles.legendItems}>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, styles.availableColor]} />
              <Text style={styles.legendText}>Available</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, styles.bookedColor]} />
              <Text style={styles.legendText}>Booked</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, styles.blockedColor]} />
              <Text style={styles.legendText}>Blocked</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendColor, styles.unavailableColor]} />
              <Text style={styles.legendText}>Unavailable</Text>
            </View>
          </View>
          <Text style={styles.legendHint}>
            Tap to set price • Long press to toggle availability
          </Text>
        </View>

        {/* Upcoming Events */}
        {events.length > 0 && (
          <View style={styles.eventsSection}>
            <Text style={styles.sectionTitle}>Upcoming Events</Text>
            {events.slice(0, 5).map((event) => (
              <View key={event.id} style={styles.eventCard}>
                <View
                  style={[
                    styles.eventType,
                    {
                      backgroundColor:
                        event.type === "booking"
                          ? "#4CAF50"
                          : event.type === "blocked"
                            ? "#FF9800"
                            : "#9E9E9E",
                    },
                  ]}
                />
                <View style={styles.eventContent}>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  <Text style={styles.eventDates}>
                    {new Date(event.startDate).toLocaleDateString()} -{" "}
                    {new Date(event.endDate).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Price Modal */}
      <Modal
        visible={showPriceModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPriceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Set Custom Price</Text>
            <Text style={styles.modalSubtitle}>
              {selectedDate &&
                new Date(selectedDate).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
            </Text>
            <TextInput
              style={styles.priceInput}
              value={customPrice}
              onChangeText={setCustomPrice}
              placeholder="Enter price"
              keyboardType="decimal-pad"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowPriceModal(false);
                  setSelectedDate(null);
                  setCustomPrice("");
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={handleSaveCustomPrice}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  monthNavigation: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#FFFFFF",
  },
  navButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  navButtonText: {
    fontSize: 32,
    color: "#007AFF",
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  calendar: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    marginTop: 8,
  },
  weekDaysRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  dayHeader: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
  },
  dayHeaderText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#666",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.28%",
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F0F0F0",
    position: "relative",
  },
  dayText: {
    fontSize: 14,
    color: "#333",
  },
  unavailableDay: {
    backgroundColor: "#F5F5F5",
  },
  unavailableDayText: {
    color: "#999",
    textDecorationLine: "line-through",
  },
  bookedDay: {
    backgroundColor: "#E8F5E9",
  },
  blockedDay: {
    backgroundColor: "#FFF3E0",
  },
  bookedDayText: {
    fontWeight: "bold",
  },
  customPriceIndicator: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#007AFF",
  },
  legend: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    marginTop: 8,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  legendItems: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    marginBottom: 12,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  legendColor: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginRight: 8,
  },
  availableColor: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  bookedColor: {
    backgroundColor: "#E8F5E9",
  },
  blockedColor: {
    backgroundColor: "#FFF3E0",
  },
  unavailableColor: {
    backgroundColor: "#F5F5F5",
  },
  legendText: {
    fontSize: 13,
    color: "#666",
  },
  legendHint: {
    fontSize: 12,
    color: "#999",
    fontStyle: "italic",
  },
  eventsSection: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  eventCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#F8F8F8",
    borderRadius: 8,
    marginBottom: 8,
  },
  eventType: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: 12,
  },
  eventContent: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  eventDates: {
    fontSize: 12,
    color: "#666",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    width: "80%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#333",
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
  },
  priceInput: {
    backgroundColor: "#F8F8F8",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  cancelButton: {
    backgroundColor: "#F5F5F5",
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#666",
  },
  saveButton: {
    backgroundColor: "#007AFF",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
