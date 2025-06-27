
"use client";

import React, { useState } from 'react';
import type { BrainstormingSession } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requestSummary } from '@/lib/actions/summaryActions';
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Lightbulb, Loader2, Download, Save } from 'lucide-react';
import { getSessionById, saveSession, generateId } from '@/lib/storage';

interface SummaryGeneratorProps {
  session: BrainstormingSession;
}

export function SummaryGenerator({ session }: SummaryGeneratorProps) {
  const [summaryRequest, setSummaryRequest] = useState("");
  const [generatedSummary, setGeneratedSummary] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleExportChat = () => {
    if (!session) return;
    const chatText = session.chatHistory
      .map(msg => `${new Date(msg.timestamp).toLocaleString()} - ${msg.senderName}: ${msg.text}`)
      .join('\n\n');
    
    const fullExport = `Session Name: ${session.name}\nSession Topic: ${session.topic}\nCreated At: ${new Date(session.createdAt).toLocaleString()}\n\nPersonas:\n${session.personas.map(p => `- ${p.name} (${p.role}): ${p.description}`).join('\n')}\n\nChat History:\n${chatText}`;

    const blob = new Blob([fullExport], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${session.name.replace(/\s+/g, '_')}_chat_export.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Chat Exported", description: "The chat history has been downloaded as a text file." });
  };

  const handleSubmitSummaryRequest = async () => {
    if (!summaryRequest.trim()) {
      toast({ title: "Empty Request", description: "Please enter what you'd like to summarize.", variant: "default" });
      return;
    }
    if (session.chatHistory.length === 0) {
      toast({ title: "Empty Chat", description: "Cannot summarize an empty chat. Send some messages first!", variant: "default" });
      return;
    }
    setIsLoading(true);
    setGeneratedSummary("");
    try {
      const summary = await requestSummary(session.chatHistory, summaryRequest);
      setGeneratedSummary(summary);
      toast({ title: "Summary Generated!", description: "The AI has summarized your session." });
    } catch (error) {
      console.error("Failed to generate summary:", error);
      toast({
        title: "Error Generating Summary",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  const handleSaveSummary = () => {
    if (!generatedSummary || !session) return;

    const currentSession = getSessionById(session.id);
    if (!currentSession) {
      toast({
        title: "Error Saving Summary",
        description: "Could not find the current session to save to. Please refresh.",
        variant: "destructive",
      });
      return;
    }

    const newSummary = {
      id: generateId(),
      request: summaryRequest,
      summary: generatedSummary,
      createdAt: new Date().toISOString(),
    };

    const updatedSession: BrainstormingSession = {
      ...currentSession,
      summaries: [...(currentSession.summaries || []), newSummary],
      lastModified: new Date().toISOString(),
    };

    const success = saveSession(updatedSession);

    if (success) {
      toast({
        title: "Summary Saved!",
        description: "The summary has been saved to this session.",
      });
    } else {
      toast({
        title: "Error",
        description: "Failed to save the summary.",
        variant: "destructive",
      });
    }
  };


  return (
    <div className="space-y-8 py-6">
      <div className="space-y-4">
        <h2 className="text-2xl font-headline font-semibold flex items-center">
            <Download className="mr-3 h-7 w-7 text-primary" /> Export Full Session
        </h2>
        <p className="text-muted-foreground">
            Download the complete session history, including personas and all messages, as a text file.
        </p>
        <div className="flex justify-start">
            <Button onClick={handleExportChat} variant="outline">
              <Download className="mr-2 h-4 w-4" /> Export Chat
            </Button>
        </div>
      </div>
      
      <div className="w-full border-t"></div>

      <div className="space-y-6">
       <h2 className="text-2xl font-headline font-semibold mb-2 flex items-center"><Lightbulb className="mr-3 h-7 w-7 text-primary" /> AI-Powered Summary</h2>
       <p className="text-muted-foreground mb-6">
         Request an AI-generated summary of your brainstorming session. Be specific for better results!
       </p>

      <div className="space-y-2">
        <Textarea
          placeholder="e.g., Summarize the key takeaways. List all proposed marketing strategies. What were the main objections raised by @PersonaName?"
          value={summaryRequest}
          onChange={(e) => setSummaryRequest(e.target.value)}
          className="min-h-[100px] resize-y"
          disabled={isLoading}
          aria-label="Summary request input"
        />
        <Button
          onClick={handleSubmitSummaryRequest}
          disabled={isLoading || !summaryRequest.trim()}
          variant="outline"
          className="w-full sm:w-auto"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating Summary...
            </>
          ) : "Request Summary"}
        </Button>
      </div>

      {generatedSummary && (
        <Card className="shadow-md">
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="font-headline">Generated Summary</CardTitle>
                <CardDescription>Based on your request: "{summaryRequest}"</CardDescription>
              </div>
              <Button onClick={handleSaveSummary} variant="outline">
                <Save className="mr-2 h-4 w-4" />
                Save
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] w-full rounded-md border p-4 bg-muted/30">
              <pre className="whitespace-pre-wrap text-sm font-sans leading-relaxed">{generatedSummary}</pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
      </div>
    </div>
  );
}
