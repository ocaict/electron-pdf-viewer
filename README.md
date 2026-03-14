# ocaPDF - Electron PDF Viewer with AI Integration

A lightweight, feature-rich PDF viewer built with Electron and PDF.js, enhanced with AI capabilities for summarization and question answering.

## Features

- **PDF Viewing**: Smooth rendering with zoom, navigation, and page controls
- **Annotation Tools**: Highlight, draw, add text, and sticky notes
- **Search Functionality**: Full-text search with result highlighting
- **View Modes**: Single page, continuous scroll, and two-page view
- **AI Assistant**:
  - Summarize PDF documents
  - Ask questions about PDF content
  - Get explanations of complex text
- **Multiple Tabs**: Open and work with multiple PDFs simultaneously
- **Customizable UI**: Toolbar tabs, sidebar, and AI chat panel
- **Cross-Platform**: Windows, macOS, and Linux support

## AI Integration

The application integrates with either **Groq** (recommended) or **Google Gemini** for AI features:

- **Groq**: Faster with higher free tier limits (14,400 requests/day)
- **Google Gemini**: Alternative option with 1,500 requests/day

The app automatically uses Groq if available, falling back to Gemini if needed.

## Setup Instructions

### Prerequisites

- [Node.js](https://nodejs.org/) (v14 or higher)
- [Git](https://git-scm.com/)

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/yourusername/ocapdf.git
   cd ocapdf
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Configure AI API keys:
   - Copy `.env.example` to `.env` (or create a new `.env` file)
   - Add your Groq API key (recommended) or Gemini API key:
     ```
     GROQ_API_KEY=your_groq_api_key_here
     # or
     GEMINI_API_KEY=your_gemini_api_key_here
     ```

   > **Note**: Get your free API keys from:
   >
   > - Groq: https://console.groq.com/keys
   > - Google Gemini: https://aistudio.google.com/app/apikey

### Running the Application

```bash
# Development mode
npm run dev

# For production builds, you would use electron-builder
# (build configuration would need to be added)
```

## Usage

### Basic PDF Operations

- **Open PDF**: Click "Open PDF" in the File menu or press Ctrl+O
- **Navigate**: Use arrow keys, PageUp/PageDown, or navigation buttons
- **Zoom**: Ctrl+MouseWheel, toolbar buttons, or Ctrl++/Ctrl+/-/Ctrl+0
- **Search**: Type in the search box and press Enter

### Annotation Tools

Select tools from the Annotate toolbar:

- **Highlight**: Select text to highlight
- **Draw**: Freehand drawing with pen/marker/highlighter styles
- **Text**: Add text boxes
- **Note**: Add sticky notes
- **Eraser**: Remove annotations

### AI Assistant

1. Open the AI sidebar via View → AI Assistant or Ctrl+Shift+A
2. Click "Summarize PDF" for a document summary
3. Or type questions in the input field and press Enter

## Project Structure

```
ocaPDF/
├── src/
│   ├── main/                 # Main process (Electron)
│   │   ├── app.js           # Application entry point
│   │   └── ai-service.js    # AI service integration
│   ├── preload/             # Preload scripts
│   │   └── preload.js
│   └── renderer/            # Renderer process (UI)
│       ├── index.html       # Main HTML file
│       ├── renderer.js      # UI logic and PDF viewing
│       └── styles.css       # Styling
├── assets/                  # Application icons
├── public/                  # Public assets
├── .github/                 # GitHub configurations
├── .gitignore               # Git ignore rules
├── .env                     # Environment variables (API keys)
├── package.json             # Dependencies and scripts
└── README.md                # This file
```

## Configuration

### Environment Variables

Create a `.env` file in the root directory with:

```env
# Groq API Key (Recommended)
GROQ_API_KEY=gsk_your_key_here

# Google Gemini API Key (Alternative)
GEMINI_API_KEY=AIzaSyYourKeyHere
```

The application will use Groq if available, otherwise fall back to Gemini.

## Development

### Available Scripts

- `npm run dev` - Start the application in development mode

### Technology Stack

- **Electron**: Desktop application framework
- **PDF.js**: PDF rendering library
- **Groq/Google Gemini**: AI API providers
- **HTML5/CSS3/JavaScript**: Frontend technologies

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [Electron](https://www.electronjs.org/)
- [Mozilla PDF.js](https://mozilla.github.io/pdf.js/)
- [Groq](https://groq.com/)
- [Google Gemini](https://ai.google.dev/gemini-api)
