# Chat Bot App

## Current State
New project with empty Motoko backend and no frontend implementation.

## Requested Changes (Diff)

### Add
- Chat interface with message history display
- User message bubbles and bot response bubbles
- Text input field and send button
- Sample bot responses simulating a helpful assistant
- Message timestamps
- Typing indicator animation
- Clean, professional UI

### Modify
- Backend to store chat messages and provide bot response logic

### Remove
- Nothing (new project)

## Implementation Plan
1. Backend: Store messages (user + bot), expose sendMessage endpoint that returns a bot reply from a set of sample responses
2. Frontend: Chat layout with message history, input bar, send button, typing indicator, auto-scroll to latest message
