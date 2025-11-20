import { GoogleGenerativeAI } from "@google/generative-ai";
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

// Prompt templates for logo generation
const createLogoGenerationPrompt = (description: string): string =>
	`You are an expert SVG logo designer. Create a professional SVG logo based on: "${description}"

DESIGN PRINCIPLES:
- Simplicity: Clean and recognizable at any size
- Scalability: Use vector shapes and paths
- Balance: Center design within viewBox
- Color: Use vibrant, professional colors with gradients
- Typography: Simple, bold fonts if needed

TECHNICAL REQUIREMENTS:
- Use viewBox="0 0 200 200"
- Center all elements
- Use SVG paths, shapes, and groups
- Apply fills, strokes, and gradients
- Keep code clean and well-formatted

OUTPUT: Return ONLY the complete SVG code. No explanations, markdown, or code block markers.
Start with <svg and end with </svg>.`;

const createLogoRefinementPrompt = (
	currentSVG: string,
	refinementRequest: string
): string =>
	`You are an expert SVG logo designer. Refine this logo based on: "${refinementRequest}"

CURRENT LOGO:
${currentSVG}

INSTRUCTIONS:
- Apply requested modifications while maintaining core identity
- Keep same viewBox unless size change requested
- Maintain professional design principles
- Preserve or improve color schemes and gradients

OUTPUT: Return ONLY the complete refined SVG code. No explanations or markdown.
Start with <svg and end with </svg>.`;

export class GeminiService {
	private model: ChatGoogleGenerativeAI;
	private modelName: string;
	private temperature: number;
	private maxTokens: number;
	private apiKey: string;
	private chatHistory: ChatMessage[] = [];

	constructor(config: GeminiConfig) {
		this.modelName = config.modelName || "gemini-2.5-flash";
		this.temperature = config.temperature ?? 1.0;
		this.maxTokens = config.maxTokens ?? 2048;
		this.apiKey = config.apiKey;
		this.model = this.createModel();
	}

	private createModel(): ChatGoogleGenerativeAI {
		const cleanModelName = this.modelName.replace(/^models\//, "");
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

		const model = genAI.getGenerativeModel({
			model: cleanModelName,
			generationConfig: {
				temperature: this.temperature,
				maxOutputTokens,
			},
		});

		const lastMessage = messages[messages.length - 1];
		if (!lastMessage || lastMessage[0] !== "human") {
			throw new Error("Last message must be from human/user");
		}

		let text = "";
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
			if (
				invokeError instanceof Error &&
				invokeError.message.includes(
					"Cannot read properties of undefined (reading 'length')"
				)
			) {
				try {
					response = await this.invokeWithDirectSDK(messages);
				} catch {
					this.chatHistory.pop();
					throw invokeError;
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
			if (!apiKey) return [];

			const genAI = new GoogleGenerativeAI(apiKey);
			// @ts-expect-error - listModels may not be in type definitions but exists at runtime
			const response = await genAI.listModels();

			const modelNames: string[] = [];
			if (response.models && Array.isArray(response.models)) {
				response.models.forEach((model: { name?: string }) => {
					if (model.name) {
						const name = model.name.replace(/^models\//, "");
						if (name && !modelNames.includes(name)) {
							modelNames.push(name);
						}
					}
				});
			}
			return modelNames;
		} catch {
			return [];
		}
	}

	updateConfig(config: Partial<GeminiConfig>): void {
		if (config.apiKey) this.apiKey = config.apiKey;
		if (config.modelName) this.modelName = config.modelName;
		if (config.temperature !== undefined) this.temperature = config.temperature;
		if (config.maxTokens !== undefined) this.maxTokens = config.maxTokens;

		this.model = this.createModel();
	}

	async generateSVGLogo(description: string): Promise<string> {
		const previousHistory = [...this.chatHistory];
		this.chatHistory = [];

		try {
			const response = await this.sendMessage(
				createLogoGenerationPrompt(description)
			);
			this.chatHistory = previousHistory;
			return extractSVGFromResponse(response);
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
			const response = await this.sendMessage(
				createLogoRefinementPrompt(currentSVG, refinementRequest)
			);
			this.chatHistory = previousHistory;
			return extractSVGFromResponse(response);
		} catch (error) {
			this.chatHistory = previousHistory;
			throw error;
		}
	}
}
