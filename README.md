# Personalized RAG Assistant

A full-stack AI-powered conversational assistant built using Java, Spring Boot, Spring AI, and Retrieval-Augmented Generation (RAG). The application combines document-based knowledge retrieval with personalized memory to provide context-aware responses across conversations.

## Key Features

- **JWT Authentication:** Secure user registration and login.
- **AI Conversations:** Chat with Google Gemini LLM through a Spring Boot backend.
- **Retrieval-Augmented Generation:** Retrieve relevant document context using vector similarity search.
- **Document Processing:** Extract and process uploaded documents using Apache Tika and PDFBox.
- **Vector Search:** Store and retrieve document embeddings using PostgreSQL and pgvector.
- **Personalized Memory:** Extract, store, and retrieve relevant user-specific memories.
- **Conversation Management:** Create, rename, delete, and maintain chat history.
- **User Data Isolation:** Keep conversations and memories scoped to authenticated users.


## Application Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="screenshots/01-login.png" width="100%" alt="Login and Registration"/>
      <p align="center"><b>Login & Registration</b></p>
    </td>
    <td width="50%">
      <img src="screenshots/02-chat.png" width="100%" alt="AI Chat Interface"/>
      <p align="center"><b>AI Chat Interface</b></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="screenshots/03-conversation.png" width="100%" alt="Conversation History"/>
      <p align="center"><b>Conversation History</b></p>
    </td>
    <td width="50%">
      <img src="screenshots/04-conversation-response.png" width="100%" alt="Conversation with RAG"/>
      <p align="center"><b>Conversation with RAG</b></p>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="screenshots/05-memory.png" width="70%" alt="Memory Management"/>
      <p align="center"><b>Memory Management</b></p>
    </td>
  </tr>
</table>

## Technology Stack

### Backend
- Java 21
- Spring Boot 4
- Spring AI
- Spring Security
- Spring Data JPA
- JWT Authentication
- Maven

### Frontend
- Next.js
- React
- TypeScript
- Material UI
- Zustand
- Axios

### AI and RAG
- Google Gemini — Chat model
- Gemini Embedding Model
- Apache Tika
- Apache PDFBox

### Database and Infrastructure
- PostgreSQL
- pgvector
- AWS RDS
- AWS EC2
- Nginx
- Ubuntu Linux
- systemd

## System Architecture

The application follows a frontend-backend architecture.

- The Next.js frontend communicates with Spring Boot REST APIs.
- Spring Security validates JWT tokens and protects authenticated endpoints.
- Spring AI integrates Gemini for chat generation and embeddings.
- PostgreSQL stores application data, conversations, and memories.
- pgvector enables similarity-based retrieval of relevant document and memory embeddings.
- AWS EC2 hosts the Spring Boot application.
- AWS RDS hosts the PostgreSQL database.
- Nginx acts as a reverse proxy for incoming HTTP requests.

## RAG Workflow

1. A user uploads a document.
2. Apache Tika/PDFBox extracts its text.
3. The extracted content is divided into smaller chunks.
4. Gemini generates embeddings for the document chunks.
5. Embeddings are stored in PostgreSQL using pgvector.
6. When the user asks a question, the application generates a query embedding.
7. Relevant document chunks are retrieved using vector similarity search.
8. Retrieved context is provided to Gemini to generate a context-aware response.
9. User can update preference for getting detailed or brief answers. The model responds back with the selected preferences.

## Personalized Memory Workflow

1. Conversations provide input for memory extraction.
2. Relevant user-specific information is extracted and stored.
3. Memories are assigned importance scores.
4. Relevant memories are retrieved for subsequent conversations.
5. Retrieved memories provide additional context to the AI response.

## Deployment Architecture

- **Frontend:** Can be run locally or deployed separately.
- **Backend:** Spring Boot executable JAR running on AWS EC2.
- **Database:** PostgreSQL with pgvector on AWS RDS.
- **Reverse Proxy:** Nginx.
- **Process Management:** systemd.

## Local Setup

### Prerequisites

- Java 21
- Maven
- Node.js and npm
- PostgreSQL with pgvector
- Google Gemini API key
- Google Cloud project key associated with the gemini api key

### Backend Configuration

Configure the required environment variables:

- `DB_URL`
- `DB_USERNAME`
- `DB_PASSWORD`
- `JWT_SECRET`
- `GEMINI_API_KEY`
- `SERVER_PORT`

Run the backend using your IDE or Maven.

### Frontend Configuration

Create a `.env.local` file inside the frontend directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api
```

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`.

## Future Improvements

- Domain-based HTTPS deployment.
- Cloud-based document storage.
- Additional retrieval and response evaluation.

## Author

**Ujwal Garg**

Java Backend Developer | Spring Boot | AI / RAG

