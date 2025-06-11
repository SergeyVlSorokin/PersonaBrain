
"use client";

import React, { useState, useEffect } from 'react';
import type { BrainstormingSession, Persona } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PersonaCard } from './PersonaCard';
import { PersonaForm } from './PersonaForm';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { 
  addPersonaToSessionServerAction, 
  updatePersonaInSessionServerAction, 
  removePersonaFromSessionServerAction 
} from '@/lib/actions/personaActions';
import { getSessionById, saveSession, generateId } from '@/lib/storage';
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Bot, Edit, Trash2, Users } from 'lucide-react';
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";


const addonPromptSchema = z.object({
  prompt: z.string().min(5, { message: "Prompt must be at least 5 characters." }).max(150),
});
type AddonPromptFormData = z.infer<typeof addonPromptSchema>;


interface PersonaManagerProps {
  session: BrainstormingSession;
  onSessionUpdate: (updatedSession: BrainstormingSession) => void;
}

export function PersonaManager({ session: currentSessionData, onSessionUpdate }: PersonaManagerProps) {
  const [editingPersona, setEditingPersona] = useState<Persona | null>(null);
  const [showPersonaForm, setShowPersonaForm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const addonForm = useForm<AddonPromptFormData>({
    resolver: zodResolver(addonPromptSchema),
    defaultValues: { prompt: "" },
  });

  // Log when PersonaManager receives a new session prop or re-renders
  useEffect(() => {
    console.log(`PersonaManager: Re-rendered or session prop updated. Session ID: ${currentSessionData.id}, Persona count: ${currentSessionData.personas.length}`);
  }, [currentSessionData]);


  const handleEditPersona = (persona: Persona) => {
    // console.log("PersonaManager: handleEditPersona called for", persona);
    setEditingPersona(persona);
    setShowPersonaForm(true);
  };

  const handleDeletePersona = async (personaId: string) => {
    console.log(`PersonaManager: handleDeletePersona started for ID: ${personaId}. Current session ID: ${currentSessionData.id}`);
    setIsLoading(true);
    try {
      // console.log(`PersonaManager: handleDeletePersona - Calling removePersonaFromSessionServerAction for ID: ${personaId}`);
      await removePersonaFromSessionServerAction(personaId);
      // console.log(`PersonaManager: handleDeletePersona - Server action for ${personaId} completed.`);

      const existingSession = getSessionById(currentSessionData.id);
      if (!existingSession) {
        console.error("PersonaManager: handleDeletePersona - Session not found in storage for deletion. ID:", currentSessionData.id);
        throw new Error("Session not found in storage for deletion.");
      }
      console.log(`PersonaManager: handleDeletePersona - Fetched existing session from storage. Original persona count: ${existingSession.personas.length}`);
      
      const updatedPersonas = existingSession.personas.filter(p => p.id !== personaId);
      console.log(`PersonaManager: handleDeletePersona - Personas filtered. Persona ID to delete: ${personaId}. New count: ${updatedPersonas.length}`);
      
      const updatedSession = { ...existingSession, personas: updatedPersonas, lastModified: new Date().toISOString() };
      
      // console.log(`PersonaManager: handleDeletePersona - Attempting to save updated session to localStorage.`);
      if (!saveSession(updatedSession)) {
        console.error("PersonaManager: handleDeletePersona - Failed to save session to localStorage after deleting persona.");
        throw new Error("Failed to save session to localStorage after deleting persona.");
      }
      console.log(`PersonaManager: handleDeletePersona - Session saved to localStorage. Calling onSessionUpdate with new persona count: ${updatedSession.personas.length}.`);
      
      onSessionUpdate(updatedSession);
      toast({ title: "Persona Deleted", description: "The persona has been removed from the session." });
    } catch (error) {
      console.error("PersonaManager: handleDeletePersona - Error caught:", error);
      toast({ title: "Error", description: `Failed to delete persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    } finally {
      setIsLoading(false);
      // console.log(`PersonaManager: handleDeletePersona finished for ID: ${personaId}`);
    }
  };

  const handlePersonaFormSubmit = async (data: { name: string, role: string, description: string }) => {
    // console.log("PersonaManager: handlePersonaFormSubmit started. Editing persona:", editingPersona, "Data:", data);
    setIsLoading(true);
    try {
      if (editingPersona) { 
        // console.log("PersonaManager: handlePersonaFormSubmit - Editing existing persona ID:", editingPersona.id);
        const { personaId, updates } = await updatePersonaInSessionServerAction(editingPersona.id, data);
        // console.log("PersonaManager: handlePersonaFormSubmit - Server action (update) completed. PersonaID:", personaId, "Updates:", updates);

        const existingSession = getSessionById(currentSessionData.id);
        if (!existingSession) {
          // console.error("PersonaManager: handlePersonaFormSubmit - Session not found in storage for update.");
          throw new Error("Session not found in storage for update.");
        }
        
        const personaIndex = existingSession.personas.findIndex(p => p.id === personaId);
        if (personaIndex === -1) {
          // console.error("PersonaManager: handlePersonaFormSubmit - Persona not found in session for update.");
          throw new Error("Persona not found in session for update.");
        }
        
        const updatedPersona = { ...existingSession.personas[personaIndex], ...updates };
        const updatedPersonas = [...existingSession.personas];
        updatedPersonas[personaIndex] = updatedPersona;
        
        const updatedSessionData = { ...existingSession, personas: updatedPersonas, lastModified: new Date().toISOString() };

        if (!saveSession(updatedSessionData)) {
          // console.error("PersonaManager: handlePersonaFormSubmit - Failed to save session to localStorage after updating persona.");
          throw new Error("Failed to save session to localStorage after updating persona.");
        }
        
        // console.log("PersonaManager: handlePersonaFormSubmit - Session updated and saved. Calling onSessionUpdate.");
        onSessionUpdate(updatedSessionData);
        toast({ title: "Persona Updated", description: `${updatedPersona.name}'s details have been saved.` });

      } else { 
        // console.log("PersonaManager: handlePersonaFormSubmit - Adding new persona manually.");
        const newPersona: Persona = { ...data, id: generateId() }; 
        
        const existingSession = getSessionById(currentSessionData.id);
        if (!existingSession) {
          // console.error("PersonaManager: handlePersonaFormSubmit - Session not found for manual add.");
          throw new Error("Session not found in storage for adding manual persona.");
        }
        const updatedSessionData = { ...existingSession, personas: [...existingSession.personas, newPersona], lastModified: new Date().toISOString() };
        if(!saveSession(updatedSessionData)) {
          // console.error("PersonaManager: handlePersonaFormSubmit - Failed to save session for manual add.");
          throw new Error("Failed to save session to localStorage after adding manual persona.");
        }
        // console.log("PersonaManager: handlePersonaFormSubmit - Manual persona added and saved. Calling onSessionUpdate.");
        onSessionUpdate(updatedSessionData);
        toast({ title: "Persona Added", description: `${newPersona.name} has been added manually.` });
      }
      setShowPersonaForm(false);
      setEditingPersona(null);
    } catch (error) {
      // console.error("PersonaManager: handlePersonaFormSubmit - Error caught:", error);
      toast({ title: "Error", description: `Failed to save persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    } finally {
      setIsLoading(false);
      // console.log("PersonaManager: handlePersonaFormSubmit finished.");
    }
  };

  const handleAddonPersonaSubmit = async (data: AddonPromptFormData) => {
    // console.log("PersonaManager: handleAddonPersonaSubmit started. Prompt:", data.prompt);
    setIsLoading(true);
    try {
      const generatedPersonaData = await addPersonaToSessionServerAction(data.prompt);
      // console.log("PersonaManager: handleAddonPersonaSubmit - AI persona data generated:", generatedPersonaData);
      const newPersona: Persona = { ...generatedPersonaData, id: generateId() };

      const existingSession = getSessionById(currentSessionData.id);
      if (!existingSession) {
         // console.error("PersonaManager: handleAddonPersonaSubmit - Session not found for AI add.");
        throw new Error("Session not found in storage for adding AI persona.");
      }
      
      const updatedPersonas = [...existingSession.personas, newPersona];
      const updatedSession = { ...existingSession, personas: updatedPersonas, lastModified: new Date().toISOString() };
      
      if (!saveSession(updatedSession)) {
        // console.error("PersonaManager: handleAddonPersonaSubmit - Failed to save session for AI add.");
        throw new Error("Failed to save session to localStorage after adding AI persona.");
      }

      // console.log("PersonaManager: handleAddonPersonaSubmit - AI persona added and saved. Calling onSessionUpdate.");
      onSessionUpdate(updatedSession);
      toast({ title: "AI Persona Added", description: `${newPersona.name} has been generated and added.` });
      addonForm.reset();
    } catch (error) {
      // console.error("PersonaManager: handleAddonPersonaSubmit - Error caught:", error);
      toast({ title: "Error", description: `Failed to add AI persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    } finally {
      setIsLoading(false);
      // console.log("PersonaManager: handleAddonPersonaSubmit finished.");
    }
  };
  
  // console.log(`PersonaManager: Rendering. Persona count: ${currentSessionData.personas.length}`);

  return (
    <div className="space-y-8 py-6">
      <div>
        <h2 className="text-2xl font-headline font-semibold mb-2 flex items-center"><Users className="mr-3 h-7 w-7 text-primary" /> Current Personas ({currentSessionData.personas.length})</h2>
        <p className="text-muted-foreground mb-6">Review, edit, or delete the personas participating in this brainstorming session.</p>
        {currentSessionData.personas.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No personas in this session yet. Add some below!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentSessionData.personas.map(persona => (
                <PersonaCard 
                  key={persona.id}
                  persona={persona} 
                  onEdit={handleEditPersona} 
                  onDelete={handleDeletePersona} // Directly pass handleDeletePersona
                />
            ))}
          </div>
        )}
      </div>

      <Dialog open={showPersonaForm} onOpenChange={(isOpen) => {
        if (!isOpen) {
          setEditingPersona(null);
        }
        setShowPersonaForm(isOpen);
      }}>
        {showPersonaForm && (
          <PersonaForm
            persona={editingPersona || undefined}
            onSubmit={handlePersonaFormSubmit}
            onCancel={() => { setShowPersonaForm(false); setEditingPersona(null); }}
            isLoading={isLoading}
            formType={editingPersona ? 'edit' : 'add-on-manual'}
          />
        )}
      </Dialog>
      
      <div className="pt-6 border-t">
        <h3 className="text-xl font-headline font-semibold mb-2 flex items-center"><Bot className="mr-3 h-6 w-6 text-primary" /> Add New Persona with AI</h3>
        <p className="text-muted-foreground mb-4">Provide a short prompt to generate an additional persona using AI.</p>
        <Form {...addonForm}>
          <form onSubmit={addonForm.handleSubmit(handleAddonPersonaSubmit)} className="space-y-4">
             <FormField
              control={addonForm.control}
              name="prompt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="sr-only">Persona Prompt</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., a skeptical user experience researcher, an optimistic marketing intern, a budget-conscious CFO..."
                      className="resize-y"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Generating..." : <><UserPlus className="mr-2 h-4 w-4" /> Generate & Add Persona</>}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
