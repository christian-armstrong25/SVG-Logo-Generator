import { useState } from "react";
import { GeminiConfig, GeminiService } from "../services/geminiService";

interface ConfigPanelProps {
	onConfigUpdate: (config: GeminiConfig) => void;
	currentConfig: GeminiConfig;
	availableModels?: string[];
	onModelsFetched?: (models: string[]) => void;
}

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
		const newConfig: GeminiConfig = {
			apiKey,
			modelName,
			temperature,
			maxTokens,
			thinkingLevel,
		};
		onConfigUpdate(newConfig);
		setIsOpen(false);
	};

	return (
		<div className="mb-4">
			<button
				onClick={() => setIsOpen(!isOpen)}
				className="w-full px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors text-left font-medium"
			>
				{isOpen ? "▼" : "▶"} Configuration
			</button>

			{isOpen && (
				<div className="mt-2 p-4 bg-white border border-gray-300 rounded-lg shadow-md space-y-4">
					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">
							API Key
							{apiKey && (
								<span className="ml-2 text-xs text-green-600">
									✓ Loaded ({apiKey.substring(0, 10)}...)
								</span>
							)}
							{!apiKey && (
								<span className="ml-2 text-xs text-red-600">⚠ Not set</span>
							)}
						</label>
						<input
							type="password"
							value={apiKey}
							onChange={(e) => setApiKey(e.target.value)}
							placeholder="Enter your Gemini API key or set VITE_GEMINI_API_KEY in .env"
							className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
						/>
						<p className="text-xs text-gray-500 mt-1">
							You can also set VITE_GEMINI_API_KEY in a .env file in the project
							root. Restart the dev server after creating/updating .env.
						</p>
					</div>

					<div>
						<div className="flex justify-between items-center mb-1">
							<label className="block text-sm font-medium text-gray-700">
								Model Name
							</label>
							<button
								type="button"
								onClick={handleListModels}
								disabled={loadingModels || !apiKey}
								className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
							>
								{loadingModels ? "Loading..." : "List Available Models"}
							</button>
						</div>
						{availableModels.length > 0 && (
							<p className="text-xs text-green-600 mb-1">
								✓ Found {availableModels.length} available model(s)
							</p>
						)}
						<select
							value={modelName}
							onChange={(e) => setModelName(e.target.value)}
							className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
						>
							{availableModels.length > 0 ? (
								availableModels.map((model) => (
									<option key={model} value={model}>
										{model}
									</option>
								))
							) : (
								<>
									<option value="gemini-2.5-flash">gemini-2.5-flash</option>
									<option value="gemini-2.5-pro">gemini-2.5-pro</option>
									<option value="gemini-1.5-flash">gemini-1.5-flash</option>
									<option value="gemini-1.5-pro">gemini-1.5-pro</option>
									<option value="gemini-2.5-flash-lite">
										gemini-2.5-flash-lite
									</option>
									<option value="gemini-2.0-flash-exp">
										gemini-2.0-flash-exp
									</option>
								</>
							)}
						</select>
						<p className="text-xs text-gray-500 mt-1">
							{availableModels.length > 0
								? "These are the models available for your API key."
								: "Click 'List Available Models' to see which models work with your API key."}
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">
							Thinking Level
						</label>
						<select
							value={thinkingLevel}
							onChange={(e) =>
								setThinkingLevel(e.target.value as "low" | "medium" | "high")
							}
							className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
						>
							<option value="low">Low (Fast, Lower Cost)</option>
							<option value="medium">Medium</option>
							<option value="high">High (Default - Maximum Reasoning)</option>
						</select>
						<p className="text-xs text-gray-500 mt-1">
							Controls the depth of the model's reasoning process
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">
							Temperature: {temperature}
						</label>
						<input
							type="range"
							min="0"
							max="2"
							step="0.1"
							value={temperature}
							onChange={(e) => setTemperature(parseFloat(e.target.value))}
							className="w-full"
						/>
						<div className="flex justify-between text-xs text-gray-500 mt-1">
							<span>Conservative</span>
							<span>Balanced (1.0 - Recommended)</span>
							<span>Creative</span>
						</div>
						<p className="text-xs text-gray-500 mt-1">
							Recommended: 1.0 (default)
						</p>
					</div>

					<div>
						<label className="block text-sm font-medium text-gray-700 mb-1">
							Max Tokens
						</label>
						<input
							type="number"
							min="1"
							max="8192"
							value={maxTokens}
							onChange={(e) => setMaxTokens(parseInt(e.target.value))}
							className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
						/>
					</div>

					<button
						onClick={handleSave}
						className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
					>
						Save Configuration
					</button>
				</div>
			)}
		</div>
	);
}
