
"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send } from "lucide-react";
import type { Persona } from "@/lib/types";
import { Popover, PopoverContent, PopoverAnchor } from "@/components/ui/popover";
import { getPersonaColorClass, cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface ChatInputProps {
  onSendMessage: (messageText: string) => void;
  isLoading: boolean;
  personas: Persona[];
}

export function ChatInput({ onSendMessage, isLoading, personas = [] }: ChatInputProps) {
  const [messageText, setMessageText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightsRef = useRef<HTMLDivElement>(null);

  // For mention suggestions
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Persona[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  // Sync scroll between textarea and highlights div
  const handleScroll = () => {
    if (highlightsRef.current && textareaRef.current) {
      highlightsRef.current.scrollTop = textareaRef.current.scrollTop;
      highlightsRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  // Auto-resize textarea height
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      const scrollHeight = textarea.scrollHeight;
      const newHeight = `${scrollHeight}px`;
      textarea.style.height = newHeight;
      if (highlightsRef.current) {
        highlightsRef.current.style.height = newHeight;
      }
    }
  }, [messageText]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (messageText.trim() && !isLoading) {
      onSendMessage(messageText.trim());
      setMessageText("");
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (persona: Persona) => {
    const currentText = messageText;
    const cursorPos = textareaRef.current?.selectionStart || currentText.length;
    
    // Find the start of the current @mention
    const textBeforeCursor = currentText.substring(0, cursorPos);
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

    if (!mentionMatch) return;

    const startIndex = mentionMatch.index as number;
    const nameToInsert = persona.name.split(' ')[0]; // Use first name for simplicity
    const newText = 
      currentText.substring(0, startIndex) +
      `@${nameToInsert} ` +
      currentText.substring(cursorPos);
      
    setMessageText(newText);
    setShowSuggestions(false);
    
    // Move cursor after the inserted mention
    setTimeout(() => {
        const newCursorPos = startIndex + nameToInsert.length + 2;
        textareaRef.current?.focus();
        textareaRef.current?.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };
  
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setMessageText(text);

    const cursorPos = e.target.selectionStart;
    const textBeforeCursor = text.substring(0, cursorPos);
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);
    
    if (mentionMatch) {
      const query = mentionMatch[1].toLowerCase();
      const filteredPersonas = personas.filter(p => p.name.toLowerCase().startsWith(query));
      setSuggestions(filteredPersonas);
      setActiveIndex(0);
      setShowSuggestions(filteredPersonas.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSuggestions && suggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prevIndex) => (prevIndex + 1) % suggestions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prevIndex) => (prevIndex - 1 + suggestions.length) % suggestions.length);
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        handleSuggestionClick(suggestions[activeIndex]);
        return;
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setShowSuggestions(false);
      }
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  const renderHighlights = useCallback((text: string) => {
    const mentionRegex = /@([\w-]+)/g;
    // This function now correctly renders non-mention text transparently to reserve space,
    // while rendering valid mentions with a visible style.
    return text.split(mentionRegex).map((part, index) => {
        if (index % 2 === 1) { // It's a potential mention
            const isPersona = personas.some(p => p.name.toLowerCase().startsWith(part.toLowerCase()));
            if (isPersona) {
                // This is the visible, styled mention.
                return <span key={index} className="bg-primary/20 text-primary font-medium rounded-sm">@{part}</span>;
            }
        }
        // For non-mention text or invalid mentions, render it transparently to maintain spacing.
        // The actual visible text comes from the underlying Textarea.
        return <span key={index} className="text-transparent">{index % 2 === 1 ? `@${part}` : part}</span>;
    });
}, [personas]);


  return (
    <Popover open={showSuggestions} onOpenChange={setShowSuggestions}>
      <form onSubmit={handleSubmit} className="bg-background p-4 border-t">
        <PopoverAnchor asChild>
          <div className="relative">
             {/* This div is the OVERLAY for highlights. It sits ON TOP of the textarea. */}
             <div
              ref={highlightsRef}
              className={cn(
                "absolute top-0 left-0 select-none overflow-hidden whitespace-pre-wrap break-words px-3 py-2 pointer-events-none w-full",
                "text-base md:text-sm font-sans", // match font styles
                "min-h-[52px] pr-20"
              )}
            >
              {renderHighlights(messageText)}
               {/* This is a hack to make sure the div has content to measure size even if text is empty */}
               &nbsp;
            </div>

            <Textarea
              ref={textareaRef}
              value={messageText}
              onChange={handleTextChange}
              onKeyDown={handleKeyDown}
              onScroll={handleScroll}
              placeholder="Type your message or @mention a persona..."
              className="flex-1 resize-none pr-20 min-h-[52px] max-h-[200px] bg-transparent caret-foreground"
              rows={1}
              disabled={isLoading}
              aria-label="Chat message input"
            />
            <Button type="submit" size="icon" className="absolute right-2 bottom-2 h-10 w-10 rounded-full" disabled={isLoading || !messageText.trim()} aria-label="Send message">
              <Send className="h-5 w-5" />
            </Button>
          </div>
        </PopoverAnchor>
        <p className="text-xs text-muted-foreground mt-1">Press Enter to send, Shift+Enter for a new line. Use @ to mention.</p>
        
        <PopoverContent 
          className="w-[300px] p-1" 
          side="top" 
          align="start"
          onOpenAutoFocus={(e) => e.preventDefault()} // Prevent stealing focus
        >
          <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
            {suggestions.length > 0 && (
              suggestions.map((persona, index) => (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => handleSuggestionClick(persona)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={cn(
                    "flex items-center gap-2 p-2 rounded-md text-left w-full hover:bg-accent",
                    index === activeIndex && "bg-accent"
                  )}
                >
                  <Avatar className="h-6 w-6 border text-xs">
                    <AvatarFallback className={cn(getPersonaColorClass(persona.id))}>
                      {persona.name ? persona.name.charAt(0).toUpperCase() : 'P'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 overflow-hidden">
                    <p className="font-semibold text-sm truncate">{persona.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{persona.role}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </PopoverContent>

      </form>
    </Popover>
  );
}

    