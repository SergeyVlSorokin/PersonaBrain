export interface Persona {
  id: string;
  name: string;
  role: string;
  description: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  senderType: 'user' | 'persona';
  senderId: string; // 'user' or persona.id
  senderName: string; // "You" or persona.name
  text: string;
  timestamp: string; // ISO string
}

export interface Summary {
  id: string;
  request: string;
  summary: string;
  createdAt: string; // ISO string
}

export interface BrainstormingSession {
  id: string;
  name: string;
  topic: string;
  createdAt: string; // ISO string
  personas: Persona[];
  chatHistory: ChatMessage[];
  lastModified: string; // ISO string
  summaries?: Summary[];
}
