# Grocery shop application

- Keep React components focused on one UI section. Group related files together and reuse shared controls.
- Keep section styles and their responsive rules in the matching CSS file beside the component. Reserve `src/styles/base.css` for shared defaults and utilities.
- Keep static UI strings in `src/locales/en.json` and `src/locales/ta.json` with matching keys. Keep product names in product translation records.
- Check changes in both languages and at phone widths. Run `npm run format:check` and `npm run build`.
