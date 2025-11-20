export function downloadSVG(svgContent: string, filename?: string): void {
	const blob = new Blob([svgContent], { type: "image/svg+xml" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename || `logo-${Date.now()}.svg`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export function createSVGBlobUrl(svgContent: string): string {
	const blob = new Blob([svgContent], { type: "image/svg+xml" });
	return URL.createObjectURL(blob);
}
