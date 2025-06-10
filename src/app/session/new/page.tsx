
"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { createNewSessionWithPersonas } from '@/lib/actions/personaActions';
import { saveSession, getSessionById } from '@/lib/storage'; // Import client-side saveSession and getSessionById
import { useToast } from "@/hooks/use-toast";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Brain } from 'lucide-react';

const newSessionSchema = z.object({
  topic: z.string().min(5, { message: "Topic description must be at least 5 characters." }).max(200, { message: "Topic description must be at most 200 characters." }),
  numPersonas: z.coerce.number().min(1, { message: "Number of personas must be at least 1." }).max(5, { message: "Number of personas must be at most 5." }),
});

type NewSessionFormData = z.infer<typeof newSessionSchema>;

export default function NewSessionPage() {
  console.log("--- NewSessionPage component RENDERED ---"); // Basic render log

  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<NewSessionFormData>({
    resolver: zodResolver(newSessionSchema),
    defaultValues: {
      topic: "",
      numPersonas: 3,
    },
  });

  const onSubmit = async (data: NewSessionFormData) => {
    console.log("--- NewSessionPage onSubmit STARTED ---", data); // Basic onSubmit start log
    setIsLoading(true);
    try {
      const newSessionData = await createNewSessionWithPersonas(data.topic, data.numPersonas);
      
      console.log("NewSessionPage: Attempting to save session data:", newSessionData);
      const successfullySaved = saveSession(newSessionData);
      
      if (!successfullySaved) {
        // This error will be specific to client-side localStorage issues
        throw new Error("Failed to save the new session to your browser's storage. LocalStorage might be full, disabled, or experienced an unexpected error.");
      }

      console.log(`NewSessionPage: Session supposedly saved. ID: ${newSessionData.id}. Verifying read-back immediately...`);
      const retrievedSession = getSessionById(newSessionData.id); // Attempt to read it back immediately
      if (retrievedSession) {
        console.log("NewSessionPage: Successfully retrieved session immediately after save:", {...retrievedSession, chatHistory: `[${retrievedSession.chatHistory.length} messages]`});
      } else {
        console.error(`NewSessionPage: FAILED to retrieve session (ID: ${newSessionData.id}) immediately after save, even though saveSession reported success.`);
        // This is a critical debugging point. The "not found" error later would be expected if this fails.
      }

      toast({
        title: "Session Created!",
        description: `Successfully created session: ${newSessionData.topic}`,
      });
      setIsLoading(false); 
      router.push(`/session/${newSessionData.id}`);
    } catch (error) {
      console.error("Failed to create or save session:", error);
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
      toast({
        title: "Error Creating Session",
        description: errorMessage,
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="shadow-xl">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Brain className="h-10 w-10 text-primary" />
            <CardTitle className="text-3xl font-headline">Start a New Brainstorm</CardTitle>
          </div>
          <CardDescription>
            Describe your brainstorming topic and let AI generate initial personas to kickstart your session.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="topic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg">Brainstorming Topic</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., Improving new user onboarding experience, Marketing strategies for a new SaaS product..."
                        className="min-h-[100px] resize-y"
                        {...field}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="numPersonas"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg">Number of Initial Personas (1-5)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="1" 
                        max="5" 
                        {...field} 
                        disabled={isLoading} 
                        className="w-1/3"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full text-lg py-6" disabled={isLoading}>
                {isLoading ? "Generating Personas..." : "Generate Personas & Start Session"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
