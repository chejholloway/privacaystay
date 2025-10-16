import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { ApiClient } from "@vacation-rental/api-client";
import { ConversationCard } from "../../components/booking/ConversationCard";
import { EmptyState } from "../../components/common/EmptyState";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { useAuth } from "../../hooks/useAuth";
import log from "../../utils/logger";

interface Conversation {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientAvatar?: string;
  lastMessage?: {
    content: string;
    timestamp: string;
    isRead: boolean;
    senderId: string;
  };
  propertyTitle?: string;
  bookingId?: string;
  unreadCount: number;
}

export const ConversationsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { user: _user } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize API client
  const _apiClient = new ApiClient({
    baseUrl: __DEV__ ? "http://localhost:3000" : "https://your-api-domain.com",
    getAuthToken: async () => {
      return "your-auth-token";
    },
  });

  // Load conversations when screen focuses
  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [])
  );

  const loadConversations = async (refresh = false) => {
    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setError(null);

    try {
      // Mock conversations data - in real app, this would come from API
      const mockConversations: Conversation[] = [
        {
          id: "conv-1",
          recipientId: "host-1",
          recipientName: "Sarah Johnson",
          recipientAvatar: undefined,
          lastMessage: {
            content:
              "Welcome to my property! Let me know if you need anything.",
            timestamp: new Date(Date.now() - 1800000).toISOString(),
            isRead: true,
            senderId: "host-1",
          },
          propertyTitle: "Beautiful Modern Apartment",
          bookingId: "booking-1",
          unreadCount: 0,
        },
        {
          id: "conv-2",
          recipientId: "host-2",
          recipientName: "Michael Chen",
          recipientAvatar: undefined,
          lastMessage: {
            content: "Your check-in instructions are ready!",
            timestamp: new Date(Date.now() - 3600000).toISOString(),
            isRead: false,
            senderId: "host-2",
          },
          propertyTitle: "Cozy Downtown Loft",
          bookingId: "booking-2",
          unreadCount: 2,
        },
        {
          id: "conv-3",
          recipientId: "host-3",
          recipientName: "Emma Wilson",
          recipientAvatar: undefined,
          lastMessage: {
            content:
              "Thank you for staying with us! Hope you enjoyed your visit.",
            timestamp: new Date(Date.now() - 86400000).toISOString(),
            isRead: true,
            senderId: "host-3",
          },
          propertyTitle: "Seaside Villa",
          bookingId: "booking-3",
          unreadCount: 0,
        },
      ];

      setConversations(mockConversations);
    } catch (error) {
      log.error("Failed to load conversations:", error);
      setError(
        error instanceof Error ? error.message : "Failed to load conversations"
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleConversationPress = (conversation: Conversation) => {
    (
      navigation as unknown as {
        navigate: (screen: string, params?: unknown) => void;
      }
    ).navigate("Messages", {
      conversationId: conversation.id,
      recipientId: conversation.recipientId,
      bookingId: conversation.bookingId,
    });
  };

  const handleRefresh = useCallback(() => {
    loadConversations(true);
  }, []);

  const renderConversation = ({ item }: { item: Conversation }) => (
    <ConversationCard
      conversation={item}
      onPress={() => handleConversationPress(item)}
    />
  );

  const renderEmptyState = () => {
    if (error) {
      return (
        <EmptyState
          icon="alert-circle"
          title="Unable to Load Messages"
          message={error}
          actionText="Try Again"
          onAction={() => loadConversations()}
        />
      );
    }

    return (
      <EmptyState
        icon="chatbubble-outline"
        title="No Messages Yet"
        message="Your conversations with hosts will appear here when you start messaging."
      />
    );
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading conversations..." />;
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => loadConversations(true)}
        >
          <Ionicons name="refresh-outline" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>

      {/* Conversations List */}
      <FlatList
        data={conversations}
        renderItem={renderConversation}
        keyExtractor={(item) => item.id}
        contentContainerStyle={
          conversations.length === 0
            ? styles.emptyContainer
            : styles.listContent
        }
        ListEmptyComponent={renderEmptyState}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#007AFF"
          />
        }
        showsVerticalScrollIndicator={false}
      />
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
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#333",
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#f8f8f8",
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    paddingVertical: 8,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 16,
  },
});
