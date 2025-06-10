
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import type { BrainstormingSession, ChatMessage as ChatMessageType } from '@/lib/types';
import { getSessionById, saveSession } from '@/lib/storage';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PersonaManager } from '@/components/session/PersonaManager';
import { ChatInterface } from '@/components/session/ChatInterface';
import { SummaryGenerator } from '@/components/session/SummaryGenerator';
import { Button } from '@/components/ui/button';
import { Download, ArrowLeft, Users, MessageCircle, BookText } from 'lucide-react';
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
  console.log(`SessionPage: Component rendered. Session ID from params: ${sessionId}`);

  const loadSession = useCallback(() => {
    console.log(`SessionPage: loadSession called. Current sessionId: ${sessionId}`);
    if (!sessionId) {
      console.log("SessionPage: loadSession - sessionId is null or undefined, returning.");
      setIsLoading(false); // Ensure loading stops if no ID
      return;
    }
    setIsLoading(true);
    const loadedSession = getSessionById(sessionId as string);
    console.log("SessionPage: loadSession - getSessionById returned:", loadedSession ? {...loadedSession, chatHistory: `[${loadedSession.chatHistory.length} messages]`} : null);
    
    if (loadedSession) {
      console.log("SessionPage: loadSession - loadedSession is TRUTHY. Attempting to set session state.");
      setSession(loadedSession);
      console.log("SessionPage: loadSession - setSession(loadedSession) CALLED.");
    } else {
      console.error(`SessionPage: loadSession - loadedSession is FALSY. Session ID '${sessionId}' not found in storage.`);
      toast({ title: "Session Not Found", description: `The session with ID '${sessionId}' does not exist or could not be loaded.`, variant: "destructive" });
      router.push('/'); 
    }
    setIsLoading(false);
  }, [sessionId, router, toast]);

  useEffect(() => {
    console.log("SessionPage: useEffect for loadSession TRIGGERED.");
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && (tab === "personas" || tab === "chat" || tab === "summary")) {
      console.log(`SessionPage: useEffect for activeTab - setting activeTab to '${tab}' from searchParams.`);
      setActiveTab(tab);
    }
  }, [searchParams]);


  const handleSessionUpdate = (updatedSession: BrainstormingSession) => {
    console.log("SessionPage: handleSessionUpdate called with:", updatedSession ? {...updatedSession, chatHistory: `[${updatedSession.chatHistory.length} messages]`} : null);
    setSession(updatedSession);
    saveSession(updatedSession); 
  };
  
  const handleChatUpdate = (newMessagesThisTurn: ChatMessageType[]) => {
    if (session) {
      console.log(`SessionPage: handleChatUpdate called. ${newMessagesThisTurn.length} new messages this turn.`);
      const updatedSession = getSessionById(session.id);
      if (updatedSession) {
        console.log("SessionPage: handleChatUpdate - refreshing session state with latest from storage.");
        setSession(updatedSession);
      }
    }
  };

  const handleExportChat = () => {
    if (!session) return;
    const chatText = session.chatHistory
      .map(msg => `${new Date(msg.timestamp).toLocaleString()} - ${msg.senderName}: ${msg.text}`)
      .join('\n\n');
    
    const fullExport = `Session Topic: ${session.topic}\nCreated At: ${new Date(session.createdAt).toLocaleString()}\n\nPersonas:\n${session.personas.map(p => `- ${p.name} (${p.role}): ${p.description}`).join('\n')}\n\nChat History:\n${chatText}`;

    const blob = new Blob([fullExport], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${session.topic.replace(/\s+/g, '_')}_chat_export.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Chat Exported", description: "The chat history has been downloaded as a text file." });
  };
  
  console.log(`SessionPage: Rendering. isLoading: ${isLoading}, session state:`, session ? {...session, chatHistory: `[${session.chatHistory.length} messages]`} : null);

  if (isLoading) {
    return <div className="flex justify-center items-center h-[calc(100vh-150px)]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div><p className="ml-3 text-lg">Loading session...</p></div>;
  }

  if (!session) {
    // This block should only be reached if session state is null AFTER isLoading is false.
    console.error("SessionPage: Rendering 'Session Not Found' UI because session state is null and not loading.");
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link href="/" className="text-sm text-primary hover:underline flex items-center mb-1">
            <ArrowLeft className="mr-1 h-4 w-4" /> Back to Dashboard
          </Link>
          <h1 className="text-3xl font-headline font-bold text-primary truncate" title={session.topic}>{session.topic}</h1>
          <p className="text-sm text-muted-foreground">
            Created on: {new Date(session.createdAt).toLocaleDateString()}
          </p>
        </div>
        <Button onClick={handleExportChat} variant="outline">
          <Download className="mr-2 h-4 w-4" /> Export Chat
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(newTab) => {
        console.log(`SessionPage: Tab changed to ${newTab}`);
        setActiveTab(newTab);
        // Update URL without full reload
        router.push(`/session/${sessionId}?tab=${newTab}`, { scroll: false });
      }} className="w-full">
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 h-auto sm:h-12">
          <TabsTrigger value="personas" className="py-2.5 text-base">
            <Users className="mr-2 h-5 w-5" /> Personas
          </TabsTrigger>
          <TabsTrigger value="chat" className="py-2.5 text-base">
             <MessageCircle className="mr-2 h-5 w-5" /> Chat
          </TabsTrigger>
          <TabsTrigger value="summary" className="py-2.5 text-base">
            <BookText className="mr-2 h-5 w-5" /> Summary
          </TabsTrigger>
        </TabsList>

        <TabsContent value="personas" className="mt-6">
          <PersonaManager session={session} onSessionUpdate={handleSessionUpdate} />
        </TabsContent>
        <TabsContent value="chat" className="mt-2"> {/* Less margin for chat view */}
          <ChatInterface session={session} onChatUpdate={handleChatUpdate} />
        </TabsContent>
        <TabsContent value="summary" className="mt-6">
          <SummaryGenerator session={session} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

    