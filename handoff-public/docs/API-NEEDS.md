# What the public pages need from the backend

Find what the backend's auth service already does before adding anything.

| Operation | Needs |
| --- | --- |
| Sign up | email, password (10 or more, checked server-side). Answer the same whether or not the email is taken; send an "you already have an account" mail in that case. |
| Verify code | 6 digits, short expiry, limited attempts. |
| Resend code | with a cooldown. |
| Sign in | email and password; one generic failure message. |
| Request password reset | always answers the same. Plus a screen to set the new password (not designed, OPEN-QUESTIONS P6). |
| Google, Apple | OAuth with a redirect back to `/setup` for new accounts, Home for existing ones. |
| Save first day | one call: daily limit (effective today), account anchor, category limits, optional goal and challenge. Accept it once per account. |
| Session state | signed in, and whether setup is finished. |

Security: rate-limit sign in, code and reset; HTTPS only; tokens per the repo's approach, never in `localStorage`; do not log emails, passwords, codes or amounts.
