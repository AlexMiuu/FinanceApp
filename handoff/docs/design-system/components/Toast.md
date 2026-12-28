The toast confirms what just happened in one line and offers Undo. It is the only feedback after a change; there are no confirmation dialogs.

- Fill `ink`, text `page`, `radius-toast`, 14px/16px padding, 15px 500. It floats 16px from the side edges and 96px above the bottom on phone, clear of the pill.
- Say what changed with the numbers: "Added 45 lei · Food", "Marked as settled", "Next week stays at 310 lei a day".
- It stays for 8 seconds. Tapping it reverses the change and says so ("Removed Mega Image").
- Mark it `role="status"` with `aria-live="polite"`.
