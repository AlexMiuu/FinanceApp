/**
 * @fontsource packages are stylesheets, imported for their side effect. Their entry
 * points carry no type declarations, so `tsc` rejects the import without this.
 *
 * Declared on the bare specifier rather than a `/index.css` subpath because the two
 * packages disagree: `geist` exports `./*.css`, while `big-shoulders-display` exports
 * only `./*`, where `/index.css` would resolve to `index.css.css`. The bare specifier
 * resolves to `index.css` in both.
 */
declare module "@fontsource-variable/*"
