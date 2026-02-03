# LangChain Agent with Google Gemini

A simple LangChain agent that uses Google's Gemini AI model with custom tools to answer questions.

## 📋 Table of Contents

- [Overview](#overview)
- [Installation](#installation)
- [Getting Your API Key](#getting-your-api-key)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Running the Code](#running-the-code)
- [Available Gemini Models](#available-gemini-models)
- [Code Explanation](#code-explanation)

## 🎯 Overview

This project demonstrates how to create an AI agent using LangChain that can:

- Use Google's Gemini 2.5 Flash model (free tier)
- Call custom tools/functions to perform actions
- Process natural language queries
- Return intelligent responses

## 📦 Installation

1. **Initialize the project** (if not already done):

```bash
npm init -y
```

2. **Install required dependencies**:

```bash
npm install @langchain/google-genai langchain @langchain/core zod
```

3. **Set up your project**:
   Make sure your `package.json` includes `"type": "module"` to use ES modules:

```json
{
  "type": "module",
  "dependencies": {
    "@langchain/google-genai": "^2.1.14",
    "langchain": "^1.2.16",
    "@langchain/core": "^1.1.18",
    "zod": "^4.3.6"
  }
}
```

## 🔑 Getting Your API Key

### Step 1: Visit Google AI Studio

Go to [Google AI Studio](https://aistudio.google.com/apikey)

### Step 2: Sign in

Log in with your Google account

### Step 3: Create API Key

- Click **"Create API Key"**
- Give it a name (optional)
- Copy the API key immediately (you won't see it again)

### Step 4: Add to Your Code

Replace `YOUR_API_KEY_HERE` in the code with your actual API key:

```javascript
const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: "YOUR_API_KEY_HERE", // Replace with your actual key
});
```

### Security Best Practice

For production, use environment variables:

```javascript
// Create a .env file
GOOGLE_API_KEY = your_actual_api_key_here;

// In your code
apiKey: process.env.GOOGLE_API_KEY;
```

## 📁 Project Structure

```
langChain/
├── index.js          # Main application file
├── test-api.js       # API testing script
├── package.json      # Project dependencies
└── README.md         # This file
```

## 🔧 How It Works

### 1. **Agent Architecture**

```
User Question → Agent → AI Model → Tool Selection → Tool Execution → Final Answer
```

### 2. **Components**

#### **Tools**

Tools are functions the AI can call to perform specific tasks. In this example:

```javascript
const getWeather = tool(({ city }) => `It's always sunny in ${city}!`, {
  name: "get_weather",
  description: "Get the weather for a given city",
  schema: z.object({ city: z.string() }),
});
```

- **Function**: Takes a city name and returns weather info
- **Name**: Identifier for the tool ("get_weather")
- **Description**: Tells the AI when to use this tool
- **Schema**: Defines the input structure using Zod validation

#### **AI Model**

```javascript
const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: "YOUR_API_KEY",
});
```

- Uses Google's Gemini 2.5 Flash (free tier)
- Processes natural language
- Decides which tools to call

#### **Agent**

```javascript
const agent = createAgent({
  model: model,
  tools: [getWeather],
});
```

- Combines the AI model with available tools
- Orchestrates the conversation flow
- Handles tool calling and responses

### 3. **Execution Flow**

1. **User sends a question**: "What's the weather in Tokyo?"

2. **Agent analyzes the question**: Determines it needs weather information

3. **AI decides to use a tool**: Selects the `get_weather` tool

4. **Tool is called**: Executes `getWeather({ city: "Tokyo" })`

5. **Tool returns data**: "It's always sunny in Tokyo!"

6. **AI generates final response**: Uses the tool result to answer the user

## ▶️ Running the Code

### Run the main application:

```bash
node index.js
```

### Expected Output:

```javascript
{
  messages: [
    HumanMessage { content: "What's the weather in Tokyo?" },
    AIMessage {
      content: [Function call to get_weather],
      tool_calls: [{ name: "get_weather", args: { city: "Tokyo" } }]
    },
    ToolMessage {
      content: "It's always sunny in Tokyo!",
      name: "get_weather"
    },
    AIMessage {
      content: "The weather in Tokyo is always sunny!"
    }
  ]
}
```

### Test the API connection:

```bash
node test-api.js
```

## 🤖 Available Gemini Models

Based on Google AI Studio, here are the free models you can use:

| Model                | Description           | Free Tier             |
| -------------------- | --------------------- | --------------------- |
| **gemini-2.5-flash** | Latest, fastest model | ✅ Free (recommended) |
| **gemini-1.5-flash** | Previous fast model   | ✅ Free               |
| **gemini-1.5-pro**   | More powerful, slower | ⚠️ Limited free tier  |

### Changing Models

Simply update the model name in `index.js`:

```javascript
const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash", // Change this
  apiKey: "YOUR_API_KEY",
});
```

## 💻 Code Explanation

### Full `index.js` Breakdown

```javascript
// Import Zod for schema validation
import * as z from "zod";

// Import LangChain components
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent, tool } from "langchain";

// Define a custom tool the AI can use
const getWeather = tool(
  // The actual function that gets executed
  ({ city }) => `It's always sunny in ${city}!`,
  {
    // Tool configuration
    name: "get_weather", // Name AI uses to identify tool
    description: "Get the weather for a given city", // Helps AI know when to use it
    schema: z.object({
      // Input validation
      city: z.string(), // Expects a city string
    }),
  },
);

// Create the AI model instance
const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash", // Which Gemini model to use
  apiKey: "YOUR_API_KEY", // Your Google AI API key
});

// Create the agent with the model and tools
const agent = createAgent({
  model: model, // The AI brain
  tools: [getWeather], // Available tools (can add more)
});

// Invoke the agent with a question
console.log(
  await agent.invoke({
    messages: [
      {
        role: "user",
        content: "What's the weather in Tokyo?",
      },
    ],
  }),
);
```

### Key Concepts

#### **1. Tool Definition**

Tools extend the AI's capabilities beyond text generation:

- Can fetch data from APIs
- Perform calculations
- Access databases
- Call external services

#### **2. Schema Validation (Zod)**

Ensures the AI provides correct input format:

```javascript
z.object({
  city: z.string(), // Must be a string
  temperature: z.number(), // Must be a number
  units: z.enum(["C", "F"]), // Must be "C" or "F"
});
```

#### **3. Message Flow**

The agent maintains a conversation with these message types:

- **HumanMessage**: User's input
- **AIMessage**: AI's responses (including tool calls)
- **ToolMessage**: Results from tool execution

#### **4. Agent Invocation**

```javascript
await agent.invoke({
  messages: [...]  // Array of conversation messages
})
```

Returns the complete message history including all tool calls and responses.

## 🎓 Learning Resources

- [LangChain Documentation](https://js.langchain.com/docs/)
- [Google AI Studio](https://aistudio.google.com/)
- [Zod Documentation](https://zod.dev/)
- [Google Gemini API Docs](https://ai.google.dev/docs)

## 🚀 Next Steps

### Add More Tools

Create additional tools for different capabilities:

```javascript
const calculator = tool(
  ({ operation, a, b }) => {
    if (operation === "add") return a + b;
    if (operation === "multiply") return a * b;
    return "Unknown operation";
  },
  {
    name: "calculator",
    description: "Perform basic math operations",
    schema: z.object({
      operation: z.enum(["add", "multiply"]),
      a: z.number(),
      b: z.number(),
    }),
  },
);
```

### Use Environment Variables

```bash
# Install dotenv
npm install dotenv

# Create .env file
echo GOOGLE_API_KEY=your_key_here > .env

# Update code
import 'dotenv/config';
const model = new ChatGoogleGenerativeAI({
  apiKey: process.env.GOOGLE_API_KEY,
});
```

### Add Error Handling

```javascript
try {
  const result = await agent.invoke({
    messages: [{ role: "user", content: "Question?" }],
  });
  console.log(result);
} catch (error) {
  console.error("Error:", error.message);
}
```

## 📝 License

MIT - Feel free to use this code for learning and projects!

---

**Need Help?** Check the [LangChain Discord](https://discord.gg/langchain) or [GitHub Issues](https://github.com/langchain-ai/langchainjs/issues)
