import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Capacitor } from "@capacitor/core";
import AppHeader from "../components/AppHeader";
import Button from "../components/Button";
import SoundToggleButton from "../components/SoundToggleButton";
import StreakReminderToggle from "../components/StreakReminderToggle";
import { APP_BUILD, APP_BUILD_TIME, DIFFICULTY_LEVELS, passScoreForDifficulty } from "../app/constants";
import { getDisplayAppVersion } from "../services/nativeAppInfo";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { playChipSound } from "../engine/soundEngine";
import { getDifficulty, setDifficulty } from "../services/difficultySettings";
import { getThemeMode, setThemeMode } from "../services/themeStore";
import { isUnlockEverythingActive, setUnlockEverything } from "../services/unlockOverrideStore";
import { exportSaveCode, importSaveCode } from "../services/saveTransfer";
import { getPlayerId } from "../services/playerProfileStore";
import { isInternalDevice, setInternalDevice } from "../services/analyticsIdentity";
import { copyTextToClipboard } from "../services/clipboard";
import { getConsentState, refreshConsentAfterPrivacyOptions, subscribeConsentState } from "../services/ads";
import {
  toAchievements,
  toHome,
  toInstructions,
  toSettings,
  toShapeChallenge,
  toShop,
  toSpecialChallenge,
} from "../app/routes";
import type { Screen } from "../types/GameMode";

// SHA-256 of the Lock Management password, so the password itself is not a
// plain-text string sitting in the shipped bundle (a `grep` of the APK/site used
// to reveal it instantly). This ONLY removes the trivial-discovery path: the
// unlock is still a client-side localStorage flag, so this is obfuscation of a
// convenience toggle, not a real security boundary.
const LOCK_MANAGEMENT_PASSWORD_SHA256 = "33f63fdca6471586f33c5c4ea3c79b10ccf1ae6281410815a66a45f3457c6192";

async function matchesLockPassword(input: string): Promise<boolean> {
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    return hex === LOCK_MANAGEMENT_PASSWORD_SHA256;
  } catch {
    // crypto.subtle needs a secure context. Every real surface has one (https on
    // the site, https://localhost in the WebView, localhost in dev), so this is
    // only reachable in an exotic environment - fail closed rather than unlock.
    return false;
  }
}
const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.playcydi.cydi";

/** Taps on the version footer that toggle this device's "internal / test device" analytics flag. High enough that no player reaches it by accident. */
const VERSION_TAPS_FOR_INTERNAL = 7;

function formatBuildTime(iso: string): string {
  const date = new Date(iso);
  const day = String(date.getDate()).padStart(2, "0");
  const month = date.toLocaleString("en-US", { month: "short" });
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${date.getFullYear()}, ${hours}:${minutes}`;
}

type SettingsScreenProps = {
  onNavigate: (screen: Screen) => void;
};

export default function SettingsScreen({ onNavigate }: SettingsScreenProps) {
  const [difficulty, setDifficultyState] = useState(() => getDifficulty());
  const [themeMode, setThemeModeState] = useState(() => getThemeMode());
  const [allUnlocked, setAllUnlockedState] = useState(() => isUnlockEverythingActive());
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);
  const [transferMode, setTransferMode] = useState<"export" | "import" | null>(null);
  const [exportCode, setExportCode] = useState("");
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importConfirmOpen, setImportConfirmOpen] = useState(false);
  const [importDone, setImportDone] = useState(false);
  const [privacyId] = useState(() => getPlayerId());
  const [copyIdFeedback, setCopyIdFeedback] = useState<string | null>(null);
  const [consentState, setConsentState] = useState(getConsentState());
  // Hidden QA affordance (see the version footer below): the only in-app way to mark
  // this device as ours on Android, where there is no address bar for ?internal=1.
  // Nothing about gameplay changes - it only decides which analytics bucket this
  // device's events are counted in.
  const [versionTaps, setVersionTaps] = useState(0);
  const [internalDevice, setInternalDeviceState] = useState(() => isInternalDevice());

  // Reactive to the async native consent init (App.tsx's initializeNativeAds()),
  // which may resolve before or after this screen mounts - subscribing (rather than
  // reading getConsentState() once) covers both orderings.
  useEffect(() => subscribeConsentState("settings-privacy", setConsentState), []);

  async function handleCopyPrivacyId() {
    playChipSound();
    const ok = await copyTextToClipboard(privacyId);
    setCopyIdFeedback(ok ? "Copied!" : "Couldn't copy automatically - select the ID above and copy it manually.");
    window.setTimeout(() => setCopyIdFeedback(null), 2500);
  }

  function handleRateApp() {
    playChipSound();
    window.open(PLAY_STORE_URL, "_blank");
  }

  /** Silent until the 7th tap, so a player idly tapping the footer never notices anything. */
  function handleVersionTap() {
    const taps = versionTaps + 1;
    if (taps < VERSION_TAPS_FOR_INTERNAL) {
      setVersionTaps(taps);
      return;
    }
    setVersionTaps(0);
    const next = !internalDevice;
    setInternalDevice(next);
    setInternalDeviceState(next);
    playChipSound();
  }

  function handleOpenPrivacyPolicy() {
    playChipSound();
    // The policy lives at the public /privacy page. On the web that's same-origin;
    // in the native app, open the canonical public URL in the system browser.
    if (Capacitor.isNativePlatform()) {
      window.open("https://playcydi.com/privacy", "_blank");
    } else {
      window.location.assign("/privacy");
    }
  }

  async function handleOpenPrivacyOptions() {
    playChipSound();
    const { AdMob } = await import("@capacitor-community/admob");
    await refreshConsentAfterPrivacyOptions(AdMob);
  }

  const creditsDialogRef = useDialogA11y<HTMLDivElement>(creditsOpen, { onClose: () => setCreditsOpen(false) });
  const legalDialogRef = useDialogA11y<HTMLDivElement>(legalOpen, { onClose: () => setLegalOpen(false) });
  const accessibilityDialogRef = useDialogA11y<HTMLDivElement>(accessibilityOpen, { onClose: () => setAccessibilityOpen(false) });
  const exportDialogRef = useDialogA11y<HTMLDivElement>(transferMode === "export", { onClose: handleCloseTransfer });
  const importDialogRef = useDialogA11y<HTMLDivElement>(transferMode === "import", { onClose: handleCloseTransfer });
  const passwordDialogRef = useDialogA11y<HTMLFormElement>(passwordPromptOpen, { onClose: handleCancelLockPrompt });

  function handleSelectDifficulty(level: (typeof DIFFICULTY_LEVELS)[number]["id"]) {
    playChipSound();
    setDifficulty(level);
    setDifficultyState(level);
  }

  function handleSelectTheme(mode: "light" | "dark") {
    playChipSound();
    setThemeMode(mode);
    setThemeModeState(mode);
  }

  function handleOpenLockPrompt() {
    setPassword("");
    setPasswordError(null);
    setPasswordPromptOpen(true);
  }

  function handleCancelLockPrompt() {
    setPasswordPromptOpen(false);
  }

  async function handleConfirmLockPassword(event: FormEvent) {
    event.preventDefault();
    if (!(await matchesLockPassword(password))) {
      setPasswordError("Incorrect password.");
      return;
    }
    const next = !allUnlocked;
    setUnlockEverything(next);
    setAllUnlockedState(next);
    playChipSound();
    setPasswordPromptOpen(false);
  }

  function handleOpenExport() {
    setExportCode(exportSaveCode());
    setCopyFeedback(null);
    setTransferMode("export");
  }

  async function handleCopyExportCode() {
    try {
      await navigator.clipboard.writeText(exportCode);
      setCopyFeedback("Copied!");
    } catch {
      setCopyFeedback("Couldn't copy automatically - select the text above and copy it manually.");
    }
    window.setTimeout(() => setCopyFeedback(null), 2500);
  }

  function handleOpenImport() {
    setImportText("");
    setImportError(null);
    setImportConfirmOpen(false);
    setImportDone(false);
    setTransferMode("import");
  }

  function handleRequestImport() {
    if (!importText.trim()) {
      setImportError("Paste a backup code first.");
      return;
    }
    setImportError(null);
    setImportConfirmOpen(true);
  }

  function handleConfirmImport() {
    const result = importSaveCode(importText);
    if (!result.ok) {
      setImportConfirmOpen(false);
      setImportError(result.error);
      return;
    }
    setImportDone(true);
    window.setTimeout(() => window.location.reload(), 1200);
  }

  function handleCloseTransfer() {
    setTransferMode(null);
  }

  const currentDifficulty = DIFFICULTY_LEVELS.find((level) => level.id === difficulty);

  return (
    <div className="screen settings-screen">
      <AppHeader
        title="Settings"
        onBack={() => onNavigate(toHome())}
        onNavigateToAchievements={() => onNavigate(toAchievements(toHome()))}
        onNavigateToInstructions={() => onNavigate(toInstructions(toHome()))}
        onNavigateToShop={() => onNavigate(toShop(toHome()))}
        onNavigateToSpecialChallenge={() => onNavigate(toSpecialChallenge())}
        onNavigateToShapeChallenge={() => onNavigate(toShapeChallenge())}
        onNavigateToHome={() => onNavigate(toHome())}
      />

      <div className="card instructions-card settings-card">
        <div className="settings-row">
          <div className="settings-row-text">
            <h2>Sound effects</h2>
            <p className="status-text">Turn game sound effects on or off.</p>
          </div>
          <SoundToggleButton />
        </div>
      </div>

      <StreakReminderToggle />

      <div className="card instructions-card settings-card">
        <h2>Appearance</h2>
        <p className="status-text">Choose a light or dark look for the app.</p>
        <div className="difficulty-picker-options">
          <button
            type="button"
            className={themeMode === "light" ? "difficulty-chip difficulty-chip-selected" : "difficulty-chip"}
            onClick={() => handleSelectTheme("light")}
            aria-pressed={themeMode === "light"}
          >
            {themeMode === "light" ? "✓ " : ""}☀️ Light
          </button>
          <button
            type="button"
            className={themeMode === "dark" ? "difficulty-chip difficulty-chip-selected" : "difficulty-chip"}
            onClick={() => handleSelectTheme("dark")}
            aria-pressed={themeMode === "dark"}
          >
            {themeMode === "dark" ? "✓ " : ""}🌙 Dark
          </button>
        </div>
      </div>

      <button
        type="button"
        className="card instructions-card settings-card settings-clickable-card"
        onClick={() => {
          playChipSound();
          onNavigate(toInstructions(toSettings()));
        }}
      >
        <div className="settings-row">
          <div className="settings-row-text">
            <h2>How to Play</h2>
            <p className="status-text">Review the rules and tips for drawing shapes.</p>
          </div>
          <span className="settings-clickable-card-arrow" aria-hidden="true">
            ›
          </span>
        </div>
      </button>

      <button type="button" className="card instructions-card settings-card settings-clickable-card" onClick={handleRateApp}>
        <div className="settings-row">
          <div className="settings-row-text">
            <h2>Rate CYDI</h2>
            <p className="status-text">Enjoying the game? Leave a rating on Google Play.</p>
          </div>
          <span className="settings-clickable-card-arrow" aria-hidden="true">
            ›
          </span>
        </div>
      </button>

      <div className="card instructions-card settings-card">
        <h2>Difficulty Level</h2>
        <p className="status-text">Choose how accurately you need to draw to pass a shape.</p>
        <div className="difficulty-current">
          <p className="difficulty-current-level">
            Current level: <strong>{currentDifficulty?.name}</strong>
          </p>
          <p className="difficulty-current-score">Pass score: {passScoreForDifficulty(difficulty)}+</p>
        </div>
        <div className="difficulty-picker-options">
          {DIFFICULTY_LEVELS.map((level) => (
            <button
              key={level.id}
              type="button"
              className={level.id === difficulty ? "difficulty-chip difficulty-chip-selected" : "difficulty-chip"}
              onClick={() => handleSelectDifficulty(level.id)}
              aria-pressed={level.id === difficulty}
            >
              {level.id === difficulty ? "✓ " : ""}
              {level.icon} {level.name}
            </button>
          ))}
        </div>
      </div>

      <div className="card instructions-card settings-card">
        <h2>Lock Management</h2>
        <p className="status-text">
          {allUnlocked
            ? "All categories, shapes, ink colors, and pen skins are unlocked."
            : "Categories, shapes, ink colors, and pen skins are locked as normal."}
        </p>
        <Button variant="secondary" onClick={handleOpenLockPrompt}>
          {allUnlocked ? "🔓 Re-lock Everything" : "🔒 Unlock Everything"}
        </Button>
      </div>

      <div className="card instructions-card settings-card">
        <h2>Backup &amp; Transfer</h2>
        <p className="status-text">Move your progress to another phone, computer, or browser using a backup code.</p>
        <div className="button-row">
          <Button variant="secondary" onClick={handleOpenExport}>
            📤 Export Backup Code
          </Button>
          <Button variant="secondary" onClick={handleOpenImport}>
            📥 Restore from Code
          </Button>
        </div>
      </div>

      <div className="card instructions-card settings-card">
        <h2>Privacy Request ID</h2>
        <p className="status-text">
          This randomly generated ID is not linked to your real identity. You may include it when contacting us
          about access or deletion of leaderboard data.
        </p>
        <input
          type="text"
          readOnly
          className="password-prompt-input privacy-request-id-value"
          value={privacyId}
          aria-label="Your Privacy Request ID"
          onFocus={(event) => event.currentTarget.select()}
        />
        <div className="button-row">
          <Button variant="secondary" onClick={handleCopyPrivacyId}>
            Copy ID
          </Button>
        </div>
        {copyIdFeedback && <p className="status-text">{copyIdFeedback}</p>}
      </div>

      <div className="card instructions-card settings-card">
        <h2>Help &amp; Support</h2>
        <p className="status-text">
          Questions, bug reports, or feedback? Contact us at{" "}
          <a href="mailto:support@playcydi.com">support@playcydi.com</a>
        </p>
        <p className="status-text">
          <strong>Progress &amp; coins are saved locally on this device/browser only.</strong> Clearing browser
          data, switching devices, private browsing, technical issues, or game updates may cause progress or
          coins to be lost. CYDI Coins are virtual game points only and have no real-money value.
        </p>
      </div>

      <div className="card instructions-card settings-card">
        <h2>Legal / Credits</h2>
        <p className="status-text">
          © 2026 Lior Rubinovich. All rights reserved.
          <br />
          Game design, code, graphics, sounds, and original content are protected by copyright.
          <br />
          Unauthorized copying, distribution, modification, or commercial use is prohibited.
        </p>
        <div className="button-row">
          <Button variant="secondary" onClick={() => setCreditsOpen(true)}>
            Copyright &amp; Credits
          </Button>
          <Button variant="secondary" onClick={() => setLegalOpen(true)}>
            Terms of Use
          </Button>
          <Button variant="secondary" onClick={handleOpenPrivacyPolicy}>
            Privacy Policy
          </Button>
          <Button variant="secondary" onClick={() => setAccessibilityOpen(true)}>
            Accessibility
          </Button>
          {Capacitor.isNativePlatform() && consentState.privacyOptionsRequired && (
            <Button variant="secondary" onClick={handleOpenPrivacyOptions}>
              Privacy Options
            </Button>
          )}
        </div>
      </div>

      <p className="settings-version-footer" onClick={handleVersionTap}>
        <span className="settings-version-footer-brand">CYDI</span>
        <br />
        Can You Draw It?
        <br />
        Version {getDisplayAppVersion()} / Build {APP_BUILD}
        <br />
        Last updated: {formatBuildTime(APP_BUILD_TIME)}
        {internalDevice && (
          <>
            <br />
            Test device — analytics counted separately (tap {VERSION_TAPS_FOR_INTERNAL}× to turn off)
          </>
        )}
      </p>

      {creditsOpen && (
        <div className="password-prompt-overlay" onClick={() => setCreditsOpen(false)}>
          <div
            ref={creditsDialogRef}
            className="password-prompt-card credits-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="credits-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="credits-modal-title">Copyright &amp; Credits</h2>
            <p className="status-text">
              © 2026 Lior Rubinovich. All rights reserved.
              <br />
              <br />
              This game, including its original design, gameplay elements, code, graphics, sounds, icons, text, and
              other creative assets, is protected by copyright and other applicable intellectual property laws.
              <br />
              <br />
              No part of this game may be copied, modified, redistributed, republished, uploaded, sold, or used
              commercially without prior written permission.
              <br />
              <br />
              Third-party assets, libraries, fonts, icons, or sounds, if used, remain the property of their
              respective owners and are used according to their applicable licenses.
            </p>
            <Button onClick={() => setCreditsOpen(false)}>Close</Button>
          </div>
        </div>
      )}

      {legalOpen && (
        <div className="password-prompt-overlay" onClick={() => setLegalOpen(false)}>
          <div
            ref={legalDialogRef}
            className="password-prompt-card credits-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="legal-modal-title">Terms of Use</h2>

            <h3>Disclaimer</h3>
            <p className="status-text">
              CYDI is provided as-is for entertainment purposes only. We do our best to keep the game available and
              working properly, but we do not guarantee uninterrupted availability, error-free operation, permanent
              data storage, or specific results. Scores, progress, challenges, rewards, and game mechanics may
              change, reset, or be discontinued at any time.
            </p>

            <h3>Terms of Use</h3>
            <ul className="status-text legal-list">
              <li>CYDI is intended for entertainment purposes only.</li>
              <li>Bots, hacking, score manipulation, harassment, or abuse of sharing features are not allowed.</li>
              <li>We may change, update, restrict, or discontinue the game or any part of it at any time.</li>
              <li>Our liability is limited to the extent permitted by law.</li>
            </ul>

            <h3>Development Status &amp; Virtual Coins</h3>
            <ul className="status-text legal-list">
              <li>CYDI is still in active development, and features, balancing, and content may change.</li>
              <li>
                CYDI Coins are virtual in-game points only. They have no real-world monetary value and cannot be
                exchanged, redeemed, or converted into real money or any other form of currency.
              </li>
              <li>
                Progress and coins are saved locally on your device/browser only. At this stage, we make no
                commitment to restore progress or coins lost due to clearing local data, switching devices,
                technical issues, or game/version updates.
              </li>
            </ul>

            <h3>Privacy</h3>
            <p className="status-text">
              These terms cover your use of the game. For details on what data CYDI collects and how it is used,{" "}
              <a
                href="/privacy"
                onClick={(event) => {
                  event.preventDefault();
                  handleOpenPrivacyPolicy();
                }}
              >
                Read our Privacy Policy
              </a>
              .
            </p>

            <Button onClick={() => setLegalOpen(false)}>Close</Button>
          </div>
        </div>
      )}

      {accessibilityOpen && (
        <div className="password-prompt-overlay" onClick={() => setAccessibilityOpen(false)}>
          <div
            ref={accessibilityDialogRef}
            className="password-prompt-card credits-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="accessibility-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="accessibility-modal-title">Accessibility</h2>
            <p className="status-text">
              We're actively working to make CYDI more accessible, and this is an ongoing effort rather than a
              finished one. Feedback on what still needs improvement is welcome.
            </p>

            <h3>What's supported today</h3>
            <ul className="status-text legal-list">
              <li>
                Keyboard navigation for menus, buttons, settings, and dialogs - Tab / Shift+Tab to move between
                controls, Enter or Space to activate them, and Escape to close dialogs.
              </li>
              <li>Descriptive labels on icon-only buttons for screen readers.</li>
              <li>Color-contrast-checked text, and states that are never conveyed by color alone.</li>
              <li>Large touch targets, especially on mobile.</li>
            </ul>

            <h3>Known limitation</h3>
            <p className="status-text">
              The core drawing gameplay is a freehand pointer/touch interaction - drawing a shape with a mouse,
              finger, or stylus - and does not currently have a full keyboard alternative.
            </p>

            <h3>Report a problem</h3>
            <p className="status-text">
              Found an accessibility issue, or have a suggestion? Contact us at{" "}
              <a href="mailto:support@playcydi.com">support@playcydi.com</a>.
            </p>

            <Button onClick={() => setAccessibilityOpen(false)}>Close</Button>
          </div>
        </div>
      )}

      {transferMode === "export" && (
        <div className="password-prompt-overlay" onClick={handleCloseTransfer}>
          <div
            ref={exportDialogRef}
            className="password-prompt-card credits-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="export-modal-title">Your Backup Code</h2>
            <p className="status-text">Copy this code, then paste it into Settings → Restore from Code on your other device.</p>
            <textarea
              readOnly
              className="password-prompt-input backup-code-textarea"
              value={exportCode}
              rows={6}
              onFocus={(event) => event.currentTarget.select()}
            />
            {copyFeedback && <p className="status-text">{copyFeedback}</p>}
            <div className="button-row">
              <Button variant="secondary" onClick={handleCloseTransfer}>
                Close
              </Button>
              <Button onClick={handleCopyExportCode}>Copy to Clipboard</Button>
            </div>
          </div>
        </div>
      )}

      {transferMode === "import" && (
        <div className="password-prompt-overlay" onClick={handleCloseTransfer}>
          <div
            ref={importDialogRef}
            className="password-prompt-card credits-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="import-modal-title">Restore from Code</h2>
            {importDone ? (
              <p className="status-text">Progress restored! Reloading…</p>
            ) : importConfirmOpen ? (
              <div className="reset-confirm">
                <p>This will replace all progress on this device with the backup. This cannot be undone. Continue?</p>
                <div className="button-row">
                  <Button variant="secondary" onClick={() => setImportConfirmOpen(false)}>
                    Cancel
                  </Button>
                  <Button variant="danger" onClick={handleConfirmImport}>
                    Restore
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <p className="status-text">Paste the backup code from your other device.</p>
                <textarea
                  className="password-prompt-input backup-code-textarea"
                  placeholder="Paste backup code here"
                  value={importText}
                  rows={6}
                  onChange={(event) => {
                    setImportText(event.target.value);
                    setImportError(null);
                  }}
                />
                {importError && <p className="form-error">{importError}</p>}
                <div className="button-row">
                  <Button variant="secondary" onClick={handleCloseTransfer}>
                    Cancel
                  </Button>
                  <Button onClick={handleRequestImport}>Restore</Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {passwordPromptOpen && (
        <div className="password-prompt-overlay">
          <form
            ref={passwordDialogRef}
            className="password-prompt-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-modal-title"
            onSubmit={handleConfirmLockPassword}
          >
            <h2 id="password-modal-title">Enter Password</h2>
            <input
              type="password"
              inputMode="numeric"
              placeholder="Password"
              className="password-prompt-input"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError(null);
              }}
            />
            {passwordError && <p className="form-error">{passwordError}</p>}
            <div className="button-row">
              <Button type="button" variant="secondary" onClick={handleCancelLockPrompt}>
                Cancel
              </Button>
              <Button type="submit">Confirm</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
