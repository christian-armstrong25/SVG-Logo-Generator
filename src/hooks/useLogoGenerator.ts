import { useEffect, useState } from "react";
import { GeminiService } from "../services/geminiService";

export function useLogoGenerator(geminiService: GeminiService) {
	const [prompt, setPrompt] = useState("");
	const [currentSVG, setCurrentSVG] = useState<string | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [refinementPrompt, setRefinementPrompt] = useState("");
	const [isRefining, setIsRefining] = useState(false);
	const [svgUrl, setSvgUrl] = useState<string | null>(null);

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

	const generate = async () => {
		if (!prompt.trim() || isGenerating) return;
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
	};

	const refine = async () => {
		if (!refinementPrompt.trim() || !currentSVG || isRefining) return;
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
	};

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
