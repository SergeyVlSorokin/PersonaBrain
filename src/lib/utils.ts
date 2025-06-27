
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// A simple hashing function to convert a string to a number.
// Using a stable hashing function ensures that the same persona ID will always produce the same color.
function stringToHash(str: string): number {
  let hash = 0;
  if (!str || str.length === 0) {
    return hash;
  }
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return hash;
}

/**
 * Assigns a consistent color class from a predefined palette based on a persona's ID.
 * This uses direct Tailwind color classes to avoid issues with CSS variables or purging.
 * @param personaId The unique identifier for the persona.
 * @returns A Tailwind CSS class string with background and text color.
 */
export function getPersonaColorClass(personaId: string): string {
  const colorClasses = [
    'bg-sky-500 text-white',      // Sky Blue
    'bg-amber-500 text-white',    // Amber
    'bg-emerald-500 text-white',  // Emerald Green
    'bg-rose-500 text-white',     // Rose
    'bg-indigo-500 text-white',   // Indigo
  ];
  const hash = stringToHash(personaId);
  const index = Math.abs(hash) % colorClasses.length;
  return colorClasses[index];
}
