
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { PlusCircle, MessageSquareText, Users, Trash2, Search } from 'lucide-react';
import type { BrainstormingSession } from '@/lib/types';
import { getAllSessions, deleteSession as deleteSessionFromStorage } from '@/lib/storage';
import { formatDistanceToNow } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from '@/components/ui/input';
import { Header } from '@/components/layout/Header';

export default function DashboardPage() {
  const [sessions, setSessions] = useState<BrainstormingSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const router = useRouter();

  const loadSessions = useCallback(() => {
    setIsLoading(true);
    const storedSessions = getAllSessions();
    setSessions(storedSessions);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleDeleteSession = (sessionId: string) => {
    deleteSessionFromStorage(sessionId);
    loadSessions(); // Refresh the list
  };

  const filteredSessions = sessions.filter(session =>
    (session.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    session.topic.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="space-y-8">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-2xl font-headline flex items-center gap-2"><MessageSquareText className="h-7 w-7 text-primary" />Your Brainstorming Sessions</CardTitle>
                <CardDescription>Manage your past sessions or start a new one.</CardDescription>
              </div>
               <Link href="/session/new">
                <Button variant="outline" className="w-full sm:w-auto">
                  <PlusCircle className="mr-2 h-5 w-5" /> Create New Session
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search sessions by name or topic..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-full sm:w-1/2 lg:w-1/3"
                  />
                </div>
              </div>
              {isLoading && <p className="text-muted-foreground">Loading sessions...</p>}
              {!isLoading && filteredSessions.length === 0 && (
                <div className="text-center py-10">
                  <MessageSquareText className="mx-auto h-12 w-12 text-muted-foreground" />
                  <p className="mt-4 text-lg font-medium text-muted-foreground">
                    {searchTerm ? "No sessions match your search." : "No sessions yet."}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {searchTerm ? "Try a different search term." : "Start by creating a new brainstorming session!"}
                  </p>
                </div>
              )}
              {!isLoading && filteredSessions.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredSessions.map((session) => (
                    <Card key={session.id} className="flex flex-col justify-between hover:shadow-xl transition-shadow">
                      <CardHeader>
                        <CardTitle className="font-headline text-xl truncate" title={session.topic}>
                          <Link href={`/session/${session.id}?tab=chat`} className="hover:underline">
                            {session.name}
                          </Link>
                        </CardTitle>
                        <CardDescription>
                          Last modified {formatDistanceToNow(new Date(session.lastModified), { addSuffix: true })}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex-grow">
                        <div className="flex items-center text-sm text-muted-foreground mb-1">
                          <Users className="mr-2 h-4 w-4" /> {session.personas.length} Persona{session.personas.length === 1 ? '' : 's'}
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground">
                          <MessageSquareText className="mr-2 h-4 w-4" /> {session.chatHistory.length} Message{session.chatHistory.length === 1 ? '' : 's'}
                        </div>
                      </CardContent>
                      <CardFooter className="flex justify-between items-center">
                        <Button variant="outline" onClick={() => router.push(`/session/${session.id}?tab=chat`)} aria-label={`Open session ${session.name}`}>
                           Open Session
                        </Button>
                        <div className="flex gap-2">
                          <Button variant="outline" size="icon" onClick={() => router.push(`/session/${session.id}?tab=personas`)} aria-label={`Edit personas for session ${session.name}`}>
                            <Users className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="icon" aria-label={`Delete session ${session.name}`}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. This will permanently delete the session "{session.name}" and all its data.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteSession(session.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
