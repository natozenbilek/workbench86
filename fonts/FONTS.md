# Fonts

The app and the How to use page share these fonts, so no request goes to another host and both look the same offline and on lab PCs.

| Font | Files | Used for | Licence |
|---|---|---|---|
| Atkinson Hyperlegible Next, by the Braille Institute of America and Applied Design Works ([source](https://github.com/googlefonts/atkinson-hyperlegible-next)) | `atkinson-hyperlegible-next-latin-wght-normal.woff2`, `atkinson-hyperlegible-next-latin-ext-wght-normal.woff2` | text: labels, buttons, menus, the slides | SIL Open Font License 1.1, `OFL-atkinson-hyperlegible-next.txt` |
| JetBrains Mono, by JetBrains ([source](https://github.com/JetBrains/JetBrainsMono)) | `jetbrains-mono-latin-wght-normal.woff2`, `jetbrains-mono-latin-ext-wght-normal.woff2` | code, registers, memory, addresses, terminal lines | SIL Open Font License 1.1, `OFL-jetbrains-mono.txt` |

Both are variable fonts (one file covers every weight), split into a Latin and a Latin Extended subset; `fonts.css` gives each its unicode range. The Latin Extended file carries the Turkish letters ğ, ş and İ. Neither licence reserves a font name, so these subsets may keep the fonts' names.

JetBrains Mono's code ligatures are turned off (`styles/base.css`, `howto/howto.css`), so `===`, `->` and `!=` show as the characters typed.
