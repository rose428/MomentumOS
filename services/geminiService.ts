
import { GoogleGenAI } from "@google/genai";
import { WeekEntry, ProjectStatus } from "../types";

export const getProjectCoaching = async (weeks: WeekEntry[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const completedWeeks = weeks.filter(w => w.status === ProjectStatus.COMPLETE).length;
  const inProgress = weeks.filter(w => w.status === ProjectStatus.IN_PROGRESS).length;
  const totalHours = weeks.reduce((sum, w) => sum + (w.timeSpent || 0), 0);
  
  const context = weeks
    .map(w => `Week ${w.weekNumber}: Project: ${w.projectName || 'Unnamed'}, Status: ${w.status}, Time: ${w.timeSpent}h, Notes: ${w.notes}`)
    .join("\n");

  const prompt = `
    You are a professional project manager and motivational coach. 
    The user is participating in a 10-week project challenge.
    Current Progress:
    - Completed Weeks: ${completedWeeks}
    - Weeks In Progress: ${inProgress}
    - Total Hours Invested: ${totalHours}
    
    Weekly Breakdown:
    ${context}
    
    Please provide:
    1. A brief summary of their trajectory (2 sentences).
    2. One piece of tactical advice based on their notes and hours.
    3. A motivational closer to keep them going for the remaining weeks.
    
    Keep the tone professional, encouraging, and concise. Use markdown for formatting.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Gemini Coaching Error:", error);
    return "I couldn't analyze your projects right now, but keep pushing! Consistency is the key to mastery.";
  }
};
