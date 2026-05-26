# Atena Setup

## Node.js

Install Node dependencies:

```powershell
npm install
```

Run a production build:

```powershell
npm run build
```

Run the local development bot:

```powershell
npm run dev
```

`npm run dev` starts a long-running Telegram bot process.

## Python Virtual Environment

The main app is Node/TypeScript, but audio transcription and TTS use Python modules:

- `openai-whisper`
- `edge-tts`

Create the local virtual environment:

```powershell
py -m venv .venv
```

If `py` is unavailable:

```powershell
python -m venv .venv
```

Activate it in PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install Python dependencies:

```powershell
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Validate Edge TTS:

```powershell
.\.venv\Scripts\python.exe -m edge_tts --help
```

Validate Whisper:

```powershell
.\.venv\Scripts\python.exe -m whisper --help
```

Whisper requires FFmpeg on the system PATH. Check it with:

```powershell
ffmpeg -version
```

## Secrets And Local Files

Do not commit `.env`, `.venv`, SQLite databases, logs, `tmp`, `dist`, or `node_modules`.

Use `.env.example` as a template and keep real tokens only in `.env`.
