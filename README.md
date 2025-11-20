# SVG-Logo-Generator

A modern React + TypeScript wrapper around Google's Gemini 3 AI model, built with the official Google Generative AI SDK, Tailwind CSS, and Vite. This application provides a beautiful chat interface for interacting with Gemini 3, perfect for generating SVG logos from natural language descriptions.

## Features

- 🤖 **Gemini Integration**: Powered by Langchain's Google Generative AI integration
- ⚛️ **React + TypeScript**: Modern, type-safe React application
- 🎨 **Tailwind CSS**: Beautiful, responsive UI with gradient designs
- 💬 **Chat Interface**: Interactive chat UI with message history
- ⚙️ **Configurable**: Adjustable temperature, max tokens, and model selection
- 🔒 **Secure**: API key management with environment variable support

## Tech Stack

- **React 18** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **Langchain** - AI framework for building LLM applications
- **@langchain/google-genai** - Langchain integration for Google Gemini
- **@langchain/core** - Core Langchain functionality

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- A Gemini API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

### Installation

1. Clone the repository:

```bash
git clone <your-repo-url>
cd SVG-Logo-Generator
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

```bash
cp .env.example .env
```

Edit `.env` and add your Gemini API key:

```
VITE_GEMINI_API_KEY=your_api_key_here
```

4. Start the development server:

```bash
npm run dev
```

5. Open your browser and navigate to the URL shown in the terminal (usually `http://localhost:5173`)

## Usage

1. **Configure API Key**: Enter your Gemini API key in the configuration panel at the top of the page
2. **Adjust Settings** (optional): Modify temperature, max tokens, or model name as needed
3. **Start Chatting**: Type your message in the input field and press Enter or click Send
4. **Generate SVG Logos**: Ask Gemini to generate SVG logos, for example:
   - "Create an SVG logo for a tech startup called 'Nexus' with a modern, minimalist design"
   - "Generate a circular logo with a mountain icon in blue and white"

## Project Structure

```
├── src/
│   ├── components/
│   │   ├── GeminiChat.tsx      # Main chat interface component
│   │   └── ConfigPanel.tsx     # Configuration panel component
│   ├── services/
│   │   └── geminiService.ts    # Gemini wrapper service using Langchain
│   ├── App.tsx                 # Main app component
│   ├── main.tsx                # Application entry point
│   └── index.css               # Global styles with Tailwind
├── index.html                  # HTML template
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
├── tailwind.config.js          # Tailwind CSS configuration
└── vite.config.ts              # Vite configuration
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Configuration Options

The Gemini wrapper supports the following configuration options:

- **API Key**: Your Google Gemini API key (required)
- **Model Name**: Choose between `gemini-pro` or `gemini-pro-vision`
- **Temperature**: Controls randomness (0.0 = deterministic, 2.0 = very creative)
- **Max Tokens**: Maximum number of tokens in the response (1-8192)

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
