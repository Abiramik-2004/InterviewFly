# InterviewFly

A desktop app for practising technical interviews. It asks you questions (by text or voice), grades your answers with AI, and tracks your progress. Everything is visible and above board: it is a practice tool, not something to use during a real interview.

## Features

- **Mock interviews:** DSA, System Design and Behavioral, with three difficulty levels.
- **Voice practice:** questions are read aloud and you answer by speaking (Deepgram speech-to-text).
- **AI feedback:** a score, strengths, improvements and a model answer for every answer.
- **Resume-aware questions:** import a PDF, DOCX or TXT resume and get questions about your own projects.
- **Problem helper:** paste a screenshot of a coding problem and get a hint, an approach or a full solution.
- **History:** score trend, weakest topics, and every past answer. Export and import as JSON.

## Privacy

- Your API keys are encrypted with your Windows account and stored only on your computer.
- Interview history and your resume are stored locally and are never uploaded to any server of ours (there is none).
- Data does leave your computer when you use a feature: question and answer text goes to Groq, screenshots go to Google Gemini, and microphone audio goes to Deepgram while the mic is on.

## Setup

You need [Node.js](https://nodejs.org) (LTS) and free accounts for:

| Service | Used for | Get a key |
| --- | --- | --- |
| Groq | questions, grading, chat | console.groq.com |
| Google Gemini | screenshot analysis | aistudio.google.com/apikey |
| Deepgram | voice answers | console.deepgram.com |

```bash
npm install
npm run electron:dev      # desktop app with live reload
```

Open the **Settings** tab, paste your keys, and click **Test**.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Browser version only (keys saved unencrypted in the browser) |
| `npm run electron:dev` | Desktop app with live reload |
| `npm run electron:start` | Build, then run the desktop app the way the installer will |
| `npm run dist` | Build a Windows installer into `release/` |
| `npm test` | Run the unit tests |
| `npm run build` | Typecheck and build the web files |

## Project layout

```
electron/        main process (window, encrypted key storage) and preload bridge
src/components/  screens: Session, Setup, Summary, History, ResumePanel, ProblemHelper, Chat, Settings
src/hooks/       voice input (Deepgram), online status
src/lib/         AI calls (groq, gemini), retry logic (http), storage, stats, resume parsing
```

## Notes

- The Windows installer is unsigned, so SmartScreen will warn on first run (More info, then Run anyway).
- AI scores are a rough guide. The same answer can be graded slightly differently on different days, so watch trends rather than single numbers.
- Free-tier limits and model names change. If a model stops working, update `MODEL` in `src/lib/groq.ts` or `src/lib/gemini.ts`.