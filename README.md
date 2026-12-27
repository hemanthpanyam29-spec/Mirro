# Mirro – Real-Time Collaborative Whiteboard

## Overview

Mirro is a web-based collaborative whiteboard that allows users to create and organize ideas on a shared canvas. Multiple users can work on the same board, with changes synchronized in real time.

## Features

- Interactive whiteboard canvas
- Create, edit, move, and delete sticky notes
- Add text elements
- Create and manage frames
- Add rectangle and ellipse shapes
- Move and resize canvas objects
- Create connectors between objects
- Pan and zoom the canvas
- Real-time collaboration using Yjs
- Backend REST APIs using Spring Boot
- MySQL database persistence
- Session-based access with role tokens

## Technology Stack

**Frontend**
- React
- JavaScript
- Vite
- CSS

**Backend**
- Java
- Spring Boot
- Spring Data JPA
- REST APIs

**Real-Time Collaboration**
- Yjs
- y-websocket
- WebSocket

**Database**
- MySQL

**Tools**
- Visual Studio Code
- Git
- GitHub
- Maven
- Node.js and npm

## Project Structure

```text
Mirro/
├── frontend/
│   ├── src/
│   └── package.json
├── backend/
│   ├── src/
│   └── pom.xml
├── collaboration-server/
│   ├── server.js
│   └── package.json
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the project:

- Node.js and npm
- Java JDK 21
- MySQL Server
- Git
- Visual Studio Code

## Setup and Installation

### 1. Clone the Repository

```bash
git clone https://github.com/hemanthpanyam29-spec/Mirro.git
cd Mirro
```

### 2. Configure MySQL

Start MySQL and create the database:

```sql
CREATE DATABASE mirro;
```

Configure the database credentials using environment variables. In PowerShell:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3306/mirro"
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
```

Replace the placeholder with your local MySQL password. Do not commit database passwords or other secrets to GitHub.

### 3. Start the Spring Boot Backend

Open a terminal:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Backend URL:

`http://localhost:8082`

### 4. Start the Collaboration Server

Open another terminal:

```powershell
cd collaboration-server
npm.cmd install
$env:HOST = "localhost"
$env:PORT = "1234"
npx.cmd y-websocket
```

The collaboration server uses WebSocket communication for real-time synchronization.

### 5. Start the React Frontend

Open another terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open the frontend in your browser:

`http://localhost:5173`

## Application Architecture

Mirro uses three main services:

1. **React Frontend:** Provides the interactive whiteboard interface and canvas operations.
2. **Spring Boot Backend:** Handles REST API requests, session access, and database persistence.
3. **Yjs Collaboration Server:** Synchronizes shared document changes between connected users.

MySQL stores board objects so saved content can be loaded again.

## Testing

The application has been tested for:

- Starting the React frontend.
- Connecting to the Spring Boot backend.
- Connecting to the Yjs WebSocket server.
- Synchronizing board changes between two browser windows.
- Saving board objects in MySQL.
- Retaining saved notes after a backend restart and page refresh.

## Future Enhancements

- AI-powered sticky-note clustering
- Automatic diagram generation from text
- AI-generated board summaries and action items
- User presence and live cursors
- Comments and mentions
- Version history and undo/redo improvements
- Offline editing and synchronization improvements

## GitHub Repository

[https://github.com/hemanthpanyam29-spec/Mirro](https://github.com/hemanthpanyam29-spec/Mirro)

## Author

**Panyam Hemanth Kumar**