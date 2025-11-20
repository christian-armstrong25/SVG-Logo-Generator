import { useState } from "react";
import { GeminiConfig, GeminiService } from "../services/geminiService";
import { Button } from "./ui/Button";
import { FormField } from "./ui/FormField";

interface ConfigPanelProps {
	onConfigUpdate: (config: GeminiConfig) => void;
	currentConfig: GeminiConfig;
	availableModels?: string[];
	onModelsFetched?: (models: string[]) => void;
}

const DEFAULT_MODELS = [
	"gemini-2.5-flash",
	"gemini-2.5-pro",
	"gemini-1.5-flash",
	"gemini-1.5-pro",
	"gemini-2.5-flash-lite",
	"gemini-2.0-flash-exp",
];

export default function ConfigPanel({
	onConfigUpdate,
	currentConfig,
	availableModels = [],
	onModelsFetched,
}: ConfigPanelProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [apiKey, setApiKey] = useState(currentConfig.apiKey);
	const [modelName, setModelName] = useState(
		currentConfig.modelName || "gemini-2.5-flash"
	);
	const [temperature, setTemperature] = useState(
		currentConfig.temperature ?? 1.0
	);
	const [maxTokens, setMaxTokens] = useState(currentConfig.maxTokens ?? 2048);
	const [thinkingLevel, setThinkingLevel] = useState<"low" | "medium" | "high">(
		currentConfig.thinkingLevel || "high"
	);
	const [loadingModels, setLoadingModels] = useState(false);

	const handleListModels = async () => {
		if (!apiKey) {
			alert("Please enter an API key first");
			return;
		}
		setLoadingModels(true);
		try {
			const models = await GeminiService.listAvailableModels(apiKey);
			onModelsFetched?.(models);
			if (models.length > 0) {
				setModelName(models[0]);
			}
		} catch {
			alert("Failed to list models. Please check your API key.");
		} finally {
			setLoadingModels(false);
		}
	};

	const handleSave = () => {
		onConfigUpdate({
			apiKey,
			modelName,
			temperature,
			maxTokens,
			thinkingLevel,
		});
		setIsOpen(false);
	};

	return (
		<div className="mb-4">
			<button
				onClick={() => setIsOpen(!isOpen)}
				className="w-full px-0 py-2 text-left text-sm font-medium text-gray-700 hover:text-gray-900 flex items-center justify-between transition-colors"
			>
				<span className="flex items-center gap-2">
					<svg
						className={`w-4 h-4 transition-transform duration-200 ${
							isOpen ? "rotate-90" : ""
						}`}
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth={2}
							d="M9 5l7 7-7 7"
						/>
					</svg>
					Configuration
				</span>
				{apiKey && <span className="text-xs text-gray-500">Configured</span>}
			</button>

			{isOpen && (
				<div className="mt-3 pt-3 border-t border-gray-200/50 space-y-4">
					<FormField
						label="API Key"
						status={
							apiKey ? (
								<span className="text-xs text-gray-500">
									({apiKey.substring(0, 10)}...)
								</span>
							) : null
						}
						helpText="You can also set VITE_GEMINI_API_KEY in a .env file in the project root."
					>
						<input
							type="password"
							value={apiKey}
							onChange={(e) => setApiKey(e.target.value)}
							placeholder="Enter your Gemini API key"
							className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all"
						/>
					</FormField>

					<FormField
						label={
							<div className="flex items-center justify-between w-full">
								<span>Model Name</span>
								<button
									type="button"
									onClick={handleListModels}
									disabled={loadingModels || !apiKey}
									className="text-xs px-3 py-1.5 bg-gradient-to-r from-indigo-100 to-purple-100 text-indigo-700 rounded-lg hover:from-indigo-200 hover:to-purple-200 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed transition-all font-medium shadow-sm"
								>
									{loadingModels ? "Loading..." : "List Available Models"}
								</button>
							</div>
						}
						helpText={
							availableModels.length > 0
								? "These are the models available for your API key."
								: "Click 'List Available Models' to see which models work with your API key."
						}
					>
						{availableModels.length > 0 && (
							<p className="text-xs text-gray-500 mb-2">
								Found {availableModels.length} available model(s)
							</p>
						)}
						<select
							value={modelName}
							onChange={(e) => setModelName(e.target.value)}
							className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 text-sm text-gray-900 bg-white shadow-sm transition-all"
						>
							{availableModels.length > 0
								? availableModels.map((model) => (
										<option key={model} value={model}>
											{model}
										</option>
								  ))
								: DEFAULT_MODELS.map((model) => (
										<option key={model} value={model}>
											{model}
										</option>
								  ))}
						</select>
					</FormField>

					<FormField
						label="Thinking Level"
						helpText="Controls the depth of the model's reasoning process"
					>
						<select
							value={thinkingLevel}
							onChange={(e) =>
								setThinkingLevel(e.target.value as "low" | "medium" | "high")
							}
							className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 text-sm text-gray-900 bg-white shadow-sm transition-all"
						>
							<option value="low">Low (Fast, Lower Cost)</option>
							<option value="medium">Medium</option>
							<option value="high">High (Default - Maximum Reasoning)</option>
						</select>
					</FormField>

					<FormField label={`Temperature: ${temperature}`}>
						<input
							type="range"
							min="0"
							max="2"
							step="0.1"
							value={temperature}
							onChange={(e) => setTemperature(parseFloat(e.target.value))}
							className="w-full h-2 bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg appearance-none cursor-pointer accent-indigo-600"
						/>
						<div className="flex justify-between text-xs text-gray-500 mt-2">
							<span>Conservative</span>
							<span>Balanced (1.0)</span>
							<span>Creative</span>
						</div>
					</FormField>

					<FormField label="Max Tokens">
						<input
							type="number"
							min="1"
							max="8192"
							value={maxTokens}
							onChange={(e) => setMaxTokens(parseInt(e.target.value))}
							className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all"
						/>
					</FormField>

					<Button onClick={handleSave} className="w-full shadow-lg">
						Save Configuration
					</Button>
				</div>
			)}
		</div>
	);
}
