
"use client";

import React, { useState } from "react";
import type { Persona } from "@/lib/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Edit3, Trash2 } from "lucide-react";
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

interface PersonaCardProps {
  persona: Persona;
  onEdit: (persona: Persona) => void;
  onDelete: (personaId: string) => void;
}

export function PersonaCard({ persona, onEdit, onDelete }: PersonaCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const PREVIEW_LENGTH = 120;
  const isLongDescription = persona.description.length > PREVIEW_LENGTH;

  // Show full description if not long, or if it is expanded. Otherwise, show preview.
  const displayDescription = isLongDescription && !isExpanded 
    ? `${persona.description.substring(0, PREVIEW_LENGTH)}...`
    : persona.description;

  return (
    <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 flex-shrink-0">
              <AvatarFallback className={cn("text-primary-foreground", getPersonaColorClass(persona.id))}>
                {persona.name ? persona.name.charAt(0).toUpperCase() : 'P'}
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-xl font-headline">{persona.name}</CardTitle>
              <CardDescription className="text-sm text-muted-foreground">{persona.role}</CardDescription>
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
      <CardContent className="pt-0 pb-4">
        <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground">
          {displayDescription}
          {isLongDescription && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-primary font-semibold ml-2 hover:underline focus:outline-none focus:underline"
            >
              {isExpanded ? "Show less" : "Show more"}
            </button>
          )}
        </p>
      </CardContent>
    </Card>
  );
}
