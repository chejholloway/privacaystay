"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { MessagingInterface } from "@/components/messaging/messaging-interface";
import { useMessaging } from "@/hooks/use-messaging";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, MessageSquare, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Conversation } from "@/lib/messaging-service";

export default function MessagesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const {
    conversations,
    currentConversation,
    messages,
    templates,
    loading,
    sendingMessage,
    error,
    totalUnreadCount,
    loadMessages,
    sendMessage,
    sendTemplateMessage,
    markAsRead,
    setCurrentConversation,
    refresh,
  } = useMessaging({
    userId: user?.id || "",
    autoLoad: true,
    realTimeUpdates: true,
  });

  useEffect(() => {
    if (!user) {
      router.push("/login");
    }
  }, [user, router]);

  const handleConversationSelect = async (conversation: Conversation) => {
    setCurrentConversation(conversation);
    await loadMessages(conversation.id);
  };

  const handleSendMessage = async (content: string, attachments?: File[]) => {
    if (!currentConversation) {
      return;
    }

    const receiverId =
      currentConversation.hostId === user?.id
        ? currentConversation.guestId
        : currentConversation.hostId;

    await sendMessage(
      currentConversation.id,
      receiverId,
      content,
      "text",
      attachments
    );
  };

  const handleSendTemplateMessage = async (
    templateId: string,
    variables: Record<string, string>
  ) => {
    if (!currentConversation) {
      return;
    }

    const receiverId =
      currentConversation.hostId === user?.id
        ? currentConversation.guestId
        : currentConversation.hostId;

    await sendTemplateMessage(
      currentConversation.id,
      receiverId,
      templateId,
      variables
    );
  };

  const handleMarkAsRead = async (conversationId: string) => {
    await markAsRead(conversationId);
  };

  const handleRefresh = async () => {
    await refresh();
    toast({
      title: "Messages refreshed",
      duration: 2000,
    });
  };

  if (!user) {
    return null;
  }

  if (error) {
    return (
      <ProtectedRoute>
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="p-8 text-center">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <h2 className="text-xl font-semibold mb-2">
                Error Loading Messages
              </h2>
              <p className="text-slate-600 mb-4">{error}</p>
              <Button onClick={handleRefresh}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </CardContent>
          </Card>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="bg-slate-50 min-h-screen">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="h-8 w-8" />
                Messages
                {totalUnreadCount > 0 && (
                  <span className="bg-red-500 text-white text-sm px-2 py-1 rounded-full">
                    {totalUnreadCount}
                  </span>
                )}
              </h1>
              <p className="text-slate-600 mt-1">
                Communicate with your {user.is_host ? "guests" : "hosts"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={loading}
              >
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>

              {user.is_host && (
                <Button onClick={() => router.push("/host/properties")}>
                  <Plus className="w-4 h-4 mr-2" />
                  New Conversation
                </Button>
              )}
            </div>
          </div>

          {/* Messaging Interface */}
          <MessagingInterface
            conversations={conversations}
            currentConversation={currentConversation}
            messages={messages}
            templates={templates}
            loading={loading}
            sendingMessage={sendingMessage}
            onConversationSelect={handleConversationSelect}
            onSendMessage={handleSendMessage}
            onSendTemplateMessage={handleSendTemplateMessage}
            onMarkAsRead={handleMarkAsRead}
          />

          {/* Help Text */}
          <div className="mt-6 text-center text-slate-500">
            <p className="text-sm">
              {user.is_host
                ? "Use message templates to quickly respond to common guest inquiries"
                : "Contact your host for any questions about your booking or stay"}
            </p>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
