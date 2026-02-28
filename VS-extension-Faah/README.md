# Faah Sound on Terminal Error 🔊

A VS Code extension that plays the **"Abe Saale"** sound whenever a terminal command fails. Perfect for catching errors when you're multitasking!

## Features

- 🎵 Plays a sound automatically when a terminal command exits with a non-zero code
- 🔊 Adjustable volume control (0 – 1)
- ⏱️ Cooldown timer to prevent rapid-fire sounds
- 🎛️ Status-bar indicator — click to toggle on/off
- 🎵 **Select Custom Sound File** command — pick any MP3/WAV/OGG via file dialog
- 🧪 **Test Sound** command to verify playback
- 📋 Dedicated **Output Channel** for troubleshooting (`Faah Sound Error`)
- 🪟 Fixed Windows playback — uses WPF `MediaPlayer` (supports MP3, not just WAV)

## Installation

1. Open VS Code
2. Press `Ctrl+P` to open Quick Open
3. Paste the following command and press Enter:
   ```
   ext install Zubair.faah-sound-error
   ```
4. Done! The extension activates on startup.

## Commands

| Command | Description |
|---------|-------------|
| **Faah Sound: Toggle Error Sound** | Enable / disable the sound (also via status bar) |
| **Faah Sound: Test Sound** | Play the sound immediately to test playback |
| **Faah Sound: Select Custom Sound File** | Open a file dialog to choose your own sound file |

Access commands via Command Palette (`Ctrl+Shift+P` or `Cmd+Shift+P`).

## Configuration

Open VS Code Settings → search **"Faah Sound"**.

| Setting | Type | Default | Description |
|---------|------|---------|-------------|
| `faahSoundError.enabled` | `boolean` | `true` | Enable/disable the error sound |
| `faahSoundError.volume` | `number` | `0.5` | Volume (0.0 – 1.0) |
| `faahSoundError.cooldown` | `number` | `2000` | Min ms between sounds (prevents spam) |
| `faahSoundError.customSoundPath` | `string` | `""` | Absolute path to a custom sound file. Leave empty for bundled sound. |
| `faahSoundError.errorPatterns` | `array` | *(see below)* | Patterns reserved for future text-based matching |

<details>
<summary>Default error patterns</summary>

```json
[
  "error:", "Error:", "ERROR:",
  "fail:", "FAIL:", "Failed",
  "fatal:", "FATAL:",
  "Exception", "Traceback",
  "command not found", "No such file",
  "ENOENT", "EACCES",
  "SyntaxError", "TypeError", "ReferenceError",
  "ModuleNotFoundError", "ImportError", "NameError",
  "segmentation fault", "panic:",
  "SIGABRT", "SIGSEGV"
]
```

</details>

## Audio Player Requirements

| Platform | Player |
|----------|--------|
| **Windows** | WPF `System.Windows.Media.MediaPlayer` (built-in, supports MP3/WAV/WMA) |
| **macOS** | Built-in `afplay` |
| **Linux** | `ffplay`, `paplay`, or `aplay` (install one) |

### Installing Audio Players (Linux)

```bash
# PulseAudio
sudo apt-get install pulseaudio-utils

# ALSA
sudo apt-get install alsa-utils

# FFmpeg
sudo apt-get install ffmpeg
```

## How It Works

1. The extension listens for `onDidEndTerminalShellExecution` (VS Code ≥ 1.93)
2. When a command exits with a non-zero exit code, the sound plays
3. A cooldown prevents overlapping playback on rapid failures
4. The status bar shows mute/unmute state and is clickable

## Troubleshooting

### Sound not playing?

1. **Test it:** Run *"Faah Sound: Test Sound"* from the Command Palette
2. **Check Output panel:** `View → Output → Faah Sound Error` for logs
3. **Check the file:** Ensure `sounds/abe-sale.mp3` exists, or a valid custom path is set
4. **System volume:** Make sure you're not muted
5. **Linux:** Install one of `ffplay` / `paplay` / `aplay`

### Too many sounds?

Increase `faahSoundError.cooldown` (default 2 000 ms).

### Sound too loud/quiet?

Adjust `faahSoundError.volume` (0.0 – 1.0).

## Packaging the Extension

```bash
npm install -g @vscode/vsce
vsce package
```

Install the generated `.vsix`: Extensions → `…` menu → *Install from VSIX*.

## Development

### Project Structure

```
VS-extension-Faah/
├── extension.js          # Main extension code
├── package.json          # Extension manifest
├── sounds/
│   ├── abe-sale.mp3      # Bundled sound file
│   └── README.txt        # Instructions
└── README.md             # This file
```

### Testing

1. Open the extension folder in VS Code
2. Press `F5` to start the Extension Development Host
3. Open a terminal and run a failing command (e.g. `exit 1`)

## License

MIT License — feel free to use and modify!

## Changelog

### 2.0.0
- **Changed** default sound to **abe-sale.mp3**
- **Fixed** Windows playback — switched from `SoundPlayer` (WAV-only) to WPF `MediaPlayer` (MP3 support)
- **Added** status bar toggle indicator (🔊 / 🔇)
- **Added** cooldown setting to prevent rapid-fire sounds
- **Added** `customSoundPath` setting for user-supplied sound files
- **Added** *"Select Custom Sound File"* command with file picker
- **Added** dedicated Output Channel for logging
- **Expanded** default error patterns (Node, Python, Go, C/C++ signals)
- **Removed** redundant `onCommand` activation events (commands auto-activate)
- **Improved** overall code structure and error handling

### 1.0.0
- Initial release

---

Made with ❤️ for developers who want audible error notifications!
