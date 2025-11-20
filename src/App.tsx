import { ApiKeyRequired } from "./components/ApiKeyRequired";
import ConfigPanel from "./components/ConfigPanel";
import LogoGenerator from "./components/LogoGenerator";
import { useGeminiService } from "./hooks/useGeminiService";
import { GeminiConfig } from "./services/geminiService";

const DEFAULT_CONFIG: GeminiConfig = {
	apiKey: import.meta.env.VITE_GEMINI_API_KEY || "",
	modelName: "gemini-2.5-flash",
	temperature: 1.0,
	maxTokens: 2048,
	thinkingLevel: "high",
};

function App() {
	const { config, setConfig, availableModels, setAvailableModels, service } =
		useGeminiService(DEFAULT_CONFIG);

	return (
		<div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 relative overflow-hidden">
			{/* Decorative background elements */}
			<div className="absolute inset-0 overflow-hidden pointer-events-none">
				<div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob"></div>
				<div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000"></div>
				<div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000"></div>
			</div>

			<div className="relative max-w-7xl mx-auto px-6 py-8">
				{service ? (
					<LogoGenerator geminiService={service} />
				) : (
					<ApiKeyRequired />
				)}

				<div className="mt-12">
					<ConfigPanel
						onConfigUpdate={setConfig}
						currentConfig={config}
						availableModels={availableModels}
						onModelsFetched={setAvailableModels}
					/>
				</div>
			</div>
		</div>
	);
}

export default App;
