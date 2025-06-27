"use client";

import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Bot } from "lucide-react";

interface ChatMessageItemProps {
  message: ChatMessage;
}

export function ChatMessageItem({ message }: ChatMessageItemProps) {
  const isUserMessage = message.senderType === 'user';

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-4 rounded-lg w-full",
        "bg-card text-card-foreground shadow-sm"
      )}
    >
      <Avatar className="h-8 w-8 border">
        {isUserMessage ? (
           <AvatarFallback className="bg-muted">
             <User className="h-5 w-5 text-primary" />
           </AvatarFallback>
        ) : (
          <>
            <AvatarImage src={message.avatarUrl} alt={message.senderName} />
            <AvatarFallback className="bg-muted">
                <Bot className="h-5 w-5 text-primary" />
            </AvatarFallback>
          </>
        )}
      </Avatar>
      <div className="flex-1 space-y-1">
        <p className="font-semibold text-sm">
          {message.senderName}
        </p>
        <p className="text-sm whitespace-pre-wrap break-words">{message.text}</p>
        <p className="text-xs opacity-70 text-muted-foreground">
          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </div>
  );
}
