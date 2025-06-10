"use client";

import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Bot } from "lucide-react"; // Using Bot as a generic persona icon

interface ChatMessageItemProps {
  message: ChatMessage;
}

export function ChatMessageItem({ message }: ChatMessageItemProps) {
  const isUserMessage = message.senderType === 'user';
  const senderInitial = message.senderName?.substring(0, 1).toUpperCase() || "?";

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-4 rounded-lg max-w-[85%] sm:max-w-[75%]",
        isUserMessage ? "ml-auto bg-primary text-primary-foreground" : "bg-card text-card-foreground shadow-sm"
      )}
    >
      <Avatar className="h-8 w-8 border">
        {isUserMessage ? (
          <User className="h-5 w-5 m-auto text-primary-foreground opacity-80" />
        ) : (
          <>
            {message.avatarUrl ? (
              <AvatarImage src={message.avatarUrl} alt={message.senderName} />
            ) : (
              <Bot className="h-5 w-5 m-auto text-primary" />
            )}
            <AvatarFallback className={cn(isUserMessage ? "bg-primary-foreground text-primary" : "bg-muted-foreground text-background")}>
              {senderInitial}
            </AvatarFallback>
          </>
        )}
      </Avatar>
      <div className="flex-1 space-y-1">
        <p className={cn("font-semibold text-sm", isUserMessage ? "text-primary-foreground" : "text-card-foreground")}>
          {message.senderName}
        </p>
        <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
        <p className={cn("text-xs opacity-70", isUserMessage ? "text-primary-foreground" : "text-muted-foreground")}>
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}
