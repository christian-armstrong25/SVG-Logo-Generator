interface LoadingSpinnerProps {
	message: string;
	size?: "sm" | "md" | "lg";
}

const sizeClasses = {
	sm: "w-8 h-8",
	md: "w-12 h-12",
	lg: "w-16 h-16",
};

export function LoadingSpinner({ message, size = "lg" }: LoadingSpinnerProps) {
	return (
		<div className="flex flex-col items-center justify-center space-y-4">
			<div className={`relative ${sizeClasses[size]}`}>
				<div className="absolute inset-0 border-2 border-indigo-100 rounded-full"></div>
				<div className="absolute inset-0 border-2 border-transparent border-t-indigo-500 border-r-purple-500 rounded-full animate-spin"></div>
			</div>
			<p className="text-sm font-medium text-gray-700">{message}</p>
		</div>
	);
}
