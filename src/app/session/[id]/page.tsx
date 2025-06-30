
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import type { BrainstormingSession, ChatMessage as ChatMessageType } from '@/lib/types';
import { getSessionById, saveSession } from '@/lib/storage';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PersonaManager } from '@/components/session/PersonaManager';
import { ChatInterface } from '@/components/session/ChatInterface';
import { SummaryGenerator } from '@/components/session/SummaryGenerator';
import { SessionSettings } from '@/components/session/SessionSettings';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Users, MessageCircle, BookText, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

export default function SessionPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const [session, setSession] = useState<BrainstormingSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || "personas");

  const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;

  const loadSession = useCallback(() => {
    if (!sessionId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const loadedSession = getSessionById(sessionId as string);
    
    if (loadedSession) {
      setSession(loadedSession);
    } else {
      console.error(`SessionPage: Session ID '${sessionId}' not found in storage during loadSession.`);
      toast({ title: "Session Not Found", description: `The session with ID '${sessionId}' does not exist or could not be loaded.`, variant: "destructive" });
      router.push('/'); 
    }
    setIsLoading(false);
  }, [sessionId, router, toast]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ["personas", "chat", "summary", "settings"].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const handleSessionUpdate = (updatedSession: BrainstormingSession) => {
    setSession(updatedSession);
  };
  
  const handleChatUpdate = (newMessagesThisTurn: ChatMessageType[]) => {
    if (session) {
      const updatedSession = getSessionById(session.id); 
      if (updatedSession) {
        setSession(updatedSession);
      }
    }
  };
  
  if (isLoading) {
    return <div className="flex justify-center items-center h-[calc(100vh-150px)]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div><p className="ml-3 text-lg">Loading session...</p></div>;
  }

  if (!session) {
    return (
      <div className="text-center py-10">
        <h1 className="text-2xl font-bold mb-4">Session Not Found</h1>
        <p className="mb-4">The session you are looking for (ID: {sessionId}) does not exist or could not be loaded.</p>
        <Link href="/">
          <Button><ArrowLeft className="mr-2 h-4 w-4" /> Go to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const triggerStyles = "flex flex-col h-24 justify-center items-center gap-2 p-2 rounded-lg bg-muted text-muted-foreground transition-colors duration-200 data-[state=active]:bg-card data-[state=active]:text-card-foreground data-[state=active]:shadow-md";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link href="/" className="text-sm text-primary hover:underline flex items-center mb-1">
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="text-3xl font-headline font-bold text-primary truncate" title={session.topic}>{session.name}</h1>
        </div>
      </div>

      <Tabs 
        value={activeTab} 
        onValueChange={(newTab) => {
          setActiveTab(newTab);
          router.push(`/session/${sessionId}?tab=${newTab}`, { scroll: false });
        }} 
        className="w-full"
      >
        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6">
          <TabsList className="grid w-full grid-cols-2 gap-2 bg-transparent p-0 sm:grid-cols-4 md:grid-cols-1 md:w-auto">
            <TabsTrigger value="personas" className={triggerStyles}>
              <Users className="h-8 w-8" />
              <span className="text-xs text-center">Personas ({session.personas.length})</span>
            </TabsTrigger>
            <TabsTrigger value="chat" className={triggerStyles}>
               <MessageCircle className="h-8 w-8" />
               <span className="text-xs text-center">Chat</span>
            </TabsTrigger>
            <TabsTrigger value="summary" className={triggerStyles}>
              <BookText className="h-8 w-8" />
              <span className="text-xs text-center">Summary</span>
            </TabsTrigger>
             <TabsTrigger value="settings" className={triggerStyles}>
              <Settings className="h-8 w-8" />
              <span className="text-xs text-center">Settings</span>
            </TabsTrigger>
          </TabsList>

          <div className="w-full">
            <TabsContent value="personas" className="mt-0">
              <PersonaManager session={session} onSessionUpdate={handleSessionUpdate} />
            </TabsContent>
            <TabsContent value="chat" className="mt-0">
              <ChatInterface session={session} onChatUpdate={handleChatUpdate} />
            </TabsContent>
            <TabsContent value="summary" className="mt-0">
              <SummaryGenerator session={session} />
            </TabsContent>
            <TabsContent value="settings" className="mt-0">
              <SessionSettings session={session} onSessionUpdate={handleSessionUpdate} />
            </TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}
