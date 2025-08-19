
"use client";

import React, { useState } from 'react';
import type { BrainstormingSession, Persona } from '@/lib/types';
import { Button } from '@/components/ui/button';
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
import { UserPlus, Bot, Users } from 'lucide-react';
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
import { ScrollArea } from '@/components/ui/scroll-area';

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

  const handleEditPersona = (persona: Persona) => {
    setEditingPersona(persona);
    setShowPersonaForm(true);
  };

  const handleDeletePersona = async (personaId: string) => {
    setIsLoading(true);
    try {
      await removePersonaFromSessionServerAction(personaId);

      const existingSession = getSessionById(currentSessionData.id);
      if (!existingSession) {
        throw new Error("Session not found in storage for deletion.");
      }
      
      const updatedPersonas = existingSession.personas.filter(p => p.id !== personaId);
      const updatedSession = { ...existingSession, personas: updatedPersonas, lastModified: new Date().toISOString() };
      
      if (!saveSession(updatedSession)) {
        throw new Error("Failed to save session to localStorage after deleting persona.");
      }
      
      onSessionUpdate(updatedSession);
      toast({ title: "Persona Deleted", description: "The persona has been removed from the session." });
    } catch (error) {
      console.error("Error deleting persona:", error);
      toast({ title: "Error", description: `Failed to delete persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePersonaFormSubmit = async (data: Omit<Persona, 'id'>) => {
    const isNameTaken = currentSessionData.personas.some(p => 
      p.name.trim().toLowerCase() === data.name.trim().toLowerCase() &&
      (!editingPersona || p.id !== editingPersona.id)
    );

    if (isNameTaken) {
      toast({
        title: "Name Already Exists",
        description: `A persona named "${data.name}" is already in this session. Please use a unique name.`,
        variant: "destructive",
      });
      return; 
    }

    setIsLoading(true);
    try {
      if (editingPersona) { 
        const { personaId, updates } = await updatePersonaInSessionServerAction(editingPersona.id, data);

        const existingSession = getSessionById(currentSessionData.id);
        if (!existingSession) throw new Error("Session not found for update.");
        
        const personaIndex = existingSession.personas.findIndex(p => p.id === personaId);
        if (personaIndex === -1) throw new Error("Persona not found for update.");
        
        const updatedPersona = { ...existingSession.personas[personaIndex], ...updates };
        const updatedPersonas = [...existingSession.personas];
        updatedPersonas[personaIndex] = updatedPersona;
        
        const updatedSessionData = { ...existingSession, personas: updatedPersonas, lastModified: new Date().toISOString() };

        if (!saveSession(updatedSessionData)) throw new Error("Failed to save updated session.");
        
        onSessionUpdate(updatedSessionData);
        toast({ title: "Persona Updated", description: `${updatedPersona.name}'s details have been saved.` });

      } else { 
        const newPersona: Persona = { ...data, id: generateId() }; 
        
        const existingSession = getSessionById(currentSessionData.id);
        if (!existingSession) throw new Error("Session not found for adding manual persona.");

        const updatedSessionData = { ...existingSession, personas: [...existingSession.personas, newPersona], lastModified: new Date().toISOString() };
        if(!saveSession(updatedSessionData)) throw new Error("Failed to save new persona.");

        onSessionUpdate(updatedSessionData);
        toast({ title: "Persona Added", description: `${newPersona.name} has been added manually.` });
      }
      setShowPersonaForm(false);
      setEditingPersona(null);
    } catch (error) {
      toast({ title: "Error", description: `Failed to save persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddonPersonaSubmit = async (data: AddonPromptFormData) => {
    setIsLoading(true);
    try {
      const generatedPersonaData = await addPersonaToSessionServerAction(data.prompt);
      
      let newPersonaName = generatedPersonaData.name;
      const existingNames = new Set(currentSessionData.personas.map(p => p.name.toLowerCase()));
      let counter = 2;
      while (existingNames.has(newPersonaName.toLowerCase())) {
        newPersonaName = `${generatedPersonaData.name} (${counter})`;
        counter++;
      }
      
      const newPersona: Persona = { 
        ...generatedPersonaData, 
        name: newPersonaName,
        id: generateId() 
      };

      const existingSession = getSessionById(currentSessionData.id);
      if (!existingSession) {
        throw new Error("Session not found in storage for adding AI persona.");
      }
      
      const updatedPersonas = [...existingSession.personas, newPersona];
      const updatedSession = { ...existingSession, personas: updatedPersonas, lastModified: new Date().toISOString() };
      
      if (!saveSession(updatedSession)) {
        throw new Error("Failed to save session to localStorage after adding AI persona.");
      }

      onSessionUpdate(updatedSession);
      toast({ title: "AI Persona Added", description: `${newPersona.name} has been generated and added.` });
      addonForm.reset();
    } catch (error) {
      toast({ title: "Error", description: `Failed to add AI persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-grow">
        <div className="space-y-8 p-4 md:p-6">
            <div>
              <h2 className="text-2xl font-headline font-semibold mb-2 flex items-center"><Users className="mr-3 h-7 w-7 text-primary" /> Current Personas ({currentSessionData.personas.length})</h2>
              <p className="text-muted-foreground">Review, edit, or delete the personas participating in this brainstorming session.</p>
            </div>

            <div className="space-y-4">
              {currentSessionData.personas.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No personas in this session yet. Add some below!</p>
              ) : (
                currentSessionData.personas.map(persona => (
                    <PersonaCard 
                      key={persona.id}
                      persona={persona} 
                      onEdit={handleEditPersona} 
                      onDelete={handleDeletePersona}
                    />
                ))
              )}
            </div>
          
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
                  <Button type="submit" variant="outline" disabled={isLoading || !addonForm.watch('prompt')?.trim()}>
                    {isLoading ? "Generating..." : <><UserPlus className="mr-2 h-4 w-4" /> Generate & Add Persona</>}
                  </Button>
                </form>
              </Form>
            </div>
        </div>
      </ScrollArea>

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
      
    </div>
  );
}
