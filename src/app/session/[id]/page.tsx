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

  const loadSession = useCallback(() => {
    if (!sessionId) return;
    setIsLoading(true);
    const loadedSession = getSessionById(sessionId as string);
    if (loadedSession) {
      setSession(loadedSession);
    } else {
      toast({ title: "Session Not Found", description: "The requested session does not exist or could not be loaded.", variant: "destructive" });
      router.push('/'); // Redirect if session not found
    }
    setIsLoading(false);
  }, [sessionId, router, toast]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && (tab === "personas" || tab === "chat" || tab === "summary")) {
      setActiveTab(tab);
    }
  }, [searchParams]);


  const handleSessionUpdate = (updatedSession: BrainstormingSession) => {
    setSession(updatedSession);
    saveSession(updatedSession); // Persist changes
  };
  
  const handleChatUpdate = (newMessagesThisTurn: ChatMessageType[]) => {
    if (session) {
      // newMessagesThisTurn includes the user message and all persona replies for the current turn.
      // The session's chatHistory in storage.ts should be updated with these.
      // processUserMessage action already saves the session.
      // We just need to refresh the local session state to reflect the latest history.
      const updatedSession = getSessionById(session.id);
      if (updatedSession) {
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

  if (isLoading) {
    return <div className="flex justify-center items-center h-[calc(100vh-150px)]"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div><p className="ml-3 text-lg">Loading session...</p></div>;
  }

  if (!session) {
    return (
      <div className="text-center py-10">
        <h1 className="text-2xl font-bold mb-4">Session Not Found</h1>
        <p className="mb-4">The session you are looking for does not exist.</p>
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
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
