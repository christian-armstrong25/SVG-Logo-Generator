import { KeyboardEvent } from "react";
import { useLogoGenerator } from "../hooks/useLogoGenerator";
import { GeminiService } from "../services/geminiService";
import { downloadSVG } from "../utils/svgUtils";
import { Button, EmptyState, ErrorMessage, LoadingSpinner } from "./ui";

interface LogoGeneratorProps {
	geminiService: GeminiService;
}

export default function LogoGenerator({ geminiService }: LogoGeneratorProps) {
	const {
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
	} = useLogoGenerator(geminiService);

	const handleDownload = () => {
		if (currentSVG) {
			downloadSVG(currentSVG);
		}
	};

	const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			if (currentSVG) {
				refine();
			} else {
				generate();
			}
		}
	};

	return (
		<div className="flex flex-col">
			{/* Header - Professional Design Experiment */}
			<div className="mb-16">
				{/* Experiment: Hero with Process Steps (Product Hunt/Indie Hackers style) */}
				<div className="max-w-4xl space-y-10">
					<div className="space-y-6">
						<div className="flex items-center gap-3">
							<div className="h-px w-12 bg-gradient-to-r from-indigo-500 to-transparent"></div>
							<span className="text-sm font-semibold text-indigo-600 uppercase tracking-wider">
								AI Logo Generator
							</span>
						</div>

						<h1 className="text-5xl md:text-6xl lg:text-7xl font-extrabold text-gray-900 leading-[1.1] tracking-tight">
							From idea to
							<br />
							<span className="gradient-text-vibrant">iconic logo</span>
						</h1>

						<p className="text-xl text-gray-600 leading-relaxed max-w-2xl">
							The fastest way to create professional logos as SVG files.
						</p>
					</div>

					{/* Process steps */}
					<div className="grid md:grid-cols-3 gap-6 pt-6 border-t border-gray-200">
						<div className="space-y-2">
							<div className="flex items-center gap-3">
								<div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
									<span className="text-sm font-bold text-indigo-600">1</span>
								</div>
								<h3 className="font-semibold text-gray-900">Describe</h3>
							</div>
							<p className="text-sm text-gray-600 pl-11">
								Explain your vision for a logo
							</p>
						</div>

						<div className="space-y-2">
							<div className="flex items-center gap-3">
								<div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
									<span className="text-sm font-bold text-purple-600">2</span>
								</div>
								<h3 className="font-semibold text-gray-900">Generate</h3>
							</div>
							<p className="text-sm text-gray-600 pl-11">
								AI creates your logo in seconds
							</p>
						</div>

						<div className="space-y-2">
							<div className="flex items-center gap-3">
								<div className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center">
									<span className="text-sm font-bold text-pink-600">3</span>
								</div>
								<h3 className="font-semibold text-gray-900">Refine</h3>
							</div>
							<p className="text-sm text-gray-600 pl-11">
								Iterate until it's perfect
							</p>
						</div>
					</div>
				</div>
			</div>

			<div className="flex flex-col lg:flex-row gap-6 items-start">
				{/* Preview Panel */}
				<div className="flex-1 flex flex-col">
					<div className="glass shadow-2xl rounded-2xl overflow-hidden">
						<div
							className="flex items-center justify-center p-8 bg-gradient-to-br from-white to-gray-50 relative"
							style={{ height: "calc(100vh - 300px)", minHeight: "500px" }}
						>
							{isGenerating && (
								<LoadingSpinner message="Generating your logo..." />
							)}
							{isRefining && currentSVG && (
								<div className="absolute inset-0 flex items-center justify-center bg-white/90 backdrop-blur-sm z-10">
									<LoadingSpinner message="Refining logo..." size="md" />
								</div>
							)}
							{!isGenerating && currentSVG && svgUrl && (
								<img
									src={svgUrl}
									alt="Generated logo"
									className="max-w-[calc(100%-48px)] max-h-[calc(100%-48px)] w-auto h-auto object-contain drop-shadow-lg"
								/>
							)}
							{!isGenerating && !currentSVG && <EmptyState />}
						</div>
					</div>
					{currentSVG && (
						<div className="mt-4 flex gap-3">
							<Button onClick={handleDownload} className="flex-1 shadow-lg">
								Download SVG
							</Button>
							<Button onClick={clear} variant="secondary" className="shadow-md">
								Clear
							</Button>
						</div>
					)}
				</div>

				{/* Input Panel */}
				<div className="w-full lg:w-96 flex flex-col">
					<div className="glass shadow-2xl rounded-2xl px-6 pt-6 pb-1.5">
						<div className="flex-1 flex flex-col space-y-4">
							{error && <ErrorMessage message={error} />}

							{!currentSVG ? (
								<>
									<div>
										<label className="block text-sm font-semibold text-gray-700 mb-2">
											Logo Description
										</label>
										<textarea
											value={prompt}
											onChange={(e) => setPrompt(e.target.value)}
											onKeyPress={handleKeyPress}
											placeholder="Describe your logo... e.g., A modern tech company logo with a geometric mountain"
											className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 resize-none text-sm text-gray-900 placeholder:text-gray-400 bg-white transition-all shadow-sm"
											rows={6}
											disabled={isGenerating}
										/>
									</div>
									<div>
										<Button
											onClick={generate}
											disabled={isGenerating || !prompt.trim()}
											className="w-full shadow-lg mb-1 text-[16px]"
										>
											{isGenerating ? "Generating..." : "Generate Logo"}
										</Button>
										<p className="text-center text-[10px] text-gray-400">
											Powered by Gemini AI
										</p>
									</div>
								</>
							) : (
								<>
									<div>
										<label className="block text-sm font-semibold text-gray-700 mb-2">
											Refinement Instructions
										</label>
										<textarea
											value={refinementPrompt}
											onChange={(e) => setRefinementPrompt(e.target.value)}
											onKeyPress={handleKeyPress}
											placeholder="Describe how to refine... e.g., Make it more colorful, change the shape"
											className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 resize-none text-sm text-gray-900 placeholder:text-gray-400 bg-white transition-all shadow-sm"
											rows={6}
											disabled={isRefining}
										/>
									</div>
									<Button
										onClick={refine}
										disabled={isRefining || !refinementPrompt.trim()}
										className="w-full shadow-lg"
									>
										{isRefining ? "Refining..." : "Refine Logo"}
									</Button>
									<Button
										onClick={clear}
										variant="secondary"
										className="w-full shadow-md"
									>
										Start Over
									</Button>
								</>
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
