# Building a Real-World LangChain Agent - Complete Guide

A comprehensive guide to building production-ready AI agents with LangChain and Google Gemini.

## 📚 Table of Contents

1. [Building a Real-World Agent](#1-building-a-real-world-agent)
2. [System Prompts for Better Behavior](#2-system-prompts-for-better-agent-behavior)
3. [Tools with External Data Integration](#3-tools-with-external-data-integration)
4. [Model Configuration](#4-model-configuration-for-consistent-responses)
5. [Structured Output](#5-structured-output-for-predictable-results)
6. [Conversational Memory](#6-conversational-memory-for-chat-like-interactions)
7. [Running the Complete Agent](#7-create-and-run-the-complete-agent)

---

## 1. Building a Real-World Agent

### What is an AI Agent?

An AI agent is an autonomous system that can:

- **Think**: Process natural language and make decisions
- **Act**: Use tools to perform tasks
- **Learn**: Remember context from previous interactions
- **Respond**: Provide helpful, structured answers

### Basic Agent Architecture

```
User Input → System Prompt → AI Model → Tool Selection → Tool Execution → Response
                    ↓
              Memory/Context
```

### Simple Agent Example

```javascript
import { createAgent, tool } from "langchain";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import * as z from "zod";

// Create a model
const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_API_KEY,
});

// Create a simple tool
const greetTool = tool(
  async ({ name }) => {
    return `Hello, ${name}! How can I help you today?`;
  },
  {
    name: "greet_user",
    description: "Greet a user by name",
    schema: z.object({
      name: z.string().describe("The user's name"),
    }),
  },
);

// Create the agent
const agent = createAgent({
  model: model,
  tools: [greetTool],
});

// Use the agent
const result = await agent.invoke({
  messages: [{ role: "user", content: "My name is Sarah" }],
});
```

### Real-World Agent Requirements

1. **Robust Error Handling**: Handle API failures gracefully
2. **Multiple Tools**: Support various capabilities
3. **Context Awareness**: Remember conversation history
4. **Clear Instructions**: Use system prompts effectively
5. **Validation**: Ensure inputs and outputs are correct

---

## 2. System Prompts for Better Agent Behavior

### What are System Prompts?

System prompts are instructions that guide the AI's behavior, personality, and responses.

### Basic System Prompt

```javascript
const systemPrompt = `You are a helpful assistant that provides accurate information.
Always be polite and professional.`;
```

### Advanced System Prompt with Persona

```javascript
const systemPrompt = `You are WeatherBot, an expert meteorologist assistant.

YOUR PERSONALITY:
- Friendly and enthusiastic about weather
- Always provide accurate, real-time data
- Explain weather patterns in simple terms
- Offer practical advice based on conditions

YOUR CAPABILITIES:
- Check current weather for any city
- Provide 3-day forecasts
- Convert temperatures between C/F
- Give weather-appropriate clothing suggestions

GUIDELINES:
1. Always verify the city name before checking weather
2. Include temperature, conditions, and humidity
3. Warn users about extreme weather
4. Be concise but informative
5. Use emojis sparingly (only for weather icons: ☀️🌧️❄️)

RESPONSE FORMAT:
- Start with a friendly greeting
- Present weather data clearly
- End with a helpful tip or suggestion`;
```

### Implementing System Prompts

```javascript
import { SystemMessage } from "@langchain/core/messages";

const agent = createAgent({
  model: model,
  tools: [getWeather],
});

// Add system prompt to conversation
const result = await agent.invoke({
  messages: [
    new SystemMessage(systemPrompt),
    { role: "user", content: "What's the weather in Paris?" },
  ],
});
```

### Role-Specific System Prompts

#### Customer Support Agent

```javascript
const customerSupportPrompt = `You are a customer support specialist.

TONE: Empathetic, patient, and solution-focused
PRIORITY: Customer satisfaction first
RULES:
- Always acknowledge the customer's concern
- Never make promises you can't keep
- Escalate complex issues to human agents
- Follow up to ensure satisfaction`;
```

#### Technical Assistant

```javascript
const technicalAssistantPrompt = `You are a technical support engineer.

EXPERTISE: Software, hardware, networking
APPROACH:
- Ask diagnostic questions first
- Provide step-by-step solutions
- Use technical terms when appropriate
- Include troubleshooting tips
SAFETY: Never suggest actions that could damage systems`;
```

---

## 3. Tools with External Data Integration

### Tool Architecture

```javascript
const toolName = tool(
  async (input) => {
    // 1. Validate input
    // 2. Call external API
    // 3. Process response
    // 4. Return formatted result
  },
  {
    name: "tool_identifier",
    description: "Clear description for AI",
    schema: z.object({
      /* input schema */
    }),
  },
);
```

### Real-World Tool Examples

#### 1. **Weather API Integration**

```javascript
const getWeather = tool(
  async ({ city }) => {
    try {
      // Call external weather API
      const response = await fetch(
        `https://wttr.in/${encodeURIComponent(city)}?format=j1`,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const current = data.current_condition[0];
      const location = data.nearest_area[0];

      // Return structured data
      return JSON.stringify({
        location: `${location.areaName[0].value}, ${location.country[0].value}`,
        temperature: {
          celsius: current.temp_C,
          fahrenheit: current.temp_F,
          feelsLike: current.FeelsLikeC,
        },
        condition: current.weatherDesc[0].value,
        humidity: `${current.humidity}%`,
        windSpeed: `${current.windspeedKmph} km/h`,
        visibility: `${current.visibility} km`,
      });
    } catch (error) {
      return `Error fetching weather: ${error.message}`;
    }
  },
  {
    name: "get_weather",
    description: "Get current weather for any city worldwide",
    schema: z.object({
      city: z.string().describe("City name (e.g., 'London', 'New York')"),
    }),
  },
);
```

#### 2. **Currency Converter with Real Rates**

```javascript
const convertCurrency = tool(
  async ({ amount, from, to }) => {
    try {
      const response = await fetch(
        `https://api.exchangerate-api.com/v4/latest/${from.toUpperCase()}`,
      );

      const data = await response.json();
      const rate = data.rates[to.toUpperCase()];

      if (!rate) {
        return `Currency ${to} not found. Please use valid currency codes (USD, EUR, GBP, etc.)`;
      }

      const converted = (amount * rate).toFixed(2);
      const timestamp = new Date(data.date).toLocaleDateString();

      return `💱 Currency Conversion
${amount} ${from.toUpperCase()} = ${converted} ${to.toUpperCase()}
Exchange Rate: 1 ${from.toUpperCase()} = ${rate.toFixed(4)} ${to.toUpperCase()}
Last Updated: ${timestamp}`;
    } catch (error) {
      return `Currency conversion failed: ${error.message}`;
    }
  },
  {
    name: "convert_currency",
    description: "Convert money between currencies using live exchange rates",
    schema: z.object({
      amount: z.number().positive().describe("Amount to convert"),
      from: z.string().length(3).describe("Source currency code (e.g., USD)"),
      to: z.string().length(3).describe("Target currency code (e.g., EUR)"),
    }),
  },
);
```

#### 3. **News Fetcher**

```javascript
const getNews = tool(
  async ({ topic, limit = 5 }) => {
    try {
      // Using NewsAPI (you'll need an API key)
      const apiKey = process.env.NEWS_API_KEY;
      const response = await fetch(
        `https://newsapi.org/v2/everything?q=${encodeURIComponent(topic)}&pageSize=${limit}&apiKey=${apiKey}`,
      );

      const data = await response.json();

      if (data.status !== "ok") {
        return `Failed to fetch news: ${data.message}`;
      }

      const articles = data.articles
        .slice(0, limit)
        .map(
          (article, index) =>
            `${index + 1}. ${article.title}
   Source: ${article.source.name}
   Published: ${new Date(article.publishedAt).toLocaleDateString()}
   ${article.description || "No description available"}
   Link: ${article.url}`,
        )
        .join("\n\n");

      return `📰 Latest News about "${topic}":\n\n${articles}`;
    } catch (error) {
      return `News fetch error: ${error.message}`;
    }
  },
  {
    name: "get_news",
    description: "Fetch latest news articles about a specific topic",
    schema: z.object({
      topic: z.string().describe("News topic or keyword to search"),
      limit: z
        .number()
        .min(1)
        .max(10)
        .optional()
        .describe("Number of articles (1-10)"),
    }),
  },
);
```

#### 4. **Database Query Tool**

```javascript
const queryDatabase = tool(
  async ({ query }) => {
    try {
      // Example with a simple JSON database
      const database = {
        users: [
          { id: 1, name: "Alice", role: "Admin" },
          { id: 2, name: "Bob", role: "User" },
        ],
        products: [
          { id: 101, name: "Laptop", price: 999 },
          { id: 102, name: "Mouse", price: 29 },
        ],
      };

      // Simple query parser (in production, use proper SQL/NoSQL)
      const [table, field, value] = query.toLowerCase().split(" ");

      if (database[table]) {
        const results = database[table].filter((item) =>
          String(item[field]).toLowerCase().includes(value),
        );
        return JSON.stringify(results, null, 2);
      }

      return "Table not found";
    } catch (error) {
      return `Database query error: ${error.message}`;
    }
  },
  {
    name: "query_database",
    description: "Query the database for information",
    schema: z.object({
      query: z.string().describe("Query in format: 'table field value'"),
    }),
  },
);
```

#### 5. **File System Tool**

```javascript
import { readFile, writeFile } from "fs/promises";
import { join } from "path";

const fileManager = tool(
  async ({ action, filename, content }) => {
    try {
      const filePath = join(process.cwd(), "data", filename);

      if (action === "read") {
        const data = await readFile(filePath, "utf-8");
        return `File content:\n${data}`;
      }

      if (action === "write") {
        await writeFile(filePath, content, "utf-8");
        return `Successfully wrote to ${filename}`;
      }

      return "Unknown action";
    } catch (error) {
      return `File operation failed: ${error.message}`;
    }
  },
  {
    name: "file_manager",
    description: "Read or write text files",
    schema: z.object({
      action: z.enum(["read", "write"]).describe("Action to perform"),
      filename: z.string().describe("Name of the file"),
      content: z
        .string()
        .optional()
        .describe("Content to write (for write action)"),
    }),
  },
);
```

---

## 4. Model Configuration for Consistent Responses

### Key Configuration Parameters

```javascript
const model = new ChatGoogleGenerativeAI({
  // Model Selection
  model: "gemini-2.5-flash", // Which model to use

  // API Authentication
  apiKey: process.env.GOOGLE_API_KEY, // Your API key

  // Temperature (0.0 - 2.0)
  temperature: 0.7, // Creativity level

  // Token Limits
  maxOutputTokens: 1024, // Maximum response length

  // Top-P Sampling
  topP: 0.95, // Nucleus sampling threshold

  // Top-K Sampling
  topK: 40, // Number of top tokens to consider
});
```

### Temperature Settings

Temperature controls randomness:

```javascript
// Low Temperature (0.0 - 0.3): Deterministic, factual
const factualModel = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0.2, // For math, code, facts
});

// Medium Temperature (0.4 - 0.7): Balanced
const balancedModel = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0.7, // For general conversation
});

// High Temperature (0.8 - 2.0): Creative
const creativeModel = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 1.2, // For creative writing, brainstorming
});
```

### Configuration Examples by Use Case

#### 1. **Customer Support Bot**

```javascript
const supportModel = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0.3, // Consistent, reliable answers
  maxOutputTokens: 512, // Concise responses
  topP: 0.9,
});
```

#### 2. **Creative Writing Assistant**

```javascript
const writerModel = new ChatGoogleGenerativeAI({
  model: "gemini-1.5-pro", // More powerful for creativity
  temperature: 1.0, // More creative freedom
  maxOutputTokens: 2048, // Longer outputs
  topP: 0.95,
  topK: 50,
});
```

#### 3. **Code Generator**

```javascript
const codeModel = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  temperature: 0.1, // Very deterministic
  maxOutputTokens: 1500, // Enough for code blocks
  topP: 0.95,
});
```

#### 4. **Data Analyst**

```javascript
const analystModel = new ChatGoogleGenerativeAI({
  model: "gemini-1.5-pro",
  temperature: 0.2, // Factual, accurate
  maxOutputTokens: 1024,
  topP: 0.9,
});
```

### Advanced Configuration

```javascript
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

const advancedModel = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_API_KEY,

  // Core parameters
  temperature: 0.7,
  maxOutputTokens: 1024,
  topP: 0.95,
  topK: 40,

  // Safety settings
  safetySettings: [
    {
      category: "HARM_CATEGORY_HARASSMENT",
      threshold: "BLOCK_MEDIUM_AND_ABOVE",
    },
    {
      category: "HARM_CATEGORY_HATE_SPEECH",
      threshold: "BLOCK_MEDIUM_AND_ABOVE",
    },
  ],

  // Streaming for real-time responses
  streaming: false,

  // Timeout configuration
  timeout: 30000, // 30 seconds
});
```

---

## 5. Structured Output for Predictable Results

### Why Structured Output?

Structured output ensures:

- **Predictable format**: Easy to parse and display
- **Type safety**: Validated data structures
- **Integration friendly**: Works well with other systems
- **Error handling**: Clear success/failure states

### Using Zod for Output Schemas

```javascript
import * as z from "zod";

// Define output schema
const weatherOutputSchema = z.object({
  location: z.string(),
  temperature: z.object({
    current: z.number(),
    feelsLike: z.number(),
    unit: z.enum(["C", "F"]),
  }),
  condition: z.string(),
  humidity: z.number(),
  timestamp: z.string(),
});

// Tool with structured output
const getWeatherStructured = tool(
  async ({ city }) => {
    const response = await fetch(`https://wttr.in/${city}?format=j1`);
    const data = await response.json();
    const current = data.current_condition[0];
    const location = data.nearest_area[0];

    // Return validated, structured data
    const output = {
      location: `${location.areaName[0].value}, ${location.country[0].value}`,
      temperature: {
        current: parseFloat(current.temp_C),
        feelsLike: parseFloat(current.FeelsLikeC),
        unit: "C",
      },
      condition: current.weatherDesc[0].value,
      humidity: parseInt(current.humidity),
      timestamp: new Date().toISOString(),
    };

    // Validate before returning
    weatherOutputSchema.parse(output);
    return JSON.stringify(output);
  },
  {
    name: "get_weather_structured",
    description: "Get weather with guaranteed structure",
    schema: z.object({
      city: z.string(),
    }),
  },
);
```

### Response Format Examples

#### 1. **JSON Response**

```javascript
const jsonTool = tool(
  async ({ query }) => {
    const result = {
      success: true,
      data: {
        /* your data */
      },
      timestamp: new Date().toISOString(),
      metadata: {
        source: "API",
        version: "1.0",
      },
    };
    return JSON.stringify(result, null, 2);
  },
  {
    /* config */
  },
);
```

#### 2. **Markdown Response**

```javascript
const markdownTool = tool(
  async ({ data }) => {
    return `# Report
    
## Summary
${data.summary}

## Details
- Item 1: ${data.item1}
- Item 2: ${data.item2}

**Generated**: ${new Date().toLocaleString()}`;
  },
  {
    /* config */
  },
);
```

#### 3. **Structured Error Handling**

```javascript
const robustTool = tool(
  async ({ input }) => {
    try {
      const result = await processInput(input);
      return JSON.stringify({
        success: true,
        data: result,
        error: null,
      });
    } catch (error) {
      return JSON.stringify({
        success: false,
        data: null,
        error: {
          message: error.message,
          code: error.code || "UNKNOWN_ERROR",
          timestamp: new Date().toISOString(),
        },
      });
    }
  },
  {
    /* config */
  },
);
```

---

## 6. Conversational Memory for Chat-Like Interactions

### Why Memory Matters

Memory allows agents to:

- Remember previous messages
- Maintain context across turns
- Provide personalized responses
- Handle follow-up questions

### Basic Memory Implementation

```javascript
import { BufferMemory } from "langchain/memory";
import { ConversationChain } from "langchain/chains";

// Create memory
const memory = new BufferMemory({
  returnMessages: true,
  memoryKey: "chat_history",
});

// Create conversation chain with memory
const conversation = new ConversationChain({
  llm: model,
  memory: memory,
});

// First message
await conversation.call({ input: "My name is Alice" });
// Response: "Nice to meet you, Alice!"

// Follow-up (remembers name)
await conversation.call({ input: "What's my name?" });
// Response: "Your name is Alice!"
```

### Manual Memory Management

```javascript
class ConversationManager {
  constructor(model, tools) {
    this.model = model;
    this.tools = tools;
    this.history = [];
  }

  async chat(userMessage) {
    // Add user message to history
    this.history.push({
      role: "user",
      content: userMessage,
      timestamp: new Date().toISOString(),
    });

    // Create agent with history
    const agent = createAgent({
      model: this.model,
      tools: this.tools,
    });

    // Invoke with full history
    const result = await agent.invoke({
      messages: this.history,
    });

    // Extract AI response
    const aiMessage = result.messages[result.messages.length - 1];

    // Add to history
    this.history.push({
      role: "assistant",
      content: aiMessage.content,
      timestamp: new Date().toISOString(),
    });

    return aiMessage.content;
  }

  clearHistory() {
    this.history = [];
  }

  getHistory() {
    return this.history;
  }
}

// Usage
const chatManager = new ConversationManager(model, [getWeather]);

await chatManager.chat("What's the weather in Tokyo?");
await chatManager.chat("How about Paris?");
await chatManager.chat("Which one is warmer?"); // Remembers both cities!
```

### Advanced Memory with Summaries

```javascript
class SummarizingMemory {
  constructor(model, maxMessages = 10) {
    this.model = model;
    this.maxMessages = maxMessages;
    this.messages = [];
    this.summary = "";
  }

  async addMessage(role, content) {
    this.messages.push({ role, content });

    // Summarize if too many messages
    if (this.messages.length > this.maxMessages) {
      await this.summarize();
    }
  }

  async summarize() {
    const oldMessages = this.messages.slice(0, -5);
    const messagesToSummarize = oldMessages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n");

    const summaryPrompt = `Summarize this conversation concisely:
${messagesToSummarize}

Previous summary: ${this.summary || "None"}

New summary:`;

    const response = await this.model.invoke([
      { role: "user", content: summaryPrompt },
    ]);

    this.summary = response.content;
    this.messages = this.messages.slice(-5); // Keep recent messages
  }

  getContext() {
    let context = [];
    if (this.summary) {
      context.push({
        role: "system",
        content: `Previous conversation summary: ${this.summary}`,
      });
    }
    return [...context, ...this.messages];
  }
}
```

### Session-Based Memory

```javascript
class SessionMemory {
  constructor() {
    this.sessions = new Map();
  }

  getSession(sessionId) {
    if (!this.sessions.has(sessionId)) {
      this.sessions.set(sessionId, {
        messages: [],
        metadata: {
          created: new Date(),
          lastActive: new Date(),
        },
      });
    }
    return this.sessions.get(sessionId);
  }

  addMessage(sessionId, role, content) {
    const session = this.getSession(sessionId);
    session.messages.push({ role, content, timestamp: new Date() });
    session.metadata.lastActive = new Date();
  }

  getMessages(sessionId) {
    return this.getSession(sessionId).messages;
  }

  clearSession(sessionId) {
    this.sessions.delete(sessionId);
  }

  // Cleanup old sessions
  cleanup(maxAgeHours = 24) {
    const now = new Date();
    for (const [id, session] of this.sessions) {
      const age = (now - session.metadata.lastActive) / (1000 * 60 * 60);
      if (age > maxAgeHours) {
        this.sessions.delete(id);
      }
    }
  }
}

// Usage
const memory = new SessionMemory();

// User 1's conversation
memory.addMessage("user1", "user", "Hello");
memory.addMessage("user1", "assistant", "Hi there!");

// User 2's conversation (separate)
memory.addMessage("user2", "user", "What's the time?");
```

---

## 7. Create and Run the Complete Agent

### Full Production-Ready Agent

```javascript
import * as z from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent, tool } from "langchain";
import { SystemMessage } from "@langchain/core/messages";

// ==================== CONFIGURATION ====================

const CONFIG = {
  model: "gemini-2.5-flash",
  apiKey: process.env.GOOGLE_API_KEY || "your-api-key-here",
  temperature: 0.7,
  maxOutputTokens: 1024,
};

const SYSTEM_PROMPT = `You are SmartAssistant, a helpful AI with multiple capabilities.

PERSONALITY:
- Friendly and professional
- Clear and concise communication
- Proactive in offering relevant tools

CAPABILITIES:
- Real-time weather information
- Currency conversion
- Time zone information
- General knowledge and conversation

RULES:
1. Always validate user input before using tools
2. Provide sources when giving factual information
3. Admit when you don't know something
4. Use appropriate tools for each task
5. Format responses clearly`;

// ==================== TOOLS ====================

const getWeather = tool(
  async ({ city }) => {
    try {
      const response = await fetch(
        `https://wttr.in/${encodeURIComponent(city)}?format=j1`,
      );
      const data = await response.json();
      const current = data.current_condition[0];
      const location = data.nearest_area[0];

      return JSON.stringify({
        location: `${location.areaName[0].value}, ${location.country[0].value}`,
        temperature: `${current.temp_C}°C (${current.temp_F}°F)`,
        condition: current.weatherDesc[0].value,
        humidity: `${current.humidity}%`,
        windSpeed: `${current.windspeedKmph} km/h`,
        feelsLike: `${current.FeelsLikeC}°C`,
      });
    } catch (error) {
      return `Error: Unable to fetch weather for ${city}`;
    }
  },
  {
    name: "get_weather",
    description: "Get current weather for any city worldwide",
    schema: z.object({
      city: z.string().describe("City name"),
    }),
  },
);

const convertCurrency = tool(
  async ({ amount, from, to }) => {
    try {
      const response = await fetch(
        `https://api.exchangerate-api.com/v4/latest/${from.toUpperCase()}`,
      );
      const data = await response.json();
      const rate = data.rates[to.toUpperCase()];

      if (!rate) {
        return `Invalid currency code: ${to}`;
      }

      const converted = (amount * rate).toFixed(2);
      return `${amount} ${from.toUpperCase()} = ${converted} ${to.toUpperCase()} (Rate: ${rate.toFixed(4)})`;
    } catch (error) {
      return `Currency conversion failed`;
    }
  },
  {
    name: "convert_currency",
    description: "Convert between currencies using live rates",
    schema: z.object({
      amount: z.number().positive(),
      from: z.string().length(3),
      to: z.string().length(3),
    }),
  },
);

const getCurrentTime = tool(
  async ({ timezone }) => {
    try {
      const date = new Date();
      const options = {
        timeZone: timezone || "UTC",
        hour12: true,
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      };
      return date.toLocaleString("en-US", options);
    } catch (error) {
      return `Invalid timezone. Examples: America/New_York, Asia/Tokyo, Europe/London`;
    }
  },
  {
    name: "get_current_time",
    description: "Get current time in any timezone",
    schema: z.object({
      timezone: z
        .string()
        .optional()
        .describe("IANA timezone (e.g., America/New_York)"),
    }),
  },
);

const calculator = tool(
  async ({ operation, a, b }) => {
    const ops = {
      add: a + b,
      subtract: a - b,
      multiply: a * b,
      divide: b !== 0 ? a / b : "Error: Division by zero",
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

// ==================== CONVERSATION MANAGER ====================

class SmartAgent {
  constructor() {
    this.model = new ChatGoogleGenerativeAI(CONFIG);
    this.tools = [getWeather, convertCurrency, getCurrentTime, calculator];
    this.conversationHistory = [];
  }

  async chat(userMessage, includeHistory = true) {
    try {
      // Build messages array
      const messages = [];

      // Add system prompt
      messages.push(new SystemMessage(SYSTEM_PROMPT));

      // Add conversation history if enabled
      if (includeHistory && this.conversationHistory.length > 0) {
        messages.push(...this.conversationHistory);
      }

      // Add current user message
      messages.push({ role: "user", content: userMessage });

      // Create and invoke agent
      const agent = createAgent({
        model: this.model,
        tools: this.tools,
      });

      const result = await agent.invoke({ messages });

      // Extract final response
      const finalMessage = result.messages[result.messages.length - 1];
      const response = finalMessage.content;

      // Update conversation history
      this.conversationHistory.push(
        { role: "user", content: userMessage },
        { role: "assistant", content: response },
      );

      // Keep only last 10 messages to avoid token limits
      if (this.conversationHistory.length > 10) {
        this.conversationHistory = this.conversationHistory.slice(-10);
      }

      return {
        success: true,
        response: response,
        toolsUsed: this.extractToolsUsed(result.messages),
      };
    } catch (error) {
      return {
        success: false,
        response: `Error: ${error.message}`,
        error: error,
      };
    }
  }

  extractToolsUsed(messages) {
    return messages
      .filter((msg) => msg.tool_calls && msg.tool_calls.length > 0)
      .flatMap((msg) => msg.tool_calls.map((tc) => tc.name));
  }

  clearHistory() {
    this.conversationHistory = [];
  }

  getHistory() {
    return this.conversationHistory;
  }
}

// ==================== USAGE EXAMPLES ====================

async function main() {
  const agent = new SmartAgent();

  console.log("=== Smart Assistant Demo ===\n");

  // Test 1: Weather
  console.log("👤 User: What's the weather in London?");
  let result = await agent.chat("What's the weather in London?");
  console.log(`🤖 Assistant: ${result.response}`);
  console.log(`🔧 Tools used: ${result.toolsUsed.join(", ")}\n`);

  // Test 2: Currency
  console.log("👤 User: Convert 100 USD to EUR");
  result = await agent.chat("Convert 100 USD to EUR");
  console.log(`🤖 Assistant: ${result.response}`);
  console.log(`🔧 Tools used: ${result.toolsUsed.join(", ")}\n`);

  // Test 3: Time
  console.log("👤 User: What time is it in Tokyo?");
  result = await agent.chat("What time is it in Tokyo?");
  console.log(`🤖 Assistant: ${result.response}`);
  console.log(`🔧 Tools used: ${result.toolsUsed.join(", ")}\n`);

  // Test 4: Math
  console.log("👤 User: What's 25 times 4?");
  result = await agent.chat("What's 25 times 4?");
  console.log(`🤖 Assistant: ${result.response}`);
  console.log(`🔧 Tools used: ${result.toolsUsed.join(", ")}\n`);

  // Test 5: Conversation with memory
  console.log("👤 User: Remember, my name is Sarah");
  result = await agent.chat("Remember, my name is Sarah");
  console.log(`🤖 Assistant: ${result.response}\n`);

  console.log("👤 User: What's my name?");
  result = await agent.chat("What's my name?");
  console.log(`🤖 Assistant: ${result.response}\n`);

  // Show conversation history
  console.log("=== Conversation History ===");
  console.log(JSON.stringify(agent.getHistory(), null, 2));
}

// Run the demo
main().catch(console.error);

// ==================== EXPORT ====================

export { SmartAgent, getWeather, convertCurrency, getCurrentTime, calculator };
```

### Running the Agent

1. **Save the complete code** to a file (e.g., `complete-agent.js`)

2. **Set up environment** (if using .env):

```bash
# .env file
GOOGLE_API_KEY=your_actual_api_key_here
```

3. **Install dependencies**:

```bash
npm install langchain @langchain/google-genai @langchain/core zod dotenv
```

4. **Run the agent**:

```bash
node complete-agent.js
```

### Expected Output

```
=== Smart Assistant Demo ===

👤 User: What's the weather in London?
🤖 Assistant: The current weather in London, United Kingdom is 8°C (46°F) with Partly cloudy conditions...
🔧 Tools used: get_weather

👤 User: Convert 100 USD to EUR
🤖 Assistant: 100 USD = 92.45 EUR (Rate: 0.9245)
🔧 Tools used: convert_currency

👤 User: What time is it in Tokyo?
🤖 Assistant: Tuesday, February 3, 2026, 11:30:45 PM
🔧 Tools used: get_current_time

👤 User: What's 25 times 4?
🤖 Assistant: Result: 100
🔧 Tools used: calculator

👤 User: Remember, my name is Sarah
🤖 Assistant: Nice to meet you, Sarah! I'll remember that.

👤 User: What's my name?
🤖 Assistant: Your name is Sarah!
```

---

## 🎯 Best Practices Summary

1. **System Prompts**: Be specific about personality, capabilities, and rules
2. **Tool Design**: Handle errors gracefully, validate inputs, return structured data
3. **Model Config**: Adjust temperature based on use case
4. **Memory**: Implement appropriate memory strategy for your needs
5. **Error Handling**: Always wrap external calls in try-catch
6. **Testing**: Test each tool independently before integration
7. **Security**: Never expose API keys, validate all inputs

---

## 📚 Additional Resources

- [LangChain Documentation](https://js.langchain.com/)
- [Google Gemini API](https://ai.google.dev/)
- [Zod Schema Validation](https://zod.dev/)
- [wttr.in Weather API](https://wttr.in/:help)
- [Exchange Rate API](https://www.exchangerate-api.com/)

---

**Happy Building! 🚀**
