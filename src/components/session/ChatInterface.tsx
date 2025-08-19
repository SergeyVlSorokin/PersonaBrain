
"use client";

import React, { useState, useEffect } from 'react';
import type { BrainstormingSession, ChatMessage, Persona } from '@/lib/types';
import { ChatFeed } from '@/components/chat/ChatFeed';
import { ChatInput } from '@/components/chat/ChatInput';
import { processUserMessage } from '@/lib/actions/chatActions';
import { useToast } from "@/hooks/use-toast";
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
      const newMessagesThisTurn = await processUserMessage({
        sessionId: currentSession.id,
        messageText,
        session: currentSession, // Pass the entire session object
      });

      const updatedChatHistory = [...currentSession.chatHistory, ...newMessagesThisTurn];
      const updatedSession: BrainstormingSession = {
        ...currentSession,
        chatHistory: updatedChatHistory,
        lastModified: new Date().toISOString(),
      };

      const saveSuccess = saveSession(updatedSession);
      if (!saveSuccess) {
        throw new Error("Failed to save updated session to localStorage.");
      }

      setMessages(updatedChatHistory);
      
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
  
  return (
    <div className="flex flex-col h-full bg-card overflow-hidden">
      <div className="flex-grow overflow-hidden">
        <ChatFeed messages={messages} isLoading={isLoading} />
      </div>
      <ChatInput 
        onSendMessage={handleSendMessage} 
        isLoading={isLoading} 
        personas={initialSession.personas}
      />
    </div>
  );
}
