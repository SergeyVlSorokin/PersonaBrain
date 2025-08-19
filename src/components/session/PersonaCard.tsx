
"use client";

import React, { useState } from "react";
import type { Persona } from "@/lib/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit3, Trash2, BrainCircuit, Target, MessageSquareQuote, CheckSquare } from "lucide-react";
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getPersonaColorClass, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";


interface PersonaCardProps {
  persona: Persona;
  onEdit: (persona: Persona) => void;
  onDelete: (personaId: string) => void;
}

export function PersonaCard({ persona, onEdit, onDelete }: PersonaCardProps) {
  
  return (
    <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300 w-full">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-12 w-12 flex-shrink-0 border-2">
              <AvatarFallback className={cn(getPersonaColorClass(persona.id), 'text-lg')}>
                {persona.name ? persona.name.charAt(0).toUpperCase() : 'P'}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-xl font-headline">{persona.name}</CardTitle>
              <CardDescription className="text-sm font-semibold text-primary">{persona.role}</CardDescription>
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
             <Button variant="outline" size="sm" onClick={() => onEdit(persona)} aria-label={`Edit ${persona.name}`}>
                <Edit3 className="mr-2 h-4 w-4" /> Edit
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" aria-label={`Delete ${persona.name}`}>
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete the persona "{persona.name}".
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => onDelete(persona.id)}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-2 pb-4 space-y-4">
        <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
          {persona.description}
        </p>

        <Separator />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <div className="space-y-2">
            <h4 className="font-semibold flex items-center text-foreground"><BrainCircuit className="mr-2 h-4 w-4 text-primary" /> Knowledge Base</h4>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground pl-2">
              {persona.knowledge_base.map((item, index) => <li key={index}>{item}</li>)}
            </ul>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold flex items-center text-foreground"><Target className="mr-2 h-4 w-4 text-primary" /> Session Mission</h4>
            <p className="text-muted-foreground italic">"{persona.mission}"</p>
            
            <h4 className="font-semibold flex items-center text-foreground pt-2"><MessageSquareQuote className="mr-2 h-4 w-4 text-primary" /> Communication Style</h4>
            <p className="text-muted-foreground">{persona.communication_style}</p>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
