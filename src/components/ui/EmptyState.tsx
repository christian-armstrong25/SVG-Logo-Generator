export function EmptyState() {
	return (
		<div className="flex flex-col items-center justify-center text-center space-y-4">
			<div className="relative">
				<div className="absolute inset-0 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full blur-xl opacity-30"></div>
				<svg
					className="w-16 h-16 text-indigo-400 relative"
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
			</div>
			<div>
				<p className="text-base font-medium text-gray-600 mb-1">
					Your logo will appear here
				</p>
				<p className="text-sm text-gray-500">
					Describe your logo idea to get started
				</p>
			</div>
		</div>
	);
}
