# Friction Guard

A browser userscript that adds intentional friction to selected websites to discourage prolonged browsing. It doesn’t block sites — it just makes staying on them unpleasant.

Originally created as a parental control tool for kids who wander the internet and end up doomscrolling or clicking into inappropriate sites. Instead of hard-blocking everything, it raises the cost of staying so most sessions end sooner.

## Installation

1. Install a JS injection extension for your browser (examples: Violentmonkey, Tampermonkey, Custom JavaScript for Websites 2, or any content-script injector).
2. Create a new script.
3. Paste the full Friction Guard code.
4. Set the script to run on all sites (or only the domains you care about).
5. Save and enable.

No build step or external libraries required.

## How It Works

On every page load the script checks the URL against two keyword lists:

- **TARGET_KEYWORDS** — normal friction sites. One random friction feature is applied.
- **BAN_KEYWORDS** — hard-locked sites. Clicks are blocked and media loading bars freeze.

If neither list matches, the script does nothing.

## Configuration

All timings, sizes, and strengths live in the `CONFIG` object at the top of the script. Change the numbers there — you don’t need to edit the feature code.

### Keyword Lists

```javascript
var TARGET_KEYWORDS = [
    "scribd.com", "webtoons.com",
    "porn", "hentai", "manga",
    // add more...
];

var BAN_KEYWORDS = [
    "youtube.com", "youtu.be",
    // sites you want fully locked (browse only, no clicks)
];

