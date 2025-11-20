import { useEffect, useState } from "react";
import { GeminiConfig, GeminiService } from "../services/geminiService";

export function useGeminiService(initialConfig: GeminiConfig) {
	const [config, setConfig] = useState<GeminiConfig>(initialConfig);
	const [availableModels, setAvailableModels] = useState<string[]>([]);
	const [service, setService] = useState<GeminiService | null>(null);

	useEffect(() => {
		if (config.apiKey) {
			GeminiService.listAvailableModels(config.apiKey)
				.then((models) => {
					setAvailableModels(models);
					if (models.length > 0) {
						setConfig((prev) => ({ ...prev, modelName: models[0] }));
					}
				})
				.catch(() => {
					// Silently fail - user can manually list models
				});
		}
	}, [config.apiKey]);

	useEffect(() => {
		if (config.apiKey) {
			setService(new GeminiService(config));
		} else {
			setService(null);
		}
	}, [config]);

	return {
		config,
		setConfig,
		availableModels,
		setAvailableModels,
		service,
	};
}
