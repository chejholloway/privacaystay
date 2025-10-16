// Enhanced messaging service with file sharing and templates

import { supabase } from "@/lib/supabase";
import { format } from "date-fns";
import { NotificationService } from "@/lib/notification-service";

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  messageType: MessageType;
  attachments?: MessageAttachment[];
  templateId?: string;
  isRead: boolean;
  isEdited: boolean;
  editedAt?: string;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: string;
    full_name: string;
    avatar_url?: string;
    is_host: boolean;
  };
  receiver?: {
    id: string;
    full_name: string;
    avatar_url?: string;
    is_host: boolean;
  };
}

export interface Conversation {
  id: string;
  propertyId?: string;
  bookingId?: string;
  hostId: string;
  guestId: string;
  subject: string;
  lastMessageAt: string;
  lastMessage?: string;
  unreadCount: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  property?: {
    id: string;
    title: string;
    images: string[];
  };
  booking?: {
    id: string;
    check_in: string;
    check_out: string;
    status: string;
  };
  host?: {
    id: string;
    full_name: string;
    avatar_url?: string;
  };
  guest?: {
    id: string;
    full_name: string;
    avatar_url?: string;
  };
}

export interface MessageAttachment {
  id: string;
  messageId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  fileUrl: string;
  thumbnailUrl?: string;
  uploadedAt: string;
}

export interface MessageTemplate {
  id: string;
  userId: string;
  name: string;
  subject: string;
  content: string;
  category: TemplateCategory;
  variables: string[];
  isActive: boolean;
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export type MessageType =
  | "text"
  | "image"
  | "file"
  | "booking_confirmation"
  | "booking_modification"
  | "check_in_instructions"
  | "check_out_instructions"
  | "template"
  | "system";

export type TemplateCategory =
  | "booking_confirmation"
  | "pre_arrival"
  | "check_in"
  | "during_stay"
  | "check_out"
  | "post_stay"
  | "inquiry_response"
  | "cancellation"
  | "general";

// Pre-built message templates
export const DEFAULT_TEMPLATES: Omit<
  MessageTemplate,
  "id" | "userId" | "usageCount" | "createdAt" | "updatedAt"
>[] = [
  {
    name: "Booking Confirmation",
    subject: "Your booking is confirmed!",
    content:
      "Hi {guestName},\n\nGreat news! Your booking for {propertyName} from {checkInDate} to {checkOutDate} has been confirmed.\n\nI'll send you check-in instructions closer to your arrival date. If you have any questions, feel free to reach out!\n\nLooking forward to hosting you!\n\nBest regards,\n{hostName}",
    category: "booking_confirmation",
    variables: [
      "guestName",
      "propertyName",
      "checkInDate",
      "checkOutDate",
      "hostName",
    ],
    isActive: true,
  },
  {
    name: "Pre-Arrival Instructions",
    subject: "Check-in instructions for your upcoming stay",
    content:
      "Hi {guestName},\n\nYour stay at {propertyName} is coming up soon! Here are your check-in details:\n\n📍 Address: {propertyAddress}\n🕐 Check-in time: {checkInTime}\n🔑 Access instructions: {accessInstructions}\n\nWiFi Details:\nNetwork: {wifiName}\nPassword: {wifiPassword}\n\nIf you need anything or have questions, don't hesitate to reach out!\n\nSafe travels,\n{hostName}",
    category: "pre_arrival",
    variables: [
      "guestName",
      "propertyName",
      "propertyAddress",
      "checkInTime",
      "accessInstructions",
      "wifiName",
      "wifiPassword",
      "hostName",
    ],
    isActive: true,
  },
  {
    name: "Welcome Message",
    subject: "Welcome to {propertyName}!",
    content:
      "Hi {guestName},\n\nWelcome to {propertyName}! I hope you had a smooth check-in.\n\nHere are a few things to help make your stay comfortable:\n\n🏠 House manual: You'll find detailed instructions in the welcome book\n🍽️ Kitchen: Feel free to use all appliances and cookware\n🧺 Laundry: Washer and dryer are available for your use\n🚗 Parking: {parkingInstructions}\n\nLocal recommendations:\n• {localRecommendation1}\n• {localRecommendation2}\n• {localRecommendation3}\n\nEnjoy your stay!\n\n{hostName}",
    category: "check_in",
    variables: [
      "guestName",
      "propertyName",
      "parkingInstructions",
      "localRecommendation1",
      "localRecommendation2",
      "localRecommendation3",
      "hostName",
    ],
    isActive: true,
  },
  {
    name: "Check-out Instructions",
    subject: "Check-out instructions for tomorrow",
    content:
      "Hi {guestName},\n\nI hope you've enjoyed your stay at {propertyName}!\n\nFor check-out tomorrow:\n\n🕐 Check-out time: {checkOutTime}\n🔑 Key return: {keyReturnInstructions}\n🧹 Before you leave:\n  • Please start the dishwasher if you used dishes\n  • Take out any trash to the bins outside\n  • Turn off all lights and AC/heating\n  • Lock all doors and windows\n\nNo need to strip beds or do laundry - we'll take care of that!\n\nThank you for being a wonderful guest. I'd be grateful if you could leave a review when you have a moment.\n\nSafe travels!\n{hostName}",
    category: "check_out",
    variables: [
      "guestName",
      "propertyName",
      "checkOutTime",
      "keyReturnInstructions",
      "hostName",
    ],
    isActive: true,
  },
  {
    name: "Inquiry Response",
    subject: "Re: Your inquiry about {propertyName}",
    content:
      "Hi {guestName},\n\nThank you for your interest in {propertyName}!\n\nI'd be happy to host you from {checkInDate} to {checkOutDate}. The property is available for those dates.\n\nA few highlights about the space:\n• {propertyHighlight1}\n• {propertyHighlight2}\n• {propertyHighlight3}\n\nThe total cost for your stay would be ${totalCost}, which includes all fees.\n\nFeel free to ask if you have any questions about the property or the area. I'm here to help!\n\nBest regards,\n{hostName}",
    category: "inquiry_response",
    variables: [
      "guestName",
      "propertyName",
      "checkInDate",
      "checkOutDate",
      "propertyHighlight1",
      "propertyHighlight2",
      "propertyHighlight3",
      "totalCost",
      "hostName",
    ],
    isActive: true,
  },
  {
    name: "Thank You & Review Request",
    subject: "Thank you for staying with us!",
    content:
      "Hi {guestName},\n\nThank you so much for choosing {propertyName} for your recent stay! It was a pleasure hosting you.\n\nI hope you had a wonderful time and that everything met your expectations. If there's anything I could have done better, please don't hesitate to let me know.\n\nIf you enjoyed your stay, I'd be incredibly grateful if you could take a moment to leave a review. Your feedback helps other guests discover the property and helps me continue to improve.\n\nI'd love to welcome you back anytime you're in the area!\n\nWarm regards,\n{hostName}\n\nP.S. Don't forget to follow us for updates on new properties and special offers!",
    category: "post_stay",
    variables: ["guestName", "propertyName", "hostName"],
    isActive: true,
  },
];

export class MessagingService {
  /**
   * Get conversations for a user
   */
  static async getConversations(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      includeArchived?: boolean;
      propertyId?: string;
    } = {}
  ): Promise<{ conversations: Conversation[]; total: number }> {
    try {
      let query = supabase
        .from("conversations")
        .select(
          `
          *,
          property:properties(id, title, images),
          booking:bookings(id, check_in, check_out, status),
          host:profiles!conversations_host_id_fkey(id, full_name, avatar_url),
          guest:profiles!conversations_guest_id_fkey(id, full_name, avatar_url)
        `,
          { count: "exact" }
        )
        .or(`host_id.eq.${userId},guest_id.eq.${userId}`)
        .order("last_message_at", { ascending: false });

      if (!options.includeArchived) {
        query = query.eq("is_archived", false);
      }

      if (options.propertyId) {
        query = query.eq("property_id", options.propertyId);
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.offset) {
        query = query.range(
          options.offset,
          options.offset + (options.limit || 10) - 1
        );
      }

      const { data: conversations, error, count } = await query;

      if (error) {
        throw error;
      }

      return {
        conversations: conversations || [],
        total: count || 0,
      };
    } catch (error) {
      console.error("Error getting conversations:", error);
      throw error;
    }
  }

  /**
   * Get messages for a conversation
   */
  static async getMessages(
    conversationId: string,
    options: {
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ messages: Message[]; total: number }> {
    try {
      let query = supabase
        .from("messages")
        .select(
          `
          *,
          attachments:message_attachments(*),
          sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url, is_host),
          receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url, is_host)
        `,
          { count: "exact" }
        )
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.offset) {
        query = query.range(
          options.offset,
          options.offset + (options.limit || 50) - 1
        );
      }

      const { data: messages, error, count } = await query;

      if (error) {
        throw error;
      }

      return {
        messages: messages || [],
        total: count || 0,
      };
    } catch (error) {
      console.error("Error getting messages:", error);
      throw error;
    }
  }

  /**
   * Send a message
   */
  static async sendMessage(
    conversationId: string,
    senderId: string,
    receiverId: string,
    content: string,
    messageType: MessageType = "text",
    attachments?: File[],
    templateId?: string
  ): Promise<Message> {
    try {
      // Upload attachments if any
      let uploadedAttachments: MessageAttachment[] = [];
      if (attachments && attachments.length > 0) {
        uploadedAttachments = await this.uploadAttachments(attachments);
      }

      // Create message
      const messageData = {
        conversation_id: conversationId,
        sender_id: senderId,
        receiver_id: receiverId,
        content,
        message_type: messageType,
        template_id: templateId,
        is_read: false,
        is_edited: false,
      };

      const { data: message, error } = await supabase
        .from("messages")
        .insert([messageData])
        .select(
          `
          *,
          sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url, is_host),
          receiver:profiles!messages_receiver_id_fkey(id, full_name, avatar_url, is_host)
        `
        )
        .single();

      if (error) {
        throw error;
      }

      // Add attachments to message if any
      if (uploadedAttachments.length > 0) {
        const attachmentData = uploadedAttachments.map((att) => ({
          ...att,
          message_id: message.id,
        }));

        await supabase.from("message_attachments").insert(attachmentData);

        message.attachments = uploadedAttachments;
      }

      // Update conversation last message
      await supabase
        .from("conversations")
        .update({
          last_message_at: new Date().toISOString(),
          last_message: content.substring(0, 100),
        })
        .eq("id", conversationId);

      // Update unread count for receiver
      await this.updateUnreadCount(conversationId, receiverId);

      // Send notification to receiver
      await NotificationService.createNotification(
        receiverId,
        "guest_message",
        {
          senderName: message.sender?.full_name || "Someone",
          conversationId,
          messagePreview: content.substring(0, 50),
        }
      );

      // Send real-time update
      await this.sendRealTimeUpdate(conversationId, message);

      return message;
    } catch (error) {
      console.error("Error sending message:", error);
      throw error;
    }
  }

  /**
   * Create a new conversation
   */
  static async createConversation(
    hostId: string,
    guestId: string,
    subject: string,
    propertyId?: string,
    bookingId?: string
  ): Promise<Conversation> {
    try {
      const conversationData = {
        host_id: hostId,
        guest_id: guestId,
        subject,
        property_id: propertyId,
        booking_id: bookingId,
        last_message_at: new Date().toISOString(),
        unread_count: 0,
        is_archived: false,
      };

      const { data: conversation, error } = await supabase
        .from("conversations")
        .insert([conversationData])
        .select(
          `
          *,
          property:properties(id, title, images),
          booking:bookings(id, check_in, check_out, status),
          host:profiles!conversations_host_id_fkey(id, full_name, avatar_url),
          guest:profiles!conversations_guest_id_fkey(id, full_name, avatar_url)
        `
        )
        .single();

      if (error) {
        throw error;
      }

      return conversation;
    } catch (error) {
      console.error("Error creating conversation:", error);
      throw error;
    }
  }

  /**
   * Mark messages as read
   */
  static async markAsRead(
    conversationId: string,
    userId: string
  ): Promise<void> {
    try {
      // Mark messages as read
      await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("conversation_id", conversationId)
        .eq("receiver_id", userId)
        .eq("is_read", false);

      // Reset unread count
      await supabase
        .from("conversations")
        .update({ unread_count: 0 })
        .eq("id", conversationId);
    } catch (error) {
      console.error("Error marking messages as read:", error);
      throw error;
    }
  }

  /**
   * Get message templates for a user
   */
  static async getTemplates(userId: string): Promise<MessageTemplate[]> {
    try {
      const { data: templates, error } = await supabase
        .from("message_templates")
        .select("*")
        .eq("user_id", userId)
        .eq("is_active", true)
        .order("usage_count", { ascending: false });

      if (error) {
        throw error;
      }

      return templates || [];
    } catch (error) {
      console.error("Error getting templates:", error);
      throw error;
    }
  }

  /**
   * Create or update a message template
   */
  static async saveTemplate(
    userId: string,
    template: Omit<
      MessageTemplate,
      "id" | "userId" | "usageCount" | "createdAt" | "updatedAt"
    >
  ): Promise<MessageTemplate> {
    try {
      const templateData = {
        user_id: userId,
        ...template,
        usage_count: 0,
      };

      const { data: savedTemplate, error } = await supabase
        .from("message_templates")
        .insert([templateData])
        .select()
        .single();

      if (error) {
        throw error;
      }

      return savedTemplate;
    } catch (error) {
      console.error("Error saving template:", error);
      throw error;
    }
  }

  /**
   * Send message using template
   */
  static async sendTemplateMessage(
    conversationId: string,
    senderId: string,
    receiverId: string,
    templateId: string,
    variables: Record<string, string>
  ): Promise<Message> {
    try {
      // Get template
      const { data: template, error: templateError } = await supabase
        .from("message_templates")
        .select("*")
        .eq("id", templateId)
        .single();

      if (templateError) {
        throw templateError;
      }

      // Interpolate template content
      let content = template.content;
      let subject = template.subject;

      Object.entries(variables).forEach(([key, value]) => {
        const regex = new RegExp(`{${key}}`, "g");
        content = content.replace(regex, value);
        subject = subject.replace(regex, value);
      });

      // Update template usage count
      await supabase
        .from("message_templates")
        .update({ usage_count: template.usage_count + 1 })
        .eq("id", templateId);

      // Send message
      return await this.sendMessage(
        conversationId,
        senderId,
        receiverId,
        content,
        "template",
        undefined,
        templateId
      );
    } catch (error) {
      console.error("Error sending template message:", error);
      throw error;
    }
  }

  /**
   * Upload file attachments
   */
  private static async uploadAttachments(
    files: File[]
  ): Promise<MessageAttachment[]> {
    const attachments: MessageAttachment[] = [];

    for (const file of files) {
      try {
        const fileExt = file.name.split(".").pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `message-attachments/${fileName}`;

        const { data, error } = await supabase.storage
          .from("attachments")
          .upload(filePath, file);

        if (error) {
          throw error;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("attachments").getPublicUrl(filePath);

        attachments.push({
          id: crypto.randomUUID(),
          messageId: "", // Will be set when message is created
          fileName: file.name,
          fileSize: file.size,
          fileType: file.type,
          fileUrl: publicUrl,
          uploadedAt: new Date().toISOString(),
        });
      } catch (error) {
        console.error("Error uploading file:", error);
      }
    }

    return attachments;
  }

  /**
   * Update unread count for a conversation
   */
  private static async updateUnreadCount(
    conversationId: string,
    userId: string
  ): Promise<void> {
    try {
      const { data: conversation } = await supabase
        .from("conversations")
        .select("unread_count, host_id, guest_id")
        .eq("id", conversationId)
        .single();

      if (!conversation) {
        return;
      }

      // Increment unread count for the receiver
      const isHost = conversation.host_id === userId;
      const currentCount = conversation.unread_count || 0;

      await supabase
        .from("conversations")
        .update({ unread_count: currentCount + 1 })
        .eq("id", conversationId);
    } catch (error) {
      console.error("Error updating unread count:", error);
    }
  }

  /**
   * Send real-time update for new message
   */
  private static async sendRealTimeUpdate(
    conversationId: string,
    message: Message
  ): Promise<void> {
    try {
      await supabase.channel(`conversation:${conversationId}`).send({
        type: "broadcast",
        event: "new_message",
        payload: message,
      });
    } catch (error) {
      console.error("Error sending real-time update:", error);
    }
  }

  /**
   * Initialize default templates for a user
   */
  static async initializeDefaultTemplates(userId: string): Promise<void> {
    try {
      const templatesData = DEFAULT_TEMPLATES.map((template) => ({
        user_id: userId,
        ...template,
        usage_count: 0,
      }));

      await supabase.from("message_templates").insert(templatesData);
    } catch (error) {
      console.error("Error initializing default templates:", error);
    }
  }
}

// Mock messaging service for development
export class MockMessagingService {
  static getMockConversations(userId: string): Conversation[] {
    return [
      {
        id: "1",
        propertyId: "prop1",
        bookingId: "book1",
        hostId: "host1",
        guestId: "guest1",
        subject: "Booking inquiry for Beach House",
        lastMessageAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        lastMessage:
          "Thank you for the quick response! Looking forward to our stay.",
        unreadCount: 2,
        isArchived: false,
        createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        updatedAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        property: {
          id: "prop1",
          title: "Luxury Beach House",
          images: ["/images/beach-house-1.jpg"],
        },
        booking: {
          id: "book1",
          check_in: "2024-12-15",
          check_out: "2024-12-18",
          status: "confirmed",
        },
        host: {
          id: "host1",
          full_name: "Sarah Johnson",
          avatar_url: "/avatars/sarah.jpg",
        },
        guest: {
          id: "guest1",
          full_name: "Mike Davis",
          avatar_url: "/avatars/mike.jpg",
        },
      },
      {
        id: "2",
        propertyId: "prop2",
        hostId: "host1",
        guestId: "guest2",
        subject: "Check-in instructions needed",
        lastMessageAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        lastMessage: "Hi! Could you please send the check-in instructions?",
        unreadCount: 1,
        isArchived: false,
        createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        updatedAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        property: {
          id: "prop2",
          title: "Mountain Cabin Retreat",
          images: ["/images/cabin-1.jpg"],
        },
        host: {
          id: "host1",
          full_name: "Sarah Johnson",
          avatar_url: "/avatars/sarah.jpg",
        },
        guest: {
          id: "guest2",
          full_name: "Emily Chen",
          avatar_url: "/avatars/emily.jpg",
        },
      },
    ];
  }

  static getMockMessages(conversationId: string): Message[] {
    return [
      {
        id: "1",
        conversationId,
        senderId: "guest1",
        receiverId: "host1",
        content:
          "Hi! I'm interested in booking your beach house for December 15-18. Is it available?",
        messageType: "text",
        isRead: true,
        isEdited: false,
        createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        updatedAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        sender: {
          id: "guest1",
          full_name: "Mike Davis",
          avatar_url: "/avatars/mike.jpg",
          is_host: false,
        },
      },
      {
        id: "2",
        conversationId,
        senderId: "host1",
        receiverId: "guest1",
        content:
          "Hello Mike! Yes, the beach house is available for those dates. It would be $450/night for a total of $1,350 plus fees. The property sleeps up to 6 guests and includes beach access. Would you like to proceed with the booking?",
        messageType: "text",
        isRead: true,
        isEdited: false,
        createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        updatedAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        sender: {
          id: "host1",
          full_name: "Sarah Johnson",
          avatar_url: "/avatars/sarah.jpg",
          is_host: true,
        },
      },
      {
        id: "3",
        conversationId,
        senderId: "guest1",
        receiverId: "host1",
        content:
          "Perfect! That sounds great. I'll go ahead and book it now. Thank you for the quick response! Looking forward to our stay.",
        messageType: "text",
        isRead: false,
        isEdited: false,
        createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        updatedAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
        sender: {
          id: "guest1",
          full_name: "Mike Davis",
          avatar_url: "/avatars/mike.jpg",
          is_host: false,
        },
      },
    ];
  }

  static getMockTemplates(userId: string): MessageTemplate[] {
    return DEFAULT_TEMPLATES.map((template, index) => ({
      id: `template-${index + 1}`,
      userId,
      ...template,
      usageCount: Math.floor(Math.random() * 10),
      createdAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
      updatedAt: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
    }));
  }
}
