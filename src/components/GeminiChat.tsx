import { useEffect, useRef, useState } from "react";
import { ChatMessage, GeminiService } from "../services/geminiService";

interface GeminiChatProps {
	geminiService: GeminiService;
}

export default function GeminiChat({ geminiService }: GeminiChatProps) {
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [input, setInput] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const messagesEndRef = useRef<HTMLDivElement>(null);

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	};

	useEffect(() => {
		scrollToBottom();
	}, [messages]);

	const handleSend = async () => {
		if (!input.trim() || isLoading) return;

		const userMessage: ChatMessage = {
			role: "user",
			content: input.trim(),
		};

		setMessages((prev) => [...prev, userMessage]);
		setInput("");
		setIsLoading(true);
		setError(null);

		try {
			const response = await geminiService.sendMessage(userMessage.content);
			setMessages((prev) => [
				...prev,
				{ role: "assistant", content: response },
			]);
		} catch (err) {
			setError(err instanceof Error ? err.message : "An error occurred");
		} finally {
			setIsLoading(false);
		}
	};

	const handleClear = () => {
		geminiService.clearHistory();
		setMessages([]);
		setError(null);
	};

	const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	};

	return (
		<div className="flex flex-col h-full max-w-4xl mx-auto">
			{/* Header */}
			<div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4 rounded-t-lg shadow-lg">
				<div className="flex justify-between items-center">
					<h1 className="text-2xl font-bold">Gemini 3 Chat</h1>
					<button
						onClick={handleClear}
						className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors text-sm font-medium"
					>
						Clear Chat
					</button>
				</div>
			</div>

			{/* Messages */}
			<div className="flex-1 overflow-y-auto p-4 bg-gray-50 space-y-4">
				{messages.length === 0 && (
					<div className="text-center text-gray-500 mt-8">
						<p className="text-lg">Start a conversation with Gemini 3</p>
						<p className="text-sm mt-2">Ask anything or request an SVG logo!</p>
					</div>
				)}

				{messages.map((message, index) => (
					<div
						key={index}
						className={`flex ${
							message.role === "user" ? "justify-end" : "justify-start"
						}`}
					>
						<div
							className={`max-w-[80%] rounded-lg p-4 ${
								message.role === "user"
									? "bg-blue-600 text-white"
									: "bg-white text-gray-800 shadow-md"
							}`}
						>
							<div className="font-semibold text-xs mb-1 opacity-75">
								{message.role === "user" ? "You" : "Gemini"}
							</div>
							<div className="whitespace-pre-wrap break-words">
								{message.content}
							</div>
						</div>
					</div>
				))}

				{isLoading && (
					<div className="flex justify-start">
						<div className="bg-white rounded-lg p-4 shadow-md">
							<div className="flex space-x-2">
								<div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
								<div
									className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
									style={{ animationDelay: "0.2s" }}
								></div>
								<div
									className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
									style={{ animationDelay: "0.4s" }}
								></div>
							</div>
						</div>
					</div>
				)}

				{error && (
					<div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-lg shadow-sm">
						<div className="flex items-start">
							<div className="flex-shrink-0">
								<svg
									className="h-5 w-5 text-red-400"
									viewBox="0 0 20 20"
									fill="currentColor"
								>
									<path
										fillRule="evenodd"
										d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
										clipRule="evenodd"
									/>
								</svg>
							</div>
							<div className="ml-3 flex-1">
								<p className="text-sm font-medium">{error}</p>
								{error.includes("free tier") && (
									<p className="mt-2 text-xs">
										Switch to a free tier model in the Configuration panel
										above.
									</p>
								)}
							</div>
						</div>
					</div>
				)}

				<div ref={messagesEndRef} />
			</div>

			{/* Input */}
			<div className="p-4 bg-white border-t border-gray-200 rounded-b-lg">
				<div className="flex space-x-2">
					<textarea
						value={input}
						onChange={(e) => setInput(e.target.value)}
						onKeyPress={handleKeyPress}
						placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
						className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
						rows={3}
						disabled={isLoading}
					/>
					<button
						onClick={handleSend}
						disabled={isLoading || !input.trim()}
						className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
					>
						Send
					</button>
				</div>
			</div>
		</div>
	);
}
