import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import { hostService } from "../../services/hostService";
import { BookingRequest, ResponseTemplate } from "../../types/host";

export const BookingRequestDetailsScreen: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { requestId } = route.params as { requestId: string };

  const [request, setRequest] = useState<BookingRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<ResponseTemplate[]>([]);
  const [responseMessage, setResponseMessage] = useState("");
  const [declineReason, setDeclineReason] = useState("");

  useEffect(() => {
    loadRequestDetails();
    loadTemplates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  const loadRequestDetails = async () => {
    try {
      const data = await hostService.getBookingRequestDetails(requestId);
      setRequest(data);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load request details:", error);
      Alert.alert("Error", "Failed to load booking request details");
    } finally {
      setLoading(false);
    }
  };

  const loadTemplates = async () => {
    try {
      const data = await hostService.getResponseTemplates();
      setTemplates(data);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error("Failed to load templates:", error);
    }
  };

  const handleAccept = async () => {
    Alert.alert(
      "Accept Booking Request",
      "Are you sure you want to accept this booking request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Accept",
          onPress: async () => {
            setProcessing(true);
            try {
              await hostService.acceptBookingRequest(
                requestId,
                responseMessage
              );
              Alert.alert("Success", "Booking request accepted", [
                {
                  text: "OK",
                  onPress: () => navigation.goBack(),
                },
              ]);
            } catch (error) {
              // eslint-disable-next-line no-console
              console.error("Failed to accept request:", error);
              Alert.alert("Error", "Failed to accept booking request");
            } finally {
              setProcessing(false);
            }
          },
        },
      ]
    );
  };

  const handleDecline = async () => {
    if (!declineReason.trim()) {
      Alert.alert("Error", "Please provide a reason for declining");
      return;
    }

    Alert.alert(
      "Decline Booking Request",
      "Are you sure you want to decline this booking request?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Decline",
          style: "destructive",
          onPress: async () => {
            setProcessing(true);
            try {
              await hostService.declineBookingRequest(requestId, declineReason);
              Alert.alert("Success", "Booking request declined", [
                {
                  text: "OK",
                  onPress: () => navigation.goBack(),
                },
              ]);
            } catch (error) {
              // eslint-disable-next-line no-console
              console.error("Failed to decline request:", error);
              Alert.alert("Error", "Failed to decline booking request");
            } finally {
              setProcessing(false);
            }
          },
        },
      ]
    );
  };

  const handleTemplateSelect = (template: ResponseTemplate) => {
    setResponseMessage(template.content);
    setShowTemplates(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const calculateNights = () => {
    if (!request) return 0;
    const checkIn = new Date(request.checkIn);
    const checkOut = new Date(request.checkOut);
    const diffTime = Math.abs(checkOut.getTime() - checkIn.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!request) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Booking request not found</Text>
      </View>
    );
  }

  const isPending = request.status === "pending";

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Guest Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Guest Information</Text>
          <View style={styles.guestCard}>
            <View style={styles.guestAvatar}>
              <Text style={styles.guestInitial}>
                {request.guest?.firstName.charAt(0) || "G"}
              </Text>
            </View>
            <View style={styles.guestDetails}>
              <Text style={styles.guestName}>
                {request.guest?.firstName} {request.guest?.lastName}
              </Text>
              {request.guest?.verified && (
                <Text style={styles.verifiedBadge}>✓ Verified Guest</Text>
              )}
            </View>
          </View>
        </View>

        {/* Property Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Property</Text>
          <Text style={styles.propertyTitle}>{request.property?.title}</Text>
        </View>

        {/* Booking Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Details</Text>
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Check-in</Text>
              <Text style={styles.detailValue}>
                {formatDate(request.checkIn)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Check-out</Text>
              <Text style={styles.detailValue}>
                {formatDate(request.checkOut)}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Nights</Text>
              <Text style={styles.detailValue}>{calculateNights()}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Guests</Text>
              <Text style={styles.detailValue}>{request.guests}</Text>
            </View>
            <View style={[styles.detailRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>
                {formatCurrency(request.totalPrice)}
              </Text>
            </View>
          </View>
        </View>

        {/* Guest Message */}
        {request.message && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Message from Guest</Text>
            <View style={styles.messageCard}>
              <Text style={styles.messageText}>{request.message}</Text>
            </View>
          </View>
        )}

        {/* Response Section (only for pending requests) */}
        {isPending && (
          <View style={styles.section}>
            <View style={styles.responseHeader}>
              <Text style={styles.sectionTitle}>Your Response</Text>
              <TouchableOpacity
                style={styles.templatesButton}
                onPress={() => setShowTemplates(true)}
              >
                <Text style={styles.templatesButtonText}>Use Template</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.responseInput}
              placeholder="Add a message for the guest (optional)"
              multiline
              numberOfLines={4}
              value={responseMessage}
              onChangeText={setResponseMessage}
            />
          </View>
        )}

        {/* Decline Reason (only when declining) */}
        {isPending && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Decline Reason (if declining)
            </Text>
            <TextInput
              style={styles.responseInput}
              placeholder="Provide a reason for declining"
              multiline
              numberOfLines={3}
              value={declineReason}
              onChangeText={setDeclineReason}
            />
          </View>
        )}
      </ScrollView>

      {/* Action Buttons */}
      {isPending && (
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.declineButton]}
            onPress={handleDecline}
            disabled={processing}
          >
            {processing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.actionButtonText}>Decline</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.acceptButton]}
            onPress={handleAccept}
            disabled={processing}
          >
            {processing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.actionButtonText}>Accept</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Templates Modal */}
      <Modal
        visible={showTemplates}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTemplates(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Response Templates</Text>
              <TouchableOpacity onPress={() => setShowTemplates(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView>
              {templates
                .filter((t) => t.category === "booking_acceptance")
                .map((template) => (
                  <TouchableOpacity
                    key={template.id}
                    style={styles.templateItem}
                    onPress={() => handleTemplateSelect(template)}
                  >
                    <Text style={styles.templateTitle}>{template.title}</Text>
                    <Text style={styles.templateContent} numberOfLines={2}>
                      {template.content}
                    </Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>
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
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  guestCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
  },
  guestAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  guestInitial: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  guestDetails: {
    flex: 1,
  },
  guestName: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  verifiedBadge: {
    fontSize: 14,
    color: "#4CAF50",
    marginTop: 4,
  },
  propertyTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
  },
  detailsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  detailLabel: {
    fontSize: 15,
    color: "#666",
  },
  detailValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  totalRow: {
    borderBottomWidth: 0,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 2,
    borderTopColor: "#E0E0E0",
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  totalValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  messageCard: {
    backgroundColor: "#F0F7FF",
    borderRadius: 12,
    padding: 16,
  },
  messageText: {
    fontSize: 15,
    color: "#333",
    lineHeight: 22,
  },
  responseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  templatesButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#007AFF",
    borderRadius: 6,
  },
  templatesButtonText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  responseInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    minHeight: 100,
    textAlignVertical: "top",
  },
  actionButtons: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  actionButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  declineButton: {
    backgroundColor: "#EF5350",
  },
  acceptButton: {
    backgroundColor: "#4CAF50",
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  modalClose: {
    fontSize: 24,
    color: "#666",
  },
  templateItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  templateTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 4,
  },
  templateContent: {
    fontSize: 14,
    color: "#666",
  },
});
