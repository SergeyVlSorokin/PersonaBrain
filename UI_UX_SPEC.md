# PersonaBrain UI/UX Specification

## 1. Design Philosophy
PersonaBrain follows a "Focus & Flow" design philosophy. The interface is intentionally clean to minimize cognitive load during brainstorming, while using vibrant accents to highlight key AI interactions.

## 2. Visual Identity

### 2.1 Color Palette
The application uses a neutral, sophisticated base with high-contrast accents:
- **Primary (Backgrounds/Sidebars):** Slate-blue/Gray (`hsl(220 15% 35%)`). This provides a professional, stable environment for deep work.
- **Accent (Interactions):** Lime Green (`hsl(84 70% 50%)`). Used for focus states, primary actions, and "mentions."
- **Typography:**
    - Primary Text: Dark Gray (`hsl(0 0% 15%)`).
    - Secondary/Muted: Medium Gray (`hsl(0 0% 40%)`).

### 2.2 Typography
- **Headlines:** "Belleza" – A high-contrast sans-serif that adds a touch of personality and distinction to session titles and section headers.
- **Body/UI:** "Inter" – A highly readable sans-serif optimized for clarity in chat interfaces and dense persona descriptions.

## 3. Layout and Navigation

### 3.1 Global Navigation
- **Header:** Sticky top bar containing the "PersonaBrain" logo and the current session name.
- **Session Sidebar (Desktop):** Tabs are arranged vertically on the left to maximize vertical space for chat and persona lists.
- **Session Tabs (Mobile):** Tabs transition to a horizontal scrollable bar at the top of the content area.

### 3.2 Specific Views

#### Dashboard
- Card-based layout with a 3-column grid on desktop.
- Prominent "Create New Session" action.
- Real-time search filter for session discovery.

#### Personas Tab (Unified View)
- **Structure:** A single, continuous scrollable area.
- **Logic:** "Current Personas" and "Add with AI" are housed in the same vertical flow to prevent "double scrollbar" confusion and ensure a smooth mobile experience.
- **Cards:** Personas are represented by high-depth cards featuring initial-based avatars with stable hashed background colors.

#### Chat Interface
- **Feed:** Takes up the maximum available height.
- **Input Area:** Fixed to the bottom.
- **Footer Logic:** The "Send" button is positioned in a dedicated footer row alongside help text ("Press Enter to send..."). This prevents the button from obscuring text during long multi-line entries.

## 4. Specialized Interaction Patterns

### 4.1 Mention System
- **Trigger:** Typing `@` opens a popover list of available personas.
- **Visual Style:** Mentions in both the input field and the chat history are styled with `bg-accent text-accent-foreground` (Black text on Lime Green background) for instant visibility.
- **Logic:** Selecting a mention automatically repositions the cursor to the end of the inserted name plus a space, ensuring zero-friction typing.

### 4.2 ContentEditable Input
- The chat input uses a custom `contentEditable` implementation to allow rich-text styling (highlighted spans for mentions) within a single layer, avoiding the complexities of overlaying elements on a standard textarea.

## 5. Accessibility & Feedback
- **Toasts:** Error messages and confirmations (e.g., "Session Created", "Chat Exported") appear in the bottom-right corner.
- **Interactive States:** All buttons and tabs feature clear hover/active states using the lime green accent.
- **Responsiveness:** Fluid grid and flexbox layouts ensure the app is fully functional from mobile phones to ultra-wide monitors.