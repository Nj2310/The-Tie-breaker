import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { DecisionInput } from "./src/types";

dotenv.config();

const app = express();
const PORT = 3000;

// Lazy initialize Gemini API only when needed to prevent issues if key is missing on startup
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in the Secrets panel. Please select or add your key.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

app.use(express.json({ limit: "5mb" }));

// API: Process Decision Response
app.post("/api/decision", async (req, res) => {
  try {
    const input: DecisionInput = req.body;
    if (!input || !input.topic || !input.options || input.options.length === 0) {
      res.status(400).json({ error: "Invalid request. At least a topic and one option are required." });
      return;
    }

    const ai = getGeminiClient();

    // Setup persona systems instructions
    let vibeInstruction = "";
    switch (input.vibe) {
      case "analyst":
        vibeInstruction = "You are an Objective Analyst. Provide precise, balanced, highly logical, data-oriented arguments. Rely on cost-benefit style perspectives and structure thoughts rationally.";
        break;
      case "devils_advocate":
        vibeInstruction = "You are the Devil's Advocate. Be intentionally critical! Spotlight neglected risks, cognitive biases, hidden costs, worst-case scenarios, and challenge assumptions thoroughly.";
        break;
      case "maverick":
        vibeInstruction = "You are the Maverick. Encourage taking bold, high-upside risks, and embracing leaps of faith. Focus on calculated volatility, aggressive growth, and long-term breakthroughs with disruptive potential.";
        break;
      case "empathetic":
        vibeInstruction = "You are the Empathetic Guide. Prioritize human well-being, burnout prevention, emotional stability, work-life balance, alignment with inner values, and emotional peace.";
        break;
      default:
        vibeInstruction = "You are a professional, balanced decision coach.";
    }

    const systemInstruction = `You are "The Tiebreaker", an expert AI decision strategist.
Your purpose is to help the user resolve hard decisions through highly tailored structured analytical frameworks.
${vibeInstruction}

Understand the user's topic, context, and the provided options to compare.
Based on the selected framework, deliver:
1. An overall realistic recommendation with a calculated confidence rating and primary driver.
2. Individual option analysis (pros, cons, and factor scorecard lists).
3. If relevant, a visual SWOT analysis (strengths, weaknesses, opportunities, threats).
4. A criteria comparison matrix detailing how options score against core factors.
5. Critical trade-offs ("if you choose Option X, you gain Y, but sacrifice Z").
6. Deep reflective questions.

Crucial formatting rules:
- Response MUST strictly match the responseSchema format.
- Ensure 'recommendedOptionName' matches exactly one of the option names provided.
- Do NOT make up option names; analyze only the choices provided. Use option IDs correctly if needed, but refer to Option Names in student/user visible headings.
- Make the factors in scorecards relevant, e.g., 'Stress Level', 'Financial Upside', 'Growth Potential', etc. Keep scorecard numeric values between 1 and 10.`;

    const userPrompt = `Develop a comprehensive, deep-thinking decision analysis for:
Decision Topic: "${input.topic}"
Context & Goals: "${input.context || "No additional context specified."}"

Options to Analyze:
${input.options.map((opt, idx) => `Option ${idx + 1}: [ID: "${opt.id}"] "${opt.name}" \nDescription: ${opt.description || "None"}`).join("\n")}

Selected Analysis Mode/Framework: ${input.framework}

Please analyze these options carefully according to your vibe profile. Fill in the required SWOT, Trade-offs, Reflective Questions, Comparison Criteria Matrix, and dynamic scorecards. Ensure ratings in the comparisonMatrix are structured correctly.`;

    // Define response schema to bind standard interface
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysisTitle: {
              type: Type.STRING,
              description: "A summary or reframing of the decision being made."
            },
            recommendation: {
              type: Type.OBJECT,
              properties: {
                recommendedOptionName: { type: Type.STRING, description: "Exactly matches the name of one of the options." },
                confidence: { type: Type.INTEGER, description: "Confidence percentage (1-100)" },
                summaryReasoning: { type: Type.STRING, description: "Core rationale behind this recommendation based on your counselor persona." },
                primaryDriver: { type: Type.STRING, description: "The single most critical deciding factor, e.g. 'Long-term career ceiling', 'Peace of mind', 'Financial security'." }
              },
              required: ["recommendedOptionName", "confidence", "summaryReasoning", "primaryDriver"]
            },
            optionsAnalysis: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  optionId: { type: Type.STRING },
                  optionName: { type: Type.STRING },
                  pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                  cons: { type: Type.ARRAY, items: { type: Type.STRING } },
                  scorecard: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        factor: { type: Type.STRING, description: "e.g., 'Financial', 'Work-Life Balance', 'Growth Potential', 'Stress Level'" },
                        value: { type: Type.INTEGER, description: "Value from 1 (terrible) to 10 (perfect)" }
                      },
                      required: ["factor", "value"]
                    }
                  }
                },
                required: ["optionId", "optionName", "pros", "cons", "scorecard"]
              }
            },
            swot: {
              type: Type.OBJECT,
              properties: {
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                threats: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["strengths", "weaknesses", "opportunities", "threats"]
            },
            comparisonMatrix: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  criterion: { type: Type.STRING, description: "Metric being evaluated, e.g. 'Financial cost', 'Risk quotient'" },
                  ratings: {
                    type: Type.OBJECT,
                    description: "Object mapping option names directly to rating explanation strings."
                  }
                },
                required: ["criterion", "ratings"]
              }
            },
            tradeOffs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  ifYouChoose: { type: Type.STRING, description: "The chosen option name." },
                  thenYouGain: { type: Type.STRING },
                  butYouSacrifice: { type: Type.STRING }
                },
                required: ["ifYouChoose", "thenYouGain", "butYouSacrifice"]
              }
            },
            reflectiveQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING, description: "Powerful questions to prompt deeper self-reflection about the decision." }
            }
          },
          required: ["analysisTitle", "recommendation", "optionsAnalysis", "tradeOffs", "reflectiveQuestions"]
        }
      }
    });

    const resultsText = response.text;
    if (!resultsText) {
      throw new Error("No analysis returned from Gemini.");
    }

    const data = JSON.parse(resultsText);
    res.json(data);
  } catch (error: any) {
    console.error("Gemini decision processing error:", error);
    res.status(500).json({ error: error?.message || "Internal server error analysis failed." });
  }
});

// Configure Vite or public folder serving
async function initializeServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`The Tiebreaker server running at http://localhost:${PORT}`);
  });
}

initializeServer().catch(err => {
  console.error("Failed to initialize system server:", err);
});
