import Link from 'next/link';
import { Brain } from 'lucide-react';

interface HeaderProps {
  sessionName?: string;
  sessionId?: string;
}

export function Header({ sessionName, sessionId }: HeaderProps) {
  return (
    <header className="border-b bg-card shadow-sm sticky top-0 z-50 flex-shrink-0">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2 text-xl sm:text-2xl font-headline font-bold text-primary hover:opacity-80 transition-opacity">
            <Brain className="h-7 w-7 sm:h-8 sm:w-8" />
            <span className="hidden sm:inline">PersonaBrain</span>
          </Link>
          {sessionName && (
            <div className="flex items-center gap-2">
              <div className="w-px h-8 bg-border" />
              <h1 className="text-lg sm:text-xl font-headline text-foreground truncate" title={sessionName}>
                {sessionName}
              </h1>
            </div>
          )}
        </div>
        {/* Future navigation links can go here */}
      </div>
    </header>
  );
}
