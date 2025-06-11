
"use client";

import type { Persona } from "@/lib/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogFooter, DialogHeader, DialogTitle, DialogDescription, DialogContent } from "@/components/ui/dialog"; // Assuming this will be used in a Dialog
import { cn } from "@/lib/utils";

const personaSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }).max(50),
  role: z.string().min(2, { message: "Role must be at least 2 characters." }).max(50),
  description: z.string().min(10, { message: "Description must be at least 10 characters." }).max(1000),
});

type PersonaFormData = z.infer<typeof personaSchema>;

interface PersonaFormProps {
  persona?: Persona; // Optional: for editing existing persona
  onSubmit: (data: PersonaFormData) => void;
  onCancel?: () => void;
  isLoading?: boolean;
  formType: 'edit' | 'add-on-manual'; // To distinguish UI text if needed
}

export function PersonaForm({ persona, onSubmit, onCancel, isLoading, formType }: PersonaFormProps) {
  const form = useForm<PersonaFormData>({
    resolver: zodResolver(personaSchema),
    defaultValues: {
      name: persona?.name || "",
      role: persona?.role || "",
      description: persona?.description || "",
    },
  });

  const title = formType === 'edit' ? "Edit Persona" : "Add New Persona";
  const description = formType === 'edit' ? "Make changes to the persona's details." : "Define the new persona's attributes.";
  const submitButtonText = formType === 'edit' ? "Save Changes" : "Add Persona";


  return (
    <DialogContent className="sm:max-w-[525px]">
      <DialogHeader>
        <DialogTitle className="font-headline">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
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
                <FormLabel>Detailed Description</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Background, motivations, communication style, beliefs, etc."
                    className="resize-y min-h-[120px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <DialogFooter>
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
              disabled={isLoading}
              className="bg-accent text-accent-foreground hover:bg-accent/90 focus-visible:ring-accent"
            >
              {isLoading ? "Saving..." : submitButtonText}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
}
