# frontend-patterns

The code behind the reels on [devly.8](https://www.instagram.com/devly.8/). Each demo file is a small, complete page: open it in a browser, change a line, see what happens.

See it live: https://devly8.github.io/frontend-patterns/

## 01. CSS layouts

| Pattern | Key line |
| --- | --- |
| [Center anything](01-css-layouts/demo/center.html) | `display: grid` + `place-items: center` |
| [Navbar](01-css-layouts/demo/navbar.html) | `justify-content: space-between` |
| [Responsive cards](01-css-layouts/demo/cards.html) | `repeat(auto-fit, minmax(200px, 1fr))` |
| [Footer at the bottom](01-css-layouts/demo/footer.html) | `main { flex: 1; }` |

## Projects

| Project | What's in it |
| --- | --- |
| [CSS, start to finish](css/) | Sixteen CSS topics on one page, something to play with in each. New topics through January 2027 |
| [Foggy window](projects/foggy-window/) | Write on a fogged up window with your finger. WebGL and canvas, no photos |
| [Fireworks with your name](projects/fireworks/) | Write a name, watch it in the sky, send the link. WebGL, no libraries |
| [Slowpour](projects/coffee-shop/) | A one-page site for a made-up coffee shop, built with the four layouts above |

Fonts are Inter, JetBrains Mono, Fraunces, Instrument Sans, Bagel Fat One and Figtree, all under the SIL Open Font License.

No build step and no dependencies.
