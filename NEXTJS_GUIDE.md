# Building LangChain Agents with Next.js

A complete guide to creating AI-powered web applications using LangChain and Next.js.

## 📚 Table of Contents

1. [Why Next.js + LangChain?](#why-nextjs--langchain)
2. [Project Setup](#project-setup)
3. [Basic Agent API Route](#basic-agent-api-route)
4. [Building the Chat Interface](#building-the-chat-interface)
5. [Streaming Responses](#streaming-responses)
6. [Advanced Features](#advanced-features)
7. [Deployment](#deployment)

---

## Why Next.js + LangChain?

### Benefits

✅ **Server-Side AI**: Keep API keys secure on the server  
✅ **API Routes**: Built-in backend for agent logic  
✅ **React Components**: Modern, interactive UI  
✅ **Streaming**: Real-time response streaming  
✅ **Full-Stack**: Frontend + Backend in one project  
✅ **Easy Deployment**: Vercel, Netlify, etc.

### Architecture

```
User Browser (React) ↔ Next.js API Routes ↔ LangChain Agent ↔ AI Model (Gemini)
                                ↓
                         External Tools (Weather, etc.)
```

---

## Project Setup

### Step 1: Create Next.js Project

```bash
# Create new Next.js app
npx create-next-app@latest langchain-nextjs-agent

# Options:
# ✅ TypeScript: Yes
# ✅ ESLint: Yes
# ✅ Tailwind CSS: Yes
# ✅ App Router: Yes
# ❌ src/ directory: No
# ✅ Import alias: Yes (@/*)

# Navigate to project
cd langchain-nextjs-agent
```

### Step 2: Install Dependencies

```bash
# Install LangChain and AI packages
npm install langchain @langchain/google-genai @langchain/core zod

# Install additional utilities
npm install ai
```

### Step 3: Environment Setup

Create `.env.local` file:

```bash
# .env.local
GOOGLE_API_KEY=your_gemini_api_key_here
```

Update `.gitignore`:

```
# .gitignore
.env.local
.env*.local
node_modules/
.next/
```

### Step 4: Project Structure

```
langchain-nextjs-agent/
├── app/
│   ├── api/
│   │   ├── chat/
│   │   │   └── route.ts          # Chat API endpoint
│   │   └── tools/
│   │       └── route.ts          # Tools API endpoint
│   ├── page.tsx                  # Home page with chat UI
│   └── layout.tsx                # Root layout
├── components/
│   ├── ChatInterface.tsx         # Chat component
│   └── MessageList.tsx           # Message display
├── lib/
│   ├── agent.ts                  # Agent configuration
│   └── tools.ts                  # Tool definitions
├── .env.local                    # Environment variables
└── package.json
```

---

## Basic Agent API Route

### Create Agent Configuration

**File: `lib/tools.ts`**

```typescript
import { tool } from "langchain";
import * as z from "zod";

export const getWeather = tool(
  async ({ city }: { city: string }) => {
    try {
      const response = await fetch(
        `https://wttr.in/${encodeURIComponent(city)}?format=j1`,
      );
      const data = await response.json();
      const current = data.current_condition[0];
      const location = data.nearest_area[0];

      return `Weather in ${location.areaName[0].value}, ${location.country[0].value}:
Temperature: ${current.temp_C}°C (${current.temp_F}°F)
Condition: ${current.weatherDesc[0].value}
Humidity: ${current.humidity}%
Wind: ${current.windspeedKmph} km/h`;
    } catch (error) {
      return `Failed to fetch weather for ${city}`;
    }
  },
  {
    name: "get_weather",
    description: "Get current weather for any city",
    schema: z.object({
      city: z.string().describe("City name"),
    }),
  },
);

export const calculator = tool(
  async ({ operation, a, b }: { operation: string; a: number; b: number }) => {
    const ops: Record<string, number | string> = {
      add: a + b,
      subtract: a - b,
      multiply: a * b,
      divide: b !== 0 ? a / b : "Cannot divide by zero",
    };
    return `Result: ${ops[operation]}`;
  },
  {
    name: "calculator",
    description: "Perform basic math operations",
    schema: z.object({
      operation: z.enum(["add", "subtract", "multiply", "divide"]),
      a: z.number(),
      b: z.number(),
    }),
  },
);
```

**File: `lib/agent.ts`**

```typescript
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent } from "langchain";
import { getWeather, calculator } from "./tools";

export function createSmartAgent() {
  const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    apiKey: process.env.GOOGLE_API_KEY!,
    temperature: 0.7,
  });

  const agent = createAgent({
    model: model,
    tools: [getWeather, calculator],
  });

  return agent;
}

export const SYSTEM_PROMPT = `You are a helpful AI assistant with access to tools.

CAPABILITIES:
- Get real-time weather information
- Perform calculations
- Answer general questions

Be friendly, concise, and helpful.`;
```

### Create API Route

**File: `app/api/chat/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { SystemMessage } from "@langchain/core/messages";
import { createSmartAgent, SYSTEM_PROMPT } from "@/lib/agent";

export async function POST(req: NextRequest) {
  try {
    const { message, history = [] } = await req.json();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 },
      );
    }

    // Create agent
    const agent = createSmartAgent();

    // Build messages array
    const messages = [
      new SystemMessage(SYSTEM_PROMPT),
      ...history,
      { role: "user", content: message },
    ];

    // Get response
    const result = await agent.invoke({ messages });
    const finalMessage = result.messages[result.messages.length - 1];

    return NextResponse.json({
      success: true,
      response: finalMessage.content,
      toolsUsed: result.messages
        .filter((msg: any) => msg.tool_calls?.length > 0)
        .flatMap((msg: any) => msg.tool_calls.map((tc: any) => tc.name)),
    });
  } catch (error: any) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
```

---

## Building the Chat Interface

### Chat Component

**File: `components/ChatInterface.tsx`**

```typescript
"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
  toolsUsed?: string[];
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setLoading(true);

    // Add user message
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          history: messages,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.response,
            toolsUsed: data.toolsUsed,
          },
        ]);
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Error: ${error.message}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto p-4">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6 rounded-t-lg">
        <h1 className="text-2xl font-bold">🤖 Smart AI Assistant</h1>
        <p className="text-sm opacity-90">
          Powered by LangChain & Google Gemini
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-gray-50 p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-500 mt-10">
            <p className="text-lg mb-2">👋 Hello! How can I help you today?</p>
            <div className="text-sm space-y-1">
              <p>Try asking:</p>
              <p>"What's the weather in Tokyo?"</p>
              <p>"Calculate 25 times 4"</p>
            </div>
          </div>
        )}

        {messages.map((msg, index) => (
          <div
            key={index}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] rounded-lg p-4 ${
                msg.role === "user"
                  ? "bg-blue-500 text-white"
                  : "bg-white border border-gray-200"
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
              {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                <div className="mt-2 text-xs opacity-75">
                  🔧 Tools: {msg.toolsUsed.join(", ")}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="bg-white border-t p-4">
        <div className="flex space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {loading ? "..." : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}
```

### Main Page

**File: `app/page.tsx`**

```typescript
import ChatInterface from "@/components/ChatInterface";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200">
      <ChatInterface />
    </main>
  );
}
```

### Update Layout

**File: `app/layout.tsx`**

```typescript
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AI Chat Assistant",
  description: "LangChain powered AI assistant with Next.js",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
```

---

## Streaming Responses

For real-time, streaming responses (like ChatGPT):

**File: `app/api/chat/stream/route.ts`**

```typescript
import { NextRequest } from "next/server";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { SystemMessage } from "@langchain/core/messages";
import { SYSTEM_PROMPT } from "@/lib/agent";

export async function POST(req: NextRequest) {
  const { message, history = [] } = await req.json();

  // Create streaming model
  const model = new ChatGoogleGenerativeAI({
    model: "gemini-2.5-flash",
    apiKey: process.env.GOOGLE_API_KEY!,
    streaming: true,
  });

  const messages = [
    new SystemMessage(SYSTEM_PROMPT),
    ...history,
    { role: "user", content: message },
  ];

  // Create a readable stream
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const response = await model.stream(messages);

        for await (const chunk of response) {
          const text = chunk.content;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ text })}\n\n`),
          );
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (error: any) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ error: error.message })}\n\n`,
          ),
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
```

**Update ChatInterface for Streaming:**

```typescript
const sendMessageStreaming = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!input.trim() || loading) return;

  const userMessage = input.trim();
  setInput("");
  setLoading(true);

  setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

  // Add empty assistant message
  const assistantIndex = messages.length + 1;
  setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

  try {
    const response = await fetch("/api/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMessage, history: messages }),
    });

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader!.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split("\n");

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") break;

          try {
            const parsed = JSON.parse(data);
            if (parsed.text) {
              setMessages((prev) => {
                const newMessages = [...prev];
                newMessages[assistantIndex].content += parsed.text;
                return newMessages;
              });
            }
          } catch (e) {}
        }
      }
    }
  } catch (error: any) {
    console.error("Streaming error:", error);
  } finally {
    setLoading(false);
  }
};
```

---

## Advanced Features

### 1. **Session Management**

**File: `lib/session.ts`**

```typescript
interface Session {
  id: string;
  messages: any[];
  createdAt: Date;
  lastActive: Date;
}

class SessionManager {
  private sessions = new Map<string, Session>();

  createSession(): string {
    const id = Math.random().toString(36).substring(7);
    this.sessions.set(id, {
      id,
      messages: [],
      createdAt: new Date(),
      lastActive: new Date(),
    });
    return id;
  }

  getSession(id: string): Session | undefined {
    return this.sessions.get(id);
  }

  updateSession(id: string, messages: any[]) {
    const session = this.sessions.get(id);
    if (session) {
      session.messages = messages;
      session.lastActive = new Date();
    }
  }

  cleanup(maxAgeHours = 24) {
    const now = new Date();
    for (const [id, session] of this.sessions) {
      const age =
        (now.getTime() - session.lastActive.getTime()) / (1000 * 60 * 60);
      if (age > maxAgeHours) {
        this.sessions.delete(id);
      }
    }
  }
}

export const sessionManager = new SessionManager();
```

### 2. **Multiple Agents**

```typescript
// lib/agents.ts
export const weatherAgent = createAgent({
  model: model,
  tools: [getWeather],
});

export const mathAgent = createAgent({
  model: model,
  tools: [calculator],
});

export const generalAgent = createAgent({
  model: model,
  tools: [getWeather, calculator, getTime],
});

// Route agent based on user intent
export function routeToAgent(message: string) {
  if (message.toLowerCase().includes("weather")) {
    return weatherAgent;
  } else if (message.match(/\d+/)) {
    return mathAgent;
  }
  return generalAgent;
}
```

### 3. **Rate Limiting**

```typescript
// middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function middleware(request: NextRequest) {
  const ip = request.ip || "unknown";
  const now = Date.now();
  const limit = 10; // requests per minute
  const windowMs = 60000; // 1 minute

  const userLimit = rateLimitMap.get(ip);

  if (!userLimit || now > userLimit.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + windowMs });
    return NextResponse.next();
  }

  if (userLimit.count >= limit) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  userLimit.count++;
  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
```

### 4. **File Upload for Context**

```typescript
// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file") as File;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const text = await file.text();

  // Store for context
  return NextResponse.json({
    success: true,
    content: text,
    filename: file.name,
  });
}
```

---

## Deployment

### Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel

# Add environment variables in Vercel dashboard:
# Settings → Environment Variables → Add:
# GOOGLE_API_KEY = your_api_key
```

### Deploy to Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login
netlify login

# Deploy
netlify deploy --prod

# Set environment variables:
# Site settings → Environment variables → Add variable
```

### Environment Variables

Make sure to add to your deployment platform:

```
GOOGLE_API_KEY=your_gemini_api_key
NODE_ENV=production
```

---

## Complete Example Commands

```bash
# 1. Create project
npx create-next-app@latest langchain-nextjs-agent

# 2. Install dependencies
cd langchain-nextjs-agent
npm install langchain @langchain/google-genai @langchain/core zod

# 3. Create .env.local
echo "GOOGLE_API_KEY=your_key_here" > .env.local

# 4. Run development server
npm run dev

# 5. Open browser
# http://localhost:3000
```

---

## Testing Your Application

### Test Queries

1. **Weather**: "What's the weather in Paris?"
2. **Math**: "Calculate 156 divided by 12"
3. **Multiple Tools**: "What's the weather in Tokyo and what's 50 times 3?"
4. **Conversation**:
   - "My name is Alex"
   - "What's my name?"

---

## 🎯 Next Steps

1. **Add more tools**: News, stocks, translations
2. **Improve UI**: Add dark mode, themes
3. **Voice input**: Web Speech API
4. **Export chats**: Download conversation history
5. **User authentication**: NextAuth.js
6. **Database**: Store conversations in PostgreSQL/MongoDB

---

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [LangChain.js Docs](https://js.langchain.com/)
- [Vercel Deployment](https://vercel.com/docs)
- [Tailwind CSS](https://tailwindcss.com/)

**Happy Building! 🚀**
