import { useState } from "react";
import { playSelectSound } from "../engine/soundEngine";
import { useStreakView } from "../hooks/useStreakView";
import { markReminderOffered, setReminderChoice, shouldOfferReminder } from "../services/streakReminder";

/**
 * 0.60.0: the one-time, opt-in streak reminder card on Home (Android, remote switch ON). It appears only after the
 * player's first completed streak day, sits inline under the streak strip (never over gameplay or an ad), and goes
 * away for good on any answer. Only "Remind me" asks Android for the notification permission.
 */
export default function StreakReminderOffer() {
  const view = useStreakView();
  const [visible, setVisible] = useState(() => shouldOfferReminder());
  const [busy, setBusy] = useState(false);
  if (!visible || view.best < 1) return null;

  async function answer(choice: "on" | "off") {
    playSelectSound();
    setBusy(true);
    try {
      await setReminderChoice(choice, { currentStreak: view.current, fromOffer: true });
      setVisible(false);
    } catch {
      /* keep the card; the player can try again */
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="streak-reminder-offer" aria-labelledby="streak-reminder-title">
      <button
        type="button"
        className="streak-reminder-close"
        aria-label="Not now"
        onClick={() => {
          playSelectSound();
          markReminderOffered();
          setVisible(false);
        }}
      >
        ✕
      </button>
      <p id="streak-reminder-title" className="streak-reminder-title">
        🔔 Remind you tomorrow?
      </p>
      <p className="streak-reminder-text">At most one notification a day, and only when your streak drawings for the day are not done yet. Change it any time in Settings.</p>
      <div className="streak-reminder-actions">
        <button type="button" className="streak-reminder-yes" disabled={busy} onClick={() => void answer("on")}>
          Remind me
        </button>
        <button type="button" className="streak-reminder-no" disabled={busy} onClick={() => void answer("off")}>
          No thanks
        </button>
      </div>
    </section>
  );
}
