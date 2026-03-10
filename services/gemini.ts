import { GoogleGenAI, Type } from "@google/genai";
import { CheckResult, FileData } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to convert ArrayBuffer to Base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const summarizeRules = async (
  manualRules: string,
  files: FileData[]
): Promise<string> => {
  try {
    const parts: any[] = [];

    // Add manual text
    if (manualRules.trim()) {
      parts.push({ text: `Additional manual rules:\n${manualRules}` });
    }

    // Add files (PDFs or text)
    for (const file of files) {
      if (file.type === 'application/pdf' && file.content instanceof ArrayBuffer) {
        parts.push({
          inlineData: {
            mimeType: 'application/pdf',
            data: arrayBufferToBase64(file.content),
          },
        });
      } else if (typeof file.content === 'string') {
        parts.push({
          text: `Rule Document (${file.name}):\n${file.content}`,
        });
      }
    }

    if (parts.length === 0) return '';

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { text: "You are a Senior Technical Lead. Summarize the following web development coding guidelines into a concise, actionable checklist for a developer. Focus on HTML, CSS, JavaScript, and asset conventions. Output the summary in Japanese." },
          ...parts
        ]
      }
    });

    return response.text || "No summary generated.";
  } catch (error) {
    console.error("Error summarizing rules:", error);
    throw new Error("Failed to analyze rule documents.");
  }
};

export const checkCode = async (
  rulesSummary: string,
  codeFiles: FileData[]
): Promise<CheckResult> => {
  try {
    const parts: any[] = [];

    // Detailed QA standards prompt
    const qaStandards = `
    You are a Strict QA Engineer for a Web Design Agency. Your job is to validate coding data before delivery.
    
    CRITICAL CHECKLIST (You MUST check these specific items):

    1. **Browser Compatibility (Last 5 Years)**: 
       - Verify if CSS properties need vendor prefixes (e.g., \`-webkit-transform\`, \`-webkit-mask\`) for browsers released in the last 5 years (iOS Safari, old Android, etc.). If a property is used without its required prefix for this window, report it as a WARNING.

    2. **Performance (Images)**: 
       - Check for \`<img>\` tags missing \`loading="lazy"\`. Suggest adding it for better performance, especially if there are many images.

    3. **Naming Conventions (No Romaji)**: 
       - Inspect Class names and IDs. 
       - WARN if there is a mix of English and Romaji (Japanese Romanized) names. 
       - Example: \`.toiawase-btn\` is bad (Romaji). \`.contact-btn\` is good.

    4. **CSS Nesting Depth**: 
       - WARN if CSS selectors are nested deeper than 3 levels (e.g., \`.header .nav ul li a span\`). 
       - Deep nesting hurts performance and maintainability.

    5. **Naming Quality & Abbreviations**: 
       - Check for spelling mistakes in file names and classes.
       - WARN against non-standard or confusing abbreviations.
       - Examples of BAD abbreviations: 'cate' (for category), 'read' (for lead/intro text), 'ttl' (acceptable but prefer title if inconsistent).
       - Suggest the correct English term.

    6. **General Best Practices**:
       - Valid HTML5 structure.
       - Accessibility (WCAG) compliance (alt text, aria labels).
       - Responsive Design check (meta viewport, fluid widths).
       - No console.log or debug code in JS.
    `;

    let systemInstruction = qaStandards + "\n\nRespond strictly in Japanese.";
    
    if (rulesSummary) {
      systemInstruction += `\n\nIn addition to the above standards, strictly follow these specific client rules provided:\n${rulesSummary}`;
    }

    // Add code files
    // Added scss, sass, less to analyzable list
    const analyzableExtensions = ['.html', '.css', '.js', '.jsx', '.ts', '.tsx', '.json', '.txt', '.md', '.scss', '.sass', '.less'];
    
    let fileContext = "";
    for (const file of codeFiles) {
      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      if (analyzableExtensions.includes(ext) && typeof file.content === 'string') {
        fileContext += `\n--- FILE START: ${file.name} ---\n${file.content}\n--- FILE END: ${file.name} ---\n`;
      }
    }

    parts.push({ text: `Here are the project files to analyze:\n${fileContext}` });
    parts.push({ text: "Provide a detailed analysis in JSON format containing a summary (in Japanese), a list of issues (with severity, file, line number, and Japanese message), and the full corrected content for any file that has issues." });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: { parts },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            issues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  file: { type: Type.STRING },
                  severity: { type: Type.STRING, enum: ['error', 'warning', 'info'] },
                  message: { type: Type.STRING },
                  line: { type: Type.INTEGER },
                },
                required: ['file', 'severity', 'message']
              }
            },
            fixedFiles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  filename: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ['filename', 'content']
              }
            }
          },
          required: ['summary', 'issues', 'fixedFiles']
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("Empty response from AI");
    
    return JSON.parse(jsonText) as CheckResult;

  } catch (error) {
    console.error("Error checking code:", error);
    throw new Error("Failed to check code files.");
  }
};
