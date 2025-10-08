import { GoogleGenAI, Type } from "@google/genai";
import type { Location, Route } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const locationSchema = {
    type: Type.OBJECT,
    properties: {
        address: {
            type: Type.STRING,
            description: "The full, formatted address of the location."
        },
        lat: {
            type: Type.NUMBER,
            description: "The latitude, between -90 and 90."
        },
        lng: {
            type: Type.NUMBER,
            description: "The longitude, between -180 and 180."
        }
    },
    required: ["address", "lat", "lng"]
};

const routeSchema = {
    type: Type.OBJECT,
    properties: {
        summary: {
            type: Type.STRING,
            description: "A brief summary of the route, e.g., '15 min (8 miles) via Main St'."
        },
        steps: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    instruction: { type: Type.STRING },
                    distance: { type: Type.STRING }
                },
                required: ["instruction", "distance"]
            },
            description: "An array of turn-by-turn instructions."
        },
        polyline: {
            type: Type.ARRAY,
            items: {
                type: Type.ARRAY,
                items: { type: Type.NUMBER },
                minItems: 2,
                maxItems: 2
            },
            description: "An array of [lng, lat] coordinate pairs representing the route path. The first point should be the start location and the last point should be the destination."
        }
    },
    required: ["summary", "steps", "polyline"]
};

const suggestionsSchema = {
    type: Type.OBJECT,
    properties: {
        suggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        }
    },
    required: ["suggestions"]
}

export const findLocation = async (query: string): Promise<Location> => {
    const prompt = `You are a highly accurate geocoding AI. The user will provide a location query. Your task is to respond with only a single, valid JSON object that represents the most likely location for that query, prioritizing results within India. Do not include any other text, explanations, or markdown formatting. Only the JSON object.

    User Query: "${query}"`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: locationSchema,
        },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as Location;
};

export const getDirections = async (start: Location, destination: Location): Promise<Route> => {
    const prompt = `You are a highly accurate route planning AI. The user will provide a start and destination coordinate in India. Your task is to generate a precise driving route between them.
    
    You must respond with only a single, valid JSON object. The polyline should contain at least 5 points to create a visible path.
    
    Start: { lat: ${start.lat}, lng: ${start.lng} }
    Destination: { lat: ${destination.lat}, lng: ${destination.lng} }`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: routeSchema,
        },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as Route;
};

export const getSuggestions = async (query: string): Promise<string[]> => {
    if (!query || query.length < 3) {
        return [];
    }
    const prompt = `You are a location search suggestion AI. Provide up to 5 brief, relevant location suggestions for the following user query, prioritizing results within India. Respond with only a single, valid JSON object containing a "suggestions" array of strings.

    User Query: "${query}"`;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: suggestionsSchema,
            },
        });
        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText) as { suggestions: string[] };
        return result.suggestions || [];
    } catch (error) {
        console.error("Error fetching suggestions:", error);
        return [];
    }
};