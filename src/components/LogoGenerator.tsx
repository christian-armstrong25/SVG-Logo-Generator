import { useEffect, useRef, useState } from "react";
import { GeminiService } from "../services/geminiService";

interface LogoGeneratorProps {
	geminiService: GeminiService;
}

export default function LogoGenerator({ geminiService }: LogoGeneratorProps) {
	const [prompt, setPrompt] = useState("");
	const [currentSVG, setCurrentSVG] = useState<string | null>(null);
	const [isGenerating, setIsGenerating] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [refinementPrompt, setRefinementPrompt] = useState("");
	const [isRefining, setIsRefining] = useState(false);
	const [svgUrl, setSvgUrl] = useState<string | null>(null);
	const svgContainerRef = useRef<HTMLDivElement>(null);

	// Create blob URL for SVG preview
	useEffect(() => {
		if (currentSVG) {
			const blob = new Blob([currentSVG], { type: "image/svg+xml" });
			const url = URL.createObjectURL(blob);
			setSvgUrl(url);

			// Cleanup previous URL
			return () => {
				URL.revokeObjectURL(url);
			};
		} else {
			setSvgUrl(null);
		}
	}, [currentSVG]);

	const handleGenerate = async () => {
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

	const handleRefine = async () => {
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

	const handleDownload = () => {
		if (!currentSVG) return;

		const blob = new Blob([currentSVG], { type: "image/svg+xml" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = `logo-${Date.now()}.svg`;
		document.body.appendChild(link);
		link.click();
		document.body.removeChild(link);
		URL.revokeObjectURL(url);
	};

	const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			if (currentSVG) {
				handleRefine();
			} else {
				handleGenerate();
			}
		}
	};

	return (
		<div className="flex flex-col h-full max-w-7xl mx-auto">
			{/* Header */}
			<div className="bg-gradient-to-r from-purple-600 via-pink-600 to-red-600 text-white p-6 rounded-t-lg shadow-lg">
				<div className="flex justify-between items-center">
					<div>
						<h1 className="text-3xl font-bold mb-1">SVG Logo Generator</h1>
						<p className="text-sm opacity-90">
							Powered by Gemini AI • Generate beautiful SVG logos from text
						</p>
					</div>
				</div>
			</div>

			{/* Main Content */}
			<div className="flex-1 flex flex-col lg:flex-row gap-4 p-4 bg-gray-50 overflow-hidden">
				{/* Preview Area */}
				<div className="flex-1 flex flex-col bg-white rounded-lg shadow-lg overflow-hidden">
					<div className="p-4 border-b border-gray-200 bg-gray-50">
						<h2 className="text-lg font-semibold text-gray-800">Preview</h2>
					</div>
					<div
						ref={svgContainerRef}
						className="flex-1 flex items-center justify-center p-8 bg-gradient-to-br from-gray-50 to-gray-100 overflow-auto"
					>
						{isGenerating && (
							<div className="flex flex-col items-center justify-center space-y-4">
								<div className="relative w-16 h-16">
									<div className="absolute inset-0 border-4 border-purple-200 rounded-full"></div>
									<div className="absolute inset-0 border-4 border-purple-600 rounded-full border-t-transparent animate-spin"></div>
								</div>
								<p className="text-gray-600 font-medium">
									Generating your logo...
								</p>
								<p className="text-sm text-gray-500">{prompt}</p>
							</div>
						)}

						{isRefining && currentSVG && (
							<div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-10">
								<div className="flex flex-col items-center space-y-3">
									<div className="relative w-12 h-12">
										<div className="absolute inset-0 border-4 border-pink-200 rounded-full"></div>
										<div className="absolute inset-0 border-4 border-pink-600 rounded-full border-t-transparent animate-spin"></div>
									</div>
									<p className="text-gray-700 font-medium">Refining logo...</p>
								</div>
							</div>
						)}

						{!isGenerating && currentSVG && svgUrl && (
							<div className="relative w-full h-full flex items-center justify-center">
								<img
									src={svgUrl}
									alt="Generated logo"
									className="max-w-full max-h-full object-contain"
									style={{
										maxWidth: "100%",
										maxHeight: "100%",
										width: "auto",
										height: "auto",
									}}
								/>
							</div>
						)}

						{!isGenerating && !currentSVG && (
							<div className="flex flex-col items-center justify-center text-center space-y-4 text-gray-400">
								<svg
									className="w-24 h-24"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={1.5}
										d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
									/>
								</svg>
								<div>
									<p className="text-lg font-medium text-gray-500">
										Your logo will appear here
									</p>
									<p className="text-sm mt-2">
										Describe the logo you want to generate
									</p>
								</div>
							</div>
						)}
					</div>

					{/* Action Buttons */}
					{currentSVG && (
						<div className="p-4 border-t border-gray-200 bg-gray-50 flex gap-2">
							<button
								onClick={handleDownload}
								className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all font-medium shadow-md hover:shadow-lg flex items-center justify-center gap-2"
							>
								<svg
									className="w-5 h-5"
									fill="none"
									stroke="currentColor"
									viewBox="0 0 24 24"
								>
									<path
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth={2}
										d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
									/>
								</svg>
								Download SVG
							</button>
							<button
								onClick={() => {
									setCurrentSVG(null);
									setPrompt("");
									setRefinementPrompt("");
								}}
								className="px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
							>
								Clear
							</button>
						</div>
					)}
				</div>

				{/* Input Panel */}
				<div className="w-full lg:w-96 flex flex-col bg-white rounded-lg shadow-lg overflow-hidden">
					<div className="p-4 border-b border-gray-200 bg-gray-50">
						<h2 className="text-lg font-semibold text-gray-800">
							{currentSVG ? "Refine Logo" : "Generate Logo"}
						</h2>
					</div>

					<div className="flex-1 flex flex-col p-4 space-y-4 overflow-auto">
						{error && (
							<div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-lg">
								<p className="text-sm font-medium">{error}</p>
							</div>
						)}

						{!currentSVG ? (
							<>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Describe your logo
									</label>
									<textarea
										value={prompt}
										onChange={(e) => setPrompt(e.target.value)}
										onKeyPress={handleKeyPress}
										placeholder="e.g., A modern tech company logo with a geometric mountain and gradient colors"
										className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
										rows={6}
										disabled={isGenerating}
									/>
									<p className="text-xs text-gray-500 mt-1">
										Be specific about colors, shapes, style, and theme
									</p>
								</div>

								<button
									onClick={handleGenerate}
									disabled={isGenerating || !prompt.trim()}
									className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all font-medium shadow-md hover:shadow-lg flex items-center justify-center gap-2"
								>
									{isGenerating ? (
										<>
											<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
											Generating...
										</>
									) : (
										<>
											<svg
												className="w-5 h-5"
												fill="none"
												stroke="currentColor"
												viewBox="0 0 24 24"
											>
												<path
													strokeLinecap="round"
													strokeLinejoin="round"
													strokeWidth={2}
													d="M13 10V3L4 14h7v7l9-11h-7z"
												/>
											</svg>
											Generate Logo
										</>
									)}
								</button>
							</>
						) : (
							<>
								<div>
									<label className="block text-sm font-medium text-gray-700 mb-2">
										Refine your logo
									</label>
									<textarea
										value={refinementPrompt}
										onChange={(e) => setRefinementPrompt(e.target.value)}
										onKeyPress={handleKeyPress}
										placeholder="e.g., Make it more colorful, change the shape, add a border"
										className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
										rows={6}
										disabled={isRefining}
									/>
									<p className="text-xs text-gray-500 mt-1">
										Describe how you want to modify the current logo
									</p>
								</div>

								<button
									onClick={handleRefine}
									disabled={isRefining || !refinementPrompt.trim()}
									className="w-full px-6 py-3 bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-lg hover:from-pink-700 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed transition-all font-medium shadow-md hover:shadow-lg flex items-center justify-center gap-2"
								>
									{isRefining ? (
										<>
											<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
											Refining...
										</>
									) : (
										<>
											<svg
												className="w-5 h-5"
												fill="none"
												stroke="currentColor"
												viewBox="0 0 24 24"
											>
												<path
													strokeLinecap="round"
													strokeLinejoin="round"
													strokeWidth={2}
													d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
												/>
											</svg>
											Refine Logo
										</>
									)}
								</button>

								<button
									onClick={() => {
										setCurrentSVG(null);
										setPrompt("");
										setRefinementPrompt("");
									}}
									className="w-full px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
								>
									Generate New Logo
								</button>
							</>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
