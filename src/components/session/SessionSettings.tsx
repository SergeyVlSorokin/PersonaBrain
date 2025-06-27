
"use client";

import React, { useState, useEffect } from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { BrainstormingSession } from '@/lib/types';
import { saveSession } from '@/lib/storage';
import { useToast } from "@/hooks/use-toast";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const sessionSettingsSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters.").max(100, "Name must be 100 characters or less."),
  topic: z.string().min(10, "Topic must be at least 10 characters.").max(1000, "Topic must be 1000 characters or less."),
});

type SessionSettingsFormData = z.infer<typeof sessionSettingsSchema>;

interface SessionSettingsProps {
  session: BrainstormingSession;
  onSessionUpdate: (updatedSession: BrainstormingSession) => void;
}

export function SessionSettings({ session, onSessionUpdate }: SessionSettingsProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<SessionSettingsFormData>({
    resolver: zodResolver(sessionSettingsSchema),
    defaultValues: {
      name: session.name,
      topic: session.topic,
    },
  });

  useEffect(() => {
    // Reset form if the session prop changes from the outside
    form.reset({
      name: session.name,
      topic: session.topic,
    });
  }, [session, form]);

  const onSubmit = (data: SessionSettingsFormData) => {
    setIsLoading(true);
    const updatedSession = {
      ...session,
      name: data.name,
      topic: data.topic,
      lastModified: new Date().toISOString(),
    };

    const success = saveSession(updatedSession);

    if (success) {
      onSessionUpdate(updatedSession);
      toast({
        title: "Session Updated",
        description: "The session name and topic have been saved.",
      });
    } else {
      toast({
        title: "Error",
        description: "Failed to save session settings. Please try again.",
        variant: "destructive",
      });
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-6 py-6">
      <h2 className="text-2xl font-headline font-semibold mb-2 flex items-center">
        <Settings className="mr-3 h-7 w-7 text-primary" /> Session Settings
      </h2>
      <p className="text-muted-foreground mb-6">
        Edit the short name and the detailed topic for this session. The topic is used by the AI to generate contextually relevant personas and responses.
      </p>
      <Card>
        <CardContent className="pt-6">
          <div className="mb-6">
            <p className="text-sm text-muted-foreground">
                Created on: {new Date(session.createdAt).toLocaleDateString()}
            </p>
          </div>
          <Separator className="mb-6"/>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg">Session Name (Short)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., New User Onboarding" {...field} disabled={isLoading} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="topic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-lg">Session Topic (Detailed)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., A deep dive into improving the initial experience for first-time users of our SaaS product, focusing on reducing churn within the first 7 days."
                        className="min-h-[120px] resize-y"
                        {...field}
                        disabled={isLoading}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" variant="outline" disabled={isLoading || !form.formState.isDirty}>
                {isLoading ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
