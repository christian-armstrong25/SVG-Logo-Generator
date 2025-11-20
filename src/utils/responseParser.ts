export function extractTextFromResponse(response: unknown): string {
	if (typeof response === "string") {
		return response;
	}

	if (!response || typeof response !== "object") {
		return String(response || "");
	}

	// Check for content property (LangChain AIMessage)
	if ("content" in response) {
		const content = (response as { content: unknown }).content;
		if (typeof content === "string") {
			return content;
		}
		if (Array.isArray(content)) {
			const textParts: string[] = [];
			for (const chunk of content) {
				if (typeof chunk === "string") {
					textParts.push(chunk);
				} else if (chunk && typeof chunk === "object") {
					if ("text" in chunk && typeof (chunk as { text: unknown }).text === "string") {
						textParts.push((chunk as { text: string }).text);
					} else if (
						"content" in chunk &&
						typeof (chunk as { content: unknown }).content === "string"
					) {
						textParts.push((chunk as { content: string }).content);
					}
				}
			}
			return textParts.join("\n");
		}
		if (content && typeof content === "object" && "text" in content) {
			return String((content as { text: unknown }).text || "");
		}
		return String(content || "");
	}

	// Check for text property directly
	if ("text" in response) {
		const textValue = (response as { text: unknown }).text;
		if (typeof textValue === "function") {
			return (textValue as () => string)();
		}
		return String(textValue || "");
	}

	return String(response);
}

export function extractSVGFromResponse(response: string): string {
	let svgCode = response.trim();

	// Extract from markdown code blocks
	const codeBlockMatch = svgCode.match(/```(?:svg|html|xml)?\s*\n?([\s\S]*?)```/i);
	if (codeBlockMatch?.[1]) {
		svgCode = codeBlockMatch[1].trim();
	}

	// Remove any remaining code block markers
	svgCode = svgCode.replace(/^```(?:svg|html|xml)?\s*\n?/i, "");
	svgCode = svgCode.replace(/\n?```\s*$/i, "");

	// Extract SVG element
	const svgMatch = svgCode.match(/<svg[\s\S]*?<\/svg>/i);
	if (svgMatch) {
		svgCode = svgMatch[0];
	}

	svgCode = svgCode.trim();

	// Fallback: try to find SVG start and close it if needed
	if (!svgCode.startsWith("<svg")) {
		const permissiveMatch = svgCode.match(/<svg[\s\S]*/i);
		if (permissiveMatch) {
			svgCode = permissiveMatch[0];
			if (!svgCode.includes("</svg>")) {
				svgCode += "</svg>";
			}
		} else {
			throw new Error(
				"Could not extract valid SVG from response. The model may have returned an explanation instead of SVG code."
			);
		}
	}

	if (!svgCode.includes("</svg>")) {
		throw new Error("Invalid SVG: missing closing tag");
	}

	return svgCode;
}
