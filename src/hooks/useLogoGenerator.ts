import { useCallback, useEffect, useState } from "react";
import { GeminiService } from "../services/geminiService";

export function useLogoGenerator(geminiService: GeminiService) {
	const [prompt, setPrompt] = useState("");
	const [currentSVG, setCurrentSVG] = useState<string | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [refinementPrompt, setRefinementPrompt] = useState("");
	const [isRefining, setIsRefining] = useState(false);
	const [svgUrl, setSvgUrl] = useState<string | null>(null);

	// Log when service changes to verify we're using the latest one
	useEffect(() => {
		const modelName = geminiService.getModelName();
		console.log(`[useLogoGenerator] Service updated - Current model: ${modelName}`);
	}, [geminiService]);

	useEffect(() => {
		if (currentSVG) {
			const blob = new Blob([currentSVG], { type: "image/svg+xml" });
			const url = URL.createObjectURL(blob);
			setSvgUrl(url);
			return () => URL.revokeObjectURL(url);
		} else {
			setSvgUrl(null);
		}
	}, [currentSVG]);

	const generate = useCallback(async () => {
		if (!prompt.trim() || isGenerating) return;
		const currentModel = geminiService.getModelName();
		console.log(`[useLogoGenerator] generate() called - Using model: ${currentModel}`);

		setIsGenerating(true);
		setError(null);
		setCurrentSVG(null);

		try {
			const svgCode = await geminiService.generateSVGLogo(prompt.trim());
			setCurrentSVG(svgCode);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to generate logo");
		} finally {
			setIsGenerating(false);
		}
	}, [geminiService, prompt, isGenerating]);

	const refine = useCallback(async () => {
		if (!refinementPrompt.trim() || !currentSVG || isRefining) return;
		const currentModel = geminiService.getModelName();
		console.log(`[useLogoGenerator] refine() called - Using model: ${currentModel}`);

		setIsRefining(true);
		setError(null);

		try {
			const svgCode = await geminiService.refineSVGLogo(
				currentSVG,
				refinementPrompt.trim()
			);
			setCurrentSVG(svgCode);
			setRefinementPrompt("");
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to refine logo");
		} finally {
			setIsRefining(false);
		}
	}, [geminiService, refinementPrompt, currentSVG, isRefining]);

	const clear = () => {
		setCurrentSVG(null);
		setPrompt("");
		setRefinementPrompt("");
		setError(null);
	};

	return {
		prompt,
		setPrompt,
		currentSVG,
		isGenerating,
		isRefining,
		error,
		refinementPrompt,
		setRefinementPrompt,
		svgUrl,
		generate,
		refine,
		clear,
	};
}
