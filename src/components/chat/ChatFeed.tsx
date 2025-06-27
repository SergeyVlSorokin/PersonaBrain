"use client";

import type { ChatMessage } from "@/lib/types";
import { ChatMessageItem } from "./ChatMessageItem";
import { ScrollArea } from "@/components/ui/scroll-area";
import React, { useEffect, useRef } from "react";
import { MessageSquareDashed } from "lucide-react";

interface ChatFeedProps {
  messages: ChatMessage[];
  isLoading?: boolean;
}

export function ChatFeed({ messages, isLoading }: ChatFeedProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
       const viewport = scrollAreaRef.current.querySelector('div[data-radix-scroll-area-viewport]');
       if (viewport) {
         viewport.scrollTop = viewport.scrollHeight;
       }
    }
  };

  useEffect(() => {
    // A small timeout allows the DOM to update before we try to scroll
    const timer = setTimeout(scrollToBottom, 100);
    return () => clearTimeout(timer);
  }, [messages, isLoading]);


  return (
    <ScrollArea ref={scrollAreaRef} className="h-full w-full bg-background shadow-inner rounded-md border p-4">
      <div className="space-y-2">
        {messages.length === 0 && !isLoading && (
          <div className="flex h-full flex-col items-center justify-center text-center p-8">
            <MessageSquareDashed className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold text-muted-foreground font-headline">Start the Conversation!</h3>
            <p className="text-muted-foreground">Send a message to begin brainstorming with your personas.</p>
          </div>
        )}
        {messages.map((msg) => (
          <ChatMessageItem key={msg.id} message={msg} />
        ))}
        {isLoading && messages.length > 0 && (
            <div className="flex justify-center items-center p-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="ml-2 text-muted-foreground">Personas are thinking...</p>
            </div>
          )}
      </div>
    </ScrollArea>
  );
}
