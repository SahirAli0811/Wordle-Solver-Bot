# 🤖 Wordle Solver Bot

A self-contained website that suggests the best Wordle guess based on your colour feedback. No server, no tracking — runs entirely in your browser.

## How it works

1. The bot suggests an opening word (chosen by letter-frequency scoring).
2. You enter that guess in Wordle (or type it into the grid below).
3. You mark each tile **green / yellow / grey** by clicking it to cycle colours.
4. Click **Suggest next word** — the bot filters its dictionary and scores the remaining candidates, then suggests the best one.
5. Repeat until you solve it (6 guesses max).

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page layout |
| `style.css` | Styling |
| `script.js` | Solver engine + UI logic |
| `words.js` | Common & full 5-letter word lists |
| `README.md` | This file |

## Solver logic

- **Green** → letter must be at that exact position.
- **Yellow** → letter is in the word, but not at that position.
- **Grey** → letter is not in the word (handles duplicate letters correctly: if a letter also appears as green/yellow elsewhere, the candidate may still contain it, up to the required count).
- Candidates are scored by positional letter frequency among the remaining words, with a bonus for unique letters and common words.

## Running locally

Just open `index.html` in any browser. No build step, no install.

```bash
# open directly
start index.html   # Windows
open index.html    # macOS
```

## Hosting (it's a static site)

Because this is pure HTML/CSS/JS you can host it for free on:

- **GitHub Pages** — push to a repo, enable Pages in Settings
- **Netlify Drop** — drag the folder onto [netlify.com/drop](https://app.netlify.com/drop)
- **Vercel** — connect your GitHub repo
- Any static web host

## GitHub

This is a git repo. To push to GitHub:

```bash
git remote add origin https://github.com/YOUR-USERNAME/wordle-solver-bot.git
git branch -M main
git push -u origin main
```

Then enable GitHub Pages in the repo settings to get a live URL.

## License

MIT — use it however you like.
