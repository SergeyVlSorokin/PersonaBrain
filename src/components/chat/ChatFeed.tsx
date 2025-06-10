"use client";

import type { ChatMessage } from "@/lib/types";
import { ChatMessageItem } from "./ChatMessageItem";
import { ScrollArea } from "@/components/ui/scroll-area";
import React, { useEffect, useRef } from "react";

interface ChatFeedProps {
  messages: ChatMessage[];
  isLoading?: boolean;
}

export function ChatFeed({ messages, isLoading }: ChatFeedProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (viewportRef.current) {
      viewportRef.current.scrollTop = viewportRef.current.scrollHeight;
    }
  }, [messages]);


  return (
    <ScrollArea className="h-[calc(100vh-280px)] sm:h-[calc(100vh-260px)] w-full rounded-md border p-4 bg-background shadow-inner" ref={scrollAreaRef}>
       <div ref={viewportRef} className="h-full"> {/* This div is crucial for ScrollArea to manage its content */}
        <div className="space-y-4">
          {messages.map((msg) => (
            <ChatMessageItem key={msg.id} message={msg} />
          ))}
          {isLoading && (
            <div className="flex justify-center items-center p-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <p className="ml-2 text-muted-foreground">Personas are thinking...</p>
            </div>
          )}
        </div>
      </div>
    </ScrollArea>
  );
}
