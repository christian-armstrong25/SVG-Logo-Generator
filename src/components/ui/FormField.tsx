import { ReactNode } from "react";

interface FormFieldProps {
	label: string | ReactNode;
	children: ReactNode;
	helpText?: string;
	status?: ReactNode;
}

export function FormField({ label, children, helpText, status }: FormFieldProps) {
	return (
		<div>
			<label className="block text-sm text-gray-700 mb-2">
				{label}
				{status && <span className="ml-2">{status}</span>}
			</label>
			{children}
			{helpText && <p className="text-xs text-gray-500 mt-2">{helpText}</p>}
		</div>
	);
}
