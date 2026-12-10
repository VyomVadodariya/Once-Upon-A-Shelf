# BookShop – Once Upon A Shelf

An online bookstore frontend web application built with **HTML**, **CSS**, and **introductory Vanilla JavaScript**, designed around the project problem statement:

> **Problem Statement:** *Readers need an online platform to search, compare, purchase, and review books.*

---

## Core Platform Capabilities

1. **Search** – Book title search forms on the Home and Browse Books pages, paired with eight browsable subject categories (*Fiction, Science, Technology, Business, Self-Help, Biography, History, and Philosophy*).
2. **Compare** – Side-by-side HTML comparison tables across multiple pages plus an interactive Two-Book Comparator (`#compare-books`) comparing price, binding format, page count, and reader rating.
3. **Purchase (Frontend Demo)** – Add-to-Cart confirmation prompts, an interactive sample Shopping Cart (`cart.html`) with quantity/subtotal calculation and `SHELF150` coupon demo, and a validated Checkout demonstration (`checkout.html`).
4. **Review** – Curated community reader review cards plus interactive *Write a Book Review* forms (`#reader-reviews`) on both the Home and Book Details pages.

---

## Pages Included

| File | Page | Purpose |
| :--- | :--- | :--- |
| `index.html` | **Home** | Hero showcase, search form, 4-pillar overview, 8 categories, 8 featured books, best sellers, Compare Books section, Reader Reviews & Write a Review section, promotional banner, bookstore intro, and newsletter demo. |
| `books.html` | **Browse Books** | Full 16-book catalogue organized by 8 category shelves, search form, category jump pills, and a Technology & Business comparison table. |
| `book-details.html` | **Book Details** | Two-column featured book showcase with publication specification table, quantity selector, Reader Reviews & Review This Edition form, and a similar-editions comparison table. |
| `cart.html` | **Shopping Cart** | Sample 3-book cart table with quantity inputs, subtotal/delivery/discount summary, coupon code demonstration, and checkout link. |
| `checkout.html` | **Checkout** | Validated customer & delivery address form, delivery speed options, demonstration-only payment selector, and order summary. |
| `about.html` | **About Us** | Bookstore story, mission pillars, highlights, and reading-shelf overview. |
| `contact.html` | **Contact Us** | Reading room contact details, opening hours table, and a validated contact form demonstrating CSS form states (`:focus`, `:required`, `:valid`, `:invalid`, `:disabled`). |

---

## Folder Structure & Team Collaboration

```text
Once-Upon-A-Shelf/
├── index.html
├── books.html
├── book-details.html
├── cart.html
├── checkout.html
├── about.html
├── contact.html
├── images/
│   ├── logo.png
│   ├── hero.jpg
│   ├── promo.jpg
│   ├── about-books.jpg
│   ├── about-science.jpg
│   ├── about-technology.jpg
│   └── book-01.jpg ... book-16.jpg
├── css/              <-- To be added by CSS teammate (linked as css/style.css)
│   └── style.css
└── js/               <-- To be added by JS teammate (linked as js/script.js)
    └── script.js
```

> **Note for Teammates:** Every HTML page links to `css/style.css` and `js/script.js` using relative paths. Once your `css/` and `js/` folders are added to the repository root, all styling and interactive demonstrations will connect automatically.

---

## Technology Constraints

This project strictly uses foundational frontend web technologies:
- **HTML:** Semantic HTML structure, lists, tables, forms, and native validation attributes (`required`, `type="email"`, `type="tel"`, `pattern`, `min`, `max`, `minlength`, `disabled`).
- **CSS:** Vanilla CSS only (Flexbox, CSS Grid, CSS variables, pseudo-classes, pseudo-elements, transitions, `@keyframes` animations, media queries). No Bootstrap, Tailwind, or external CSS frameworks.
- **JavaScript:** Introductory Vanilla JavaScript only (`const`, `let`, `alert()`, `prompt()`, `confirm()`, `document.getElementById()`, `innerHTML`, `value`, `if / else`, basic comparisons and arithmetic). No frameworks, external libraries, `localStorage`, or backend APIs.

---

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/VyomVadodariya/Once-Upon-A-Shelf.git
   ```
2. Open `index.html` directly in any modern web browser.

---

## Disclaimer

This is an **educational frontend demonstration**. No backend server, database, user authentication, or real payment processing is connected. Search results, cart updates, checkout confirmations, newsletter sign-ups, contact messages, and reader reviews are frontend demonstrations only.
