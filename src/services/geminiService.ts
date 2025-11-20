import { GoogleGenerativeAI } from "@google/generative-ai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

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

		const cleanModelName = this.modelName.replace(/^models\//, "");

		this.model = new ChatGoogleGenerativeAI({
			model: cleanModelName,
			temperature: this.temperature,
			maxOutputTokens: this.maxTokens,
			apiKey: this.apiKey,
		});
	}

	/**
	 * Fallback method to invoke model directly using Google Generative AI SDK
	 * when LangChain has issues processing the response
	 */
	private async invokeWithDirectSDK(
		messages: Array<[string, string]>
	): Promise<{ content: string }> {
		console.log("[invokeWithDirectSDK] Using direct Google AI SDK");
		console.log("[invokeWithDirectSDK] Messages count:", messages.length);
		const { GoogleGenerativeAI } = await import("@google/generative-ai");

		const genAI = new GoogleGenerativeAI(this.apiKey);
		const cleanModelName = this.modelName.replace(/^models\//, "");
		console.log("[invokeWithDirectSDK] Model name:", cleanModelName);

		// For logo generation, we need more tokens since SVG code can be lengthy
		// Also account for thinking tokens in models that use them (can use 8k+ tokens)
		// Set to a high value to ensure we have room for both thinking and output
		const maxOutputTokens = Math.max(this.maxTokens, 32768);

		const model = genAI.getGenerativeModel({
			model: cleanModelName,
			generationConfig: {
				temperature: this.temperature,
				maxOutputTokens: maxOutputTokens,
			},
		});

		console.log(
			"[invokeWithDirectSDK] Using maxOutputTokens:",
			maxOutputTokens
		);

		// Get the last message (user message)
		const lastMessage = messages[messages.length - 1];
		if (!lastMessage || lastMessage[0] !== "human") {
			throw new Error("Last message must be from human/user");
		}

		console.log(
			"[invokeWithDirectSDK] Last message:",
			lastMessage[1].substring(0, 100) + "..."
		);

		// If there's history, use startChat, otherwise use generateContent
		let text = "";
		let response: unknown = null;

		if (messages.length > 1) {
			// Convert LangChain format to Google AI format for history
			const history = messages.slice(0, -1).map(([role, content]) => ({
				role: role === "human" ? "user" : "model",
				parts: [{ text: content }],
			}));

			console.log(
				"[invokeWithDirectSDK] Using chat with history, history length:",
				history.length
			);
			const chat = model.startChat({ history });
			const result = await chat.sendMessage(lastMessage[1]);
			response = result.response;
			if (
				response &&
				typeof response === "object" &&
				"text" in response &&
				typeof (response as { text: () => string }).text === "function"
			) {
				text = (response as { text: () => string }).text();
			}
			console.log(
				"[invokeWithDirectSDK] Chat response text length:",
				text.length
			);
		} else {
			// No history, use generateContent directly
			console.log("[invokeWithDirectSDK] Using generateContent (no history)");
			const result = await model.generateContent(lastMessage[1]);
			console.log("[invokeWithDirectSDK] Result:", result);
			console.log("[invokeWithDirectSDK] Result keys:", Object.keys(result));

			response = result.response;
			console.log("[invokeWithDirectSDK] Response:", response);
			if (response && typeof response === "object") {
				console.log(
					"[invokeWithDirectSDK] Response keys:",
					Object.keys(response)
				);
				if ("candidates" in response) {
					console.log(
						"[invokeWithDirectSDK] Response.candidates:",
						(response as { candidates: unknown }).candidates
					);
				}
				if ("promptFeedback" in response) {
					console.log(
						"[invokeWithDirectSDK] Response.promptFeedback:",
						(response as { promptFeedback: unknown }).promptFeedback
					);
				}
			}

			// Check if response was blocked
			if (
				response &&
				typeof response === "object" &&
				"promptFeedback" in response
			) {
				const promptFeedback = (
					response as { promptFeedback: { blockReason?: string } }
				).promptFeedback;
				if (
					promptFeedback &&
					typeof promptFeedback === "object" &&
					"blockReason" in promptFeedback &&
					promptFeedback.blockReason
				) {
					console.error(
						"[invokeWithDirectSDK] Response was blocked:",
						promptFeedback.blockReason
					);
					throw new Error(
						`Response was blocked: ${promptFeedback.blockReason}`
					);
				}
			}

			// Check candidates
			if (
				response &&
				typeof response === "object" &&
				"candidates" in response
			) {
				const candidates = (response as { candidates: unknown[] }).candidates;
				if (Array.isArray(candidates) && candidates.length > 0) {
					const firstCandidate = candidates[0];
					console.log("[invokeWithDirectSDK] First candidate:", firstCandidate);
					console.log(
						"[invokeWithDirectSDK] First candidate keys:",
						Object.keys(firstCandidate || {})
					);

					// Check if candidate was blocked
					if (
						firstCandidate &&
						typeof firstCandidate === "object" &&
						"finishReason" in firstCandidate
					) {
						const finishReason = (firstCandidate as { finishReason: string })
							.finishReason;
						console.log("[invokeWithDirectSDK] Finish reason:", finishReason);
						if (finishReason === "MAX_TOKENS") {
							console.warn(
								"[invokeWithDirectSDK] Response hit token limit - may be truncated"
							);
							// Still try to extract text even if truncated
						} else if (finishReason !== "STOP") {
							console.warn(
								"[invokeWithDirectSDK] Unexpected finish reason:",
								finishReason
							);
						}
					}

					// Try to get text from parts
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
						if (
							content &&
							typeof content === "object" &&
							"parts" in content &&
							Array.isArray(content.parts)
						) {
							console.log(
								"[invokeWithDirectSDK] Content parts:",
								content.parts
							);
							const parts = content.parts;
							if (parts.length > 0) {
								const textParts = parts
									.filter(
										(part) =>
											part &&
											typeof part === "object" &&
											"text" in part &&
											typeof part.text === "string"
									)
									.map((part) => (part as { text: string }).text);
								if (textParts.length > 0) {
									text = textParts.join("");
									console.log(
										"[invokeWithDirectSDK] Extracted text from parts, length:",
										text.length
									);
								}
							}
						}
					}
				}
			}

			// Try the standard text() method
			if (
				!text &&
				response &&
				typeof response === "object" &&
				"text" in response &&
				typeof (response as { text: () => string }).text === "function"
			) {
				try {
					text = (response as { text: () => string }).text();
					console.log(
						"[invokeWithDirectSDK] GenerateContent response text length:",
						text?.length || 0
					);
				} catch (textError) {
					console.error(
						"[invokeWithDirectSDK] Error calling response.text():",
						textError
					);
				}
			}
		}

		if (!text || text.trim().length === 0) {
			console.error("[invokeWithDirectSDK] Empty response text received");
			console.error(
				"[invokeWithDirectSDK] Full response structure:",
				JSON.stringify(response, null, 2)
			);

			// Check if it was a token limit issue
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
								"Response hit the maximum token limit. The model used all available tokens for thinking/internal reasoning, leaving no room for the output. Please increase maxOutputTokens in the configuration."
							);
						}
					}
				}
			}

			throw new Error(
				"Received empty response from Google AI SDK. The response may have been blocked or filtered."
			);
		}

		console.log(
			"[invokeWithDirectSDK] Successfully extracted text, length:",
			text.length
		);
		return { content: text };
	}

	private convertToLangchainMessages(): Array<[string, string]> {
		console.log("[convertToLangchainMessages] Starting conversion");

		// Step 1: Ensure chatHistory is initialized and is an array
		console.log("[convertToLangchainMessages] Step 1: Checking chatHistory");
		console.log(
			"[convertToLangchainMessages] chatHistory exists:",
			!!this.chatHistory
		);
		console.log(
			"[convertToLangchainMessages] chatHistory type:",
			typeof this.chatHistory
		);
		console.log(
			"[convertToLangchainMessages] chatHistory is array:",
			Array.isArray(this.chatHistory)
		);

		if (!this.chatHistory) {
			console.log(
				"[convertToLangchainMessages] chatHistory is falsy, initializing"
			);
			this.chatHistory = [];
		}

		if (!Array.isArray(this.chatHistory)) {
			console.warn(
				"[convertToLangchainMessages] chatHistory is not an array, resetting to empty array"
			);
			this.chatHistory = [];
			return [];
		}

		console.log(
			"[convertToLangchainMessages] chatHistory length:",
			this.chatHistory.length
		);

		// Step 2: Filter out invalid messages
		console.log(
			"[convertToLangchainMessages] Step 2: Filtering valid messages"
		);
		const validMessages = this.chatHistory.filter((msg, index) => {
			console.log(
				`[convertToLangchainMessages] Checking message ${index}:`,
				msg
			);
			if (!msg || typeof msg !== "object") {
				console.log(
					`[convertToLangchainMessages] Message ${index} is not an object`
				);
				return false;
			}
			if (!msg.role || typeof msg.role !== "string") {
				console.log(
					`[convertToLangchainMessages] Message ${index} has invalid role:`,
					msg.role
				);
				return false;
			}
			if (!msg.content || typeof msg.content !== "string") {
				console.log(
					`[convertToLangchainMessages] Message ${index} has invalid content:`,
					typeof msg.content
				);
				return false;
			}
			if (msg.content.trim().length === 0) {
				console.log(
					`[convertToLangchainMessages] Message ${index} has empty content`
				);
				return false;
			}
			console.log(`[convertToLangchainMessages] Message ${index} is valid`);
			return true;
		});

		console.log(
			"[convertToLangchainMessages] Valid messages count:",
			validMessages.length
		);

		// Step 3: Convert to LangChain format
		console.log(
			"[convertToLangchainMessages] Step 3: Converting to LangChain format"
		);
		const langchainMessages: Array<[string, string]> = [];

		for (let i = 0; i < validMessages.length; i++) {
			const msg = validMessages[i];
			console.log(`[convertToLangchainMessages] Converting message ${i}:`, msg);
			try {
				if (msg.role === "user") {
					langchainMessages.push(["human", msg.content.trim()]);
					console.log(
						`[convertToLangchainMessages] Message ${i} converted to human`
					);
				} else if (msg.role === "assistant") {
					langchainMessages.push(["ai", msg.content.trim()]);
					console.log(
						`[convertToLangchainMessages] Message ${i} converted to ai`
					);
				} else if (msg.role === "system") {
					langchainMessages.push(["human", `[System]: ${msg.content.trim()}`]);
					console.log(
						`[convertToLangchainMessages] Message ${i} converted to system`
					);
				} else {
					// Unknown role, treat as human message
					console.warn(
						`[convertToLangchainMessages] Unknown message role: ${msg.role}, treating as human`
					);
					langchainMessages.push(["human", msg.content.trim()]);
				}
			} catch (error) {
				console.error(
					`[convertToLangchainMessages] Error converting message at index ${i}:`,
					error
				);
				// Skip this message and continue
			}
		}

		console.log(
			"[convertToLangchainMessages] Final langchainMessages:",
			langchainMessages
		);
		console.log(
			"[convertToLangchainMessages] Final langchainMessages length:",
			langchainMessages.length
		);
		return langchainMessages;
	}

	async sendMessage(message: string): Promise<string> {
		console.log("[sendMessage] Starting sendMessage");
		console.log("[sendMessage] Input message type:", typeof message);
		console.log("[sendMessage] Input message length:", message?.length);

		try {
			// Step 1: Validate API key
			console.log("[sendMessage] Step 1: Validating API key");
			console.log("[sendMessage] API key exists:", !!this.apiKey);
			console.log("[sendMessage] API key type:", typeof this.apiKey);
			if (
				!this.apiKey ||
				typeof this.apiKey !== "string" ||
				this.apiKey.trim() === ""
			) {
				throw new Error(
					"API key is missing. Please enter your API key in the configuration panel."
				);
			}

			// Step 2: Validate message
			console.log("[sendMessage] Step 2: Validating message");
			if (
				!message ||
				typeof message !== "string" ||
				message.trim().length === 0
			) {
				throw new Error("Invalid message: message must be a non-empty string");
			}

			// Step 3: Ensure chatHistory is initialized
			console.log("[sendMessage] Step 3: Checking chatHistory");
			console.log("[sendMessage] chatHistory type:", typeof this.chatHistory);
			console.log(
				"[sendMessage] chatHistory is array:",
				Array.isArray(this.chatHistory)
			);
			console.log(
				"[sendMessage] chatHistory length:",
				this.chatHistory?.length
			);
			if (!Array.isArray(this.chatHistory)) {
				console.log("[sendMessage] chatHistory is not array, initializing");
				this.chatHistory = [];
			}

			// Step 4: Add user message to history
			console.log("[sendMessage] Step 4: Adding user message to history");
			this.chatHistory.push({ role: "user", content: message.trim() });
			console.log(
				"[sendMessage] chatHistory length after push:",
				this.chatHistory.length
			);

			// Step 5: Convert to LangChain format
			console.log("[sendMessage] Step 5: Converting to LangChain format");
			const messages = this.convertToLangchainMessages();
			console.log("[sendMessage] Converted messages:", messages);
			console.log("[sendMessage] Converted messages type:", typeof messages);
			console.log(
				"[sendMessage] Converted messages is array:",
				Array.isArray(messages)
			);

			// Step 6: Validate messages array
			console.log("[sendMessage] Step 6: Validating messages array");
			if (!Array.isArray(messages)) {
				console.error("[sendMessage] messages is not an array:", messages);
				throw new Error(
					`Failed to convert messages to LangChain format: expected array, got ${typeof messages}`
				);
			}

			console.log("[sendMessage] messages.length:", messages?.length);
			if (messages.length === 0) {
				console.error("[sendMessage] messages array is empty");
				throw new Error(
					"No messages to send. Chat history conversion resulted in empty array."
				);
			}

			// Step 7: Validate each message in the array
			console.log("[sendMessage] Step 7: Validating each message");
			for (let i = 0; i < messages.length; i++) {
				const msg = messages[i];
				console.log(`[sendMessage] Validating message ${i}:`, msg);
				console.log(`[sendMessage] Message ${i} is array:`, Array.isArray(msg));
				console.log(`[sendMessage] Message ${i} length:`, msg?.length);

				if (!Array.isArray(msg)) {
					console.error(`[sendMessage] Message ${i} is not an array:`, msg);
					throw new Error(
						`Invalid message format at index ${i}: expected [string, string], got ${JSON.stringify(
							msg
						)}`
					);
				}

				if (msg.length === undefined || typeof msg.length !== "number") {
					console.error(
						`[sendMessage] Message ${i} has invalid length property:`,
						msg
					);
					throw new Error(
						`Invalid message format at index ${i}: length property is invalid`
					);
				}

				if (msg.length !== 2) {
					console.error(
						`[sendMessage] Message ${i} has wrong length:`,
						msg.length
					);
					throw new Error(
						`Invalid message format at index ${i}: expected [string, string], got array of length ${msg.length}`
					);
				}

				if (typeof msg[0] !== "string" || typeof msg[1] !== "string") {
					console.error(
						`[sendMessage] Message ${i} has wrong types:`,
						typeof msg[0],
						typeof msg[1]
					);
					throw new Error(
						`Invalid message types at index ${i}: expected [string, string], got [${typeof msg[0]}, ${typeof msg[1]}]`
					);
				}
			}

			// Step 8: Invoke the model
			console.log("[sendMessage] Step 8: Invoking model");
			console.log("[sendMessage] Model type:", typeof this.model);
			console.log(
				"[sendMessage] Model has invoke method:",
				typeof this.model?.invoke
			);
			let response;
			try {
				console.log(
					"[sendMessage] Calling model.invoke with messages:",
					messages
				);
				response = await this.model.invoke(messages);
				console.log("[sendMessage] Model invoke completed");
				console.log("[sendMessage] Response type:", typeof response);
				console.log("[sendMessage] Response is null:", response === null);
				console.log(
					"[sendMessage] Response is undefined:",
					response === undefined
				);
				console.log(
					"[sendMessage] Response keys:",
					response && typeof response === "object"
						? Object.keys(response)
						: "N/A"
				);
			} catch (invokeError) {
				console.error("[sendMessage] Model invoke error:", invokeError);
				console.error("[sendMessage] Invoke error type:", typeof invokeError);
				console.error(
					"[sendMessage] Invoke error message:",
					invokeError instanceof Error
						? invokeError.message
						: String(invokeError)
				);

				// Check if this is the LangChain internal error - try fallback to direct Google AI SDK
				if (
					invokeError instanceof Error &&
					invokeError.message.includes(
						"Cannot read properties of undefined (reading 'length')"
					)
				) {
					console.log(
						"[sendMessage] Detected LangChain internal error, trying fallback with Google AI SDK directly"
					);
					try {
						response = await this.invokeWithDirectSDK(messages);
						console.log("[sendMessage] Fallback SDK call succeeded");
					} catch (fallbackError) {
						console.error(
							"[sendMessage] Fallback SDK call also failed:",
							fallbackError
						);
						// Remove the user message we just added since the call failed
						this.chatHistory.pop();
						throw invokeError; // Throw original error
					}
				} else {
					// Remove the user message we just added since the call failed
					this.chatHistory.pop();
					throw invokeError;
				}
			}

			// Step 9: Validate response exists
			console.log("[sendMessage] Step 9: Validating response");
			if (response === null || response === undefined) {
				console.error("[sendMessage] Response is null or undefined");
				this.chatHistory.pop(); // Remove user message
				throw new Error("Received null or undefined response from Gemini API");
			}

			// Step 10: Extract text from response
			// LangChain AIMessage typically has a `content` property that can be string or array
			console.log("[sendMessage] Step 10: Extracting text from response");
			let responseText: string = "";

			try {
				console.log("[sendMessage] Response structure check:");
				console.log("[sendMessage] - response exists:", !!response);
				console.log("[sendMessage] - response type:", typeof response);
				console.log(
					"[sendMessage] - response is object:",
					typeof response === "object"
				);
				console.log(
					"[sendMessage] - response has 'content':",
					response && typeof response === "object" && "content" in response
				);
				console.log(
					"[sendMessage] - response has 'text':",
					response && typeof response === "object" && "text" in response
				);

				// Check if response has content property (standard LangChain AIMessage)
				if (response && typeof response === "object" && "content" in response) {
					console.log("[sendMessage] Response has 'content' property");
					const content = (response as { content: unknown }).content;
					console.log("[sendMessage] Content type:", typeof content);
					console.log("[sendMessage] Content is null:", content === null);
					console.log(
						"[sendMessage] Content is undefined:",
						content === undefined
					);
					console.log(
						"[sendMessage] Content is array:",
						Array.isArray(content)
					);

					if (typeof content === "string") {
						console.log(
							"[sendMessage] Content is string, length:",
							content.length
						);
						responseText = content;
					} else if (content !== null && content !== undefined) {
						if (Array.isArray(content)) {
							console.log("[sendMessage] Content is array");
							console.log("[sendMessage] Content array length check:");
							console.log("[sendMessage] - content exists:", !!content);
							console.log(
								"[sendMessage] - content.length type:",
								typeof content?.length
							);
							console.log(
								"[sendMessage] - content.length value:",
								content?.length
							);

							// Content is an array of message chunks
							// Double-check it's actually an array and has length property
							if (!content) {
								console.error("[sendMessage] Content array is falsy");
								throw new Error("Content array is falsy");
							}

							if (typeof content.length !== "number") {
								console.error(
									"[sendMessage] Content.length is not a number:",
									typeof content.length
								);
								throw new Error(
									`Content.length is not a number, got ${typeof content.length}`
								);
							}

							console.log(
								"[sendMessage] Content array length:",
								content.length
							);
							if (content.length === 0) {
								console.error("[sendMessage] Content array is empty");
								throw new Error("Received empty content array from Gemini API");
							}

							// Process each chunk in the array
							console.log("[sendMessage] Processing content array chunks");
							const textParts: string[] = [];
							const arrayLength = content.length; // Store length to avoid repeated access
							console.log("[sendMessage] Array length stored:", arrayLength);

							for (let i = 0; i < arrayLength; i++) {
								console.log(
									`[sendMessage] Processing chunk ${i} of ${arrayLength}`
								);
								const chunk = content[i];
								console.log(`[sendMessage] Chunk ${i} type:`, typeof chunk);
								console.log(
									`[sendMessage] Chunk ${i} is null:`,
									chunk === null
								);
								console.log(
									`[sendMessage] Chunk ${i} is undefined:`,
									chunk === undefined
								);

								if (chunk === null || chunk === undefined) {
									console.log(
										`[sendMessage] Skipping null/undefined chunk ${i}`
									);
									continue; // Skip null/undefined chunks
								}

								if (typeof chunk === "string") {
									console.log(
										`[sendMessage] Chunk ${i} is string, length:`,
										chunk.length
									);
									textParts.push(chunk);
								} else if (chunk && typeof chunk === "object") {
									console.log(
										`[sendMessage] Chunk ${i} is object, keys:`,
										Object.keys(chunk)
									);
									// Try to extract text from chunk object
									if ("text" in chunk) {
										const textValue = (chunk as { text: unknown }).text;
										console.log(
											`[sendMessage] Chunk ${i} has text property, type:`,
											typeof textValue
										);
										if (typeof textValue === "string" && textValue.length > 0) {
											textParts.push(textValue);
										}
									} else if ("content" in chunk) {
										console.log(
											`[sendMessage] Chunk ${i} has content property`
										);
										// Nested content
										const nestedContent = (chunk as { content: unknown })
											.content;
										console.log(
											`[sendMessage] Nested content type:`,
											typeof nestedContent
										);
										if (typeof nestedContent === "string") {
											textParts.push(nestedContent);
										}
									}
								}
							}

							console.log(
								"[sendMessage] Text parts extracted:",
								textParts.length
							);
							if (textParts.length === 0) {
								console.error(
									"[sendMessage] No text parts extracted from array"
								);
								throw new Error(
									"Could not extract text from response content array"
								);
							}

							responseText = textParts.join("\n");
							console.log(
								"[sendMessage] Final responseText length:",
								responseText.length
							);
						} else if (typeof content === "object") {
							console.log("[sendMessage] Content is object (not array)");
							// Content is an object, try to extract text
							if ("text" in content) {
								const textValue = (content as { text: unknown }).text;
								responseText =
									typeof textValue === "string"
										? textValue
										: String(textValue || "");
							} else {
								// Last resort: stringify the object
								responseText = JSON.stringify(content);
							}
						} else {
							console.log(
								"[sendMessage] Content is primitive, converting to string"
							);
							responseText = String(content);
						}
					} else {
						// Content is null/undefined
						console.error("[sendMessage] Content is null or undefined");
						throw new Error("Response content is null or undefined");
					}
				} else if (
					response &&
					typeof response === "object" &&
					"text" in response
				) {
					console.log("[sendMessage] Response has 'text' property directly");
					// Response has text property directly
					const textValue = (response as { text: unknown }).text;
					responseText =
						typeof textValue === "string" ? textValue : String(textValue || "");
				} else if (typeof response === "string") {
					console.log("[sendMessage] Response is already a string");
					// Response is already a string
					responseText = response;
				} else {
					console.log("[sendMessage] Unknown response structure, stringifying");
					// Unknown structure, try to stringify
					responseText = String(response);
				}
			} catch (extractError) {
				console.error("[sendMessage] Error extracting text:", extractError);
				console.error("[sendMessage] Extract error type:", typeof extractError);
				console.error(
					"[sendMessage] Extract error message:",
					extractError instanceof Error
						? extractError.message
						: String(extractError)
				);
				console.error(
					"[sendMessage] Extract error stack:",
					extractError instanceof Error ? extractError.stack : "N/A"
				);
				// Remove user message on extraction error
				this.chatHistory.pop();
				const errorMsg =
					extractError instanceof Error
						? extractError.message
						: "Unknown error extracting response";
				throw new Error(
					`Failed to extract text from response: ${errorMsg}. Response structure: ${JSON.stringify(
						Object.keys(response || {})
					)}`
				);
			}

			// Step 11: Validate extracted text
			console.log("[sendMessage] Step 11: Validating extracted text");
			console.log("[sendMessage] responseText type:", typeof responseText);
			console.log("[sendMessage] responseText exists:", !!responseText);
			console.log("[sendMessage] responseText length:", responseText?.length);
			if (
				!responseText ||
				typeof responseText !== "string" ||
				responseText.trim().length === 0
			) {
				console.error("[sendMessage] Invalid responseText:", responseText);
				this.chatHistory.pop(); // Remove user message
				throw new Error(
					"Received empty or invalid response text from Gemini API"
				);
			}

			// Step 12: Add assistant response to history and return
			console.log(
				"[sendMessage] Step 12: Adding response to history and returning"
			);
			this.chatHistory.push({
				role: "assistant",
				content: responseText.trim(),
			});
			console.log("[sendMessage] Successfully completed sendMessage");
			return responseText.trim();
		} catch (error) {
			console.error("[sendMessage] Caught error in sendMessage:");
			console.error("[sendMessage] Error type:", typeof error);
			console.error(
				"[sendMessage] Error is Error instance:",
				error instanceof Error
			);
			console.error(
				"[sendMessage] Error message:",
				error instanceof Error ? error.message : String(error)
			);
			console.error(
				"[sendMessage] Error stack:",
				error instanceof Error ? error.stack : "N/A"
			);
			if (error instanceof Error) {
				const errorMessage = error.message;

				if (
					errorMessage.includes("429") ||
					errorMessage.includes("quota") ||
					errorMessage.includes("Quota exceeded")
				) {
					if (
						errorMessage.includes("gemini-3-pro-preview") ||
						errorMessage.includes("gemini-3-pro")
					) {
						throw new Error(
							"Gemini 3 Pro is not available on the free tier. Please switch to a different model in the configuration panel."
						);
					}

					const retryMatch = errorMessage.match(/Please retry in ([\d.]+)s/);
					if (retryMatch) {
						const seconds = Math.ceil(parseFloat(retryMatch[1]));
						throw new Error(
							`Rate limit exceeded. Please wait ${seconds} seconds before trying again.`
						);
					}

					throw new Error(
						"Quota exceeded. Please check your API plan or try switching to a different model."
					);
				}

				if (
					errorMessage.includes("404") ||
					errorMessage.includes("not found") ||
					errorMessage.includes("is not found") ||
					errorMessage.includes("not available")
				) {
					throw new Error(
						`Model "${this.modelName}" is not available. Try switching to a different model in the configuration panel.`
					);
				}

				if (
					errorMessage.includes("API key") ||
					errorMessage.includes("401") ||
					errorMessage.includes("403") ||
					errorMessage.includes("authentication")
				) {
					throw new Error(
						"Invalid API key. Please check your API key in the configuration panel."
					);
				}
			}

			const errorMsg = error instanceof Error ? error.message : "Unknown error";
			throw new Error(`Failed to get response from Gemini: ${errorMsg}`);
		}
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
				return [];
			}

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
		let needsReinit = false;

		if (config.apiKey) {
			this.apiKey = config.apiKey;
			needsReinit = true;
		}
		if (config.modelName) {
			this.modelName = config.modelName;
			needsReinit = true;
		}
		if (config.temperature !== undefined) {
			this.temperature = config.temperature;
			needsReinit = true;
		}
		if (config.maxTokens !== undefined) {
			this.maxTokens = config.maxTokens;
			needsReinit = true;
		}

		if (needsReinit) {
			const cleanModelName = this.modelName.replace(/^models\//, "");

			this.model = new ChatGoogleGenerativeAI({
				model: cleanModelName,
				temperature: this.temperature,
				maxOutputTokens: this.maxTokens,
				apiKey: this.apiKey,
			});
		}
	}

	/**
	 * Extracts SVG code from Gemini's response, handling various output formats
	 */
	private extractSVGFromResponse(response: string): string {
		let svgCode = response.trim();

		// First, try to find SVG wrapped in markdown code blocks
		const codeBlockMatch = svgCode.match(
			/```(?:svg|html|xml)?\s*\n?([\s\S]*?)```/i
		);
		if (codeBlockMatch && codeBlockMatch[1]) {
			svgCode = codeBlockMatch[1].trim();
		}

		// Remove any remaining markdown code block markers
		svgCode = svgCode.replace(/^```(?:svg|html|xml)?\s*\n?/i, "");
		svgCode = svgCode.replace(/\n?```\s*$/i, "");

		// Try to extract SVG element using regex (handles multiline)
		const svgMatch = svgCode.match(/<svg[\s\S]*?<\/svg>/i);
		if (svgMatch) {
			svgCode = svgMatch[0];
		}

		// Clean up any leading/trailing whitespace or newlines
		svgCode = svgCode.trim();

		// Validate that we have a valid SVG
		if (!svgCode.startsWith("<svg")) {
			// Try one more time with a more permissive match
			const permissiveMatch = svgCode.match(/<svg[\s\S]*/i);
			if (permissiveMatch) {
				svgCode = permissiveMatch[0];
				// Try to close it if it's not closed
				if (!svgCode.includes("</svg>")) {
					svgCode += "</svg>";
				}
			} else {
				throw new Error(
					"Could not extract valid SVG from response. The model may have returned an explanation instead of SVG code."
				);
			}
		}

		// Basic validation: ensure it has opening and closing tags
		if (!svgCode.includes("</svg>")) {
			throw new Error("Invalid SVG: missing closing tag");
		}

		return svgCode;
	}

	/**
	 * Creates a well-engineered prompt for logo generation
	 */
	private createLogoGenerationPrompt(description: string): string {
		return `You are an expert SVG logo designer with years of experience creating memorable, scalable brand identities.

TASK: Create a professional SVG logo based on this description: "${description}"

DESIGN PRINCIPLES TO FOLLOW:
1. Simplicity: The logo should be clean and recognizable at any size
2. Scalability: Use vector shapes, paths, and geometric forms - avoid fine details that won't scale
3. Balance: Center the design within the viewBox with appropriate spacing
4. Color: Use vibrant, professional colors with good contrast. Consider using gradients for depth
5. Typography: If text is needed, use simple, bold fonts (or create text as paths)
6. Uniqueness: Make it distinctive and memorable

TECHNICAL REQUIREMENTS:
- Use viewBox="0 0 200 200" (or adjust proportionally if needed)
- Center all elements within the viewBox
- Use SVG paths, shapes (circle, rect, polygon, etc.), and groups
- Apply fills, strokes, and gradients for visual interest
- Ensure the logo works in both light and dark contexts (consider adding a subtle background if needed)
- Keep the code clean and well-formatted

OUTPUT FORMAT:
Return ONLY the complete SVG code. Do NOT include:
- Explanations
- Markdown formatting
- Code block markers
- Any text before or after the SVG tags

Start your response with <svg and end with </svg>. Here is the logo:`;
	}

	async generateSVGLogo(description: string): Promise<string> {
		const fullPrompt = this.createLogoGenerationPrompt(description);

		// Clear history for logo generation to get fresh results
		const previousHistory = [...this.chatHistory];
		this.chatHistory = [];

		try {
			const response = await this.sendMessage(fullPrompt);

			// Restore history
			this.chatHistory = previousHistory;

			// Extract and validate SVG code
			const svgCode = this.extractSVGFromResponse(response);
			return svgCode;
		} catch (error) {
			// Restore history even on error
			this.chatHistory = previousHistory;
			throw error;
		}
	}

	/**
	 * Creates a well-engineered prompt for logo refinement
	 */
	private createLogoRefinementPrompt(
		currentSVG: string,
		refinementRequest: string
	): string {
		return `You are an expert SVG logo designer. Refine and improve the provided SVG logo based on the user's request.

CURRENT LOGO SVG CODE:
${currentSVG}

USER'S REFINEMENT REQUEST: "${refinementRequest}"

INSTRUCTIONS:
1. Analyze the current logo and understand what needs to be changed
2. Apply the requested modifications while maintaining the logo's core identity
3. Keep the same viewBox dimensions unless the user specifically requests a size change
4. Maintain professional design principles: simplicity, balance, scalability
5. Preserve or improve color schemes, gradients, and visual hierarchy
6. Ensure the refined logo is still centered and well-balanced

TECHNICAL REQUIREMENTS:
- Return ONLY the complete refined SVG code
- Do NOT include explanations, markdown, or code block markers
- Start with <svg and end with </svg>
- Keep the code clean and well-formatted

Here is the refined logo:`;
	}

	async refineSVGLogo(
		currentSVG: string,
		refinementRequest: string
	): Promise<string> {
		const fullPrompt = this.createLogoRefinementPrompt(
			currentSVG,
			refinementRequest
		);

		const previousHistory = [...this.chatHistory];
		this.chatHistory = [];

		try {
			const response = await this.sendMessage(fullPrompt);

			this.chatHistory = previousHistory;

			// Extract and validate SVG code
			const svgCode = this.extractSVGFromResponse(response);
			return svgCode;
		} catch (error) {
			// Restore history even on error
			this.chatHistory = previousHistory;
			throw error;
		}
	}
}
