// FortyOffice: "Ask Claude" prompt box on the start page (custom/ui_redesign.py copies it here).
// Until the built-in Claude panel lands (phase 2), it hands the prompt to the AI chat panel.
import { For, createSignal } from "solid-js";
import { langCode } from "@/services/l10n";
import { aichat, openFullAIPanel } from "@/stores/aichat.js";
import { sendTextToChat } from "@/services/ai-panel.js";
import { command } from "@/sdk/bridge.js";
import "./AskClaude.styles.css";

const STRINGS = {
  ar: {
    title: "أهلاً، نبدأ بإيه النهارده؟",
    subtitle: "اكتب اللي عايزه وClaude يعمله، أو ابدأ ملف فاضي.",
    label: "اسأل Claude",
    placeholder: "مثلاً: اعملي عرض تقديمي عن نتائج الربع الرابع",
    send: "إرسال",
    chips: ["مستند Word", "جدول Excel", "عرض تقديمي"],
  },
  en: {
    title: "What are we working on today?",
    subtitle: "Tell Claude what you need, or start from a blank file.",
    label: "Ask Claude",
    placeholder: "e.g. Make a presentation about our Q4 results",
    send: "Send",
    chips: ["Word document", "Excel sheet", "Presentation"],
  },
};

export function AskClaude() {
  const s = () => (String(langCode() || "").toLowerCase().startsWith("ar") ? STRINGS.ar : STRINGS.en);
  const [text, setText] = createSignal("");
  const [kind, setKind] = createSignal(-1);

  const submit = (e) => {
    e && e.preventDefault();
    const prompt = text().trim();
    if (!prompt) return;
    const full = kind() >= 0 ? `${s().chips[kind()]}: ${prompt}` : prompt;
    if (aichat.available) {
      openFullAIPanel();
      // the chat iframe may still be loading when the panel opens
      setTimeout(() => sendTextToChat(full), 400);
      setText("");
    } else {
      command("addon:action", "intro");
    }
  };

  return (
    <section class="fo-ask">
      <div class="fo-ask__head">
        <h1>{s().title}</h1>
        <p>{s().subtitle}</p>
      </div>
      <form class="fo-ask__box" onSubmit={submit}>
        <label class="fo-ask__label" for="fo-ask-input">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
          </svg>
          {s().label}
        </label>
        <textarea
          id="fo-ask-input"
          rows="2"
          placeholder={s().placeholder}
          value={text()}
          onInput={(e) => setText(e.currentTarget.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) submit(e); }}
        />
        <div class="fo-ask__row">
          <For each={s().chips}>
            {(chip, i) => (
              <button type="button" class="fo-ask__chip" classList={{ "is-on": kind() === i() }}
                      onClick={() => setKind(kind() === i() ? -1 : i())}>{chip}</button>
            )}
          </For>
          <span class="fo-ask__spacer" />
          <button type="submit" class="fo-ask__send" aria-label={s().send} disabled={!text().trim()}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </form>
    </section>
  );
}
