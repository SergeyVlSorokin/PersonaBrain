# **App Name**: PersonaBrain

## Core Features:

- Batch Persona Creation: Generate a set of N distinct personas relevant to a topic described by the user.
- Persona Editing: Enable editing of persona attributes (name, role, description).
- Add-on Persona Generation: Add a new persona to the set based on a short, free-text prompt. The LLM is used to generate a single new persona based on this prompt.
- Unified Chat View: Provide a chat interface where the user can send messages and view responses from all active personas in a single, sequential feed.
- Persona Identity: Highlight persona identity for each message.
- Session Persistence: Automatically save each brainstorming session.
- AI Summary Generation: Let the LLM use the persona's history to summarize a brainstorming session, according to the user's free-form text input, via tool use to determine when or if prior facts or considerations are relevant to the summary request.

## Style Guidelines:

- Primary color: Deep violet (#9400D3), inspired by the concept of creative thinking. Violet sits at the edge of the visible spectrum and represents imagination.
- Background color: Very light violet (#F3E5F5), creates a soft, unobtrusive backdrop that allows the primary and accent colors to stand out while maintaining a sense of thematic unity.
- Accent color: Sky blue (#87CEEB), selected to complement the violet, representing clarity and calm reflection during brainstorming sessions.
- Headline font: 'Belleza' (sans-serif) to give the application a personality aligned to design; body font: 'Alegreya' (serif) for a pleasant reading experience.
- Code font: 'Source Code Pro' for displaying code snippets.
- Use minimalist, outline-style icons to represent different personas and actions, maintaining a clean and modern aesthetic.
- Implement a clean and intuitive layout with a clear separation between persona management, chat interface, and summary generation sections.