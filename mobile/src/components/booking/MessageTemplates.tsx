import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface MessageTemplatesProps {
  onTemplateSelect: (template: string) => void;
  onClose: () => void;
  isHost?: boolean;
  _hasBooking?: boolean;
}

interface Template {
  id: string;
  title: string;
  content: string;
  icon: string;
  category: "greeting" | "checkin" | "support" | "checkout" | "general";
}

export const MessageTemplates: React.FC<MessageTemplatesProps> = ({
  onTemplateSelect,
  onClose,
  isHost = false,
  _hasBooking = false,
}) => {
  const getTemplates = (): Template[] => {
    if (isHost) {
      return [
        {
          id: "host_welcome",
          title: "Welcome Message",
          content:
            "Welcome to my property! I'm excited to host you. Please let me know if you need anything during your stay.",
          icon: "hand-left-outline",
          category: "greeting",
        },
        {
          id: "host_checkin_ready",
          title: "Check-in Ready",
          content:
            "Your accommodation is ready for check-in! You can access the property after 3:00 PM using the instructions I've shared.",
          icon: "key-outline",
          category: "checkin",
        },
        {
          id: "host_checkin_instructions",
          title: "Check-in Instructions",
          content:
            "Here are your check-in details:\n• Access code: [CODE]\n• WiFi: [NETWORK] / [PASSWORD]\n• Any questions? Just message me!",
          icon: "document-text-outline",
          category: "checkin",
        },
        {
          id: "host_local_tips",
          title: "Local Recommendations",
          content:
            "Here are some great local spots I recommend:\n• [Restaurant/Cafe name]\n• [Attraction/Activity]\n• [Shopping area]\nEnjoy exploring!",
          icon: "location-outline",
          category: "general",
        },
        {
          id: "host_checkout_reminder",
          title: "Check-out Reminder",
          content:
            "Hope you enjoyed your stay! Check-out is by 11:00 AM. Please leave the keys as instructed and let me know when you've departed.",
          icon: "time-outline",
          category: "checkout",
        },
        {
          id: "host_support",
          title: "Need Help?",
          content:
            "I'm here to help! Please don't hesitate to reach out if you need anything or have any questions about the property.",
          icon: "help-circle-outline",
          category: "support",
        },
      ];
    } else {
      return [
        {
          id: "guest_arrival",
          title: "Arrival Confirmation",
          content:
            "Hi! We've arrived safely and the property is beautiful. Thank you for the warm welcome!",
          icon: "checkmark-circle-outline",
          category: "checkin",
        },
        {
          id: "guest_access_issue",
          title: "Access Issue",
          content:
            "Hi, I'm having trouble with the access code/key. Could you please help me get into the property?",
          icon: "key-outline",
          category: "support",
        },
        {
          id: "guest_wifi_issue",
          title: "WiFi Problem",
          content:
            "Hello, I'm unable to connect to the WiFi. Could you please check the network name and password?",
          icon: "wifi-outline",
          category: "support",
        },
        {
          id: "guest_maintenance",
          title: "Maintenance Issue",
          content:
            "Hi, there seems to be an issue with [describe issue]. Could you please help or send someone to take a look?",
          icon: "construct-outline",
          category: "support",
        },
        {
          id: "guest_early_checkin",
          title: "Early Check-in Request",
          content:
            "Hello! We've arrived early and wondering if early check-in might be possible? If not, no worries - we can wait until the regular time.",
          icon: "time-outline",
          category: "checkin",
        },
        {
          id: "guest_late_checkout",
          title: "Late Check-out Request",
          content:
            "Hi! Would it be possible to have a late check-out? Our flight/transport is later in the day. Happy to pay any additional fees if needed.",
          icon: "calendar-outline",
          category: "checkout",
        },
        {
          id: "guest_thank_you",
          title: "Thank You",
          content:
            "Thank you for being such a wonderful host! We had an amazing stay and would definitely recommend your property to others.",
          icon: "heart-outline",
          category: "general",
        },
        {
          id: "guest_local_question",
          title: "Local Recommendations",
          content:
            "Hi! Could you recommend some good restaurants or attractions nearby? We'd love to explore the local area.",
          icon: "location-outline",
          category: "general",
        },
      ];
    }
  };

  const templates = getTemplates();
  const categories = Array.from(new Set(templates.map((t) => t.category)));

  const getCategoryTitle = (category: string) => {
    switch (category) {
      case "greeting":
        return "Greetings";
      case "checkin":
        return "Check-in";
      case "checkout":
        return "Check-out";
      case "support":
        return "Support";
      case "general":
        return "General";
      default:
        return category;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "greeting":
        return "hand-left-outline";
      case "checkin":
        return "log-in-outline";
      case "checkout":
        return "log-out-outline";
      case "support":
        return "help-circle-outline";
      case "general":
        return "chatbubble-outline";
      default:
        return "chatbubble-outline";
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Quick Messages</Text>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Ionicons name="close" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {categories.map((category) => {
          const categoryTemplates = templates.filter(
            (t) => t.category === category
          );

          return (
            <View key={category} style={styles.categorySection}>
              <View style={styles.categoryHeader}>
                <Ionicons
                  name={
                    getCategoryIcon(category) as keyof typeof Ionicons.glyphMap
                  }
                  size={16}
                  color="#007AFF"
                />
                <Text style={styles.categoryTitle}>
                  {getCategoryTitle(category)}
                </Text>
              </View>

              {categoryTemplates.map((template) => (
                <TouchableOpacity
                  key={template.id}
                  style={styles.templateItem}
                  onPress={() => onTemplateSelect(template.content)}
                >
                  <View style={styles.templateHeader}>
                    <Ionicons
                      name={template.icon as keyof typeof Ionicons.glyphMap}
                      size={18}
                      color="#333"
                    />
                    <Text style={styles.templateTitle}>{template.title}</Text>
                  </View>
                  <Text style={styles.templatePreview} numberOfLines={2}>
                    {template.content}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          );
        })}

        {/* Custom Message Option */}
        <View style={styles.categorySection}>
          <View style={styles.categoryHeader}>
            <Ionicons name="create-outline" size={16} color="#007AFF" />
            <Text style={styles.categoryTitle}>Custom</Text>
          </View>

          <TouchableOpacity
            style={styles.templateItem}
            onPress={() => {
              onTemplateSelect("");
              onClose();
            }}
          >
            <View style={styles.templateHeader}>
              <Ionicons name="pencil-outline" size={18} color="#333" />
              <Text style={styles.templateTitle}>Write Custom Message</Text>
            </View>
            <Text style={styles.templatePreview}>
              Start typing your own message...
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    maxHeight: 300,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
  },
  categorySection: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  categoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    paddingVertical: 4,
  },
  categoryTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#007AFF",
    marginLeft: 6,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  templateItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
    marginBottom: 8,
  },
  templateHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  templateTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginLeft: 8,
  },
  templatePreview: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
    marginLeft: 26,
  },
});
