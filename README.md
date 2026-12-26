# frontend-patterns

The code behind the reels on [devly.8](https://www.instagram.com/devly.8/). Each file is a small, complete page: open it in a browser, change a line, see what happens.

## 01. CSS layouts

| Pattern | Key line |
| --- | --- |
| [Center anything](01-css-layouts/center.html) | `display: grid` + `place-items: center` |
| [Navbar](01-css-layouts/navbar.html) | `justify-content: space-between` |
| [Responsive cards](01-css-layouts/cards.html) | `repeat(auto-fit, minmax(200px, 1fr))` |
| [Footer at the bottom](01-css-layouts/footer.html) | `main { flex: 1; }` |

## Projects

| Project | What's in it |
| --- | --- |
| [Slowpour](projects/coffee-shop/) | A one-page site for a made-up coffee shop, built with the four layouts above |

Fonts in the project are Bagel Fat One and Figtree, both under the SIL Open Font License.

No build step and no dependencies.
