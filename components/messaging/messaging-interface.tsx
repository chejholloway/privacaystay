// eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
"use client";

import React, { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Send,
  Paperclip,
  Image,
  FileText,
  MessageSquare,
  Search,
  MoreVertical,
  Archive,
  Star,
  Clock,
  CheckCheck,
  Check,
  FileText as Template,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Conversation,
  Message,
  MessageTemplate,
} from "@/lib/messaging-service";
import { cn } from "@/lib/utils";
import { format, formatDistanceToNow, isToday, isYesterday } from "date-fns";
import { TemplateSelector } from "./template-selector";

interface MessagingInterfaceProps {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Message[];
  templates: MessageTemplate[];
  loading?: boolean;
  sendingMessage?: boolean;
  onConversationSelect: (conversation: Conversation) => void;
  onSendMessage: (content: string, attachments?: File[]) => void;
  onSendTemplateMessage: (
    templateId: string,
    variables: Record<string, string>
  ) => void;
  onMarkAsRead: (conversationId: string) => void;
  className?: string;
}

function ConversationItem({
  conversation,
  isActive,
  onClick,
}: {
  conversation: Conversation;
  isActive: boolean;
  onClick: () => void;
}) {
  const otherUser =
    conversation.host?.full_name || conversation.guest?.full_name || "Unknown";
  const otherUserAvatar =
    conversation.host?.avatar_url || conversation.guest?.avatar_url;

  const formatMessageTime = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isToday(date)) {
      return format(date, "HH:mm");
    } else if (isYesterday(date)) {
      return "Yesterday";
    } else {
      return format(date, "MMM d");
    }
  };

  return (
    <div
      className={cn(
        "p-4 cursor-pointer hover:bg-slate-50 transition-colors border-b",
        isActive && "bg-blue-50 border-r-2 border-r-blue-500"
      )}
      onClick={onClick}
    >
      <div className="flex items-start gap-3">
        <Avatar className="w-10 h-10">
          <AvatarImage src={otherUserAvatar} alt={otherUser} />
          <AvatarFallback>
            {otherUser
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h4
              className={cn(
                "text-sm font-medium truncate",
                conversation.unreadCount > 0 && "font-semibold"
              )}
            >
              {otherUser}
            </h4>
            <div className="flex items-center gap-1">
              {conversation.unreadCount > 0 && (
                <Badge
                  variant="destructive"
                  className="text-xs h-5 w-5 p-0 flex items-center justify-center"
                >
                  {conversation.unreadCount}
                </Badge>
              )}
              <span className="text-xs text-slate-500">
                {formatMessageTime(conversation.lastMessageAt)}
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-1 font-medium">
            {conversation.subject}
          </p>

          {conversation.property && (
            <p className="text-xs text-slate-500 mb-1">
              📍 {conversation.property.title}
            </p>
          )}

          {conversation.lastMessage && (
            <p
              className={cn(
                "text-xs text-slate-500 truncate",
                conversation.unreadCount > 0 && "font-medium text-slate-700"
              )}
            >
              {conversation.lastMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  isOwn,
}: {
  message: Message;
  isOwn: boolean;
}) {
  const formatTime = (dateStr: string) => {
    return format(new Date(dateStr), "HH:mm");
  };

  return (
    <div className={cn("flex mb-4", isOwn ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "flex items-start gap-2 max-w-[70%]",
          isOwn && "flex-row-reverse"
        )}
      >
        {!isOwn && (
          <Avatar className="w-8 h-8">
            <AvatarImage
              src={message.sender?.avatar_url}
              alt={message.sender?.full_name}
            />
            <AvatarFallback className="text-xs">
              {message.sender?.full_name
                ?.split(" ")
                .map((n) => n[0])
                .join("") || "U"}
            </AvatarFallback>
          </Avatar>
        )}

        <div
          className={cn(
            "rounded-lg px-3 py-2 max-w-full",
            isOwn ? "bg-blue-500 text-white" : "bg-slate-100 text-slate-900"
          )}
        >
          <p className="text-sm whitespace-pre-wrap break-words">
            {message.content}
          </p>

          {message.attachments && message.attachments.length > 0 && (
            <div className="mt-2 space-y-1">
              {message.attachments.map((attachment, index) => (
                <div key={index} className="flex items-center gap-2 text-xs">
                  {attachment.fileType.startsWith("image/") ? (
                    // eslint-disable-next-line jsx-a11y/alt-text
                    <Image className="h-3 w-3" />
                  ) : (
                    <FileText className="h-3 w-3" />
                  )}
                  <span className="truncate">{attachment.fileName}</span>
                </div>
              ))}
            </div>
          )}

          <div
            className={cn(
              "flex items-center justify-end gap-1 mt-1 text-xs",
              isOwn ? "text-blue-100" : "text-slate-500"
            )}
          >
            <span>{formatTime(message.createdAt)}</span>
            {isOwn &&
              (message.isRead ? (
                <CheckCheck className="h-3 w-3" />
              ) : (
                <Check className="h-3 w-3" />
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MessagingInterface({
  conversations,
  currentConversation,
  messages,
  templates,
  loading = false,
  sendingMessage = false,
  onConversationSelect,
  onSendMessage,
  onSendTemplateMessage,
  onMarkAsRead,
  className,
}: MessagingInterfaceProps) {
  const [messageText, setMessageText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Mark conversation as read when selected
  useEffect(() => {
    if (currentConversation && currentConversation.unreadCount > 0) {
      onMarkAsRead(currentConversation.id);
    }
  }, [currentConversation, onMarkAsRead]);

  const handleSendMessage = () => {
    if (!messageText.trim() && attachments.length === 0) {
      return;
    }

    onSendMessage(messageText, attachments);
    setMessageText("");
    setAttachments([]);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setAttachments((prev) => [...prev, ...files]);
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleTemplateSelect = (
    templateId: string,
    variables: Record<string, string>
  ) => {
    onSendTemplateMessage(templateId, variables);
    setShowTemplateSelector(false);
  };

  const filteredConversations = conversations.filter((conv) => {
    if (!searchQuery) {
      return true;
    }
    const otherUser = conv.host?.full_name || conv.guest?.full_name || "";
    return (
      otherUser.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.property?.title.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div
      className={cn(
        "flex h-[600px] bg-white rounded-lg border overflow-hidden",
        className
      )}
    >
      {/* Conversations List */}
      <div className="w-1/3 border-r flex flex-col">
        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <ScrollArea className="flex-1">
          {loading ? (
            <div className="p-4 space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-slate-200 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-200 rounded w-3/4" />
                      <div className="h-3 bg-slate-200 rounded w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-slate-300" />
              <p className="text-lg font-medium mb-2">No conversations</p>
              <p className="text-sm">
                {searchQuery
                  ? "No conversations match your search"
                  : "Start a conversation with a guest or host"}
              </p>
            </div>
          ) : (
            <div>
              {filteredConversations.map((conversation) => (
                <ConversationItem
                  key={conversation.id}
                  conversation={conversation}
                  isActive={currentConversation?.id === conversation.id}
                  onClick={() => onConversationSelect(conversation)}
                />
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Messages Area */}
      <div className="flex-1 flex flex-col">
        {currentConversation ? (
          <>
            {/* Conversation Header */}
            <div className="p-4 border-b bg-slate-50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage
                      src={
                        currentConversation.host?.avatar_url ||
                        currentConversation.guest?.avatar_url
                      }
                      alt={
                        currentConversation.host?.full_name ||
                        currentConversation.guest?.full_name
                      }
                    />
                    <AvatarFallback>
                      {(
                        currentConversation.host?.full_name ||
                        currentConversation.guest?.full_name ||
                        "U"
                      )
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>

                  <div>
                    <h3 className="font-semibold">
                      {currentConversation.host?.full_name ||
                        currentConversation.guest?.full_name}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {currentConversation.subject}
                    </p>
                    {currentConversation.property && (
                      <p className="text-xs text-slate-500">
                        📍 {currentConversation.property.title}
                      </p>
                    )}
                  </div>
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Star className="h-4 w-4 mr-2" />
                      Star Conversation
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Archive className="h-4 w-4 mr-2" />
                      Archive
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              {messages.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 text-slate-300" />
                  <p>No messages yet</p>
                  <p className="text-sm">Start the conversation!</p>
                </div>
              ) : (
                <div>
                  {messages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      isOwn={
                        message.senderId === currentConversation.hostId ||
                        message.senderId === currentConversation.guestId
                      }
                    />
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </ScrollArea>

            {/* Message Input */}
            <div className="p-4 border-t bg-slate-50">
              {attachments.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {attachments.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 bg-white px-3 py-1 rounded-full border"
                    >
                      <FileText className="h-3 w-3" />
                      <span className="text-xs truncate max-w-20">
                        {file.name}
                      </span>
                      <button
                        onClick={() => removeAttachment(index)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Textarea
                    placeholder="Type your message..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyPress={handleKeyPress}
                    rows={1}
                    className="resize-none min-h-[40px] max-h-32"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowTemplateSelector(true)}
                    title="Use template"
                  >
                    <Template className="h-4 w-4" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach file"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>

                  <Button
                    onClick={handleSendMessage}
                    disabled={
                      sendingMessage ||
                      (!messageText.trim() && attachments.length === 0)
                    }
                    size="sm"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx,.txt"
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-500">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 mx-auto mb-4 text-slate-300" />
              <p className="text-lg font-medium mb-2">Select a conversation</p>
              <p className="text-sm">
                Choose a conversation from the list to start messaging
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Template Selector Modal */}
      {showTemplateSelector && currentConversation && (
        <TemplateSelector
          templates={templates}
          conversation={currentConversation}
          onSelect={handleTemplateSelect}
          onClose={() => setShowTemplateSelector(false)}
        />
      )}
    </div>
  );
}
