// React hook for messaging functionality

import { useState, useEffect, useCallback } from "react";
import {
  MessagingService,
  MockMessagingService,
  Conversation,
  Message,
  MessageTemplate,
  MessageType,
} from "@/lib/messaging-service";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

interface UseMessagingOptions {
  userId: string;
  autoLoad?: boolean;
  useMockData?: boolean;
  realTimeUpdates?: boolean;
}

interface UseMessagingReturn {
  // Data
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Message[];
  templates: MessageTemplate[];

  // State
  loading: boolean;
  sendingMessage: boolean;
  error: string | null;
  totalUnreadCount: number;

  // Actions
  loadConversations: () => Promise<void>;
  loadMessages: (conversationId: string) => Promise<void>;
  loadTemplates: () => Promise<void>;
  sendMessage: (
    conversationId: string,
    receiverId: string,
    content: string,
    type?: MessageType,
    attachments?: File[]
  ) => Promise<void>;
  sendTemplateMessage: (
    conversationId: string,
    receiverId: string,
    templateId: string,
    variables: Record<string, string>
  ) => Promise<void>;
  createConversation: (
    hostId: string,
    guestId: string,
    subject: string,
    propertyId?: string,
    bookingId?: string
  ) => Promise<Conversation>;
  markAsRead: (conversationId: string) => Promise<void>;
  setCurrentConversation: (conversation: Conversation | null) => void;
  refresh: () => Promise<void>;
}

// Check if we should use mock data
function shouldUseMockData(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes("localhost")
  );
}

export function useMessaging({
  userId,
  autoLoad = true,
  useMockData = shouldUseMockData(),
  realTimeUpdates = true,
}: UseMessagingOptions): UseMessagingReturn {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] =
    useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { toast } = useToast();

  const loadConversations = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError(null);

    try {
      if (useMockData) {
        // Use mock data for development
        await new Promise((resolve) => setTimeout(resolve, 500));
        const mockConversations =
          MockMessagingService.getMockConversations(userId);
        setConversations(mockConversations);
      } else {
        // Use real data
        const { conversations: data } = await MessagingService.getConversations(
          userId,
          {
            limit: 50,
            includeArchived: false,
          }
        );

        setConversations(data);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to load conversations";
      setError(errorMessage);
      console.error("Error loading conversations:", err);
    } finally {
      setLoading(false);
    }
  }, [userId, useMockData]);

  const loadMessages = useCallback(
    async (conversationId: string) => {
      if (!conversationId) return;

      setLoading(true);
      setError(null);

      try {
        if (useMockData) {
          // Use mock data for development
          await new Promise((resolve) => setTimeout(resolve, 300));
          const mockMessages =
            MockMessagingService.getMockMessages(conversationId);
          setMessages(mockMessages);
        } else {
          // Use real data
          const { messages: data } = await MessagingService.getMessages(
            conversationId,
            {
              limit: 100,
            }
          );

          setMessages(data);

          // Mark messages as read
          await MessagingService.markAsRead(conversationId, userId);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Failed to load messages";
        setError(errorMessage);
        console.error("Error loading messages:", err);
      } finally {
        setLoading(false);
      }
    },
    [userId, useMockData]
  );

  const loadTemplates = useCallback(async () => {
    if (!userId) return;

    try {
      if (useMockData) {
        // Use mock data for development
        const mockTemplates = MockMessagingService.getMockTemplates(userId);
        setTemplates(mockTemplates);
      } else {
        // Use real data
        const data = await MessagingService.getTemplates(userId);
        setTemplates(data);
      }
    } catch (err) {
      console.error("Error loading templates:", err);
    }
  }, [userId, useMockData]);

  const sendMessage = useCallback(
    async (
      conversationId: string,
      receiverId: string,
      content: string,
      type: MessageType = "text",
      attachments?: File[]
    ) => {
      setSendingMessage(true);

      try {
        if (!useMockData) {
          const message = await MessagingService.sendMessage(
            conversationId,
            userId,
            receiverId,
            content,
            type,
            attachments
          );

          // Add message to current messages
          setMessages((prev) => [...prev, message]);

          // Update conversation in list
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === conversationId
                ? {
                    ...conv,
                    lastMessage: content,
                    lastMessageAt: message.createdAt,
                  }
                : conv
            )
          );
        } else {
          // Mock sending message
          await new Promise((resolve) => setTimeout(resolve, 500));

          const mockMessage: Message = {
            id: Date.now().toString(),
            conversationId,
            senderId: userId,
            receiverId,
            content,
            messageType: type,
            isRead: false,
            isEdited: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            sender: {
              id: userId,
              full_name: "You",
              is_host: true,
            },
          };

          setMessages((prev) => [...prev, mockMessage]);
        }

        toast({
          title: "Message sent",
          duration: 2000,
        });
      } catch (err) {
        console.error("Error sending message:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to send message",
        });
      } finally {
        setSendingMessage(false);
      }
    },
    [userId, useMockData, toast]
  );

  const sendTemplateMessage = useCallback(
    async (
      conversationId: string,
      receiverId: string,
      templateId: string,
      variables: Record<string, string>
    ) => {
      setSendingMessage(true);

      try {
        if (!useMockData) {
          const message = await MessagingService.sendTemplateMessage(
            conversationId,
            userId,
            receiverId,
            templateId,
            variables
          );

          // Add message to current messages
          setMessages((prev) => [...prev, message]);

          // Update conversation in list
          setConversations((prev) =>
            prev.map((conv) =>
              conv.id === conversationId
                ? {
                    ...conv,
                    lastMessage: message.content,
                    lastMessageAt: message.createdAt,
                  }
                : conv
            )
          );
        } else {
          // Mock template message
          const template = templates.find((t) => t.id === templateId);
          if (template) {
            let content = template.content;
            Object.entries(variables).forEach(([key, value]) => {
              content = content.replace(new RegExp(`{${key}}`, "g"), value);
            });

            await sendMessage(conversationId, receiverId, content, "template");
          }
        }

        toast({
          title: "Template message sent",
          duration: 2000,
        });
      } catch (err) {
        console.error("Error sending template message:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to send template message",
        });
      } finally {
        setSendingMessage(false);
      }
    },
    [userId, useMockData, templates, sendMessage, toast]
  );

  const createConversation = useCallback(
    async (
      hostId: string,
      guestId: string,
      subject: string,
      propertyId?: string,
      bookingId?: string
    ): Promise<Conversation> => {
      try {
        if (!useMockData) {
          const conversation = await MessagingService.createConversation(
            hostId,
            guestId,
            subject,
            propertyId,
            bookingId
          );

          // Add to conversations list
          setConversations((prev) => [conversation, ...prev]);

          return conversation;
        } else {
          // Mock conversation creation
          const mockConversation: Conversation = {
            id: Date.now().toString(),
            hostId,
            guestId,
            subject,
            propertyId,
            bookingId,
            lastMessageAt: new Date().toISOString(),
            unreadCount: 0,
            isArchived: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          setConversations((prev) => [mockConversation, ...prev]);
          return mockConversation;
        }
      } catch (err) {
        console.error("Error creating conversation:", err);
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to create conversation",
        });
        throw err;
      }
    },
    [useMockData, toast]
  );

  const markAsRead = useCallback(
    async (conversationId: string) => {
      try {
        if (!useMockData) {
          await MessagingService.markAsRead(conversationId, userId);
        }

        // Update local state
        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
          )
        );

        setMessages((prev) =>
          prev.map((msg) =>
            msg.receiverId === userId ? { ...msg, isRead: true } : msg
          )
        );
      } catch (err) {
        console.error("Error marking as read:", err);
      }
    },
    [userId, useMockData]
  );

  const refresh = useCallback(() => {
    return loadConversations();
  }, [loadConversations]);

  // Calculate total unread count
  const totalUnreadCount = conversations.reduce(
    (sum, conv) => sum + conv.unreadCount,
    0
  );

  // Auto-load data on mount
  useEffect(() => {
    if (autoLoad && userId) {
      loadConversations();
      loadTemplates();
    }
  }, [userId, autoLoad, loadConversations, loadTemplates]);

  // Set up real-time updates for current conversation
  useEffect(() => {
    if (!realTimeUpdates || !currentConversation || useMockData) return;

    const channel = supabase
      .channel(`conversation:${currentConversation.id}`)
      .on("broadcast", { event: "new_message" }, (payload) => {
        setMessages((prev) => [...prev, payload.payload]);

        // Show toast for new message from others
        if (payload.payload.senderId !== userId) {
          toast({
            title: "New message",
            description: `${payload.payload.sender?.full_name}: ${payload.payload.content.substring(0, 50)}...`,
            duration: 5000,
          });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentConversation, realTimeUpdates, useMockData, userId, toast]);

  return {
    // Data
    conversations,
    currentConversation,
    messages,
    templates,

    // State
    loading,
    sendingMessage,
    error,
    totalUnreadCount,

    // Actions
    loadConversations,
    loadMessages,
    loadTemplates,
    sendMessage,
    sendTemplateMessage,
    createConversation,
    markAsRead,
    setCurrentConversation,
    refresh,
  };
}
