# PersonaBrain Product Requirements Document (PRD)

## 1. Executive Summary
PersonaBrain is an AI-powered brainstorming platform that allows users to simulate high-stakes discussions with a diverse set of virtual experts. By defining a topic and generating specialized personas, users can gain multiple perspectives, challenge assumptions, and generate actionable insights through a structured chat interface.

## 2. Target Audience
- Product Managers and Designers seeking user feedback simulations.
- Strategists exploring various market viewpoints.
- Writers and Creative Directors looking for character-driven brainstorming.
- Individual innovators needing a "sounding board" for complex problems.

## 3. Functional Requirements

### 3.1 Session Management
- **Creation:** Users can start a new session by providing a detailed topic description and selecting the number of initial personas (1-5).
- **Naming:** The AI automatically generates a short, catchy session name based on the provided topic.
- **Storage:** All session data, including personas and chat history, is stored locally in the browser (`localStorage`) for privacy and persistence.
- **Organization:** A dashboard lists all past sessions with search and delete capabilities.
- **Export:** Users can download a full session export (Text file) containing the topic, persona details, and complete chat history.

### 3.2 AI Persona System
- **Rich Identity:** Every persona is defined by:
    - **Name & Role:** Professional identity.
    - **Description:** Background and general worldview.
    - **Knowledge Base:** 3-5 specific bullet points of concrete facts or experiences they draw upon.
    - **Session Mission:** A specific goal or bias they have for the brainstorming session.
    - **Communication Style:** Their specific tone (e.g., cynical, data-driven, anecdotal).
- **Generation:** Personas are generated using expert prompts that ensure diversity and depth.
- **Management:** Users can manually edit persona attributes, delete personas, or add new ones via a short AI prompt.

### 3.3 Chat Interface
- **Mention System:**
    - Users can use the `@` character to trigger a suggestion list of personas.
    - Selecting a name inserts a styled mention into the text flow.
    - Mentioned personas in both the input field and chat history are highlighted with a "black-on-green" style (`bg-accent text-accent-foreground`).
- **Input Logic:**
    - Uses a `contentEditable` interface to allow rich text styling (mentions) in a single layer.
    - Automatic cursor repositioning to the end of the line after selecting a mention.
    - **Layout:** The "Send" button is positioned in a footer row below the text entry to prevent overlapping with long messages.
- **Persona Replies:**
    - If a specific persona is mentioned, only they reply.
    - If no one is mentioned, all personas in the session provide a response.
    - AI responses follow an internal monologue process: Recalling mission -> Consulting knowledge -> Formulating core insight -> Drafting in character.

### 3.4 AI Summarization
- Users can request specific summaries (e.g., "List all marketing ideas" or "What were Sarah's objections?").
- Summaries are generated based on the specific chat history and the user's free-form request.
- Generated summaries can be downloaded as a text file.

## 4. UI/UX Requirements
- **Theme:** A modern, slate-blue/gray palette with lime green (`accent`) highlights.
- **Typography:** "Belleza" for headlines and "Inter" for body text.
- **Layout:**
    - **Personas Tab:** A single unified scrollable area containing the persona list and the "Add with AI" form.
    - **Responsiveness:** Mobile-friendly navigation using a tab bar that transitions to a sidebar-like layout on desktop.
- **Feedback:** Use of toast notifications for errors and confirmations (e.g., "Session Created", "Chat Exported").

## 5. Technical Specifications
- **Framework:** Next.js 15 (App Router).
- **Styling:** Tailwind CSS + ShadCN UI components.
- **AI Engine:** Google Gemini 2.0 Flash via Firebase Genkit.
- **State Management:** React Hooks (useState, useEffect) with persistent `localStorage` synchronization.
- **Icons:** Lucide React.
- **Model Plugin:** `@genkit-ai/google-genai`.

## 6. Future Considerations
- Multi-speaker Text-to-Speech for persona replies.
- Image generation for persona avatars.
- Real-time cloud sync with Firebase Authentication and Firestore.
- Advanced "Debate" modes where personas interact with each other without user intervention.
