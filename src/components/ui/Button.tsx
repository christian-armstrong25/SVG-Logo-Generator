import { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: "primary" | "secondary";
	children: ReactNode;
}

export function Button({
	variant = "primary",
	className = "",
	children,
	...props
}: ButtonProps) {
	const baseClasses =
		variant === "primary"
			? "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold"
			: "bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-300 hover:border-gray-400 font-medium";

	return (
		<button
			className={`px-6 py-3 rounded-xl transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98] ${baseClasses} ${className}`}
			{...props}
		>
			{children}
		</button>
	);
}
