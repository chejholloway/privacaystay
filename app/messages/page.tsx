'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/docs/components/protected-route';
import { Message, User } from '@/types';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';
import { Card } from '@/docs/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/docs/components/ui/avatar';
import { Button } from '@/docs/components/ui/button';
import { Input } from '@/docs/components/ui/input';
import { ScrollArea } from '@/docs/components/ui/scroll-area';
import { Send } from 'lucide-react';

interface Conversation {
  user: User;
  lastMessage: Message | null;
  unreadCount: number;
  conversationId: string;
  propertyId?: string;
}

function MessagesContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadConversations();

      const preselectedUserId = searchParams.get('userId');
      const propertyId = searchParams.get('propertyId');

      if (preselectedUserId) {
        const conversationId = [user.id, preselectedUserId].sort().join('-');
        setSelectedConversation(conversationId);
        loadMessages(conversationId);
      }
    }
  }, [user, searchParams]); // loadConversations and loadMessages are stable

  async function loadConversations() {
    try {
      const { data: messagesData, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey(*),
          recipient:profiles!messages_recipient_id_fkey(*)
        `)
        .or(`sender_id.eq.${user!.id},recipient_id.eq.${user!.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const conversationsMap = new Map<string, Conversation>();

      (messagesData as Message[]).forEach((message) => {
        const otherUser = message.sender_id === user!.id ? message.recipient : message.sender;
        const conversationId = message.conversation_id;

        if (!conversationsMap.has(conversationId)) {
          conversationsMap.set(conversationId, {
            user: otherUser!,
            lastMessage: message,
            unreadCount: 0,
            conversationId,
            propertyId: message.property_id || undefined,
          });
        }

        if (message.recipient_id === user!.id && !message.is_read) {
          conversationsMap.get(conversationId)!.unreadCount++;
        }
      });

      setConversations(Array.from(conversationsMap.values()));
    } catch (error) {
      console.error('Error loading conversations:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadMessages(conversationId: string) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey(*),
          recipient:profiles!messages_recipient_id_fkey(*)
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      setMessages(data as Message[]);

      const unreadMessages = (data as Message[]).filter(
        (msg) => msg.recipient_id === user!.id && !msg.is_read
      );

      if (unreadMessages.length > 0) {
        await supabase
          .from('messages')
          .update({ is_read: true })
          .in('id', unreadMessages.map((msg) => msg.id));
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }

  async function sendMessage() {
    if (!newMessage.trim() || !selectedConversation) return;

    const conversation = conversations.find((c) => c.conversationId === selectedConversation);
    if (!conversation) return;

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConversation,
          sender_id: user!.id,
          recipient_id: conversation.user.id,
          content: newMessage,
          property_id: conversation.propertyId || null,
        });

      if (error) throw error;

      setNewMessage('');
      loadMessages(selectedConversation);
      loadConversations();
    } catch (error) {
      console.error('Error sending message:', error);
    }
  }

  const selectedConversationData = conversations.find(
    (c) => c.conversationId === selectedConversation
  );

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-4xl font-bold mb-8">Messages</h1>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[600px]">
            <Card className="md:col-span-1 p-4">
              <ScrollArea className="h-full">
                {loading ? (
                  <div className="space-y-4">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="animate-pulse flex items-center gap-3 p-3">
                        <div className="w-12 h-12 bg-slate-200 rounded-full"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                          <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-slate-500">No conversations yet</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {conversations.map((conversation) => (
                      <button
                        key={conversation.conversationId}
                        onClick={() => {
                          setSelectedConversation(conversation.conversationId);
                          loadMessages(conversation.conversationId);
                        }}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg hover:bg-slate-100 transition-colors ${
                          selectedConversation === conversation.conversationId
                            ? 'bg-slate-100'
                            : ''
                        }`}
                      >
                        <Avatar>
                          <AvatarImage src={conversation.user.avatar_url || ''} />
                          <AvatarFallback>
                            {conversation.user.full_name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-left">
                          <div className="flex items-center justify-between">
                            <p className="font-semibold">{conversation.user.full_name}</p>
                            {conversation.unreadCount > 0 && (
                              <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                                {conversation.unreadCount}
                              </span>
                            )}
                          </div>
                          {conversation.lastMessage && (
                            <p className="text-sm text-slate-500 truncate">
                              {conversation.lastMessage.content}
                            </p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </Card>

            <Card className="md:col-span-2 flex flex-col">
              {selectedConversationData ? (
                <>
                  <div className="p-4 border-b flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={selectedConversationData.user.avatar_url || ''} />
                      <AvatarFallback>
                        {selectedConversationData.user.full_name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{selectedConversationData.user.full_name}</p>
                      <p className="text-sm text-slate-500">{selectedConversationData.user.email}</p>
                    </div>
                  </div>

                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                      {messages.map((message) => {
                        const isOwnMessage = message.sender_id === user!.id;
                        return (
                          <div
                            key={message.id}
                            className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[70%] rounded-lg p-3 ${
                                isOwnMessage
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-100 text-slate-900'
                              }`}
                            >
                              <p>{message.content}</p>
                              <p
                                className={`text-xs mt-1 ${
                                  isOwnMessage ? 'text-blue-100' : 'text-slate-500'
                                }`}
                              >
                                {new Date(message.created_at).toLocaleTimeString()}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>

                  <div className="p-4 border-t">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Type a message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            sendMessage();
                          }
                        }}
                      />
                      <Button onClick={sendMessage} size="icon">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-500">
                  Select a conversation to start messaging
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-pulse">Loading messages...</div>
      </div>
    }>
      <MessagesContent />
    </Suspense>
  );
}
