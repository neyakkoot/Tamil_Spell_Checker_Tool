# தமிழ் பிழைதிருத்தி | Tamil Proofreader

A lightweight, Tamil-first spell-checking web app designed for GitHub Pages. The interface and starter dictionary are based on the uploaded **தமிழிணைய பிழைதிருத்தி / Tamilinaiya Spellchecker** user manuals and source bundle.

## Features
- Clean, responsive Tamil interface.
- Local browser-side checking against 39,843 dictionary entries extracted from the supplied `DB.json`.
- Suggestions using edit-distance matching, plus a small set of example corrections.
- Ignore a word for the current session.
- Open `.txt` / `.md` files, copy corrected text, and download as UTF-8 text.
- No text is uploaded to a server.

## Run locally
Open `index.html` in a modern browser. For best compatibility, serve the folder with a local static server:

```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

## Publish with GitHub Pages
1. Create a new GitHub repository.
2. Upload `index.html`, `style.css`, `app.js`, and `dictionary.json` to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
5. Open the Pages URL shown by GitHub.

## Important scope and limitations
The supplied desktop program is a C# Windows Forms application. Its full grammar and morphology engine is implemented in the original `VaaniEditor` component; the uploaded bundle does not provide a ready-to-run browser API. This repository is therefore a **web prototype**, not a complete port of the original engine. It currently checks dictionary membership and gives approximate spelling suggestions. It does not yet reproduce the original sandhi, conjugation, homophone, Unicode-normalization, and morphology rules. Dictionary-missing words can be valid names, dialect words, or technical terms; review every suggestion before accepting it.

The included dictionary was extracted from the fifth collection in the supplied `DB.json`. The original data file contained trailing commas, which were removed to make the extracted word list usable as JSON. The starter word list is retained as `dictionary.json`.

## Next development milestones
- Port the original Tamil morphology and sandhi rules into JavaScript or WebAssembly.
- Add user-managed custom dictionary and replacement rules.
- Add Unicode normalization checks and more contextual suggestions.
- Add automated tests for Tamil words and grammatical cases.
- Add keyboard layouts (Tamil99 / phonetic) if required.

## Credits and source basis
Based on the documentation and source files in the user-provided `Pizhaithiruthi.zip`, including the Tamilinaiya Spellchecker user manuals, `DB.json`, and the Vaani C# source. The manuals describe Boyer–Moore matching, Levenshtein-based suggestions, and Tamil grammatical correction features in the original desktop tool. This web starter does not claim to implement all those capabilities.
