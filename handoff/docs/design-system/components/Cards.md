Cards are the stacked surfaces below the colour block: `card` fill, `radius-card`, 18px top and 16px side padding, 12 to 14px between cards. No shadows, no borders, no dividers.

- A card has a title (`heading` or 17px 600) on the left and one figure on the right in `amount-card`, with "lei" in 20px `ink-muted`.
- Account: the number the user typed once and that expenses, income and imports move. Say it is real ("This one is real.").
- Ghost balance: a stretch bar, solid `ink` for the account and dashed `ghost` with diagonal hatching for what slipped away on days over the limit. The legend names both ("In account", "Slipped away"). Always call it "Not your money". It is never shown as a balance the user can spend.
- Goal: "Saving for: Winter coat", a 12px progress track (`tint`) filled with `accent`, and one line of what is left.
- Cards stack in one column on phone, in a three-column grid on desktop. Do not use a carousel.
