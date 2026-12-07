# Luma | AI Content Workspace

Luma is a full-stack AI-powered content workspace that helps users create, edit, save, and export polished written content.

The application combines a modern web interface with Google Gemini for AI text generation, MongoDB Atlas for persistent user data, and secure account authentication.

## Features

### AI Content Generation
Users can generate different types of content, including:

- LinkedIn posts
- Emails
- Blog sections
- Product descriptions
- Social media captions

Users can customize each generation by selecting:

- Professional, friendly, casual, or persuasive tone
- Short, medium, or long output length

### User Accounts

Luma includes a complete authentication system with:

- Account registration
- Secure login and logout
- Hashed password storage
- Private user sessions
- Individual user workspaces

Each account has its own generation history, saved drafts, and writing preferences.

### AI Editor

Generated content appears in an editable writing workspace where users can:

- Edit AI-generated text
- Copy content
- Regenerate a draft
- Save favorite drafts
- Export content as a text file
- View the current word count

### Personal Content Library

Luma provides two personal content areas:

**History**
- Displays previous AI generations
- Reopens existing drafts
- Allows individual drafts to be deleted
- Allows generation history to be cleared

**Saved**
- Stores favorite drafts
- Keeps saved content connected to the logged-in account
- Allows drafts to be removed from favorites

### Writing Preferences

Users can save default preferences for:

- Tone
- Content length

These preferences are stored with the user's account.

## Tech Stack

### Frontend

- HTML5
- CSS3
- Vanilla JavaScript

### Backend

- Node.js
- Express.js

### Database

- MongoDB Atlas
- MongoDB Node.js Driver

### Artificial Intelligence

- Google Gemini API
- Google Gen AI JavaScript SDK

### Authentication & Security

- bcryptjs for password hashing
- JSON Web Tokens for authenticated sessions
- HTTP-only authentication cookies
- Environment variables for private credentials
- Server-side API key usage

## Application Structure

```text
uneeq-ai-workspace/
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── README.md
└── server.js