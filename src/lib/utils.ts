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
 * @param personaId The unique identifier for the persona.
 * @returns A Tailwind CSS background color class (e.g., 'bg-chart-1').
 */
export function getPersonaColorClass(personaId: string): string {
  const colorClasses = [
    'bg-chart-1',
    'bg-chart-2',
    'bg-chart-3',
    'bg-chart-4',
    'bg-chart-5',
  ];
  const hash = stringToHash(personaId);
  const index = Math.abs(hash) % colorClasses.length;
  return colorClasses[index];
}
