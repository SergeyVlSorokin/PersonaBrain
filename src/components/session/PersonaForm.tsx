
"use client";

import type { Persona } from "@/lib/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogContent } from "@/components/ui/dialog"; 
import { cn } from "@/lib/utils";

const personaSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }).max(50),
  role: z.string().min(2, { message: "Role must be at least 2 characters." }).max(50),
  description: z.string().min(10, { message: "Description must be at least 10 characters." }).max(1000),
  mission: z.string().min(10, { message: "Mission must be at least 10 characters." }).max(200),
  communication_style: z.string().min(5, { message: "Communication style must be at least 5 characters." }).max(200),
  knowledge_base_text: z.string().min(10, { message: "Knowledge base must have at least one point." }),
});

// We accept a string from the textarea and convert it to an array for the actual submission data.
type PersonaFormData = z.infer<typeof personaSchema>;

interface PersonaFormProps {
  persona?: Persona; // Optional: for editing existing persona
  onSubmit: (data: Omit<Persona, 'id'>) => void;
  onCancel?: () => void;
  isLoading?: boolean;
  formType: 'edit' | 'add-on-manual';
}

export function PersonaForm({ persona, onSubmit, onCancel, isLoading, formType }: PersonaFormProps) {
  const form = useForm<PersonaFormData>({
    resolver: zodResolver(personaSchema),
    defaultValues: {
      name: persona?.name || "",
      role: persona?.role || "",
      description: persona?.description || "",
      mission: persona?.mission || "",
      communication_style: persona?.communication_style || "",
      knowledge_base_text: persona?.knowledge_base?.join('\n') || "",
    },
  });

  const handleFormSubmit = (data: PersonaFormData) => {
    const knowledge_base = data.knowledge_base_text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    const finalData = {
      name: data.name,
      role: data.role,
      description: data.description,
      mission: data.mission,
      communication_style: data.communication_style,
      knowledge_base: knowledge_base,
    };
    onSubmit(finalData);
  };

  const title = formType === 'edit' ? "Edit Persona" : "Add New Persona";
  const description = formType === 'edit' ? "Make changes to the persona's details." : "Define the new persona's attributes.";
  const submitButtonText = formType === 'edit' ? "Save Changes" : "Add Persona";

  return (
    <DialogContent className="sm:max-w-[625px]">
      <DialogHeader>
        <DialogTitle className="font-headline">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Sarah Miller" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="role"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Role</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Lead Engineer" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="A detailed paragraph covering background, core motivations, and general worldview."
                    className="resize-y min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="mission"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Session Mission</FormLabel>
                <FormControl>
                  <Input placeholder="What is this persona's primary goal for this session?" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="communication_style"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Communication Style</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Data-driven, cynical, optimistic, questioning, anecdotal" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="knowledge_base_text"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Knowledge Base</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="List specific facts, data, or experiences this persona can draw upon. Each point on a new line."
                    className="resize-y min-h-[120px]"
                    {...field}
                  />
                </FormControl>
                 <FormDescription>
                  Enter each knowledge point on a new line.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter className="pt-4">
            {onCancel && (
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                disabled={isLoading}
                className="hover:border-destructive hover:bg-destructive/10 hover:text-destructive focus-visible:ring-destructive"
              >
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              variant="outline"
              disabled={isLoading}
            >
              {isLoading ? "Saving..." : submitButtonText}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}
