import { useEffect, useState } from "react";
import { GeminiConfig, GeminiService } from "../services/geminiService";
import { FormField } from "./ui/FormField";

interface ConfigPanelProps {
	onConfigUpdate: (config: GeminiConfig) => void;
	currentConfig: GeminiConfig;
}

const DEFAULT_MODELS = [
	"gemini-2.5-flash",
	"gemini-2.5-pro",
	"gemini-1.5-flash",
	"gemini-1.5-pro",
	"gemini-2.5-flash-lite",
];

export default function ConfigPanel({
	onConfigUpdate,
	currentConfig,
}: ConfigPanelProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [apiKey, setApiKey] = useState(currentConfig.apiKey);
	const [modelName, setModelName] = useState(
		currentConfig.modelName || "gemini-2.5-flash"
	);
	const [temperature, setTemperature] = useState(
		currentConfig.temperature ?? 1.3 // Higher default for creative logo generation
	);
	const [maxTokens, setMaxTokens] = useState(currentConfig.maxTokens ?? 2048);
	const [thinkingLevel, setThinkingLevel] = useState<"low" | "medium" | "high">(
		currentConfig.thinkingLevel || "high"
	);
	const [availableModels, setAvailableModels] = useState<string[]>([]);
	const [loadingModels, setLoadingModels] = useState(false);

	// Fetch available models when API key changes
	useEffect(() => {
		if (apiKey && apiKey.trim() !== "") {
			setLoadingModels(true);
			GeminiService.listAvailableModels(apiKey)
				.then((models) => {
					if (models.length > 0) {
						setAvailableModels(models);
						// If current model is not in the list, switch to first available
						const currentModel = currentConfig.modelName || modelName;
						if (!models.includes(currentModel)) {
							const firstModel = models[0];
							setModelName(firstModel);
							updateConfig({ modelName: firstModel });
						}
					} else {
						// If no models found, use default list
						setAvailableModels([]);
					}
				})
				.catch((error) => {
					console.error("[ConfigPanel] Error fetching models:", error);
					setAvailableModels([]);
				})
				.finally(() => {
					setLoadingModels(false);
				});
		} else {
			setAvailableModels([]);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [apiKey]);

	// Sync local state with currentConfig when it changes, but only if panel is closed
	// This prevents overwriting user's edits while they're making changes
	useEffect(() => {
		if (!isOpen) {
			setApiKey(currentConfig.apiKey);
			setModelName(currentConfig.modelName || "gemini-2.5-flash");
			setTemperature(currentConfig.temperature ?? 1.3);
			setMaxTokens(currentConfig.maxTokens ?? 2048);
			setThinkingLevel(currentConfig.thinkingLevel || "high");
		}
	}, [currentConfig, isOpen]);

	// Helper function to update config immediately
	const updateConfig = (updates: Partial<GeminiConfig>) => {
		const newConfig = {
			apiKey,
			modelName,
			temperature,
			maxTokens,
			thinkingLevel,
			...updates,
		};
		onConfigUpdate(newConfig);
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
				<div className="flex items-center gap-2">
					{currentConfig.modelName && (
						<span className="text-xs font-mono text-indigo-600 bg-indigo-50 px-2 py-1 rounded">
							{currentConfig.modelName}
						</span>
					)}
					{apiKey && <span className="text-xs text-gray-500">Configured</span>}
				</div>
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
							onChange={(e) => {
								const newApiKey = e.target.value;
								setApiKey(newApiKey);
								updateConfig({ apiKey: newApiKey });
							}}
							placeholder="Enter your Gemini API key"
							className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all"
						/>
					</FormField>

					<FormField
						label="Model Name"
						helpText={
							loadingModels
								? "Loading available models..."
								: availableModels.length > 0
								? `${availableModels.length} model(s) available for your API key`
								: "Enter your API key to see available models, or select from the default list."
						}
					>
						<select
							value={modelName}
							onChange={(e) => {
								const newModelName = e.target.value;
								console.log(
									`[ConfigPanel] Model selection changed to: ${newModelName}`
								);
								setModelName(newModelName);
								updateConfig({ modelName: newModelName });
							}}
							disabled={loadingModels}
							className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 text-sm text-gray-900 bg-white shadow-sm transition-all disabled:bg-gray-100 disabled:cursor-not-allowed"
						>
							{loadingModels ? (
								<option>Loading models...</option>
							) : availableModels.length > 0 ? (
								availableModels.map((model) => (
									<option key={model} value={model}>
										{model}
									</option>
								))
							) : (
								DEFAULT_MODELS.map((model) => (
									<option key={model} value={model}>
										{model}
									</option>
								))
							)}
						</select>
					</FormField>

					<FormField
						label="Thinking Level"
						helpText="Controls the depth of the model's reasoning process"
					>
						<select
							value={thinkingLevel}
							onChange={(e) => {
								const newThinkingLevel = e.target.value as
									| "low"
									| "medium"
									| "high";
								setThinkingLevel(newThinkingLevel);
								updateConfig({ thinkingLevel: newThinkingLevel });
							}}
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
							onChange={(e) => {
								const newTemperature = parseFloat(e.target.value);
								setTemperature(newTemperature);
								updateConfig({ temperature: newTemperature });
							}}
							className="w-full h-2 bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg appearance-none cursor-pointer accent-indigo-600"
						/>
						<div className="flex justify-between text-xs text-gray-500 mt-2">
							<span>Conservative</span>
							<span>Creative (1.3)</span>
							<span>Very Creative</span>
						</div>
					</FormField>

					<FormField label="Max Tokens">
						<input
							type="number"
							min="1"
							max="8192"
							value={maxTokens}
							onChange={(e) => {
								const newMaxTokens = parseInt(e.target.value);
								setMaxTokens(newMaxTokens);
								updateConfig({ maxTokens: newMaxTokens });
							}}
							className="w-full p-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 text-sm text-gray-900 placeholder:text-gray-400 bg-white shadow-sm transition-all"
						/>
					</FormField>
				</div>
			)}
		</div>
	);
}
