"use client";

import React, { useState } from 'react';
import type { BrainstormingSession, Persona } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PersonaCard } from './PersonaCard';
import { PersonaForm } from './PersonaForm';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { addPersonaToSession, updatePersonaInSession, removePersonaFromSession } from '@/lib/actions/personaActions';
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


const addonPromptSchema = z.object({
  prompt: z.string().min(5, { message: "Prompt must be at least 5 characters." }).max(150),
});
type AddonPromptFormData = z.infer<typeof addonPromptSchema>;


interface PersonaManagerProps {
  session: BrainstormingSession;
  onSessionUpdate: (updatedSession: BrainstormingSession) => void;
}

export function PersonaManager({ session, onSessionUpdate }: PersonaManagerProps) {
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
      await removePersonaFromSession(session.id, personaId);
      const updatedPersonas = session.personas.filter(p => p.id !== personaId);
      onSessionUpdate({ ...session, personas: updatedPersonas, lastModified: new Date().toISOString() });
      toast({ title: "Persona Deleted", description: "The persona has been removed from the session." });
    } catch (error) {
      toast({ title: "Error", description: `Failed to delete persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handlePersonaFormSubmit = async (data: { name: string, role: string, description: string }) => {
    setIsLoading(true);
    try {
      let updatedPersona;
      if (editingPersona) { // Editing existing persona
        updatedPersona = await updatePersonaInSession(session.id, editingPersona.id, data);
        const updatedPersonas = session.personas.map(p => p.id === updatedPersona.id ? updatedPersona : p);
        onSessionUpdate({ ...session, personas: updatedPersonas, lastModified: new Date().toISOString() });
        toast({ title: "Persona Updated", description: `${updatedPersona.name}'s details have been saved.` });
      } else { // Adding new persona manually (if this path is ever used)
        // This path is less likely as AI generation is primary for adding
        const newPersonaData = { ...data, id: Date.now().toString() }; // Temp id
        // In a real scenario, manual add would call a specific action or be part of a more complex flow
        // For now, just simulate adding to local state for UI demo.
        // This manual add will not persist correctly if not handled by a proper backend action
        const newPersona = await addPersonaToSession(session.id, `Manually create a persona named ${data.name}, role ${data.role}, described as ${data.description}`);
        onSessionUpdate({ ...session, personas: [...session.personas, newPersona], lastModified: new Date().toISOString() });
        toast({ title: "Persona Added", description: `${newPersona.name} has been added.` });
      }
      setShowPersonaForm(false);
      setEditingPersona(null);
    } catch (error) {
      toast({ title: "Error", description: `Failed to save persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handleAddonPersonaSubmit = async (data: AddonPromptFormData) => {
    setIsLoading(true);
    try {
      const newPersona = await addPersonaToSession(session.id, data.prompt);
      onSessionUpdate({ ...session, personas: [...session.personas, newPersona], lastModified: new Date().toISOString() });
      toast({ title: "AI Persona Added", description: `${newPersona.name} has been generated and added.` });
      addonForm.reset();
    } catch (error) {
      toast({ title: "Error", description: `Failed to add AI persona: ${error instanceof Error ? error.message : String(error)}`, variant: "destructive" });
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-8 py-6">
      <div>
        <h2 className="text-2xl font-headline font-semibold mb-2 flex items-center"><Users className="mr-3 h-7 w-7 text-primary" /> Current Personas ({session.personas.length})</h2>
        <p className="text-muted-foreground mb-6">Review, edit, or delete the personas participating in this brainstorming session.</p>
        {session.personas.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">No personas in this session yet. Add some below!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {session.personas.map(persona => (
              <PersonaCard 
                key={persona.id} 
                persona={persona} 
                onEdit={handleEditPersona} 
                onDelete={(id) => {
                  const personaToDelete = session.personas.find(p => p.id === id);
                  if (personaToDelete) {
                    // Use AlertDialog for delete confirmation
                    // This needs to be integrated with AlertDialogTrigger inside PersonaCard or refactored
                    // For simplicity, direct delete for now. A real app would use the AlertDialog.
                     handleDeletePersona(id);
                  }
                }}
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
        {/* Trigger is managed externally by onEdit for now */}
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
       {/* Manual Add Persona (Optional - Less emphasized as per FR focus on AI)
       <div className="mt-8 pt-6 border-t">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline">
              <Edit className="mr-2 h-4 w-4" /> Manually Add Persona
            </Button>
          </DialogTrigger>
          <PersonaForm
            onSubmit={handlePersonaFormSubmit}
            isLoading={isLoading}
            formType="add-on-manual"
          />
        </Dialog>
      </div>
      */}
    </div>
  );
}
