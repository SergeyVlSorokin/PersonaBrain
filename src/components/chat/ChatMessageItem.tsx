
"use client";

import React from "react";
import type { ChatMessage } from "@/lib/types";
import { cn, getPersonaColorClass } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { User } from "lucide-react";

interface ChatMessageItemProps {
  message: ChatMessage;
}

const renderMessageWithMentions = (text: string) => {
  const mentionRegex = /@([\w-]+)/g;
  const parts = text.split(mentionRegex);
  const content = [];

  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      // It's a plain text part
      content.push(<React.Fragment key={`text-${i}`}>{parts[i]}</React.Fragment>);
    } else {
      // It's a mention. The part is just the name (e.g., "Sarah")
      const mention = parts[i];
      content.push(
        <span
          key={`mention-${i}`}
          className="bg-accent text-accent-foreground rounded-sm p-0.5"
        >
          @{mention}
        </span>
      );
    }
  }

  // Handle case where text starts or ends with a mention
  if (text.startsWith("@")) {
     const match = text.match(mentionRegex);
     if(match && match[0] === parts[0]) {
         content.shift(); // remove empty string at beginning
     }
  }

  return content;
};

export function ChatMessageItem({ message }: ChatMessageItemProps) {
  const isUserMessage = message.senderType === 'user';

  return (
    <div
      className={cn(
        "flex items-start gap-4 p-4 border-b w-full"
      )}
    >
      <Avatar className="h-8 w-8 border">
        {isUserMessage ? (
           <AvatarFallback className="bg-muted">
             <User className="h-5 w-5 text-primary" />
           </AvatarFallback>
        ) : (
          <AvatarFallback className={cn(getPersonaColorClass(message.senderId))}>
            {message.senderName ? message.senderName.charAt(0).toUpperCase() : 'P'}
          </AvatarFallback>
        )}
      </Avatar>
      <div className="flex-1 space-y-1">
        <div className="flex items-baseline gap-2">
          <p className="font-semibold text-sm text-foreground">
            {message.senderName}
          </p>
          <p className="text-xs text-muted-foreground">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        <p className="text-sm whitespace-pre-wrap break-words text-foreground">
            {renderMessageWithMentions(message.text)}
        </p>
      </div>
    </div>
  );
}
