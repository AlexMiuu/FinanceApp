import { TEXT_SIZES, useTheme, type TextSize } from "@/app/ThemeProvider"
import { formatLeiWhole, leftToday } from "@/domain"
import { HISTORY, PERSONAL, TODAY } from "@/domain/fixtures/november"

/**
 * TEMPORARY — the check at the end of BUILD-PLAN step 1.
 *
 * It exists to prove three things before any real screen is built: the tokens load,
 * argali-theme.css turns them into the utility names the handoff documents, and both
 * themes and all three text sizes work. Step 2 replaces it with the /kit route.
 *
 * The number is not hard-coded: it comes from the domain module and the November
 * fixture, so this also shows the two halves of step 1 working together. It should
 * read 148 — the figure printed on design/screens/phone/01-home.
 */
export default function TokenCheckPage() {
  const { theme, toggleTheme, textSize, setTextSize } = useTheme()
  const left = formatLeiWhole(leftToday(PERSONAL, HISTORY, TODAY))

  return (
    <main className="bg-page min-h-svh p-ar-5 font-sans">
      <div className="mx-auto max-w-phone">
        <p className="text-overline text-ink-muted uppercase">Step 1 check · not a real screen</p>

        <div className="bg-block-ok rounded-card mt-ar-4 p-ar-6">
          <p className="text-overline text-on-block uppercase opacity-80">Left to spend today</p>
          <p className="text-hero-number font-display text-on-block mt-ar-2 tabular-nums">{left}</p>
        </div>

        <div className="bg-card rounded-card mt-ar-4 p-ar-5">
          <p className="text-body text-ink">
            Theme <span className="text-ink-muted">{theme}</span> · text size{" "}
            <span className="text-ink-muted">{textSize}</span>
          </p>
          <p className="text-caption text-ink-muted mt-ar-2">
            148 is computed by src/domain from the November fixture, not written here.
          </p>

          <div className="mt-ar-4 flex flex-wrap gap-ar-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="bg-accent text-page rounded-pill min-h-target text-button px-ar-5"
            >
              Switch to {theme === "dark" ? "light" : "dark"}
            </button>
            {TEXT_SIZES.map((size: TextSize) => (
              <button
                key={size}
                type="button"
                onClick={() => setTextSize(size)}
                aria-pressed={textSize === size}
                className={`rounded-pill min-h-target text-button border px-ar-5 ${
                  textSize === size ? "border-accent text-ink" : "border-edge text-ink-muted"
                }`}
              >
                {size}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
