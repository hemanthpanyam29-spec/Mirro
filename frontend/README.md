# Mirro – Real-Time Collaborative Whiteboard with AI Facilitation

## Overview

Mirro is a real-time collaborative whiteboard application designed for brainstorming, team retrospectives, system design sessions, and visual collaboration.

It provides an infinite canvas where multiple users can create and edit sticky notes, text, shapes, frames, and connectors simultaneously.

Mirro uses Conflict-free Replicated Data Types (CRDTs) through Yjs to synchronize changes between users, support collaborative editing, and merge concurrent changes.

The application also aims to provide an AI facilitator that organizes ideas, converts text prompts into editable diagrams, and summarizes collaborative sessions with actionable tasks.

## Key Features

### 1. Collaborative Whiteboard

- Create, edit, move, and delete sticky notes.
- Add and edit text elements.
- Create rectangles and ellipses.
- Move and resize shapes.
- Create, edit, move, resize, and recolor frames.
- Create and move connectors between objects.
- Select individual and multiple objects.
- Delete selected objects.
- Pan and zoom across the canvas.
- Real-time synchronization across multiple browser windows.

### 2. Real-Time Collaboration

- Shared board state using Yjs.
- WebSocket-based communication.
- Synchronization between connected users.
- Collaborative updates through a shared CRDT document.

### 3. Data Persistence

- Store board objects in MySQL.
- Retrieve saved board objects through REST APIs.
- Update and delete board objects.
- Preserve saved objects after browser refresh and server restart.

### 4. AI Facilitator

The AI facilitator is designed to provide three major capabilities.

#### AI Sticky Note Clustering

- Analyze selected sticky notes.
- Identify related ideas.
- Group similar notes into meaningful themes.
- Generate labels for each group.
- Place organized groups directly on the canvas.

#### Text-to-Diagram Generation

Users can enter natural-language prompts such as:

"Draw the architecture of a URL shortener."

The AI facilitator generates:

- Editable rectangles and other shapes.
- Text labels.
- Connectors between components.
- Structured diagrams directly on the canvas.

#### AI Board Summary

- Analyze board content.
- Generate a concise session summary.
- Identify important discussion points.
- Extract decisions and action items.
- Present actionable tasks.

AI operations are intended to run asynchronously, display progress, and publish generated results through the shared CRDT document so that all connected users receive the changes.

## Technology Stack

### Frontend
- React.js
- JavaScript
- HTML
- CSS
- Vite

### Backend
- Java
- Spring Boot
- REST APIs

### Database
- MySQL

### Real-Time Collaboration
- Yjs
- y-websocket
- WebSocket

### AI Integration
- AI provider integration
- Asynchronous AI processing
- AI-generated board objects

## Application Architecture

Mirro follows a multi-service architecture.

```text
             Multiple Users
                    |
                    v
             React Frontend
              /          \
             v            v
       REST API        WebSocket
             |            |
             v            v
       Spring Boot     Yjs Sync Server
             |            |
             v            v
          MySQL       Shared CRDT State
                          |
                          v
                    All Connected Users


             AI Facilitation Flow

              React Frontend
                    |
                    v
               Spring Boot
                    |
                    v
              Async Job Queue
                    |
                    v
                 AI Worker
                    |
                    v
                AI Provider
                    |
                    v
             Generated Objects
                    |
                    v
                Yjs CRDT
                    |
                    v
             Shared Whiteboard
```

### Architecture Components

**React Frontend**

Provides the interactive whiteboard interface and manages user interactions, object manipulation, and collaborative updates.

**Spring Boot Backend**

Provides REST APIs for board management, object operations, authentication, permissions, and AI job management.

**Yjs Collaboration Server**

Maintains shared collaborative document state and synchronizes changes between connected users through WebSocket communication.

**MySQL Database**

Stores persistent application data, including users, workspaces, boards, and board objects.

**AI Worker**

Processes AI requests asynchronously and generates structured board content such as themes, diagrams, summaries, and action items.

## Project Structure

```text
Mirro/
│
├── README.md
│
├── frontend/
│   └── src/
│       ├── App.jsx
│       └── App.css
│
└── collaboration-server/
    ├── server.js
    ├── package.json
    └── node_modules/

Backend:
E:\sts_software\backend
```

## Running the Application

### 1. Start MySQL

Ensure the MySQL service is running and the database configured for the Spring Boot backend exists.

### 2. Start the Spring Boot Backend

Open the backend project in Spring Tool Suite or your configured Java IDE.

Project location:

```text
E:\sts_software\backend
```

Run the Spring Boot application.

Backend API:

```text
http://localhost:8082/api/boards
```

### 3. Start the Yjs Collaboration Server

Open PowerShell:

```powershell
cd E:\Mirro\collaboration-server
node server.js
```

WebSocket endpoint:

```text
ws://localhost:1234
```

### 4. Start the React Frontend

Open another terminal:

```powershell
cd E:\Mirro\frontend
npm.cmd run dev
```

Open the application:

```text
http://localhost:5173
```

## Automated Evaluation API Contract

The following endpoints are required for automated evaluation. They must be enabled using an environment flag in the deployment.

### Create Evaluation Session

**Endpoint**

`POST /api/eval/session`

Creates a board and four users with different permission levels.

Expected response:

```json
{
  "board_id": "board-id",
  "owner_token": "owner-token",
  "editor_token": "editor-token",
  "commenter_token": "commenter-token",
  "viewer_token": "viewer-token"
}
```

### Get Board Objects

**Endpoint**

`GET /api/boards/{board_id}/objects`

Returns all objects belonging to a board.

Expected response:

```json
{
  "objects": [
    {
      "id": "object-id",
      "type": "sticky",
      "x": 100,
      "y": 100,
      "w": 200,
      "h": 150,
      "text": "Example idea"
    }
  ]
}
```

### Create Board Object

**Endpoint**

`POST /api/boards/{board_id}/objects`

Request body:

```json
{
  "type": "sticky",
  "x": 100,
  "y": 100,
  "w": 200,
  "h": 150,
  "text": "Example idea"
}
```

Supported object types:

- sticky
- rect
- ellipse
- text
- connector
- frame

Expected response:

```json
{
  "id": "object-id"
}
```

### Update Board Object

**Endpoint**

`PATCH /api/boards/{board_id}/objects/{id}`

Updates the specified board object.

### Authorization

Evaluation API requests use:

```text
Authorization: Bearer <token>
```

All evaluation API object mutations must update the same CRDT document used by the canvas so that connected browsers receive changes in real time.

**Important:** These endpoints are part of the required evaluation contract; their implementation and automated-test compatibility must be verified before submission.

## Security and Permissions

The application is designed to support four workspace roles:

| Role | Permissions |
|---|---|
| Owner | Full workspace and board control |
| Editor | Create and modify board content |
| Commenter | Add comments and mentions |
| Viewer | Read-only board access |

Permissions must be enforced on the server rather than relying only on frontend restrictions.

## Testing and Verification

The current prototype has been tested for:

- Creating and editing sticky notes.
- Adding and editing text elements.
- Creating, moving, and resizing shapes.
- Creating and editing frames.
- Changing frame colors.
- Creating and moving connectors.
- Selecting individual and multiple objects.
- Real-time synchronization between two browser windows.
- Deleting objects.
- Preserving saved objects after refreshing the browser.
- Preserving saved objects after restarting the servers.

Additional assignment validation is required for authentication, permissions, offline synchronization, concurrent editing at scale, version history, comments, and AI operations.

## Future Development and Evaluation Goals

- User authentication and authorization.
- Workspaces, boards, and share links.
- Owner, editor, commenter, and viewer permissions.
- Live cursors and user presence.
- Offline editing and conflict-free merging.
- Undo and redo per user.
- Snapshot compaction and version history.
- Restore previous board versions.
- Comments, mentions, and notifications.
- AI sticky-note clustering.
- Natural-language text-to-diagram generation.
- AI board summaries and action items.
- Asynchronous AI processing with progress updates.
- Support for 10 or more concurrent editors.
- Efficient loading of boards containing 2,000 objects.

## Conclusion

Mirro aims to provide a collaborative workspace that combines real-time editing, persistent storage, and AI-powered facilitation.

By integrating React, Spring Boot, MySQL, Yjs, WebSocket communication, and AI processing, Mirro is designed to help teams brainstorm, organize ideas, create system diagrams, and turn discussions into actionable outcomes.