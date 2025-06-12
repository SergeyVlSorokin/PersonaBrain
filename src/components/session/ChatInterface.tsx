
"use client";

import React, { useState, useEffect } from 'react';
import type { BrainstormingSession, ChatMessage } from '@/lib/types';
import { ChatFeed } from '@/components/chat/ChatFeed';
import { ChatInput } from '@/components/chat/ChatInput';
import { processUserMessage } from '@/lib/actions/chatActions';
import { useToast } from "@/hooks/use-toast";
import { MessageSquareDashed } from 'lucide-react';
import { getSessionById, saveSession } from '@/lib/storage';

interface ChatInterfaceProps {
  session: BrainstormingSession;
  onChatUpdate: (newlyAddedMessagesThisTurn: ChatMessage[]) => void; // Callback to update session state in parent
}

export function ChatInterface({ session: initialSession, onChatUpdate }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialSession.chatHistory);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Sync messages if the session prop's chatHistory changes from outside
    // (e.g., if SessionPage re-fetches and passes a new session object)
    setMessages(initialSession.chatHistory);
  }, [initialSession.chatHistory]);

  const handleSendMessage = async (messageText: string) => {
    setIsLoading(true);

    const currentSession = getSessionById(initialSession.id);
    if (!currentSession) {
      toast({
        title: "Error Sending Message",
        description: "Session data could not be retrieved. Please try refreshing.",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    try {
      // processUserMessage now expects personas and existing chat history.
      const newMessagesThisTurn = await processUserMessage({
        sessionId: currentSession.id,
        messageText,
        personas: currentSession.personas,
        existingChatHistory: currentSession.chatHistory,
      });

      // Update the session object with the new messages
      const updatedChatHistory = [...currentSession.chatHistory, ...newMessagesThisTurn];
      const updatedSession: BrainstormingSession = {
        ...currentSession,
        chatHistory: updatedChatHistory,
        lastModified: new Date().toISOString(),
      };

      // Save the updated session to localStorage
      const saveSuccess = saveSession(updatedSession);
      if (!saveSuccess) {
        throw new Error("Failed to save updated session to localStorage.");
      }

      // Update local component state to reflect new messages
      setMessages(updatedChatHistory);
      
      // Notify parent component about the messages added in this turn
      // SessionPage will typically re-fetch the session from storage.
      onChatUpdate(newMessagesThisTurn);

    } catch (error) {
      console.error("Failed to send message or update session:", error);
      toast({
        title: "Error Sending Message",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };
  
  useEffect(() => {
    const latestMessage = messages[messages.length -1];
    if(latestMessage && latestMessage.senderType === 'user' && isLoading) {
      // This logic remains to show loading indicator after user sends a message.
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
      {/* Ensure ChatFeed displays thinking state correctly if last message is from user & isLoading */}
      <ChatFeed messages={messages} isLoading={isLoading && messages.length > 0 && messages[messages.length - 1]?.senderType === 'user'} />
      <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
    </div>
  );
}
