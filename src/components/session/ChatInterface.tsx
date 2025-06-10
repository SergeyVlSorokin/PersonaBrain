"use client";

import React, { useState, useEffect } from 'react';
import type { BrainstormingSession, ChatMessage } from '@/lib/types';
import { ChatFeed } from '@/components/chat/ChatFeed';
import { ChatInput } from '@/components/chat/ChatInput';
import { processUserMessage } from '@/lib/actions/chatActions';
import { useToast } from "@/hooks/use-toast";
import { MessageSquareDashed } from 'lucide-react';

interface ChatInterfaceProps {
  session: BrainstormingSession;
  onChatUpdate: (updatedMessages: ChatMessage[]) => void; // Callback to update session state
}

export function ChatInterface({ session, onChatUpdate }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(session.chatHistory);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setMessages(session.chatHistory);
  }, [session.chatHistory]);

  const handleSendMessage = async (messageText: string) => {
    setIsLoading(true);
    try {
      const newMessages = await processUserMessage(session.id, messageText);
      // newMessages contains the user message and all persona replies for this turn
      setMessages(prevMessages => [...prevMessages, ...newMessages.slice(1)]); // Add only persona replies, user message is already part of newMessages[0]
      onChatUpdate(newMessages); // Notify parent about all new messages for storage
    } catch (error) {
      console.error("Failed to send message:", error);
      toast({
        title: "Error Sending Message",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };
  
  // This effect ensures that when a user message is added by processUserMessage,
  // it gets displayed immediately before persona replies start streaming in.
  useEffect(() => {
    const latestMessage = messages[messages.length -1];
    if(latestMessage && latestMessage.senderType === 'user' && isLoading) {
      // This means a user message was just sent and we are waiting for persona replies
      // The `messages` state already includes this user message via `onChatUpdate`
      // or initial history.
    }
  }, [messages, isLoading]);


  return (
    <div className="flex flex-col h-full bg-card rounded-lg shadow-lg overflow-hidden">
      {messages.length === 0 && !isLoading && (
        <div className="flex-grow flex flex-col items-center justify-center text-center p-8">
          <MessageSquareDashed className="w-16 h-16 text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold text-muted-foreground font-headline">Start the Conversation!</h3>
          <p className="text-muted-foreground">Send a message to begin brainstorming with your personas.</p>
        </div>
      )}
      {messages.length > 0 && (
         <ChatFeed messages={messages} isLoading={isLoading && messages[messages.length -1]?.senderType === 'user'} />
      )}
      <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
    </div>
  );
}
