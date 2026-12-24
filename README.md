# frontend-patterns

The code behind the reels on [devly.8](https://www.instagram.com/devly.8/). Each file is a small, complete page: open it in a browser, change a line, see what happens.

## 01. CSS layouts

| Pattern | Key line |
| --- | --- |
| [Center anything](01-css-layouts/center.html) | `display: grid` + `place-items: center` |
| [Navbar](01-css-layouts/navbar.html) | `justify-content: space-between` |
| [Responsive cards](01-css-layouts/cards.html) | `repeat(auto-fit, minmax(200px, 1fr))` |
| [Footer at the bottom](01-css-layouts/footer.html) | `main { flex: 1; }` |

No build step and no dependencies.
