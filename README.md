# The Unwritten Journey

A mobile Christmas journal for one shared iPhone. Keep this repository private. The authoring files and NFC manifest contain the surprise.

## Christmas morning

Write each URL from [the private NFC manifest](host/NFC.md) as an NFC **URL/URI record**. Use the same iPhone and regular Safari browsing session for every scan. Tap the NFC notification to open each page. The journal resumes at the site’s home address if the browser is closed. Progress is specific to that browser and disappears if its website data is cleared. Each phone follows its own journey.

## Rehearse on your computer

With Node.js 22 or later installed, run `npm run rehearse`. Open the private loopback URL printed in your terminal. Select any chapter, vowel state, physical clue, reconstruction, reveal page or completed journal. Submit answers through the same interface the recipients will use. Return to the private URL to switch scenes or clear rehearsal progress. To rehearse the scans, use the local server address followed by the fragment from each tag. Stop the server with Control-C.

The developer controls exist only on the local rehearsal server. After a live rehearsal, use the private reset link in the NFC manifest to clear the journal in the browser you tested.

## Edit and publish

Edit the story, aliases, tag identifiers, trivia and reveal text in [the experience configuration](host/experience.mjs). Word lengths, punctuation and vowel positions are generated from the spelling of each answer. Preserve the tag identifiers, chapter IDs and private build seed when editing an experience already in use. Photo credits are in [the image register](host/photos.json).

Select **GitHub Actions** as the repository’s Pages source. The workflow builds with `npm run build` and uploads only `dist/`. Never publish the repository root. The build runs without external packages or network access.

GitHub Pages serves static files. Each scan opens a packet using the physical tag and the preceding solved chapter. The build seals clues, earned vowels, the final puzzle and reveal with the Web Crypto API. The surprise is protected against casual discovery. Short human puzzle answers and client-side validation are unsuitable for protecting confidential records. The site uses no accounts, synchronized sessions, analytics or external fonts.
