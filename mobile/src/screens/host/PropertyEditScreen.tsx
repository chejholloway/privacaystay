import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Switch,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { hostService } from "../../services/hostService";
import { HostProperty } from "../../types/host";

export const PropertyEditScreen: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { propertyId } = route.params as { propertyId: string };

  const [property, setProperty] = useState<HostProperty | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pricePerNight, setPricePerNight] = useState("");
  const [maxGuests, setMaxGuests] = useState("");
  const [bedrooms, setBedrooms] = useState("");
  const [bathrooms, setBathrooms] = useState("");
  const [instantBook, setInstantBook] = useState(false);

  useEffect(() => {
    loadProperty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  const loadProperty = async () => {
    try {
      const data = await hostService.getPropertyDetails(propertyId);
      setProperty(data);

      // Populate form fields
      setTitle(data.title);
      setDescription(data.description);
      setPricePerNight(data.price_per_night.toString());
      setMaxGuests(data.max_guests.toString());
      setBedrooms(data.bedrooms.toString());
      setBathrooms(data.bathrooms.toString());
      setInstantBook(data.instant_book);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load property:", error);
      Alert.alert("Error", "Failed to load property details");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    // Validation
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a property title");
      return;
    }
    if (!description.trim()) {
      Alert.alert("Error", "Please enter a property description");
      return;
    }
    if (!pricePerNight || parseFloat(pricePerNight) <= 0) {
      Alert.alert("Error", "Please enter a valid price per night");
      return;
    }

    setSaving(true);
    try {
      await hostService.updateProperty(propertyId, {
        title,
        description,
        price_per_night: parseFloat(pricePerNight),
        max_guests: parseInt(maxGuests),
        bedrooms: parseInt(bedrooms),
        bathrooms: parseInt(bathrooms),
        instant_book: instantBook,
      });

      Alert.alert("Success", "Property updated successfully", [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to update property:", error);
      Alert.alert("Error", "Failed to update property");
    } finally {
      setSaving(false);
    }
  };

  const navigateToCalendar = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigation as any).navigate("PropertyCalendar", { propertyId });
  };

  const navigateToPhotos = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigation as any).navigate("PropertyPhotos", { propertyId });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!property) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Property not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Basic Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>

          <Text style={styles.label}>Property Title</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Enter property title"
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Enter property description"
            multiline
            numberOfLines={4}
          />
        </View>

        {/* Pricing */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pricing</Text>

          <Text style={styles.label}>Price per Night (USD)</Text>
          <TextInput
            style={styles.input}
            value={pricePerNight}
            onChangeText={setPricePerNight}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <View style={styles.switchRow}>
            <View>
              <Text style={styles.label}>Instant Book</Text>
              <Text style={styles.helperText}>
                Allow guests to book instantly without approval
              </Text>
            </View>
            <Switch
              value={instantBook}
              onValueChange={setInstantBook}
              trackColor={{ false: "#E0E0E0", true: "#007AFF" }}
            />
          </View>
        </View>

        {/* Property Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Property Details</Text>

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Max Guests</Text>
              <TextInput
                style={styles.input}
                value={maxGuests}
                onChangeText={setMaxGuests}
                placeholder="0"
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Bedrooms</Text>
              <TextInput
                style={styles.input}
                value={bedrooms}
                onChangeText={setBedrooms}
                placeholder="0"
                keyboardType="number-pad"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfWidth}>
              <Text style={styles.label}>Bathrooms</Text>
              <TextInput
                style={styles.input}
                value={bathrooms}
                onChangeText={setBathrooms}
                placeholder="0"
                keyboardType="decimal-pad"
              />
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Manage</Text>

          <TouchableOpacity
            style={styles.manageButton}
            onPress={navigateToCalendar}
          >
            <Text style={styles.manageButtonIcon}>📅</Text>
            <View style={styles.manageButtonContent}>
              <Text style={styles.manageButtonTitle}>
                Calendar & Availability
              </Text>
              <Text style={styles.manageButtonSubtitle}>
                Manage availability and pricing
              </Text>
            </View>
            <Text style={styles.manageButtonArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.manageButton}
            onPress={navigateToPhotos}
          >
            <Text style={styles.manageButtonIcon}>📷</Text>
            <View style={styles.manageButtonContent}>
              <Text style={styles.manageButtonTitle}>Photos</Text>
              <Text style={styles.manageButtonSubtitle}>
                Add, edit, or reorder photos
              </Text>
            </View>
            <Text style={styles.manageButtonArrow}>›</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Save Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Save Changes</Text>
          )}
        </TouchableOpacity>
      </View>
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    fontSize: 16,
    color: "#999",
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
    color: "#333",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
    marginTop: 12,
  },
  helperText: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  input: {
    backgroundColor: "#F8F8F8",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
  },
  manageButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F8F8",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  manageButtonIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  manageButtonContent: {
    flex: 1,
  },
  manageButtonTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 2,
  },
  manageButtonSubtitle: {
    fontSize: 13,
    color: "#666",
  },
  manageButtonArrow: {
    fontSize: 24,
    color: "#999",
  },
  footer: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  saveButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
});
