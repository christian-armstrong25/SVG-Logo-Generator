import { BaseOutputParser } from "@langchain/core/output_parsers";
import {
	ChatPromptTemplate,
	HumanMessagePromptTemplate,
	SystemMessagePromptTemplate,
} from "@langchain/core/prompts";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
	extractSVGFromResponse,
	extractTextFromResponse,
} from "../utils/responseParser";

export interface GeminiConfig {
	apiKey: string;
	modelName?: string;
	temperature?: number;
	maxTokens?: number;
	thinkingLevel?: "low" | "medium" | "high";
}

export interface ChatMessage {
	role: "user" | "assistant" | "system";
	content: string;
}

type LangChainMessage = [string, string];

// Custom SVG Output Parser using LangChain BaseOutputParser
class SVGOutputParser extends BaseOutputParser<string> {
	lc_namespace = ["svg", "output", "parser"];

	getFormatInstructions(): string {
		return `Your response must be ONLY valid SVG code. Requirements:
- Start immediately with <svg (no leading text)
- End with </svg> (no trailing text)
- No markdown code blocks (no \`\`\`)
- No explanations, comments, or additional text
- No XML declaration
- Valid, complete SVG that can be directly rendered`;
	}

	async parse(text: string): Promise<string> {
		return extractSVGFromResponse(text);
	}
}

// Helper function to check if an error is a rate limit (429) error
function isRateLimitError(error: unknown): boolean {
	if (!error) return false;

	const errorMessage = error instanceof Error ? error.message : String(error);
	const errorObj = error as {
		status?: number;
		statusCode?: number;
		code?: number;
		response?: { status?: number; statusCode?: number };
	};

	const errorStatus =
		errorObj?.status || errorObj?.statusCode || errorObj?.code;
	const responseStatus =
		errorObj?.response?.status || errorObj?.response?.statusCode;

	return (
		errorStatus === 429 ||
		responseStatus === 429 ||
		errorMessage.includes("429") ||
		errorMessage.includes("Too Many Requests") ||
		errorMessage.includes("rate limit") ||
		errorMessage.includes("quota") ||
		errorMessage.includes("RESOURCE_EXHAUSTED")
	);
}

// Few-shot examples - simple, clear, well-structured logos that demonstrate best practices
const fewShotExamples = [
	{
		input: "A modern tech company logo with a geometric shape",
		output: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6366f1" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  <g transform="translate(100, 100)">
    <rect x="-35" y="-35" width="70" height="70" rx="8" fill="url(#g1)" />
    <circle cx="0" cy="0" r="12" fill="white" />
  </g>
</svg>`,
	},
	{
		input: "A simple leaf logo for a nature brand",
		output: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g2" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
  </defs>
  <g transform="translate(100, 100)">
    <path d="M 0,-45 Q -25,-20 -25,10 Q -25,35 0,45 Q 25,35 25,10 Q 25,-20 0,-45 Z" fill="url(#g2)" />
  </g>
</svg>`,
	},
	{
		input: "A bold letter M logo",
		output: `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ef4444" />
      <stop offset="100%" stop-color="#f97316" />
    </linearGradient>
  </defs>
  <g transform="translate(100, 100)">
    <path d="M -30,-40 L -30,40 L -10,10 L 10,10 L 30,40 L 30,-40 L 10,-20 L -10,-20 Z" fill="url(#g3)" />
  </g>
</svg>`,
	},
];

// Create LangChain prompt templates
const createLogoGenerationPromptTemplate = () => {
	// Format few-shot examples as a string
	const fewShotExamplesText = fewShotExamples
		.map((example) => `Input: "${example.input}"\nOutput:\n${example.output}`)
		.join("\n\n---\n\n");

	// Simple, clear system message - direct and actionable
	const systemTemplate = SystemMessagePromptTemplate.fromTemplate(
		`Create simple, clean SVG logos. Rules:

1. viewBox="0 0 200 200"
2. Center with <g transform="translate(100, 100)">
3. Simple modern design
5. Bold colors, recognizable at small size
6. Return ONLY SVG code, no text before or after

Examples:
${fewShotExamplesText}`
	);

	// Human message template
	const humanTemplate = HumanMessagePromptTemplate.fromTemplate(
		`Create a logo: {description}`
	);

	// Combine into final prompt template
	return ChatPromptTemplate.fromMessages([systemTemplate, humanTemplate]);
};

const createLogoRefinementPromptTemplate = () => {
	// Simple refinement system message
	const systemTemplate = SystemMessagePromptTemplate.fromTemplate(
		`You refine SVG logos. Keep the same structure and viewBox. Make only the requested changes. Return ONLY the SVG code.`
	);

	// Human message template with current SVG and refinement request
	const humanTemplate = HumanMessagePromptTemplate.fromTemplate(
		`Current logo:
{currentSVG}

Request: {refinementRequest}

Return the updated SVG:`
	);

	// Combine into final prompt template
	return ChatPromptTemplate.fromMessages([systemTemplate, humanTemplate]);
};

export class GeminiService {
	private model: ChatGoogleGenerativeAI;
	private modelName: string;
	private temperature: number;
	private maxTokens: number;
	private apiKey: string;
	private chatHistory: ChatMessage[] = [];
	private logoGenerationPrompt: ChatPromptTemplate;
	private logoRefinementPrompt: ChatPromptTemplate;
	private svgOutputParser: SVGOutputParser;

	constructor(config: GeminiConfig) {
		console.log(`[GeminiService] Constructor - Received config:`, {
			modelName: config.modelName,
			temperature: config.temperature,
			maxTokens: config.maxTokens,
			hasApiKey: !!config.apiKey,
		});
		this.modelName = config.modelName || "gemini-2.5-flash";
		this.temperature = config.temperature ?? 1.3; // Higher default for creative tasks
		this.maxTokens = config.maxTokens ?? 2048;
		this.apiKey = config.apiKey;
		console.log(
			`[GeminiService] Constructor - Final modelName: ${this.modelName}`,
			{
				modelName: this.modelName,
				temperature: this.temperature,
				maxTokens: this.maxTokens,
				hasApiKey: !!this.apiKey,
			}
		);
		this.model = this.createModel();
		// Initialize LangChain prompt templates
		this.logoGenerationPrompt = createLogoGenerationPromptTemplate();
		this.logoRefinementPrompt = createLogoRefinementPromptTemplate();
		this.svgOutputParser = new SVGOutputParser();
	}

	private createModel(): ChatGoogleGenerativeAI {
		const cleanModelName = this.modelName.replace(/^models\//, "");
		console.log(`[GeminiService] Creating model instance: ${cleanModelName}`);
		return new ChatGoogleGenerativeAI({
			model: cleanModelName,
			temperature: this.temperature,
			maxOutputTokens: this.maxTokens,
			apiKey: this.apiKey,
		});
	}

	private async invokeWithDirectSDK(
		messages: LangChainMessage[]
	): Promise<{ content: string }> {
		const { GoogleGenerativeAI } = await import("@google/generative-ai");
		const genAI = new GoogleGenerativeAI(this.apiKey);
		const cleanModelName = this.modelName.replace(/^models\//, "");
		const maxOutputTokens = Math.max(this.maxTokens, 32768);

		console.log(
			`[GeminiService] Using direct SDK with model: ${cleanModelName}`
		);

		let model;
		try {
			model = genAI.getGenerativeModel({
				model: cleanModelName,
				generationConfig: {
					temperature: this.temperature,
					maxOutputTokens,
				},
			});
		} catch (modelError) {
			console.error(
				`[GeminiService] Error creating model instance:`,
				modelError
			);
			throw new Error(
				`Failed to create model "${cleanModelName}". The model may not be available or the name may be incorrect. Error: ${
					modelError instanceof Error ? modelError.message : String(modelError)
				}`
			);
		}

		const lastMessage = messages[messages.length - 1];
		if (!lastMessage || lastMessage[0] !== "human") {
			throw new Error("Last message must be from human/user");
		}

		let text = "";
		try {
			if (messages.length > 1) {
				const history = messages.slice(0, -1).map(([role, content]) => ({
					role: role === "human" ? "user" : "model",
					parts: [{ text: content }],
				}));
				const chat = model.startChat({ history });
				const result = await chat.sendMessage(lastMessage[1]);
				text = result.response.text();
			} else {
				const result = await model.generateContent(lastMessage[1]);
				const response = result.response;

				// Check for blocking
				if (
					response &&
					typeof response === "object" &&
					"promptFeedback" in response
				) {
					const promptFeedback = (
						response as { promptFeedback: { blockReason?: string } }
					).promptFeedback;
					if (promptFeedback?.blockReason) {
						throw new Error(
							`Response was blocked: ${promptFeedback.blockReason}`
						);
					}
				}

				// Check for token limit
				if (
					response &&
					typeof response === "object" &&
					"candidates" in response
				) {
					const candidates = (response as { candidates: unknown[] }).candidates;
					if (Array.isArray(candidates) && candidates.length > 0) {
						const firstCandidate = candidates[0];
						if (
							firstCandidate &&
							typeof firstCandidate === "object" &&
							"finishReason" in firstCandidate
						) {
							const finishReason = (firstCandidate as { finishReason: string })
								.finishReason;
							if (finishReason === "MAX_TOKENS") {
								throw new Error(
									"Response hit the maximum token limit. Please increase maxOutputTokens in the configuration."
								);
							}
						}

						// Extract text from candidate
						if (
							firstCandidate &&
							typeof firstCandidate === "object" &&
							"content" in firstCandidate
						) {
							const content = (
								firstCandidate as {
									content: { parts?: Array<{ text?: string }> };
								}
							).content;
							if (content?.parts && Array.isArray(content.parts)) {
								const textParts = content.parts
									.filter(
										(part) => part && typeof part === "object" && "text" in part
									)
									.map((part) => (part as { text: string }).text);
								if (textParts.length > 0) {
									text = textParts.join("");
								}
							}
						}
					}
				}

				// Fallback to text() method
				if (
					!text &&
					response &&
					typeof response === "object" &&
					"text" in response &&
					typeof (response as { text: () => string }).text === "function"
				) {
					text = (response as { text: () => string }).text();
				}
			}
		} catch (apiError) {
			console.error(`[GeminiService] Direct SDK API error:`, apiError);

			// Check for rate limit error (429)
			if (isRateLimitError(apiError)) {
				throw new Error(
					`Rate limit exceeded (429). You've made too many requests to "${cleanModelName}". Please wait a moment before trying again. If this persists, try using a different model like "gemini-1.5-flash" which may have higher rate limits.`
				);
			}

			// Check for model-specific errors
			if (
				apiError instanceof Error &&
				(apiError.message.includes("404") ||
					apiError.message.includes("not found") ||
					apiError.message.includes("Model") ||
					apiError.message.toLowerCase().includes("invalid model") ||
					apiError.message.includes("does not exist"))
			) {
				throw new Error(
					`Model "${cleanModelName}" is not available or not found. Please check if the model name is correct and available for your API key. Common model names: gemini-1.5-flash, gemini-1.5-pro, gemini-2.0-flash-exp. Error: ${apiError.message}`
				);
			}

			throw apiError;
		}

		if (!text || text.trim().length === 0) {
			throw new Error(
				"Received empty response from Google AI SDK. The response may have been blocked or filtered."
			);
		}

		return { content: text };
	}

	private convertToLangchainMessages(): LangChainMessage[] {
		if (!Array.isArray(this.chatHistory)) {
			this.chatHistory = [];
			return [];
		}

		const validMessages = this.chatHistory.filter(
			(msg) =>
				msg &&
				typeof msg === "object" &&
				msg.role &&
				typeof msg.role === "string" &&
				msg.content &&
				typeof msg.content === "string" &&
				msg.content.trim().length > 0
		);

		return validMessages.map((msg) => {
			if (msg.role === "user") {
				return ["human", msg.content.trim()];
			} else if (msg.role === "assistant") {
				return ["ai", msg.content.trim()];
			} else {
				return ["human", `[System]: ${msg.content.trim()}`];
			}
		});
	}

	async sendMessage(message: string): Promise<string> {
		console.log(
			`[GeminiService] sendMessage called - Using model: ${this.modelName}`
		);

		if (
			!this.apiKey ||
			typeof this.apiKey !== "string" ||
			this.apiKey.trim() === ""
		) {
			throw new Error(
				"API key is missing. Please enter your API key in the configuration panel."
			);
		}

		if (
			!message ||
			typeof message !== "string" ||
			message.trim().length === 0
		) {
			throw new Error("Invalid message: message must be a non-empty string");
		}

		if (!Array.isArray(this.chatHistory)) {
			this.chatHistory = [];
		}

		this.chatHistory.push({ role: "user", content: message.trim() });
		const messages = this.convertToLangchainMessages();

		if (!Array.isArray(messages) || messages.length === 0) {
			this.chatHistory.pop();
			throw new Error("Failed to convert messages to LangChain format");
		}

		let response;
		try {
			response = await this.model.invoke(messages);
		} catch (invokeError) {
			console.error(`[GeminiService] LangChain invoke error:`, invokeError);

			// Check for rate limit error (429)
			if (isRateLimitError(invokeError)) {
				this.chatHistory.pop();
				throw new Error(
					`Rate limit exceeded (429). You've made too many requests. Please wait a moment before trying again. If this persists, try using a different model like "gemini-1.5-flash" which may have higher rate limits.`
				);
			}

			// Check if it's a model not found error
			if (
				invokeError instanceof Error &&
				(invokeError.message.includes("404") ||
					invokeError.message.includes("not found") ||
					invokeError.message.includes("Model") ||
					invokeError.message.toLowerCase().includes("invalid model"))
			) {
				this.chatHistory.pop();
				throw new Error(
					`Model "${this.modelName}" is not available or not found. Please check if the model name is correct and available for your API key. Error: ${invokeError.message}`
				);
			}

			if (
				invokeError instanceof Error &&
				invokeError.message.includes(
					"Cannot read properties of undefined (reading 'length')"
				)
			) {
				try {
					console.log(`[GeminiService] Falling back to direct SDK...`);
					response = await this.invokeWithDirectSDK(messages);
				} catch (directSDKError) {
					console.error(`[GeminiService] Direct SDK error:`, directSDKError);
					this.chatHistory.pop();

					// Check for rate limit error (429)
					if (isRateLimitError(directSDKError)) {
						this.chatHistory.pop();
						throw new Error(
							`Rate limit exceeded (429). You've made too many requests. Please wait a moment before trying again. If this persists, try using a different model like "gemini-1.5-flash" which may have higher rate limits.`
						);
					}

					// Check if it's a model error
					if (
						directSDKError instanceof Error &&
						(directSDKError.message.includes("404") ||
							directSDKError.message.includes("not found") ||
							directSDKError.message.includes("Model") ||
							directSDKError.message.toLowerCase().includes("invalid model"))
					) {
						throw new Error(
							`Model "${this.modelName}" is not available or not found. Please check if the model name is correct and available for your API key. Error: ${directSDKError.message}`
						);
					}

					throw directSDKError;
				}
			} else {
				this.chatHistory.pop();
				throw invokeError;
			}
		}

		if (response === null || response === undefined) {
			this.chatHistory.pop();
			throw new Error("Received null or undefined response from Gemini API");
		}

		const responseText = extractTextFromResponse(response);

		if (
			!responseText ||
			typeof responseText !== "string" ||
			responseText.trim().length === 0
		) {
			this.chatHistory.pop();
			throw new Error(
				"Received empty or invalid response text from Gemini API"
			);
		}

		this.chatHistory.push({
			role: "assistant",
			content: responseText.trim(),
		});
		return responseText.trim();
	}

	clearHistory(): void {
		this.chatHistory = [];
	}

	getHistory(): ChatMessage[] {
		return [...this.chatHistory];
	}

	setHistory(history: ChatMessage[]): void {
		this.chatHistory = [...history];
	}

	static async listAvailableModels(apiKey: string): Promise<string[]> {
		try {
			if (!apiKey) {
				console.log("[GeminiService] listAvailableModels: No API key provided");
				return [];
			}

			console.log(
				"[GeminiService] Fetching available models from Gemini API..."
			);

			// Use the Gemini API REST endpoint to list models
			const response = await fetch(
				`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
				{
					method: "GET",
					headers: {
						"Content-Type": "application/json",
					},
				}
			);

			if (!response.ok) {
				const errorText = await response.text();
				console.error("[GeminiService] API error:", response.status, errorText);
				throw new Error(
					`Failed to fetch models: ${response.status} ${errorText}`
				);
			}

			const data = await response.json();
			console.log("[GeminiService] API response:", data);

			const modelNames: string[] = [];
			if (data && data.models && Array.isArray(data.models)) {
				data.models.forEach((model: { name?: string }) => {
					if (model.name) {
						// Extract model name from "models/gemini-1.5-flash" format
						const name = model.name.replace(/^models\//, "");
						// Only include Gemini models (filter out other model types)
						// Exclude preview, experimental, exp, latest, image, embedding, and 001 models
						if (
							name &&
							name.startsWith("gemini-") &&
							!name.includes("preview") &&
							!name.includes("experimental") &&
							!name.includes("-exp") &&
							!name.includes("latest") &&
							!name.includes("image") &&
							!name.includes("embedding") &&
							!name.includes("embed") &&
							!name.includes("001") &&
							!modelNames.includes(name)
						) {
							modelNames.push(name);
						}
					}
				});
			}

			// Sort models: newer versions first, then by type (pro before flash)
			modelNames.sort((a, b) => {
				// Extract version numbers for comparison
				const getVersion = (name: string) => {
					const match = name.match(/gemini-(\d+)\.(\d+)/);
					return match ? parseFloat(`${match[1]}.${match[2]}`) : 0;
				};
				const versionA = getVersion(a);
				const versionB = getVersion(b);

				if (versionB !== versionA) {
					return versionB - versionA; // Higher version first
				}

				// If same version, prefer pro over flash
				if (a.includes("pro") && !b.includes("pro")) return -1;
				if (!a.includes("pro") && b.includes("pro")) return 1;

				return a.localeCompare(b);
			});

			console.log("[GeminiService] Found models:", modelNames);
			return modelNames;
		} catch (error) {
			console.error("[GeminiService] listAvailableModels error:", error);
			return [];
		}
	}

	updateConfig(config: Partial<GeminiConfig>): void {
		if (config.apiKey) this.apiKey = config.apiKey;
		if (config.modelName) {
			this.modelName = config.modelName;
			console.log(`[GeminiService] Model updated to: ${this.modelName}`);
		}
		if (config.temperature !== undefined) this.temperature = config.temperature;
		if (config.maxTokens !== undefined) this.maxTokens = config.maxTokens;

		this.model = this.createModel();
	}

	getModelName(): string {
		return this.modelName;
	}

	async generateSVGLogo(description: string): Promise<string> {
		const previousHistory = [...this.chatHistory];
		this.chatHistory = [];

		try {
			// Format the prompt template with the description
			const formattedPrompt = await this.logoGenerationPrompt.formatMessages({
				description: description.trim(),
			});

			// Convert LangChain messages to our format for sendMessage
			const promptText = formattedPrompt
				.map((msg) => {
					if (msg.getType() === "system") {
						return `[System]: ${msg.content}`;
					} else if (msg.getType() === "human") {
						return msg.content;
					} else if (msg.getType() === "ai") {
						return `[Assistant]: ${msg.content}`;
					}
					return msg.content;
				})
				.join("\n\n");

			const response = await this.sendMessage(promptText);
			this.chatHistory = previousHistory;
			// Use the output parser to extract SVG
			return await this.svgOutputParser.parse(response);
		} catch (error) {
			this.chatHistory = previousHistory;
			throw error;
		}
	}

	async refineSVGLogo(
		currentSVG: string,
		refinementRequest: string
	): Promise<string> {
		const previousHistory = [...this.chatHistory];
		this.chatHistory = [];

		try {
			// Format the refinement prompt template
			const formattedPrompt = await this.logoRefinementPrompt.formatMessages({
				currentSVG: currentSVG.trim(),
				refinementRequest: refinementRequest.trim(),
			});

			// Convert LangChain messages to our format for sendMessage
			const promptText = formattedPrompt
				.map((msg) => {
					if (msg.getType() === "system") {
						return `[System]: ${msg.content}`;
					} else if (msg.getType() === "human") {
						return msg.content;
					} else if (msg.getType() === "ai") {
						return `[Assistant]: ${msg.content}`;
					}
					return msg.content;
				})
				.join("\n\n");

			const response = await this.sendMessage(promptText);
			this.chatHistory = previousHistory;
			// Use the output parser to extract SVG
			return await this.svgOutputParser.parse(response);
		} catch (error) {
			this.chatHistory = previousHistory;
			throw error;
		}
	}
}
