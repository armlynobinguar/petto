# Fonts for server-drawn share cards

The share card endpoint (`api/share-image.ts`) draws text itself, so it needs the font files rather than Google Fonts CSS. These are the same faces the app loads, Latin subset, from [Fontsource](https://fontsource.org):

| File                           | Font                                                                 | License                                                  |
| ------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------- |
| `archivo-black-latin-400.woff` | [Archivo Black](https://fonts.google.com/specimen/Archivo+Black) 400 | [SIL Open Font License 1.1](https://openfontlicense.org) |
| `space-grotesk-latin-700.woff` | [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) 700 | [SIL Open Font License 1.1](https://openfontlicense.org) |

WOFF, not WOFF2: the card renderer reads TTF, OTF and WOFF only.
