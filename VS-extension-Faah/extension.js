const vscode = require('vscode');
const path = require('path');
const { exec } = require('child_process');
const fs = require('fs');

let isEnabled = true;
let extensionContext;
let statusBarItem;
let outputChannel;
let lastSoundTime = 0;

const DEFAULT_SOUND_FILE = 'abe-sale.mp3';
const DEFAULT_COOLDOWN_MS = 2000;

// ─── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Log a message to the dedicated output channel.
 * @param {string} msg
 */
function log(msg) {
    const ts = new Date().toLocaleTimeString();
    outputChannel.appendLine(`[${ts}] ${msg}`);
}

/**
 * Resolve the sound file path.
 * If the user set a custom path in settings, use that; otherwise fall back to
 * the bundled file inside the extension's `sounds/` folder.
 * @returns {string|null}
 */
function resolveSoundPath() {
    const config = vscode.workspace.getConfiguration('faahSoundError');
    const custom = config.get('customSoundPath', '').trim();

    if (custom) {
        if (fs.existsSync(custom)) {
            return custom;
        }
        vscode.window.showWarningMessage(`Faah Sound: custom sound file not found → ${custom}`);
        log(`Custom sound file not found: ${custom}`);
        return null;
    }

    const bundled = path.join(extensionContext.extensionPath, 'sounds', DEFAULT_SOUND_FILE);
    if (fs.existsSync(bundled)) {
        return bundled;
    }

    vscode.window.showWarningMessage('Faah Sound: bundled sound file not found at ' + bundled);
    log(`Bundled sound file not found: ${bundled}`);
    return null;
}

// ─── Status Bar ────────────────────────────────────────────────────────────────

function createStatusBarItem() {
    statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    statusBarItem.command = 'faahSoundError.toggle';
    statusBarItem.tooltip = 'Click to toggle Faah error sound';
    updateStatusBar();
    statusBarItem.show();
    return statusBarItem;
}

function updateStatusBar() {
    if (!statusBarItem) return;
    if (isEnabled) {
        statusBarItem.text = '$(unmute) Faah';
        statusBarItem.backgroundColor = undefined;
    } else {
        statusBarItem.text = '$(mute) Faah';
        statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    }
}

// ─── Sound Playback ────────────────────────────────────────────────────────────

/**
 * Play the configured sound, respecting cooldown to avoid rapid-fire playback.
 */
function playFaahSound() {
    const now = Date.now();
    const config = vscode.workspace.getConfiguration('faahSoundError');
    const cooldown = config.get('cooldown', DEFAULT_COOLDOWN_MS);

    if (now - lastSoundTime < cooldown) {
        log('Sound skipped (cooldown active)');
        return;
    }
    lastSoundTime = now;

    const soundPath = resolveSoundPath();
    if (!soundPath) return;

    const volume = config.get('volume', 0.5);
    log(`Playing sound: ${soundPath} (volume: ${volume})`);

    try {
        if (process.platform === 'linux') {
            // Try players in order: ffplay (with volume) → paplay → aplay
            exec(
                `ffplay -nodisp -autoexit -volume ${Math.round(volume * 100)} "${soundPath}" 2>/dev/null ` +
                `|| paplay "${soundPath}" 2>/dev/null ` +
                `|| aplay "${soundPath}" 2>/dev/null`,
                (err) => { if (err) log(`Linux playback error: ${err.message}`); }
            );
        } else if (process.platform === 'darwin') {
            exec(`afplay "${soundPath}" -v ${volume}`, (err) => {
                if (err) log(`macOS playback error: ${err.message}`);
            });
        } else if (process.platform === 'win32') {
            // Use WPF MediaPlayer which supports MP3/WAV/WMA and volume control.
            // Media.SoundPlayer only supports WAV — that was a bug in the original.
            const escaped = soundPath.replace(/\\/g, '\\\\').replace(/'/g, "''");
            const vol = Math.min(1, Math.max(0, volume));
            const ps = `
Add-Type -AssemblyName PresentationCore;
$p = New-Object System.Windows.Media.MediaPlayer;
$p.Open([Uri]'${escaped}');
$p.Volume = ${vol};
Start-Sleep -Milliseconds 200;
$p.Play();
Start-Sleep -Seconds 4;
$p.Close();
`.replace(/\r?\n/g, ' ');
            exec(`powershell -NoProfile -Command "${ps}"`, (err) => {
                if (err) log(`Windows playback error: ${err.message}`);
            });
        }
    } catch (error) {
        log(`Error playing sound: ${error.message}`);
    }
}

// ─── Activation ────────────────────────────────────────────────────────────────

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    try {
        outputChannel = vscode.window.createOutputChannel('Faah Sound Error');
        context.subscriptions.push(outputChannel);
        log('Faah Sound Error extension activating…');

        extensionContext = context;
        const config = vscode.workspace.getConfiguration('faahSoundError');
        isEnabled = config.get('enabled', true);

        // ── Status bar ──
        context.subscriptions.push(createStatusBarItem());

        // ── Terminal error detection (VS Code ≥ 1.93) ──
        if (vscode.window.onDidEndTerminalShellExecution) {
            log('Using onDidEndTerminalShellExecution API');
            context.subscriptions.push(
                vscode.window.onDidEndTerminalShellExecution(e => {
                    if (!isEnabled) return;
                    if (e.exitCode !== undefined && e.exitCode !== 0) {
                        log(`Command failed with exit code ${e.exitCode}`);
                        playFaahSound();
                    }
                })
            );
        } else {
            vscode.window.showWarningMessage(
                'Faah Sound: terminal monitoring API unavailable. VS Code ≥ 1.93 required.'
            );
            log('onDidEndTerminalShellExecution not available');
        }

        // ── Commands ──
        context.subscriptions.push(
            vscode.commands.registerCommand('faahSoundError.toggle', () => {
                isEnabled = !isEnabled;
                vscode.workspace.getConfiguration('faahSoundError')
                    .update('enabled', isEnabled, vscode.ConfigurationTarget.Global);
                updateStatusBar();
                vscode.window.showInformationMessage(
                    `Faah sound ${isEnabled ? 'enabled ✓' : 'disabled ✗'}`
                );
                log(`Toggled → ${isEnabled ? 'enabled' : 'disabled'}`);
            })
        );

        context.subscriptions.push(
            vscode.commands.registerCommand('faahSoundError.testSound', () => {
                lastSoundTime = 0; // bypass cooldown for manual test
                playFaahSound();
                vscode.window.showInformationMessage('Playing Faah sound…');
            })
        );

        context.subscriptions.push(
            vscode.commands.registerCommand('faahSoundError.selectSound', async () => {
                const uris = await vscode.window.showOpenDialog({
                    canSelectMany: false,
                    filters: { 'Audio Files': ['mp3', 'wav', 'ogg', 'wma'] },
                    openLabel: 'Select Sound File'
                });
                if (uris && uris.length > 0) {
                    const selected = uris[0].fsPath;
                    await vscode.workspace.getConfiguration('faahSoundError')
                        .update('customSoundPath', selected, vscode.ConfigurationTarget.Global);
                    vscode.window.showInformationMessage(`Sound file set to: ${selected}`);
                    log(`Custom sound file set: ${selected}`);
                }
            })
        );

        // ── Configuration change listener ──
        context.subscriptions.push(
            vscode.workspace.onDidChangeConfiguration(e => {
                if (e.affectsConfiguration('faahSoundError.enabled')) {
                    isEnabled = vscode.workspace.getConfiguration('faahSoundError').get('enabled', true);
                    updateStatusBar();
                    log(`Config changed → enabled: ${isEnabled}`);
                }
            })
        );

        log('Activation complete ✓');
    } catch (error) {
        console.error('Faah Sound Error activation failed:', error);
        if (outputChannel) log(`Activation error: ${error.message}`);
        vscode.window.showErrorMessage('Faah Sound Error failed to activate: ' + error.message);
    }
}

// ─── Deactivation ──────────────────────────────────────────────────────────────

function deactivate() {
    if (statusBarItem) statusBarItem.dispose();
    if (outputChannel) {
        outputChannel.appendLine('Faah Sound Error extension deactivated');
        outputChannel.dispose();
    }
}

module.exports = { activate, deactivate };
