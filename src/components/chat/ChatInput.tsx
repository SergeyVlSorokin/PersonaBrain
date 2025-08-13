
"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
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

// Styles for the editable div to mimic a textarea
const inputStyles = "w-full resize-none bg-background caret-foreground whitespace-pre-wrap break-words min-h-[52px] max-h-[200px] overflow-y-auto pr-20 p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2";

// Helper to get text from the contentEditable div
const getTextFromNode = (node: Node): string => {
  let text = '';
  if (node.nodeType === Node.TEXT_NODE) {
    text += node.nodeValue;
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    for (const child of Array.from(node.childNodes)) {
      text += getTextFromNode(child);
    }
  }
  return text;
};

// Helper function to set the caret position in a contentEditable element
function setCaretPosition(element: HTMLElement, offset: number) {
    const range = document.createRange();
    const sel = window.getSelection();
    let charCount = 0;
    let found = false;

    function findTextNode(node: Node) {
        if (found) return;
        if (node.nodeType === Node.TEXT_NODE) {
            const textLength = node.textContent?.length || 0;
            if (charCount + textLength >= offset) {
                range.setStart(node, offset - charCount);
                range.collapse(true);
                found = true;
            } else {
                charCount += textLength;
            }
        } else {
            for (const child of Array.from(node.childNodes)) {
                findTextNode(child);
                if (found) break;
            }
        }
    }
    findTextNode(element);
    if (sel && found) {
        sel.removeAllRanges();
        sel.addRange(range);
    }
}

// Helper to get caret position
function getCaretPosition(element: HTMLElement): number {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return 0;
  const range = selection.getRangeAt(0);
  const preCaretRange = range.cloneRange();
  preCaretRange.selectNodeContents(element);
  preCaretRange.setEnd(range.endContainer, range.endOffset);
  return preCaretRange.toString().length;
}


export function ChatInput({ onSendMessage, isLoading, personas = [] }: ChatInputProps) {
  const [messageText, setMessageText] = useState("");
  const inputRef = useRef<HTMLDivElement>(null);
  const isComposing = useRef(false); // For handling IME composition events
  const lastCursorPos = useRef<number | null>(null);

  // For mention suggestions
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Persona[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const renderContentWithMentions = useCallback((text: string) => {
    const mentionRegex = /@([\w-]+)/g;
    const parts = text.split(mentionRegex);
    
    const fragment = document.createDocumentFragment();

    parts.forEach((part, index) => {
        if (index % 2 === 1) { // It's a potential mention
            const isPersona = personas.some(p => p.name.toLowerCase().startsWith(part.toLowerCase()));
            if (isPersona) {
                const span = document.createElement('span');
                span.className = "bg-primary/20 text-primary rounded-sm p-0.5";
                span.textContent = `@${part}`;
                fragment.appendChild(span);
            } else {
                 fragment.appendChild(document.createTextNode(`@${part}`));
            }
        } else {
            fragment.appendChild(document.createTextNode(part));
        }
    });

    return fragment;
  }, [personas]);
  
  // Effect to update the contentEditable div's HTML when state changes
  useEffect(() => {
    if (!inputRef.current || isComposing.current) return;
    
    // Do not update if the visual content matches the state to avoid cycles
    const currentTextInDOM = getTextFromNode(inputRef.current);
    if (currentTextInDOM === messageText) {
      if (lastCursorPos.current !== null) {
        setCaretPosition(inputRef.current, lastCursorPos.current);
        lastCursorPos.current = null; // Consume the stored position
      }
      return;
    }
    
    const newContent = renderContentWithMentions(messageText);
    
    // Save cursor position
    const selection = window.getSelection();
    let cursorPosition = 0;
    if (selection && selection.rangeCount > 0) {
        cursorPosition = getCaretPosition(inputRef.current);
    }
    
    inputRef.current.innerHTML = '';
    inputRef.current.appendChild(newContent);
    
    // Restore cursor position
    setCaretPosition(inputRef.current, cursorPosition);

  }, [messageText, renderContentWithMentions]);


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentText = inputRef.current ? getTextFromNode(inputRef.current).trim() : "";
    if (currentText && !isLoading) {
      onSendMessage(currentText);
      setMessageText("");
      if (inputRef.current) inputRef.current.innerHTML = "";
      setShowSuggestions(false);
    }
  };

  const handleSuggestionClick = (persona: Persona) => {
    if (!inputRef.current) return;
    
    const currentText = getTextFromNode(inputRef.current);
    const cursorPos = getCaretPosition(inputRef.current);
    const textBeforeCursor = currentText.substring(0, cursorPos);
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);
    
    if (!mentionMatch) return;
    
    const startIndex = mentionMatch.index as number;
    const nameToInsert = persona.name.split(' ')[0];
    const newText = 
      currentText.substring(0, startIndex) +
      `@${nameToInsert} ` +
      currentText.substring(cursorPos);
      
    setMessageText(newText);
    
    // We need to move the cursor after the inserted mention
    const newCursorPos = startIndex + nameToInsert.length + 2;
    lastCursorPos.current = newCursorPos; // Store position for the effect to use

    setShowSuggestions(false);
    inputRef.current.focus();
  };
  
  const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
    if (isComposing.current) return;

    const element = e.currentTarget;
    const text = getTextFromNode(element);
    setMessageText(text);

    const cursorPos = getCaretPosition(element);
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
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

  return (
    <Popover open={showSuggestions} onOpenChange={setShowSuggestions}>
      <form onSubmit={handleSubmit} className="bg-background p-4 border-t">
        <PopoverAnchor asChild>
          <div className="relative">
            <div
              ref={inputRef}
              contentEditable={!isLoading}
              onInput={handleInput}
              onKeyDown={handleKeyDown}
              onCompositionStart={() => isComposing.current = true}
              onCompositionEnd={(e) => {
                isComposing.current = false;
                handleInput(e); // Trigger input handling after composition ends
              }}
              data-placeholder="Type your message or @mention a persona..."
              className={cn(
                inputStyles,
                'empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground'
              )}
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

    