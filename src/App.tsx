import { useEffect, useState } from "react";
import ConfigPanel from "./components/ConfigPanel";
import LogoGenerator from "./components/LogoGenerator";
import { GeminiConfig, GeminiService } from "./services/geminiService";

function App() {
	const envApiKey = import.meta.env.VITE_GEMINI_API_KEY || "";

	const [config, setConfig] = useState<GeminiConfig>({
		apiKey: envApiKey,
		modelName: "gemini-2.5-flash",
		temperature: 1.0,
		maxTokens: 2048,
		thinkingLevel: "high",
	});
	const [availableModels, setAvailableModels] = useState<string[]>([]);
	const [geminiService, setGeminiService] = useState<GeminiService | null>(
		null
	);

	useEffect(() => {
		if (config.apiKey) {
			GeminiService.listAvailableModels(config.apiKey)
				.then((models) => {
					setAvailableModels(models);
					if (models.length > 0) {
						setConfig((prev) => ({
							...prev,
							modelName: models[0],
						}));
					}
				})
				.catch(() => {
					// Silently fail - user can manually list models
				});
		}
	}, [config.apiKey]);

	useEffect(() => {
		if (config.apiKey) {
			setGeminiService(new GeminiService(config));
		} else {
			setGeminiService(null);
		}
	}, [config]);

	const handleConfigUpdate = (newConfig: GeminiConfig) => {
		setConfig(newConfig);
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-gray-100 to-gray-200 p-4">
			<div className="max-w-6xl mx-auto">
				<ConfigPanel
					onConfigUpdate={handleConfigUpdate}
					currentConfig={config}
					availableModels={availableModels}
					onModelsFetched={setAvailableModels}
				/>

				{geminiService ? (
					<div className="bg-white rounded-lg shadow-xl h-[calc(100vh-200px)]">
						<LogoGenerator geminiService={geminiService} />
					</div>
				) : (
					<div className="bg-white rounded-lg shadow-xl p-8 text-center">
						<h2 className="text-2xl font-bold text-gray-800 mb-4">
							Gemini API Key Required
						</h2>
						<p className="text-gray-600 mb-4">
							Please enter your Gemini API key in the configuration panel above
							to get started.
						</p>
						<p className="text-sm text-gray-500">
							You can get your API key from{" "}
							<a
								href="https://makersuite.google.com/app/apikey"
								target="_blank"
								rel="noopener noreferrer"
								className="text-blue-600 hover:underline"
							>
								Google AI Studio
							</a>
						</p>
					</div>
				)}
			</div>
		</div>
	);
}

export default App;
