import * as z from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgent, tool } from "langchain";

const getWeather = tool(
  async ({ city }) => {
    try {
      // Using wttr.in - a free weather service that doesn't require API key
      const response = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
      const data = await response.json();
      
      const current = data.current_condition[0];
      const location = data.nearest_area[0];
      
      return `Weather in ${location.areaName[0].value}, ${location.country[0].value}:
Temperature: ${current.temp_C}°C (${current.temp_F}°F)
Condition: ${current.weatherDesc[0].value}
Humidity: ${current.humidity}%
Wind Speed: ${current.windspeedKmph} km/h
Feels Like: ${current.FeelsLikeC}°C`;
    } catch (error) {
      return `Sorry, I couldn't fetch the weather for ${city}. Error: ${error.message}`;
    }
  },
  {
    name: "get_weather",
    description: "Get the current real-time weather for a given city",
    schema: z.object({
      city: z.string(),
    }),
  },
);

// currencyConverter tool can be added here similarly if needed
const currencyConverter = tool(
  async ({ amount, fromCurrency, toCurrency }) => {
        // Placeholder implementation
        return `Converted ${amount} ${fromCurrency} to ${toCurrency}: [conversion result here]`;
        },
        {
                name: "currency_converter",
                description: "Convert an amount from one currency to another",
                schema: z.object({
                        amount: z.number(),
                        fromCurrency: z.string(),
                        toCurrency: z.string(),
                }),
        },
);

const model = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-flash",
  apiKey: "AIzaSyDGgOArbhTLZ-lYJuzXAw-aTkVwmg_j7N4",
});

const agent = createAgent({
  model: model,
  tools: [currencyConverter],
});

console.log(
  await agent.invoke({
    messages: [{ role: "user", content: "What's the weather in bhakkar?" }],
  })
);