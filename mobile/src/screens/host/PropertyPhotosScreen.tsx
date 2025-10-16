import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
  FlatList,
  Platform,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { hostService } from "../../services/hostService";
import { HostProperty } from "../../types/host";

export const PropertyPhotosScreen: React.FC = () => {
  const route = useRoute();
  const { propertyId } = route.params as { propertyId: string };

  const [photos, setPhotos] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [reordering, setReordering] = useState(false);

  useEffect(() => {
    loadProperty();
    requestPermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId]);

  const requestPermissions = async () => {
    // Request camera permissions
    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraPermission.status !== "granted") {
      // eslint-disable-next-line no-console
      console.log("Camera permission not granted");
    }

    // Request media library permissions
    const mediaPermission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (mediaPermission.status !== "granted") {
      // eslint-disable-next-line no-console
      console.log("Media library permission not granted");
    }
  };

  const loadProperty = async () => {
    try {
      const data = await hostService.getPropertyDetails(propertyId);
      setPhotos(data.images || []);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load property:", error);
      Alert.alert("Error", "Failed to load property details");
    } finally {
      setLoading(false);
    }
  };

  const optimizeImage = async (uri: string) => {
    try {
      const manipResult = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1920 } }], // Resize to max width of 1920px
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );
      return manipResult.uri;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to optimize image:", error);
      return uri;
    }
  };

  const handleTakePhoto = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadPhoto(result.assets[0].uri);
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to take photo:", error);
      Alert.alert("Error", "Failed to take photo");
    }
  };

  const handlePickFromLibrary = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        for (const asset of result.assets) {
          await uploadPhoto(asset.uri);
        }
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to pick photos:", error);
      Alert.alert("Error", "Failed to pick photos");
    }
  };

  const uploadPhoto = async (uri: string) => {
    setUploading(true);
    try {
      // Optimize image before upload
      const optimizedUri = await optimizeImage(uri);

      // Get file info
      const filename = optimizedUri.split("/").pop() || "photo.jpg";
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : "image/jpeg";

      // Upload photo
      const result = await hostService.uploadPropertyPhoto(propertyId, {
        uri: optimizedUri,
        type,
        name: filename,
      });

      // Update local state
      setPhotos([...photos, result.url]);
      Alert.alert("Success", "Photo uploaded successfully");
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to upload photo:", error);
      Alert.alert("Error", "Failed to upload photo");
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = (photoUrl: string) => {
    Alert.alert("Delete Photo", "Are you sure you want to delete this photo?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await hostService.deletePropertyPhoto(propertyId, photoUrl);
            setPhotos(photos.filter((p) => p !== photoUrl));
            Alert.alert("Success", "Photo deleted successfully");
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error("Failed to delete photo:", error);
            Alert.alert("Error", "Failed to delete photo");
          }
        },
      },
    ]);
  };

  const handleReorderPhotos = async (newOrder: string[]) => {
    try {
      await hostService.reorderPropertyPhotos(propertyId, newOrder);
      setPhotos(newOrder);
      Alert.alert("Success", "Photos reordered successfully");
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to reorder photos:", error);
      Alert.alert("Error", "Failed to reorder photos");
    }
  };

  const movePhotoUp = (index: number) => {
    if (index === 0) return;
    const newPhotos = [...photos];
    [newPhotos[index - 1], newPhotos[index]] = [
      newPhotos[index],
      newPhotos[index - 1],
    ];
    setPhotos(newPhotos);
  };

  const movePhotoDown = (index: number) => {
    if (index === photos.length - 1) return;
    const newPhotos = [...photos];
    [newPhotos[index], newPhotos[index + 1]] = [
      newPhotos[index + 1],
      newPhotos[index],
    ];
    setPhotos(newPhotos);
  };

  const handleSaveOrder = async () => {
    setReordering(true);
    await handleReorderPhotos(photos);
    setReordering(false);
  };

  const renderPhoto = ({ item, index }: { item: string; index: number }) => (
    <View style={styles.photoCard}>
      <Image
        source={{ uri: item }}
        style={styles.photo}
        resizeMode="cover"
        alt={`Property photo ${index + 1}`}
      />

      {index === 0 && (
        <View style={styles.primaryBadge}>
          <Text style={styles.primaryBadgeText}>PRIMARY</Text>
        </View>
      )}

      <View style={styles.photoActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => movePhotoUp(index)}
          disabled={index === 0}
        >
          <Text
            style={[
              styles.actionButtonText,
              index === 0 && styles.actionButtonDisabled,
            ]}
          >
            ↑
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => movePhotoDown(index)}
          disabled={index === photos.length - 1}
        >
          <Text
            style={[
              styles.actionButtonText,
              index === photos.length - 1 && styles.actionButtonDisabled,
            ]}
          >
            ↓
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDeletePhoto(item)}
        >
          <Text style={styles.deleteButtonText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header Info */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Property Photos</Text>
        <Text style={styles.headerSubtitle}>
          {photos.length} photo{photos.length !== 1 ? "s" : ""}
        </Text>
        <Text style={styles.headerHint}>
          First photo will be the primary image
        </Text>
      </View>

      {/* Add Photo Buttons */}
      <View style={styles.addButtonsContainer}>
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleTakePhoto}
          disabled={uploading}
        >
          <Text style={styles.addButtonIcon}>📷</Text>
          <Text style={styles.addButtonText}>Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.addButton}
          onPress={handlePickFromLibrary}
          disabled={uploading}
        >
          <Text style={styles.addButtonIcon}>🖼️</Text>
          <Text style={styles.addButtonText}>Choose from Library</Text>
        </TouchableOpacity>
      </View>

      {uploading && (
        <View style={styles.uploadingContainer}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.uploadingText}>Uploading photo...</Text>
        </View>
      )}

      {/* Photos Grid */}
      <FlatList
        data={photos}
        renderItem={renderPhoto}
        keyExtractor={(item, index) => `${item}-${index}`}
        numColumns={2}
        contentContainerStyle={styles.photosGrid}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📷</Text>
            <Text style={styles.emptyText}>No photos yet</Text>
            <Text style={styles.emptySubtext}>
              Add photos to showcase your property
            </Text>
          </View>
        }
      />

      {/* Save Order Button */}
      {photos.length > 1 && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.saveOrderButton}
            onPress={handleSaveOrder}
            disabled={reordering}
          >
            {reordering ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveOrderButtonText}>Save Photo Order</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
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
  header: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  headerHint: {
    fontSize: 12,
    color: "#999",
    fontStyle: "italic",
  },
  addButtonsContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
  },
  addButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#007AFF",
  },
  uploadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 12,
    backgroundColor: "#E3F2FD",
    marginHorizontal: 16,
    borderRadius: 8,
  },
  uploadingText: {
    fontSize: 14,
    color: "#007AFF",
    marginLeft: 8,
  },
  photosGrid: {
    padding: 8,
  },
  photoCard: {
    flex: 1,
    margin: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  photo: {
    width: "100%",
    aspectRatio: 4 / 3,
  },
  primaryBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "#4CAF50",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  primaryBadgeText: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  photoActions: {
    flexDirection: "row",
    padding: 8,
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "#F0F0F0",
  },
  actionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F0F0F0",
    justifyContent: "center",
    alignItems: "center",
  },
  actionButtonText: {
    fontSize: 18,
    color: "#007AFF",
  },
  actionButtonDisabled: {
    color: "#CCC",
  },
  deleteButton: {
    backgroundColor: "#FFEBEE",
  },
  deleteButtonText: {
    fontSize: 18,
    color: "#EF5350",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#666",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#999",
  },
  footer: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  saveOrderButton: {
    backgroundColor: "#007AFF",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  saveOrderButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
});
