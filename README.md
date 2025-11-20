# SVG Logo Generator

A modern React + TypeScript application for generating SVG logos using Google's Gemini AI. Built with Vite and Tailwind CSS.

## Features

- 🤖 **Gemini AI Integration**: Generate professional SVG logos from text descriptions
- ⚛️ **React + TypeScript**: Modern, type-safe React application
- 🎨 **Tailwind CSS**: Beautiful, responsive UI
- ⚙️ **Configurable**: Adjustable temperature, max tokens, and model selection
- 🔒 **Secure**: API key management with environment variable support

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

Create a `.env` file in the project root:
```
VITE_GEMINI_API_KEY=your_api_key_here
```

4. Start the development server:
```bash
npm run dev
```

5. Open your browser and navigate to `http://localhost:5173`

## Usage

1. **Configure API Key**: Enter your Gemini API key in the configuration panel
2. **Adjust Settings** (optional): Modify temperature, max tokens, or model name
3. **Generate Logos**: Describe the logo you want, for example:
   - "A modern tech company logo with a geometric mountain and gradient colors"
   - "A circular logo with a mountain icon in blue and white"
4. **Refine**: Modify existing logos with refinement prompts

## Project Structure

```
├── src/
│   ├── components/
│   │   ├── LogoGenerator.tsx    # Main logo generation interface
│   │   └── ConfigPanel.tsx      # Configuration panel
│   ├── services/
│   │   └── geminiService.ts     # Gemini AI service wrapper
│   ├── App.tsx                  # Main app component
│   ├── main.tsx                 # Application entry point
│   └── index.css                # Global styles
├── index.html                   # HTML template
└── package.json                 # Dependencies and scripts
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Configuration Options

- **API Key**: Your Google Gemini API key (required)
- **Model Name**: Choose from available Gemini models
- **Temperature**: Controls randomness (0.0 = deterministic, 2.0 = very creative)
- **Max Tokens**: Maximum number of tokens in the response (1-8192)
- **Thinking Level**: Controls the depth of the model's reasoning process

## License

MIT
