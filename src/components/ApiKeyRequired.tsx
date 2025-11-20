export function ApiKeyRequired() {
	return (
		<div className="glass rounded-2xl shadow-2xl p-12 text-center">
			<div className="max-w-md mx-auto space-y-4">
				<div className="relative inline-block mb-4">
					<div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full blur-2xl opacity-30"></div>
					<svg
						className="w-20 h-20 text-indigo-500 relative mx-auto"
						fill="none"
						stroke="currentColor"
						viewBox="0 0 24 24"
					>
						<path
							strokeLinecap="round"
							strokeLinejoin="round"
							strokeWidth={1.5}
							d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
						/>
					</svg>
				</div>
				<h2 className="text-2xl font-bold text-gray-800 mb-2">
					API Key Required
				</h2>
				<p className="text-base text-gray-600 mb-4">
					Please enter your Gemini API key in the configuration panel above to
					get started.
				</p>
				<p className="text-sm text-gray-500">
					Get your API key from{" "}
					<a
						href="https://makersuite.google.com/app/apikey"
						target="_blank"
						rel="noopener noreferrer"
						className="text-indigo-600 hover:text-indigo-700 font-semibold hover:underline transition-colors"
					>
						Google AI Studio
					</a>
				</p>
			</div>
		</div>
	);
}
