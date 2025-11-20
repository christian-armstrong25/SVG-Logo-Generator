import { useCallback, useEffect, useState } from "react";
import { GeminiConfig, GeminiService } from "../services/geminiService";

export function useGeminiService(initialConfig: GeminiConfig) {
	const [config, setConfig] = useState<GeminiConfig>(initialConfig);
	const [availableModels, setAvailableModels] = useState<string[]>([]);
	const [service, setService] = useState<GeminiService | null>(null);

	// Wrapper to log config updates
	const updateConfig = useCallback((newConfig: GeminiConfig) => {
		console.log(`[useGeminiService] setConfig called with:`, {
			modelName: newConfig.modelName,
			temperature: newConfig.temperature,
			maxTokens: newConfig.maxTokens,
		});
		setConfig((prev) => {
			console.log(`[useGeminiService] Previous config was:`, {
				modelName: prev.modelName,
			});
			return newConfig;
		});
	}, []);

	useEffect(() => {
		if (config.apiKey) {
			GeminiService.listAvailableModels(config.apiKey)
				.then((models) => {
					setAvailableModels(models);
					// Only auto-set modelName if it's not already set
					setConfig((prev) => {
						if (models.length > 0 && !prev.modelName) {
							console.log(`[useGeminiService] Auto-setting modelName to: ${models[0]}`);
							return { ...prev, modelName: models[0] };
						}
						console.log(`[useGeminiService] Not auto-setting modelName. Current: ${prev.modelName}`);
						return prev;
					});
				})
				.catch(() => {
					// Silently fail - user can manually list models
				});
		}
	}, [config.apiKey]);

	useEffect(() => {
		if (config.apiKey) {
			console.log(`[useGeminiService] Service creation effect triggered. Config:`, {
				modelName: config.modelName,
				temperature: config.temperature,
				maxTokens: config.maxTokens,
				thinkingLevel: config.thinkingLevel,
			});
			const newService = new GeminiService(config);
			const serviceModelName = newService.getModelName();
			console.log(`[useGeminiService] New service created with model: ${serviceModelName}`);
			setService(newService);
		} else {
			setService(null);
		}
	}, [config.apiKey, config.modelName, config.temperature, config.maxTokens, config.thinkingLevel]);

	return {
		config,
		setConfig: updateConfig,
		availableModels,
		setAvailableModels,
		service,
	};
}
