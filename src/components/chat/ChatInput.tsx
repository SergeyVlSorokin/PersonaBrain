
"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";

interface ChatInputProps {
  onSendMessage: (messageText: string) => void;
  isLoading: boolean;
}

export function ChatInput({ onSendMessage, isLoading }: ChatInputProps) {
  const [messageText, setMessageText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea height based on content
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto"; // Reset height to recalculate
      const scrollHeight = textarea.scrollHeight;
      textarea.style.height = `${scrollHeight}px`;
    }
  }, [messageText]);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageText.trim() && !isLoading) {
      onSendMessage(messageText.trim());
      setMessageText("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="sticky bottom-0 left-0 right-0 bg-background p-4 border-t">
      <div className="relative flex items-end gap-2">
        <Textarea
          ref={textareaRef}
          value={messageText}
          onChange={(e) => setMessageText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message or @mention a persona... (e.g., @Sarah)"
          className="flex-1 resize-none pr-20 min-h-[52px] max-h-[200px]"
          rows={1}
          disabled={isLoading}
          aria-label="Chat message input"
        />
        <Button type="submit" size="icon" className="absolute right-2 bottom-2 h-10 w-10 rounded-full" disabled={isLoading || !messageText.trim()} aria-label="Send message">
          <Send className="h-5 w-5" />
        </Button>
      </div>
       <p className="text-xs text-muted-foreground mt-1">Press Enter to send, Shift+Enter for a new line.</p>
    </form>
  );
}
