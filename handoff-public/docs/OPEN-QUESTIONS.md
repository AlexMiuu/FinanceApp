# Open questions: public pages

Each has a default. Build the default and list what you assumed. These replace row 17 (sign-in and landing page not designed) in the first handoff.

| # | Question | Default to build |
| --- | --- | --- |
| P1 | **Romanian copy.** The catalogue (`public-pages.json`) has Romanian and English; it was written during design and no native speaker has signed it off. | Use it as it is; owner to proofread the Romanian. Do not machine-translate anything new. |
| P2 | **The landing page shows features the first handoff did not specify for the app: weekly challenges and shared goals** (both exist in the newer prototype). The first-day screen also offers to start a challenge. | Build the landing sections as designed, but do not release the page until those features are built or the sections are removed. Keep the challenge card on first day behind a flag, off until challenges are specified. |
| P3 | **Back on the first-day screen.** The prototype goes back to the landing page, but by then the account exists. | No back arrow on `/setup`; the route stays until setup is finished. |
| P4 | **Goal created without being chosen.** The prototype saves the preselected Holiday, 3 000 lei, even if the visitor never touched the goals section. | Save a goal only if the visitor picked or edited one. |
| P5 | **Terms and privacy.** Sign up has no links, consent line or texts. | Needed before real users. Leave a slot under `Create account`; the owner supplies the texts and legal checks the wording. |
| P6 | **Missing auth states:** wrong email or password, wrong or expired code, too many tries, network or server failure, setting a new password. | Use the proposed strings below the table; flag them for review. New-password screen: one password field with the same rule, in the sign-in layout. |
| P7 | **Low daily limits.** First day accepts 10 lei or more; Goals only accepts 50 to 2 000. A tight budget can suggest under 50. | First day: 10 to 2 000 (`suggestedDailyLimit` clamps to it). Goals keeps 50 to 2 000. Owner to pick one floor. |
| P8 | **Tax assumptions.** One full-time job, no dependants, age 26 or over; rates valid to 30 June 2027. Not confirmed by an accountant. | Keep the "Who the maths is for" card and footer line. Get the figures checked before launch and set a reminder to update `TAX_RULES` before July 2027. |
| P9 | **Google and Apple buttons** are plain outline buttons without logos. | Follow each provider's current button rules (logo, wording, size) when wiring them. |
| P10 | **Challenge words.** The delivery, taxi and lunch demos name Glovo and Bolt. | Keep as example entry names only; no logos, no implied partnership. |

Proposed strings for P6 (not reviewed):

| Case | English | Romanian |
| --- | --- | --- |
| Wrong email or password | That email and password do not match. | E-mailul și parola nu se potrivesc. |
| Wrong code | That code is not right. Check the email and try again. | Codul nu e corect. Verifică e-mailul și încearcă din nou. |
| Expired code | That code has expired. Send it again. | Codul a expirat. Trimite-l din nou. |
| Too many tries | Too many tries. Wait 15 minutes. | Prea multe încercări. Așteaptă 15 minute. |
| Network or server | That did not go through. Try again. | Nu a mers. Încearcă din nou. |
