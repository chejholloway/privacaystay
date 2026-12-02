import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { Message } from "@vacation-rental/shared-types";
import { ApiClient } from "@vacation-rental/api-client";
import { MessageBubble } from "../../components/booking/MessageBubble";
import { MessageTemplates } from "../../components/booking/MessageTemplates";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { EmptyState } from "../../components/common/EmptyState";
import { useAuth } from "../../hooks/useAuth";
import log from "../../utils/logger";

type MessagesRouteProp = RouteProp<
  {
    Messages: {
      conversationId: string;
      recipientId: string;
      bookingId?: string;
    };
  },
  "Messages"
>;

interface ConversationInfo {
  id: string;
  recipientName: string;
  recipientAvatar?: string;
  propertyTitle?: string;
  bookingId?: string;
  isHost: boolean;
}

export const MessagesScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<MessagesRouteProp>();
  const { conversationId, recipientId, bookingId } = route.params;
  const { user } = useAuth();

  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationInfo, setConversationInfo] =
    useState<ConversationInfo | null>(null);
  const [messageText, setMessageText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const flatListRef = useRef<FlatList>(null);

  // Initialize API client
  const apiClient = new ApiClient({
    baseUrl: __DEV__ ? "http://localhost:3000" : "https://your-api-domain.com",
    getAuthToken: async () => {
      return "your-auth-token";
    },
  });

  const loadConversation = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Load conversation info and messages
      await Promise.all([loadConversationInfo(), loadMessages()]);
    } catch (error) {
      log.error("Failed to load conversation:", error);
      setError(
        error instanceof Error ? error.message : "Failed to load conversation"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const loadConversationInfo = async () => {
    // Mock conversation info - in real app, this would come from API
    const mockConversationInfo: ConversationInfo = {
      id: conversationId,
      recipientName: "Sarah Johnson",
      recipientAvatar: undefined,
      propertyTitle: bookingId ? "Beautiful Modern Apartment" : undefined,
      bookingId,
      isHost: true,
    };

    setConversationInfo(mockConversationInfo);
  };

  const loadMessages = async () => {
    try {
      // Mock messages - in real app, this would come from API
      const mockMessages: Message[] = [
        {
          id: "1",
          conversation_id: conversationId,
          sender_id: recipientId,
          recipient_id: user?.id || "",
          content:
            "Hi! Welcome to my property. I'm here to help if you need anything during your stay.",
          is_read: true,
          created_at: new Date(Date.now() - 3600000).toISOString(),
          sender: {
            id: recipientId,
            email: "sarah@example.com",
            full_name: "Sarah Johnson",
            avatar_url: null,
            bio: null,
            phone: null,
            is_admin: false,
            is_host: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        },
        {
          id: "2",
          conversation_id: conversationId,
          sender_id: user?.id || "",
          recipient_id: recipientId,
          content:
            "Thank you! The property looks amazing. Looking forward to our stay.",
          is_read: true,
          created_at: new Date(Date.now() - 1800000).toISOString(),
        },
      ];

      setMessages(mockMessages);

      // Mark messages as read
      markMessagesAsRead();
    } catch (error) {
      log.error("Failed to load messages:", error);
    }
  };

  useEffect(() => {
    loadConversation();
    // Set up real-time message updates (mock implementation)
    const interval = setInterval(loadMessages, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, [conversationId, loadConversation, loadMessages]);

  const markMessagesAsRead = async () => {
    try {
      // Mark unread messages as read
      const unreadMessages = messages.filter(
        (msg) => !msg.is_read && msg.sender_id !== user?.id
      );

      if (unreadMessages.length > 0) {
        // API call to mark messages as read
        // await apiClient.markMessagesAsRead(unreadMessages.map(m => m.id));

        // Update local state
        setMessages((prevMessages) =>
          prevMessages.map((msg) =>
            msg.sender_id !== user?.id ? { ...msg, is_read: true } : msg
          )
        );
      }
    } catch (error) {
      log.error("Failed to mark messages as read:", error);
    }
  };

  const sendMessage = async (content: string) => {
    if (!content.trim() || isSending) return;

    setIsSending(true);

    try {
      // Create optimistic message
      const optimisticMessage: Message = {
        id: `temp-${Date.now()}`,
        conversation_id: conversationId,
        sender_id: user?.id || "",
        recipient_id: recipientId,
        content: content.trim(),
        is_read: false,
        created_at: new Date().toISOString(),
      };

      // Add to local state immediately
      setMessages((prevMessages) => [...prevMessages, optimisticMessage]);
      setMessageText("");

      // Scroll to bottom
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);

      // Send to API
      const sentMessage = await (
        apiClient as unknown as {
          sendMessage: (data: unknown) => Promise<Message>;
        }
      ).sendMessage({
        conversationId,
        recipientId,
        content: content.trim(),
        bookingId,
      });

      // Replace optimistic message with real message
      setMessages((prevMessages) =>
        prevMessages.map((msg) =>
          msg.id === optimisticMessage.id ? sentMessage : msg
        )
      );
    } catch (error) {
      log.error("Failed to send message:", error);

      // Remove optimistic message on error
      setMessages((prevMessages) =>
        prevMessages.filter((msg) => !msg.id.startsWith("temp-"))
      );

      Alert.alert(
        "Message Failed",
        "Unable to send message. Please try again.",
        [{ text: "OK" }]
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleTemplateSelect = (template: string) => {
    setMessageText(template);
    setShowTemplates(false);
  };

  const handleSendPress = () => {
    sendMessage(messageText);
  };

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const isOwnMessage = item.sender_id === user?.id;
    const showAvatar =
      !isOwnMessage &&
      (index === messages.length - 1 ||
        messages[index + 1]?.sender_id !== item.sender_id);

    return (
      <MessageBubble
        message={item}
        isOwnMessage={isOwnMessage}
        showAvatar={showAvatar}
        senderName={item.sender?.full_name}
      />
    );
  };

  const renderEmptyState = () => (
    <EmptyState
      icon="chatbubble-outline"
      title="Start the Conversation"
      message="Send a message to get started with your host."
    />
  );

  if (isLoading) {
    return <LoadingSpinner message="Loading conversation..." />;
  }

  if (error || !conversationInfo) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Messages</Text>
          <View style={styles.placeholder} />
        </View>
        <EmptyState
          icon="alert-circle"
          title="Unable to Load Conversation"
          message={error || "Conversation not found"}
          actionText="Try Again"
          onAction={loadConversation}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>
            {conversationInfo.recipientName}
          </Text>
          {conversationInfo.propertyTitle && (
            <Text style={styles.headerSubtitle}>
              {conversationInfo.propertyTitle}
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => {
            // Navigate to booking details or host profile
            if (bookingId) {
              (
                navigation as unknown as {
                  navigate: (screen: string, params?: unknown) => void;
                }
              ).navigate("BookingDetails", { bookingId });
            }
          }}
        >
          <Ionicons
            name="information-circle-outline"
            size={24}
            color="#007AFF"
          />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        {/* Messages List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={
            messages.length === 0
              ? styles.emptyContainer
              : styles.messagesContainer
          }
          ListEmptyComponent={renderEmptyState}
          onContentSizeChange={() => {
            if (messages.length > 0) {
              flatListRef.current?.scrollToEnd({ animated: false });
            }
          }}
          showsVerticalScrollIndicator={false}
        />

        {/* Message Templates */}
        {showTemplates && (
          <MessageTemplates
            onTemplateSelect={handleTemplateSelect}
            onClose={() => setShowTemplates(false)}
            isHost={conversationInfo.isHost}
            _hasBooking={!!bookingId}
          />
        )}

        {/* Message Input */}
        <View style={styles.inputContainer}>
          <TouchableOpacity
            style={styles.templatesButton}
            onPress={() => setShowTemplates(!showTemplates)}
          >
            <Ionicons
              name="apps-outline"
              size={24}
              color={showTemplates ? "#007AFF" : "#666"}
            />
          </TouchableOpacity>

          <TextInput
            style={styles.messageInput}
            value={messageText}
            onChangeText={setMessageText}
            placeholder="Type a message..."
            multiline
            maxLength={1000}
            editable={!isSending}
          />

          <TouchableOpacity
            style={[
              styles.sendButton,
              (!messageText.trim() || isSending) && styles.sendButtonDisabled,
            ]}
            onPress={handleSendPress}
            disabled={!messageText.trim() || isSending}
          >
            {isSending ? (
              <LoadingSpinner size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f8f8",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 2,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  messagesContainer: {
    padding: 16,
    paddingBottom: 8,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 16,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  templatesButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  messageInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    maxHeight: 100,
    backgroundColor: "#fff",
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#007AFF",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 12,
  },
  sendButtonDisabled: {
    backgroundColor: "#ccc",
  },
});
