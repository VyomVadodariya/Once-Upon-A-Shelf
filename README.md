# BookShop – Once Upon A Shelf

A full-stack online bookstore web application built with **HTML**, **CSS**, **Vanilla JavaScript**, and a live **Supabase Postgres** backend, designed around the problem statement:

> **Problem Statement:** *Readers need an online platform to search, compare, purchase, and review books.*

---

## Live Backend Capabilities (Powered by Supabase)

1. **Search (`public.books`)** – Live title, author, and category search queried directly from Supabase Postgres across all 16 curated editions, paired with eight browsable subject shelves.
2. **Compare (`public.books`)** – Side-by-side HTML comparison tables across pages plus a live Two-Book Comparator (`#compare-books`) comparing price, binding format, page count, stock, and reader rating.
3. **Purchase (`public.cart_items`, `public.coupons`, `public.orders`, `public.order_items`)** – Persistent per-browser shopping cart secured with Row Level Security (`x-session-id`), live coupon verification (`SHELF150` and `WELCOME100`), validated checkout, and automatic order saving (`BK-YYYY-XXXXXX`).
4. **Review (`public.reviews`)** – Live reader reviews loaded per book and globally, with validated *Write a Book Review* forms that save directly to Supabase Postgres.
5. **Newsletter & Contact (`public.newsletter_subscribers`, `public.contact_messages`)** – Insert-only RLS-protected tables that store reader subscriptions and bookshop enquiries.

---

## Pages Included

| File | Page | Purpose |
| :--- | :--- | :--- |
| `index.html` | **Home** | Hero showcase, live search, 4-pillar overview, 8 categories, 8 featured books, best sellers, Compare Books section, live Reader Reviews & Write a Review form, promotional banner, bookstore intro, and live newsletter sign-up. |
| `books.html` | **Browse Books** | Full 16-book catalogue organized across 8 category shelves, live search, category jump pills, and a Technology & Business comparison table. |
| `book-details.html` | **Book Details** | Dynamic book details page (`?slug=...`) loading any of the 16 editions from Supabase, publication specs table, quantity selector, live book reviews, and similar-editions comparison table. |
| `cart.html` | **Shopping Cart** | Persistent Supabase shopping cart with quantity updates, item removal, live coupon validation (`SHELF150`, `WELCOME100`), and order summary. |
| `checkout.html` | **Checkout** | Validated customer & delivery form, delivery speed options, payment selection (Cash on Delivery / Doorstep QR / Counter Pickup), and live order creation. |
| `about.html` | **About Us** | Bookstore story, mission pillars, highlights, and reading-shelf overview. |
| `contact.html` | **Contact Us** | Reading room contact details, opening hours table, and a live Supabase-backed contact form with CSS validation states. |

---

## Project Structure

```text
Once-Upon-A-Shelf/
├── index.html
├── books.html
├── book-details.html
├── cart.html
├── checkout.html
├── about.html
├── contact.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── script.js
└── images/
    ├── logo.png
    ├── hero.jpg
    ├── promo.jpg
    ├── about-books.jpg
    ├── about-science.jpg
    ├── about-technology.jpg
    └── book-01.jpg ... book-16.jpg
```

---

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/VyomVadodariya/Once-Upon-A-Shelf.git
   ```
2. Open `index.html` directly in any modern web browser (no build step required).
