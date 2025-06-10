import Link from 'next/link';
import { Brain } from 'lucide-react';

export function Header() {
  return (
    <header className="border-b bg-card shadow-sm sticky top-0 z-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-xl sm:text-2xl font-headline font-bold text-primary hover:opacity-80 transition-opacity">
          <Brain className="h-7 w-7 sm:h-8 sm:w-8" />
          PersonaBrain
        </Link>
        {/* Future navigation links can go here */}
      </div>
    </header>
  );
}
