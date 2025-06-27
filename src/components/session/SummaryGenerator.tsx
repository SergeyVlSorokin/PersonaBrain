
"use client";

import React, { useState } from 'react';
import type { BrainstormingSession } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { requestSummary } from '@/lib/actions/summaryActions';
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from '@/components/ui/scroll-area';
import { Lightbulb, Loader2 } from 'lucide-react';

interface SummaryGeneratorProps {
  session: BrainstormingSession;
}

export function SummaryGenerator({ session }: SummaryGeneratorProps) {
  const [summaryRequest, setSummaryRequest] = useState("");
  const [generatedSummary, setGeneratedSummary] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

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

  return (
    <div className="space-y-6 py-6">
       <h2 className="text-2xl font-headline font-semibold mb-2 flex items-center"><Lightbulb className="mr-3 h-7 w-7 text-primary" /> Session Summary</h2>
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
            <CardTitle className="font-headline">Generated Summary</CardTitle>
            <CardDescription>Based on your request: "{summaryRequest}"</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] w-full rounded-md border p-4 bg-muted/30">
              <pre className="whitespace-pre-wrap text-sm font-body leading-relaxed">{generatedSummary}</pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
