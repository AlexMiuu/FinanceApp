#!/usr/bin/env python3
"""Regenerates starter/src/styles/tokens.css, tailwind.preset.ts and design/reference/tokens.css
from design/tokens.json. Run from anywhere:  python3 handoff/starter/tools/gen-tokens.py
Edit design/tokens.json, never the generated files."""
import json, os, shutil
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
R=ROOT
t=json.load(open(os.path.join(ROOT,'design','tokens.json')))
os.makedirs(f'{R}/starter/src/styles',exist_ok=True)
col=t['color']['tokens']
dark=[f"  --{c['name']}: {c['value']['dark']};" for c in col]
light=[f"  --{c['name']}: {c['value']['light']};" for c in col]
sh=t['shadow']['tokens']
dark+= [f"  --{s['name']}: {s['value']['dark']};" for s in sh]
light+=[f"  --{s['name']}: {s['value']['light']};" for s in sh]
fixed=[]
for fam in ('spacing','radius','size','layout'):
    for s in t[fam]['tokens']: fixed.append(f"  --{s['name']}: {s['value']};")
fam=t['type']['families']
fixed+= [f"  --font-display: {fam['display']};", f"  --font-sans: {fam['sans']};"]
css=f"""/* Argali design tokens. Generated from design/tokens.json; edit that file, not this one.
   Dark is the default theme. Light applies with <html data-theme="light">.
   Colour usage notes live in tokens.json ("usage"). */
:root, :root[data-theme="dark"] {{
  color-scheme: dark;
{chr(10).join(dark)}
}}
:root[data-theme="light"] {{
  color-scheme: light;
{chr(10).join(light)}
}}
:root {{
{chr(10).join(fixed)}
  --ts: 1; /* text-size setting: 1 | 1.15 | 1.3, set on <html> from Profile. Font sizes are calc(Npx * var(--ts)). */
}}
@media (prefers-reduced-motion: reduce) {{ *, *::before, *::after {{ animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }} }}
"""
open(f'{R}/starter/src/styles/tokens.css','w').write(css)
shutil.copy(f'{R}/starter/src/styles/tokens.css', f'{R}/design/reference/tokens.css')

# tailwind preset (v3)
colors={c['name']:f"var(--{c['name']})" for c in col}
spacing={s['name'].replace('space-','ar-'):f"var(--{s['name']})" for s in t['spacing']['tokens']}
radius={s['name'].replace('radius-',''):f"var(--{s['name']})" for s in t['radius']['tokens']}
shadow={s['name'].replace('shadow-',''):f"var(--{s['name']})" for s in sh}
fs={}
for g in t['type']['groups']:
    for s in g['styles']:
        o={'lineHeight':str(s['lineHeight']),'fontWeight':str(s['fontWeight'])}
        if 'letterSpacing' in s: o['letterSpacing']=s['letterSpacing']
        px=int(s['fontSize'].replace('px',''))
        fs[s['name']]=[f"calc({px}px * var(--ts))",o]
preset=f"""// Argali Tailwind preset (Tailwind v3). Generated from design/tokens.json.
// Use in tailwind.config.ts:  presets: [require('./src/styles/tailwind.preset')]
// Colours are CSS variables, so the dark/light switch is data-theme on <html>, not Tailwind's dark: variant.
// Usage: bg-page text-ink bg-card text-ink-muted border-edge bg-block-ok text-on-block rounded-card rounded-pill
//        text-hero-number font-display text-body font-sans p-ar-4 gap-ar-3 min-h-target
import type {{ Config }} from 'tailwindcss';

const preset: Partial<Config> = {{
  theme: {{
    screens: {{ tablet: '640px', desktop: '1024px' }},
    extend: {{
      colors: {json.dumps(colors,indent=8)},
      spacing: {{ ...{json.dumps(spacing,indent=8)}, target: 'var(--target-min)', field: 'var(--field-h)', cta: 'var(--cta-h)', row: 'var(--row-h)', sidebar: 'var(--sidebar-w)', panel: 'var(--panel-w)' }},
      minHeight: {{ target: 'var(--target-min)', field: 'var(--field-h)', cta: 'var(--cta-h)', row: 'var(--row-h)' }},
      minWidth: {{ target: 'var(--target-min)' }},
      maxWidth: {{ phone: 'var(--col-phone)', tablet: 'var(--col-tablet)', content: 'var(--content-max)' }},
      borderRadius: {json.dumps(radius,indent=8)},
      boxShadow: {json.dumps(shadow,indent=8)},
      fontFamily: {{ display: 'var(--font-display)', sans: 'var(--font-sans)' }},
      fontSize: {json.dumps(fs,indent=8)},
    }},
  }},
}};
export default preset;
"""
open(f'{R}/starter/src/styles/tailwind.preset.ts','w').write(preset)
print('ok', len(col),'colours', len(fs),'type styles')
