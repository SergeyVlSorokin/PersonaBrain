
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
const inputStyles = "w-full resize-none bg-background caret-foreground whitespace-pre-wrap break-words min-h-[52px] max-h-[200px] overflow-y-auto p-3 border rounded-md focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2";

// Helper to get text from the contentEditable div
const getTextFromNode = (node: Node): string => {
  let text = '';
  if (node.nodeType === Node.TEXT_NODE) {
    text += node.nodeValue || '';
  } else if (node.nodeType === Node.ELEMENT_NODE) {
    // For DIV elements created by line breaks, we should add a newline.
    if ((node as HTMLElement).nodeName === 'DIV' && node.hasChildNodes()) {
         if (node.childNodes.length === 1 && (node.childNodes[0] as HTMLElement).nodeName === 'BR') {
              text += '\n';
         } else {
            for (const child of Array.from(node.childNodes)) {
              text += getTextFromNode(child);
            }
         }
    } else if ((node as HTMLElement).nodeName === 'BR') {
        text += '\n';
    }
    else {
        for (const child of Array.from(node.childNodes)) {
          text += getTextFromNode(child);
        }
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

    function findTextNodeAndSet(node: Node) {
        if (found) return;
        if (node.nodeType === Node.TEXT_NODE) {
            const textLength = node.textContent?.length ?? 0;
            if (charCount + textLength >= offset) {
                range.setStart(node, offset - charCount);
                range.collapse(true);
                found = true;
            } else {
                charCount += textLength;
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            // Treat divs as newlines for counting, but don't traverse their BRs
            if ((node as HTMLElement).nodeName === 'DIV' && node.childNodes.length > 0 && (node.childNodes[0] as HTMLElement).nodeName !== 'BR') {
                 for (const child of Array.from(node.childNodes)) {
                    findTextNodeAndSet(child);
                    if (found) return;
                 }
            } else if ((node as HTMLElement).nodeName === 'BR' || ((node as HTMLElement).nodeName === 'DIV' && (node.childNodes[0] as HTMLElement).nodeName === 'BR')) {
                charCount++;
            }
             else {
                 for (const child of Array.from(node.childNodes)) {
                    findTextNodeAndSet(child);
                    if (found) return;
                 }
            }
        }
    }

    findTextNodeAndSet(element);

    if (sel && found) {
        sel.removeAllRanges();
        sel.addRange(range);
    } else if (sel) { // Fallback: place caret at the end
        range.selectNodeContents(element);
        range.collapse(false);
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
  
  // Handle cases where the range is inside a child node
  preCaretRange.setEnd(range.startContainer, range.startOffset);
  
  // The preCaretRange.toString() will count characters, but we need to account for newlines from divs
  let newlineCount = 0;
  const walker = document.createTreeWalker(preCaretRange.commonAncestorContainer, NodeFilter.SHOW_ELEMENT);
  while(walker.nextNode()) {
      const node = walker.currentNode as HTMLElement;
      if (node.nodeName === 'DIV' && preCaretRange.intersectsNode(node)) {
          newlineCount++;
      }
  }

  return preCaretRange.toString().length + newlineCount;
}


export function ChatInput({ onSendMessage, isLoading, personas = [] }: ChatInputProps) {
  const [messageText, setMessageText] = useState("");
  const inputRef = useRef<HTMLDivElement>(null);
  const isComposing = useRef(false); // For handling IME composition events
  
  // For mention suggestions
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState<Persona[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const updateContentAndCursor = useCallback((text: string, cursorPos: number | null) => {
    if (!inputRef.current) return;
    
    // Sanitize text and handle mentions
    const mentionRegex = /@([\w\s-]+)/g;
    let finalHtml = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    
    finalHtml = finalHtml.replace(mentionRegex, (match, mentionName) => {
      const personaExists = personas.some(p => p.name.toLowerCase() === mentionName.toLowerCase().trim());
      if (personaExists) {
        return `<span class="bg-accent text-accent-foreground rounded-sm p-0.5">${match}</span>`;
      }
      return match;
    });

    // Replace newlines with div elements for contentEditable compatibility
    inputRef.current.innerHTML = finalHtml.replace(/\n/g, '<div><br></div>');
    
    if (cursorPos !== null) {
        setCaretPosition(inputRef.current, cursorPos);
    }
  }, [personas]);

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
    const mentionMatch = textBeforeCursor.match(/@([\w-]*)$/);
    
    if (!mentionMatch || typeof mentionMatch.index === 'undefined') return;
    
    const startIndex = mentionMatch.index;
    const nameToInsert = persona.name;
    
    const newText = 
      currentText.substring(0, startIndex) +
      `@${nameToInsert} ` +
      currentText.substring(cursorPos);
      
    const newCursorPos = startIndex + nameToInsert.length + 2; 

    setMessageText(newText);
    updateContentAndCursor(newText, newCursorPos);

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
          </div>
        </PopoverAnchor>
        
        <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
                Press Enter to send, Shift+Enter for a new line. Use @ to mention.
            </p>
            <Button 
                type="submit" 
                size="sm" 
                variant="ghost"
                disabled={isLoading || !messageText.trim()} 
                aria-label="Send message"
            >
                <Send className="h-4 w-4 mr-2" /> Send
            </Button>
        </div>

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

    