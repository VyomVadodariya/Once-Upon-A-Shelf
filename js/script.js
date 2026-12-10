/* =====================================================================
   BOOKSHOP (Once Upon A Shelf) - SUPABASE BACKEND CLIENT
   ---------------------------------------------------------------------
   Connects all 7 HTML pages to live Supabase Postgres tables via the
   Supabase Data API (PostgREST) using the project's publishable key
   and a per-browser guest session ID (x-session-id) enforced by RLS.

   Live Tables:
     - public.books                  (16 curated editions)
     - public.reviews                (persistent reader reviews)
     - public.coupons                (active promo codes)
     - public.cart_items             (persistent session shopping cart)
     - public.orders & order_items   (saved customer orders)
     - public.newsletter_subscribers (saved email subscribers)
     - public.contact_messages       (saved contact enquiries)
   ===================================================================== */

const SUPABASE_URL = "https://kukgrjcosbkprzfwhjkf.supabase.co";
const SUPABASE_KEY = "sb_publishable_pbyELlshKA5FbBmT9_sTDw_ILUiwQrd";

const FREE_DELIVERY_FROM = 999;
const STANDARD_DELIVERY = 49;
const EXPRESS_DELIVERY = 149;

let booksCache = [];
let currentBook = null;
let cartItemsCache = [];
let appliedCoupon = null; // { code, discount_amount, min_order_amount }

/* ---------------------------------------------------------------------
   1. GUEST SESSION ID & SUPABASE REST HELPER
   --------------------------------------------------------------------- */
function getSessionId() {
    let sid = localStorage.getItem("bookshop_session_id");
    if (!sid || sid.length < 8) {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            sid = "bs-" + window.crypto.randomUUID();
        } else {
            sid = "bs-" + Date.now() + "-" + Math.random().toString(36).slice(2, 12);
        }
        localStorage.setItem("bookshop_session_id", sid);
    }
    return sid;
}

function getSavedCoupon() {
    try {
        const raw = localStorage.getItem("bookshop_coupon");
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function setSavedCoupon(coupon) {
    appliedCoupon = coupon;
    if (coupon) {
        localStorage.setItem("bookshop_coupon", JSON.stringify(coupon));
    } else {
        localStorage.removeItem("bookshop_coupon");
    }
}

async function sbFetch(path, options) {
    const opts = options || {};
    const headers = Object.assign(
        {
            apikey: SUPABASE_KEY,
            "Content-Type": "application/json",
            "x-session-id": getSessionId()
        },
        opts.headers || {}
    );

    const response = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
        method: opts.method || "GET",
        headers: headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined
    });

    const text = await response.text();
    let data = null;
    if (text) {
        try {
            data = JSON.parse(text);
        } catch (e) {
            data = text;
        }
    }

    if (!response.ok) {
        const msg = (data && (data.message || data.error_description || data.details)) || ("HTTP " + response.status);
        const err = new Error(msg);
        err.status = response.status;
        err.data = data;
        throw err;
    }
    return data;
}

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function renderStars(rating) {
    const r = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
    return "★".repeat(r) + "☆".repeat(5 - r);
}

/* ---------------------------------------------------------------------
   2. BOOKS CATALOGUE LOADER & SLUG HELPERS
   --------------------------------------------------------------------- */
async function loadBooks() {
    if (booksCache.length > 0) {
        return booksCache;
    }
    booksCache = await sbFetch("books?select=*&order=id.asc");
    return booksCache;
}

function findBookByTitle(title) {
    const target = String(title || "").trim().toLowerCase();
    return booksCache.find(function (b) {
        return b.title.toLowerCase() === target;
    }) || null;
}

function findBookBySlug(slug) {
    return booksCache.find(function (b) {
        return b.slug === slug;
    }) || null;
}

/* Rewrite static book-details.html links on index.html & books.html to include ?slug=...
   and attach a "Look Inside (3D)" button on every book card */
function enhanceBookDetailLinks() {
    if (booksCache.length === 0) return;

    document.querySelectorAll(".book-card, .bestseller-card").forEach(function (card) {
        const titleEl = card.querySelector(".book-title a, .bestseller-info h3 a");
        if (!titleEl) return;
        const book = findBookByTitle(titleEl.textContent);
        if (!book) return;
        const url = "book-details.html?slug=" + encodeURIComponent(book.slug);
        card.querySelectorAll('a[href="book-details.html"]').forEach(function (a) {
            a.setAttribute("href", url);
        });

        // Add a "Look Inside" 3D First-Page button on book cards
        if (card.classList.contains("book-card") && !card.querySelector(".look-inside-btn")) {
            const info = card.querySelector(".book-info");
            const actions = card.querySelector(".book-actions");
            if (info && actions) {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "btn btn-dark btn-small btn-block look-inside-btn";
                btn.style.marginTop = "0.55rem";
                btn.textContent = "Look Inside (3D First Page)";
                btn.onclick = function () {
                    openFirstPageModal(book.slug);
                };
                info.appendChild(btn);
            }
        }
    });
}

/* ---------------------------------------------------------------------
   3. PERSISTENT CART BADGE & ADD TO CART (ALL PAGES)
   --------------------------------------------------------------------- */
async function fetchCartItems() {
    cartItemsCache = await sbFetch("cart_items?select=id,quantity,book_id,books(*)&order=id.asc");
    updateCartBadge();
    return cartItemsCache;
}

function updateCartBadge() {
    const totalQty = cartItemsCache.reduce(function (sum, item) {
        return sum + (Number(item.quantity) || 0);
    }, 0);
    const badge = document.getElementById("cartCount");
    if (badge) {
        badge.textContent = String(totalQty);
    }
}

async function addBookIdToCart(bookId, qtyToAdd) {
    const qty = Math.max(1, Math.min(20, Number(qtyToAdd) || 1));
    await fetchCartItems();
    const existing = cartItemsCache.find(function (item) {
        return Number(item.book_id) === Number(bookId);
    });

    if (existing) {
        const newQty = Math.min(20, Number(existing.quantity) + qty);
        await sbFetch("cart_items?id=eq." + existing.id, {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: { quantity: newQty, updated_at: new Date().toISOString() }
        });
    } else {
        await sbFetch("cart_items", {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: {
                session_id: getSessionId(),
                book_id: Number(bookId),
                quantity: qty
            }
        });
    }

    await fetchCartItems();
}

/* Called from onclick="addToCart('Book Title')" on index.html & books.html */
async function addToCart(bookTitle) {
    try {
        await loadBooks();
        const book = findBookByTitle(bookTitle);
        if (!book) {
            alert("Could not find \"" + bookTitle + "\" in the catalogue.");
            return;
        }
        await addBookIdToCart(book.id, 1);
        const totalQty = cartItemsCache.reduce(function (s, i) { return s + i.quantity; }, 0);
        alert("\"" + book.title + "\" was added to your Supabase cart!\nItems in cart: " + totalQty);
    } catch (err) {
        alert("Could not add to cart: " + err.message);
    }
}

/* Called from book-details.html form submit */
function addDetailsToCart() {
    (async function () {
        try {
            await loadBooks();
            const book = currentBook || booksCache[0];
            if (!book) return;
            const qty = Math.max(1, Math.min(5, Number(document.getElementById("detailsQty").value) || 1));
            const lineTotal = qty * book.price;

            await addBookIdToCart(book.id, qty);
            const totalQty = cartItemsCache.reduce(function (s, i) { return s + i.quantity; }, 0);

            document.getElementById("detailsMessage").innerHTML =
                "<h3>Saved to your cart</h3>" +
                "<p>" + qty + " &times; <span class=\"text-strong\">" + escapeHtml(book.title) +
                "</span> = &#8377;" + lineTotal + ". Your cart now has " + totalQty +
                " item(s) saved in Supabase. <a href=\"cart.html\">Go to Shopping Cart &rarr;</a></p>";
        } catch (err) {
            document.getElementById("detailsMessage").innerHTML =
                "<h3>Could not add to cart</h3><p>" + escapeHtml(err.message) + "</p>";
        }
    })();
    return false;
}

function addToWishlist() {
    const title = currentBook ? currentBook.title : "The Lantern Keeper's Daughter";
    const key = "bookshop_wishlist";
    let list = [];
    try { list = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { list = []; }
    if (list.indexOf(title) === -1) {
        list.push(title);
        localStorage.setItem(key, JSON.stringify(list));
    }
    alert("\"" + title + "\" has been saved to your wishlist (" + list.length + " saved).");
}

/* ---------------------------------------------------------------------
   4. LIVE SUPABASE BOOK SEARCH (index.html & books.html)
   --------------------------------------------------------------------- */
function searchBooks() {
    const input = document.getElementById("searchInput");
    const resultBox = document.getElementById("searchResult");
    const query = (input ? input.value : "").trim();

    if (!query) {
        alert("Please type a book title, author, or category to search.");
        if (resultBox) resultBox.innerHTML = "";
        return false;
    }

    if (resultBox) {
        resultBox.innerHTML = "Searching catalogue in Supabase...";
    }

    (async function () {
        try {
            const safe = encodeURIComponent(query);
            const matches = await sbFetch(
                "books?select=*&or=(title.ilike.*" + safe + "*,author.ilike.*" + safe + "*,category.ilike.*" + safe + "*)&order=id.asc"
            );

            if (!matches || matches.length === 0) {
                resultBox.innerHTML =
                    "No books matched <span class=\"text-strong\">\"" + escapeHtml(query) + "\"</span>. " +
                    "Try searching for <span class=\"text-strong\">Fiction</span>, <span class=\"text-strong\">Science</span>, or <a href=\"books.html\">browse all 16 books</a>.";
                return;
            }

            let html = "<p><span class=\"demo-tag\">Live Search</span> Found <span class=\"text-strong\">" +
                matches.length + "</span> matching book(s) for \"" + escapeHtml(query) + "\":</p><ul class=\"comparator-meta-list\">";

            matches.forEach(function (b) {
                html += "<li><span><a href=\"book-details.html?slug=" + encodeURIComponent(b.slug) +
                    "\" class=\"text-strong\">" + escapeHtml(b.title) + "</a> by " + escapeHtml(b.author) +
                    " (" + escapeHtml(b.category) + ")</span>" +
                    "<span><span class=\"text-strong\">&#8377;" + b.price + "</span> &nbsp; " +
                    "<button type=\"button\" class=\"btn btn-primary btn-small\" onclick=\"addToCart('" +
                    b.title.replace(/'/g, "\\'") + "')\">Add</button></span></li>";
            });
            html += "</ul>";
            resultBox.innerHTML = html;
        } catch (err) {
            resultBox.innerHTML = "Search failed: " + escapeHtml(err.message);
        }
    })();

    return false;
}

/* ---------------------------------------------------------------------
   5. LIVE BOOK COMPARISON (index.html)
   --------------------------------------------------------------------- */
function populateCompareDropdowns() {
    const sel1 = document.getElementById("compareBook1");
    const sel2 = document.getElementById("compareBook2");
    if (!sel1 || !sel2 || booksCache.length < 2) return;

    const optionsHtml = booksCache.map(function (b) {
        return "<option value=\"" + escapeHtml(b.slug) + "\">" +
            escapeHtml(b.title) + " (" + escapeHtml(b.category) + " - ₹" + b.price + ")</option>";
    }).join("");

    sel1.innerHTML = optionsHtml;
    sel2.innerHTML = optionsHtml;
    sel1.value = booksCache[0].slug;
    sel2.value = (booksCache[2] || booksCache[1]).slug;
    renderComparisonPair(booksCache[0], booksCache[2] || booksCache[1]);
}

function renderComparisonPair(b1, b2) {
    const left = document.getElementById("compareResultLeft");
    const right = document.getElementById("compareResultRight");
    const verdict = document.getElementById("compareVerdict");
    if (!left || !right || !verdict) return;

    function cardHtml(b) {
        return "<img src=\"" + escapeHtml(b.cover_image) + "\" alt=\"" + escapeHtml(b.title) + " cover\">" +
            "<div class=\"comparator-details\">" +
            "<span class=\"book-category\">" + escapeHtml(b.category) + "</span>" +
            "<h4><a href=\"book-details.html?slug=" + encodeURIComponent(b.slug) + "\">" + escapeHtml(b.title) + "</a></h4>" +
            "<p class=\"book-author\">by " + escapeHtml(b.author) + "</p>" +
            "<ul class=\"comparator-meta-list\">" +
            "<li><span>Price</span><span class=\"text-strong\">&#8377;" + b.price + "</span></li>" +
            "<li><span>Format</span><span>" + escapeHtml(b.format) + "</span></li>" +
            "<li><span>Length</span><span>" + b.pages + " pages</span></li>" +
            "<li><span>Rating</span><span class=\"compare-stars\">&#9733; " + Number(b.rating).toFixed(1) + " / 5.0</span></li>" +
            "<li><span>In Stock</span><span>" + b.stock + " copies</span></li>" +
            "</ul></div>";
    }

    left.innerHTML = cardHtml(b1);
    right.innerHTML = cardHtml(b2);

    let priceSummary = "";
    if (b1.price < b2.price) {
        priceSummary = "<span class=\"text-strong\">" + escapeHtml(b1.title) + "</span> is &#8377;" + (b2.price - b1.price) +
            " more affordable than <span class=\"text-strong\">" + escapeHtml(b2.title) + "</span>.";
    } else if (b2.price < b1.price) {
        priceSummary = "<span class=\"text-strong\">" + escapeHtml(b2.title) + "</span> is &#8377;" + (b1.price - b2.price) +
            " more affordable than <span class=\"text-strong\">" + escapeHtml(b1.title) + "</span>.";
    } else {
        priceSummary = "Both editions are priced identically at <span class=\"text-strong\">&#8377;" + b1.price + "</span>.";
    }

    let pageSummary = "";
    if (b1.pages > b2.pages) {
        pageSummary = " <span class=\"text-strong\">" + escapeHtml(b1.title) + "</span> offers " + (b1.pages - b2.pages) + " additional pages.";
    } else if (b2.pages > b1.pages) {
        pageSummary = " <span class=\"text-strong\">" + escapeHtml(b2.title) + "</span> offers " + (b2.pages - b1.pages) + " additional pages.";
    } else {
        pageSummary = " Both editions have the same page count.";
    }

    verdict.innerHTML =
        "<p><span class=\"demo-tag\">Live Comparison</span> " + priceSummary + pageSummary +
        " Buying both together totals <span class=\"text-strong\">&#8377;" + (b1.price + b2.price) + "</span>.</p>";
}

function compareSelectedBooks() {
    const slug1 = document.getElementById("compareBook1").value;
    const slug2 = document.getElementById("compareBook2").value;

    if (slug1 === slug2) {
        alert("Please choose two different books to compare side by side.");
        return false;
    }

    const b1 = findBookBySlug(slug1);
    const b2 = findBookBySlug(slug2);
    if (b1 && b2) {
        renderComparisonPair(b1, b2);
    }
    return false;
}

/* ---------------------------------------------------------------------
   6. LIVE BOOK DETAILS PAGE (book-details.html?slug=...)
   --------------------------------------------------------------------- */
async function initBookDetailsPage() {
    const detailsTitle = document.querySelector(".details-info h1");
    if (!detailsTitle) return;

    await loadBooks();
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug") || "the-lantern-keepers-daughter";
    const book = findBookBySlug(slug) || booksCache[0];
    if (!book) return;
    currentBook = book;

    document.title = book.title + " – Book Details | BookShop";

    const coverImg = document.querySelector(".details-cover img");
    if (coverImg) {
        coverImg.src = book.cover_image;
        coverImg.alt = book.title + " front cover";
    }

    const catLabel = document.querySelector(".details-info .book-category");
    if (catLabel) catLabel.textContent = "Category: " + book.category + " • " + book.format;

    detailsTitle.textContent = book.title;

    const authorEl = document.querySelector(".details-author");
    if (authorEl) {
        authorEl.innerHTML = "by <a href=\"books.html\">" + escapeHtml(book.author) + "</a>";
    }

    const ratingEl = document.querySelector(".details-info .book-rating");
    if (ratingEl) {
        ratingEl.innerHTML = renderStars(book.rating) + " <span>" + Number(book.rating).toFixed(1) + " / 5.0 (live catalogue rating)</span>";
    }

    const priceBox = document.querySelector(".details-price-box");
    if (priceBox) {
        let savingsHtml = "";
        if (book.old_price && book.old_price > book.price) {
            const diff = book.old_price - book.price;
            const pct = Math.round((diff / book.old_price) * 100);
            savingsHtml = "<span class=\"old-price\">&#8377;" + book.old_price + "</span>" +
                "<span class=\"save-tag\">Save &#8377;" + diff + " (" + pct + "%)</span>";
        }
        priceBox.innerHTML =
            "<span class=\"details-price\">&#8377;" + book.price + "</span>" +
            savingsHtml +
            "<span class=\"stock-status\">In Stock (" + book.stock + " copies) &bull; " + escapeHtml(book.format) + "</span>";
    }

    const descEl = document.querySelector(".details-description");
    if (descEl) {
        descEl.innerHTML =
            "<p>" + escapeHtml(book.description) + "</p>" +
            "<p>" + escapeHtml(book.long_description) + "</p>";
    }

    const specBody = document.querySelector(".spec-table tbody");
    if (specBody) {
        specBody.innerHTML =
            "<tr><th>Title</th><td>" + escapeHtml(book.title) + "</td></tr>" +
            "<tr><th>Author</th><td>" + escapeHtml(book.author) + "</td></tr>" +
            "<tr><th>Category</th><td>" + escapeHtml(book.category) + "</td></tr>" +
            "<tr><th>Format</th><td>" + escapeHtml(book.format) + "</td></tr>" +
            "<tr><th>Publisher</th><td>" + escapeHtml(book.publisher) + "</td></tr>" +
            "<tr><th>Publication Date</th><td>" + escapeHtml(book.publication_date) + "</td></tr>" +
            "<tr><th>Language</th><td>" + escapeHtml(book.language) + "</td></tr>" +
            "<tr><th>Pages</th><td>" + book.pages + " pages</td></tr>" +
            "<tr><th>ISBN-13</th><td>" + escapeHtml(book.isbn) + "</td></tr>" +
            "<tr><th>Dimensions</th><td>" + escapeHtml(book.dimensions) + "</td></tr>";
    }

    const reviewSub = document.querySelector("#reader-reviews .form-card > p");
    if (reviewSub) {
        reviewSub.innerHTML = "Share your impression of <span class=\"text-strong\">" + escapeHtml(book.title) + "</span>. Reviews are saved live to Supabase.";
    }

    await loadBookDetailReviews(book.id);
}

/* ---------------------------------------------------------------------
   7. LIVE READER REVIEWS (index.html & book-details.html)
   --------------------------------------------------------------------- */
async function loadHomeReviews() {
    const stack = document.querySelector("#reader-reviews .reviews-stack");
    const reviewBookSelect = document.getElementById("reviewBook");
    if (reviewBookSelect && booksCache.length > 0) {
        reviewBookSelect.innerHTML = booksCache.map(function (b) {
            return "<option value=\"" + b.id + "\">" + escapeHtml(b.title) + "</option>";
        }).join("");
    }
    if (!stack) return;

    try {
        const reviews = await sbFetch("reviews?select=*,books(title,slug,category,cover_image)&order=created_at.desc&limit=12");
        let html = "<div id=\"userReviewPreview\" class=\"user-reviews-list\"></div>";

        if (!reviews || reviews.length === 0) {
            html += "<div class=\"review-card\"><p>No reviews yet. Be the first to write one!</p></div>";
        } else {
            reviews.forEach(function (r) {
                const book = r.books || {};
                const dateStr = r.created_at ? new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
                html += "<article class=\"reader-review-card\">" +
                    "<div class=\"review-book-meta\">" +
                    (book.cover_image ? "<img src=\"" + escapeHtml(book.cover_image) + "\" alt=\"" + escapeHtml(book.title) + " cover\">" : "") +
                    "<div><span class=\"book-category\">" + escapeHtml(book.category || "Book") + "</span>" +
                    "<a href=\"book-details.html?slug=" + encodeURIComponent(book.slug || "") + "\" class=\"review-book-title\">" + escapeHtml(book.title || "Book") + "</a>" +
                    "<span class=\"review-stars\">" + renderStars(r.rating) + " (" + r.rating + "/5)</span></div></div>" +
                    "<h3>\"" + escapeHtml(r.headline) + "\"</h3>" +
                    "<p>" + escapeHtml(r.comment) + "</p>" +
                    "<div class=\"review-author-row\"><span>— " + escapeHtml(r.reviewer_name) + "</span>" +
                    "<span>Verified Supabase Review &bull; " + escapeHtml(dateStr) + "</span></div></article>";
            });
        }
        stack.innerHTML = html;
    } catch (err) {
        console.error("Failed to load reviews:", err);
    }
}

function submitHomeReview() {
    (async function () {
        const msgBox = document.getElementById("reviewFormMessage");
        try {
            const bookId = Number(document.getElementById("reviewBook").value);
            const readerName = document.getElementById("reviewerName").value.trim();
            const rating = Number(document.getElementById("reviewRating").value);
            const headline = document.getElementById("reviewTitle").value.trim();
            const comment = document.getElementById("reviewComment").value.trim();

            await sbFetch("reviews", {
                method: "POST",
                headers: { Prefer: "return=representation" },
                body: {
                    book_id: bookId,
                    reviewer_name: readerName,
                    rating: rating,
                    headline: headline,
                    comment: comment
                }
            });

            await loadHomeReviews();

            msgBox.innerHTML =
                "<h3>Review Published!</h3>" +
                "<p>Thank you, <span class=\"text-strong\">" + escapeHtml(readerName) +
                "</span>. Your review has been saved to Supabase and is now live.</p>";

            document.getElementById("reviewerName").value = "";
            document.getElementById("reviewTitle").value = "";
            document.getElementById("reviewComment").value = "";
        } catch (err) {
            msgBox.innerHTML = "<h3>Could not publish review</h3><p>" + escapeHtml(err.message) + "</p>";
        }
    })();
    return false;
}

async function loadBookDetailReviews(bookId) {
    const container = document.getElementById("detailReviewPreview");
    if (!container) return;

    // Clear the static sample review cards once live reviews load
    const section = document.getElementById("reader-reviews");
    if (section) {
        section.querySelectorAll(":scope > .review-card").forEach(function (el) {
            el.remove();
        });
    }

    try {
        const reviews = await sbFetch("reviews?select=*&book_id=eq." + bookId + "&order=created_at.desc");
        if (!reviews || reviews.length === 0) {
            container.innerHTML = "<div class=\"review-card\"><p>No reader reviews for this edition yet. Share the first review below!</p></div>";
            return;
        }
        container.innerHTML = reviews.map(function (r) {
            const dateStr = r.created_at ? new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
            return "<div class=\"review-card\">" +
                "<span class=\"review-stars\">" + renderStars(r.rating) + " (" + r.rating + "/5)</span>" +
                "<h3>\"" + escapeHtml(r.headline) + "\"</h3>" +
                "<p>" + escapeHtml(r.comment) + " — <span class=\"text-strong\">" + escapeHtml(r.reviewer_name) +
                "</span> (" + escapeHtml(dateStr) + ")</p></div>";
        }).join("");
    } catch (err) {
        console.error("Failed to load book reviews:", err);
    }
}

function submitBookReview() {
    (async function () {
        const msgBox = document.getElementById("detailReviewMessage");
        try {
            await loadBooks();
            const book = currentBook || booksCache[0];
            const readerName = document.getElementById("detailReviewerName").value.trim();
            const rating = Number(document.getElementById("detailReviewRating").value);
            const headline = document.getElementById("detailReviewTitle").value.trim();
            const comment = document.getElementById("detailReviewComment").value.trim();

            await sbFetch("reviews", {
                method: "POST",
                headers: { Prefer: "return=representation" },
                body: {
                    book_id: book.id,
                    reviewer_name: readerName,
                    rating: rating,
                    headline: headline,
                    comment: comment
                }
            });

            await loadBookDetailReviews(book.id);

            msgBox.innerHTML =
                "<h3>Thank you, " + escapeHtml(readerName) + "!</h3>" +
                "<p>Your review for <span class=\"text-strong\">" + escapeHtml(book.title) +
                "</span> has been saved to Supabase.</p>";

            document.getElementById("detailReviewerName").value = "";
            document.getElementById("detailReviewTitle").value = "";
            document.getElementById("detailReviewComment").value = "";
        } catch (err) {
            msgBox.innerHTML = "<h3>Could not publish review</h3><p>" + escapeHtml(err.message) + "</p>";
        }
    })();
    return false;
}

/* ---------------------------------------------------------------------
   8. LIVE SHOPPING CART PAGE (cart.html)
   --------------------------------------------------------------------- */
function computeCartTotals(items, deliveryMethod) {
    let subtotal = 0;
    let totalBooks = 0;
    items.forEach(function (item) {
        const price = item.books ? Number(item.books.price) : 0;
        subtotal += price * Number(item.quantity);
        totalBooks += Number(item.quantity);
    });

    let delivery = 0;
    if (subtotal > 0) {
        if (deliveryMethod === "express") {
            delivery = EXPRESS_DELIVERY;
        } else {
            delivery = subtotal >= FREE_DELIVERY_FROM ? 0 : STANDARD_DELIVERY;
        }
    }

    let discount = 0;
    if (appliedCoupon && subtotal >= Number(appliedCoupon.min_order_amount)) {
        discount = Number(appliedCoupon.discount_amount);
    }

    const total = Math.max(0, subtotal + delivery - discount);
    return { subtotal: subtotal, totalBooks: totalBooks, delivery: delivery, discount: discount, total: total };
}

async function renderCartPage() {
    const tbody = document.querySelector(".cart-table tbody");
    if (!tbody) return;

    appliedCoupon = getSavedCoupon();
    await fetchCartItems();

    if (cartItemsCache.length === 0) {
        tbody.innerHTML =
            "<tr><td colspan=\"4\" style=\"text-align:center;padding:2.5rem;\">" +
            "<h3>Your shopping cart is empty</h3>" +
            "<p style=\"margin:0.6rem 0 1.25rem;\">Browse our catalogue to add books to your persistent Supabase cart.</p>" +
            "<a href=\"books.html\" class=\"btn btn-primary\">Explore Books &rarr;</a></td></tr>";
    } else {
        tbody.innerHTML = cartItemsCache.map(function (item) {
            const b = item.books;
            const lineTotal = b.price * item.quantity;
            return "<tr>" +
                "<td><div class=\"cart-product\">" +
                "<img src=\"" + escapeHtml(b.cover_image) + "\" alt=\"" + escapeHtml(b.title) + " cover\">" +
                "<div><h3><a href=\"book-details.html?slug=" + encodeURIComponent(b.slug) + "\">" + escapeHtml(b.title) + "</a></h3>" +
                "<p>by " + escapeHtml(b.author) + " &bull; " + escapeHtml(b.format) + "</p>" +
                "<button type=\"button\" class=\"btn btn-outline btn-small\" style=\"margin-top:0.5rem;\" onclick=\"removeCartItem(" + item.id + ")\">Remove</button>" +
                "</div></div></td>" +
                "<td class=\"cart-price\"><span class=\"cell-label\">Price</span><span>&#8377;" + b.price + "</span></td>" +
                "<td><span class=\"cell-label\">Quantity</span>" +
                "<input type=\"number\" class=\"qty-input\" value=\"" + item.quantity + "\" min=\"0\" max=\"20\" onchange=\"changeCartQuantity(" + item.id + ", this.value)\"></td>" +
                "<td class=\"cart-subtotal\"><span class=\"cell-label\">Subtotal</span><span>&#8377;" + lineTotal + "</span></td>" +
                "</tr>";
        }).join("");
    }

    const totals = computeCartTotals(cartItemsCache, "standard");
    document.getElementById("summaryItems").textContent = String(totals.totalBooks);
    document.getElementById("summarySubtotal").textContent = "₹" + totals.subtotal;
    document.getElementById("summaryDelivery").textContent = totals.delivery === 0 ? "Free" : "₹" + totals.delivery;
    document.getElementById("summaryDiscount").textContent = "– ₹" + totals.discount + (totals.discount > 0 && appliedCoupon ? " (" + appliedCoupon.code + ")" : "");
    document.getElementById("summaryTotal").textContent = "₹" + totals.total;
}

async function changeCartQuantity(cartItemId, newQtyValue) {
    const qty = Number(newQtyValue);
    try {
        if (qty <= 0) {
            await sbFetch("cart_items?id=eq." + cartItemId, { method: "DELETE" });
        } else {
            await sbFetch("cart_items?id=eq." + cartItemId, {
                method: "PATCH",
                body: { quantity: Math.min(20, qty), updated_at: new Date().toISOString() }
            });
        }
        await renderCartPage();
        const msg = document.getElementById("cartMessage");
        if (msg) msg.innerHTML = "<h3>Cart updated</h3><p>Your cart changes have been saved to Supabase.</p>";
    } catch (err) {
        alert("Could not update cart: " + err.message);
    }
}

async function removeCartItem(cartItemId) {
    await changeCartQuantity(cartItemId, 0);
}

function updateCart() {
    renderCartPage();
    return false;
}

function applyCoupon() {
    const raw = prompt("Enter your coupon code (try SHELF150 or WELCOME100):");
    if (raw === null) return;
    const code = raw.trim().toUpperCase();
    if (!code) {
        alert("Please enter a coupon code.");
        return;
    }

    (async function () {
        try {
            const rows = await sbFetch("coupons?select=*&code=eq." + encodeURIComponent(code) + "&is_active=eq.true");
            if (!rows || rows.length === 0) {
                setSavedCoupon(null);
                alert("Sorry, \"" + code + "\" is not an active coupon code.");
            } else {
                const c = rows[0];
                setSavedCoupon(c);
                alert("Coupon " + c.code + " applied! Save ₹" + c.discount_amount + " on orders of ₹" + c.min_order_amount + " or more.");
            }
            await renderCartPage();
        } catch (err) {
            alert("Could not verify coupon: " + err.message);
        }
    })();
}

/* ---------------------------------------------------------------------
   9. LIVE CHECKOUT PAGE (checkout.html)
   --------------------------------------------------------------------- */
async function renderCheckoutPage() {
    const orderItemsBox = document.querySelector(".order-items");
    if (!orderItemsBox) return;

    appliedCoupon = getSavedCoupon();
    await fetchCartItems();

    if (cartItemsCache.length === 0) {
        orderItemsBox.innerHTML =
            "<p style=\"padding:1rem 0;\">Your cart is currently empty. <a href=\"books.html\" class=\"text-strong\">Add books to checkout &rarr;</a></p>";
    } else {
        orderItemsBox.innerHTML = cartItemsCache.map(function (item) {
            const b = item.books;
            return "<div class=\"order-item\">" +
                "<img src=\"" + escapeHtml(b.cover_image) + "\" alt=\"" + escapeHtml(b.title) + " cover\">" +
                "<div class=\"order-item-info\">" +
                "<h3>" + escapeHtml(b.title) + "</h3>" +
                "<p>" + escapeHtml(b.author) + " &bull; Qty: " + item.quantity + "</p></div>" +
                "<span class=\"order-item-price\">&#8377;" + (b.price * item.quantity) + "</span></div>";
        }).join("");
    }

    updateDelivery();
}

function updateDelivery() {
    const methodEl = document.getElementById("deliveryMethod");
    const method = methodEl ? methodEl.value : "standard";
    const totals = computeCartTotals(cartItemsCache, method);

    const summaryRows = document.querySelectorAll(".checkout-layout .summary-card .summary-row");
    if (summaryRows.length >= 1) {
        summaryRows[0].innerHTML = "<span>Books Subtotal (" + totals.totalBooks + " items)</span><span>&#8377;" + totals.subtotal + "</span>";
    }

    const delEl = document.getElementById("checkoutDelivery");
    if (delEl) {
        delEl.textContent = totals.delivery === 0 ? "Free" : "₹" + totals.delivery;
    }

    const totalEl = document.getElementById("checkoutTotal");
    if (totalEl) {
        const discountNote = totals.discount > 0 ? " (incl. -₹" + totals.discount + ")" : "";
        totalEl.textContent = "₹" + totals.total + discountNote;
    }
}

function placeOrder() {
    (async function () {
        const msgBox = document.getElementById("orderMessage");
        try {
            await fetchCartItems();
            if (cartItemsCache.length === 0) {
                alert("Your cart is empty. Please add at least one book before placing an order.");
                return;
            }

            const fullName = document.getElementById("fullName").value.trim();
            const email = document.getElementById("checkoutEmail").value.trim();
            const phone = document.getElementById("phone").value.trim();
            const address = document.getElementById("address").value.trim();
            const city = document.getElementById("city").value.trim();
            const state = document.getElementById("state").value.trim();
            const pincode = document.getElementById("pincode").value.trim();
            const deliveryMethod = document.getElementById("deliveryMethod").value;
            const paymentMethod = document.getElementById("paymentMethod").value;

            const totals = computeCartTotals(cartItemsCache, deliveryMethod);
            const ok = confirm(
                "Confirm your BookShop order?\n\n" +
                "Name: " + fullName + "\n" +
                "Items: " + totals.totalBooks + "\n" +
                "Total: ₹" + totals.total + "\n" +
                "Payment: " + paymentMethod
            );
            if (!ok) return;

            const orderNumber = "BK-" + new Date().getFullYear() + "-" + Math.floor(100000 + Math.random() * 900000);

            const insertedOrders = await sbFetch("orders", {
                method: "POST",
                headers: { Prefer: "return=representation" },
                body: {
                    order_number: orderNumber,
                    session_id: getSessionId(),
                    full_name: fullName,
                    email: email,
                    phone: phone,
                    address: address,
                    city: city,
                    state: state,
                    pincode: pincode,
                    delivery_method: deliveryMethod,
                    payment_method: paymentMethod,
                    coupon_code: totals.discount > 0 && appliedCoupon ? appliedCoupon.code : null,
                    subtotal: totals.subtotal,
                    delivery_charge: totals.delivery,
                    discount: totals.discount,
                    total: totals.total
                }
            });

            const order = insertedOrders[0];

            const lineItems = cartItemsCache.map(function (item) {
                return {
                    order_id: order.id,
                    book_id: item.book_id,
                    book_title: item.books.title,
                    unit_price: item.books.price,
                    quantity: item.quantity,
                    line_total: item.books.price * item.quantity
                };
            });

            await sbFetch("order_items", {
                method: "POST",
                headers: { Prefer: "return=representation" },
                body: lineItems
            });

            // Clear the shopper's cart after order is saved
            await sbFetch("cart_items?session_id=eq." + encodeURIComponent(getSessionId()), {
                method: "DELETE"
            });
            setSavedCoupon(null);
            await renderCheckoutPage();

            msgBox.innerHTML =
                "<h3>Order Confirmed: " + escapeHtml(order.order_number) + "</h3>" +
                "<p>Thank you, <span class=\"text-strong\">" + escapeHtml(fullName) +
                "</span>! Your order for <span class=\"text-strong\">&#8377;" + totals.total +
                "</span> (" + totals.totalBooks + " book(s)) has been saved to Supabase.</p>";

            document.getElementById("checkoutForm").reset();
        } catch (err) {
            msgBox.innerHTML = "<h3>Order could not be placed</h3><p>" + escapeHtml(err.message) + "</p>";
        }
    })();

    return false;
}

/* ---------------------------------------------------------------------
   10. LIVE NEWSLETTER & CONTACT SUBMISSIONS
   --------------------------------------------------------------------- */
function subscribeNewsletter() {
    (async function () {
        const emailInput = document.getElementById("newsletterEmail");
        const msgBox = document.getElementById("newsletterMessage");
        const email = emailInput.value.trim().toLowerCase();

        try {
            await sbFetch("newsletter_subscribers", {
                method: "POST",
                body: { email: email }
            });
            msgBox.innerHTML =
                "<h3>Subscribed!</h3>" +
                "<p><span class=\"text-strong\">" + escapeHtml(email) +
                "</span> has been saved to our Supabase newsletter list.</p>";
            emailInput.value = "";
        } catch (err) {
            if (err.status === 409) {
                msgBox.innerHTML =
                    "<h3>Already Subscribed</h3>" +
                    "<p><span class=\"text-strong\">" + escapeHtml(email) + "</span> is already on our BookShop mailing list.</p>";
                emailInput.value = "";
            } else {
                msgBox.innerHTML = "<h3>Subscription failed</h3><p>" + escapeHtml(err.message) + "</p>";
            }
        }
    })();

    return false;
}

function sendMessage() {
    (async function () {
        const msgBox = document.getElementById("contactMessage");
        const name = document.getElementById("contactName").value.trim();
        const email = document.getElementById("contactEmail").value.trim();
        const subject = document.getElementById("contactSubject").value.trim();
        const message = document.getElementById("contactText").value.trim();

        try {
            await sbFetch("contact_messages", {
                method: "POST",
                body: {
                    name: name,
                    email: email,
                    subject: subject,
                    message: message
                }
            });

            msgBox.innerHTML =
                "<h3>Message Saved!</h3>" +
                "<p>Thank you, <span class=\"text-strong\">" + escapeHtml(name) +
                "</span>. Your enquiry about \"" + escapeHtml(subject) +
                "\" has been stored in Supabase and our bookshop team will reply to " +
                escapeHtml(email) + ".</p>";

            document.getElementById("contactName").value = "";
            document.getElementById("contactEmail").value = "";
            document.getElementById("contactSubject").value = "";
            document.getElementById("contactText").value = "";
        } catch (err) {
            msgBox.innerHTML = "<h3>Could not send message</h3><p>" + escapeHtml(err.message) + "</p>";
        }
    })();

    return false;
}

/* ---------------------------------------------------------------------
   11. 3D PAGE-FLIP "FIRST PAGE" PREVIEW & INSTANT BUYBACK ON DETAILS
   --------------------------------------------------------------------- */
function buildFlipbookMarkup(book, bookElId) {
    const excerpt = book.first_page_excerpt || book.long_description || book.description;
    return "<div class=\"flipbook-container\">" +
        "<div class=\"flipbook-stage\">" +
        "<div class=\"flipbook-book\" id=\"" + bookElId + "\" onclick=\"toggleFlipbook('" + bookElId + "')\">" +
        "<div class=\"flipbook-page\">" +
        "<span class=\"flipbook-chapter\">Chapter One &bull; First Page Preview</span>" +
        "<h3 class=\"flipbook-page-title\">" + escapeHtml(book.title) + "</h3>" +
        "<p class=\"flipbook-excerpt\">" + escapeHtml(excerpt) + "</p>" +
        "<div class=\"flipbook-page-footer\">" +
        "<span>" + escapeHtml(book.author) + "</span>" +
        "<span>Page 1 of " + book.pages + "</span>" +
        "</div></div>" +
        "<div class=\"flipbook-cover-flap\">" +
        "<div class=\"flipbook-front\">" +
        "<img src=\"" + escapeHtml(book.cover_image) + "\" alt=\"" + escapeHtml(book.title) + " front cover\">" +
        "<span class=\"flipbook-front-hint\">Click Cover to Flip Open &#8635;</span>" +
        "</div>" +
        "<div class=\"flipbook-back\">" +
        "<span class=\"eyebrow\">BookShop Edition</span>" +
        "<p>\"" + escapeHtml(book.title) + "\"<br>by " + escapeHtml(book.author) + "</p>" +
        "</div></div></div></div>" +
        "<div class=\"flipbook-controls\">" +
        "<button type=\"button\" class=\"btn btn-dark btn-small\" onclick=\"toggleFlipbook('" + bookElId + "')\">Flip Open / Close Cover</button>" +
        "</div></div>";
}

function toggleFlipbook(bookElId) {
    const el = document.getElementById(bookElId);
    if (el) {
        el.classList.toggle("is-open");
    }
}

function openFirstPageModal(slug) {
    const book = findBookBySlug(slug) || booksCache[0];
    if (!book) return;

    let modal = document.getElementById("firstPageModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "firstPageModal";
        modal.className = "preview-modal";
        modal.onclick = function (e) {
            if (e.target === modal) closeFirstPageModal();
        };
        document.body.appendChild(modal);
    }

    const credit60 = Math.round((book.price * 0.5) / 5) * 5;
    const netCost = book.price - credit60;

    modal.innerHTML =
        "<div class=\"preview-modal-card\">" +
        "<button type=\"button\" class=\"preview-modal-close\" onclick=\"closeFirstPageModal()\" title=\"Close preview\">&times;</button>" +
        buildFlipbookMarkup(book, "modalFlipBook") +
        "<div>" +
        "<span class=\"book-category\">" + escapeHtml(book.category) + " &bull; " + escapeHtml(book.format) + "</span>" +
        "<h2 style=\"margin:0.35rem 0 0.25rem;\">" + escapeHtml(book.title) + "</h2>" +
        "<p class=\"book-author\">by " + escapeHtml(book.author) + "</p>" +
        "<p style=\"margin:0.75rem 0 1rem;font-size:0.92rem;\">" + escapeHtml(book.description) + "</p>" +
        "<div class=\"buyback-card\" style=\"margin:1rem 0;\">" +
        "<div><h3>Student Buyback Guarantee</h3>" +
        "<p>Read &amp; return within 60 days for <span class=\"buyback-highlight\">&#8377;" + credit60 +
        " store credit</span> (effective cost: <span class=\"buyback-highlight\">&#8377;" + netCost + "</span>).</p></div></div>" +
        "<div class=\"book-actions\" style=\"margin-top:1rem;\">" +
        "<button type=\"button\" class=\"btn btn-primary\" onclick=\"addToCart('" + book.title.replace(/'/g, "\\'") + "')\">Add to Cart (&#8377;" + book.price + ")</button>" +
        "<a href=\"book-details.html?slug=" + encodeURIComponent(book.slug) + "\" class=\"btn btn-outline\">Full Details</a>" +
        "</div></div></div>";

    modal.classList.add("is-visible");
    // Auto-flip open smoothly after 250ms so the user immediately sees the 3D page flip!
    setTimeout(function () {
        const fb = document.getElementById("modalFlipBook");
        if (fb) fb.classList.add("is-open");
    }, 250);
}

function closeFirstPageModal() {
    const modal = document.getElementById("firstPageModal");
    if (modal) modal.classList.remove("is-visible");
}

function enhanceBookDetailsExperience() {
    if (!currentBook) return;
    const coverAside = document.querySelector(".details-cover");
    if (coverAside) {
        coverAside.innerHTML = buildFlipbookMarkup(currentBook, "detailsFlipBook");
    }

    const perks = document.querySelector(".details-perks");
    if (perks && !document.getElementById("detailsBuybackBanner")) {
        const credit60 = Math.round((currentBook.price * 0.5) / 5) * 5;
        const netCost = currentBook.price - credit60;
        const card = document.createElement("div");
        card.id = "detailsBuybackBanner";
        card.className = "buyback-card";
        card.innerHTML =
            "<div><h3>Instant Student Buyback Estimate</h3>" +
            "<p>Read &amp; return within 60 days for <span class=\"buyback-highlight\">&#8377;" + credit60 +
            " store credit</span> &mdash; your effective cost to read is only <span class=\"buyback-highlight\">&#8377;" +
            netCost + "</span>.</p></div>" +
            "<a href=\"swap.html\" class=\"btn btn-primary btn-small\">Swap / Buyback Board &rarr;</a>";
        perks.parentNode.insertBefore(card, perks);
    }
}

/* ---------------------------------------------------------------------
   12. STUDENT BOOK SWAP & INSTANT BUYBACK EXCHANGE (swap.html)
   --------------------------------------------------------------------- */
let swapsCache = [];
let currentSwapFilter = "all";

function initBuybackCalculator() {
    const bookSel = document.getElementById("buybackBook");
    if (!bookSel || booksCache.length === 0) return;

    bookSel.innerHTML = booksCache.map(function (b) {
        return "<option value=\"" + b.id + "\">" + escapeHtml(b.title) + " (₹" + b.price + ")</option>";
    }).join("");

    calculateBuyback();
}

function calculateBuyback() {
    const bookSel = document.getElementById("buybackBook");
    const condSel = document.getElementById("buybackCondition");
    const winSel = document.getElementById("buybackWindow");
    if (!bookSel || !condSel || !winSel || booksCache.length === 0) return;

    const book = booksCache.find(function (b) {
        return Number(b.id) === Number(bookSel.value);
    }) || booksCache[0];

    let rate = 0.50;
    if (condSel.value === "Good") rate = 0.40;
    if (condSel.value === "Highlighted Notes") rate = 0.30;

    const windowMultiplier = winSel.value === "120" ? 0.80 : 1.0;
    const credit = Math.max(50, Math.round((book.price * rate * windowMultiplier) / 5) * 5);
    const netCost = Math.max(0, book.price - credit);

    document.getElementById("bbOriginalPrice").textContent = "₹" + book.price;
    document.getElementById("bbStoreCredit").textContent = "₹" + credit;
    document.getElementById("bbNetCost").textContent = "₹" + netCost;
}

async function loadSwaps() {
    const grid = document.getElementById("swapBoardGrid");
    if (!grid) return;

    try {
        swapsCache = await sbFetch("book_swaps?select=*&order=created_at.desc");
        renderSwaps();
    } catch (err) {
        grid.innerHTML = "<p>Could not load swap listings: " + escapeHtml(err.message) + "</p>";
    }
}

function filterSwaps(statusFilter) {
    currentSwapFilter = statusFilter;
    document.querySelectorAll(".swap-filters .pill").forEach(function (p) {
        p.classList.toggle("active", p.getAttribute("data-filter") === statusFilter);
    });
    renderSwaps();
}

function renderSwaps() {
    const grid = document.getElementById("swapBoardGrid");
    if (!grid) return;

    const filtered = swapsCache.filter(function (s) {
        if (currentSwapFilter === "all") return true;
        return s.status === currentSwapFilter;
    });

    if (filtered.length === 0) {
        grid.innerHTML = "<p>No student swap listings match this filter yet. Post your book on the right!</p>";
        return;
    }

    grid.innerHTML = filtered.map(function (s) {
        const isAvailable = s.status === "available";
        return "<article class=\"swap-card\">" +
            "<div class=\"swap-card-top\">" +
            "<span class=\"condition-badge\">" + escapeHtml(s.condition) + "</span>" +
            "<span class=\"swap-status " + (isAvailable ? "swap-status-available" : "swap-status-claimed") + "\">" +
            (isAvailable ? "Available" : "Claimed") + "</span></div>" +
            "<span class=\"book-category\">" + escapeHtml(s.category) + "</span>" +
            "<h3>" + escapeHtml(s.book_title) + "</h3>" +
            "<p class=\"book-author\">by " + escapeHtml(s.author) + "</p>" +
            "<div class=\"swap-meta\">" +
            "<p><span class=\"text-strong\">Looking for:</span> " + escapeHtml(s.looking_for) + "</p>" +
            "<p><span class=\"text-strong\">Posted by:</span> " + escapeHtml(s.owner_name) + " (" + escapeHtml(s.campus_city) + ")</p>" +
            "<p><span class=\"text-strong\">Contact:</span> " + escapeHtml(s.contact_handle) + "</p>" +
            (!isAvailable && s.claimed_by ? "<p><span class=\"text-strong\">Claimed by:</span> " + escapeHtml(s.claimed_by) + "</p>" : "") +
            "</div>" +
            "<div class=\"swap-footer\">" +
            "<span class=\"swap-credit\">Buyback Value: &#8377;" + s.estimated_credit + "</span>" +
            (isAvailable
                ? "<button type=\"button\" class=\"btn btn-primary btn-small\" onclick=\"claimSwap(" + s.id + ", '" + s.book_title.replace(/'/g, "\\'") + "')\">Claim Swap</button>"
                : "<button type=\"button\" class=\"btn btn-outline btn-small\" disabled>Swapped</button>") +
            "</div></article>";
    }).join("");
}

function postSwapListing() {
    (async function () {
        const msgBox = document.getElementById("swapFormMessage");
        try {
            const title = document.getElementById("swapTitle").value.trim();
            const author = document.getElementById("swapAuthor").value.trim();
            const category = document.getElementById("swapCategory").value;
            const condition = document.getElementById("swapCondition").value;
            const lookingFor = document.getElementById("swapLookingFor").value.trim();
            const ownerName = document.getElementById("swapOwnerName").value.trim();
            const campusCity = document.getElementById("swapCampus").value.trim();
            const contact = document.getElementById("swapContact").value.trim();

            const matched = findBookByTitle(title);
            const basePrice = matched ? matched.price : 480;
            let rate = 0.50;
            if (condition === "Good") rate = 0.40;
            if (condition === "Highlighted Notes") rate = 0.30;
            const credit = Math.max(80, Math.round((basePrice * rate) / 5) * 5);

            await sbFetch("book_swaps", {
                method: "POST",
                headers: { Prefer: "return=representation" },
                body: {
                    session_id: getSessionId(),
                    book_title: title,
                    author: author,
                    category: category,
                    condition: condition,
                    looking_for: lookingFor,
                    owner_name: ownerName,
                    campus_city: campusCity,
                    contact_handle: contact,
                    estimated_credit: credit,
                    status: "available"
                }
            });

            await loadSwaps();
            msgBox.innerHTML =
                "<h3>Swap Listing Live!</h3>" +
                "<p><span class=\"text-strong\">" + escapeHtml(title) + "</span> (Est. Buyback Value: &#8377;" + credit +
                ") is now live on the Student Swap Board in Supabase.</p>";
            document.getElementById("swapPostForm").reset();
        } catch (err) {
            msgBox.innerHTML = "<h3>Could not post listing</h3><p>" + escapeHtml(err.message) + "</p>";
        }
    })();
    return false;
}

async function claimSwap(swapId, bookTitle) {
    const claimer = prompt("Enter your Name & Campus / Email to claim \"" + bookTitle + "\":");
    if (!claimer || claimer.trim().length < 2) return;

    try {
        await sbFetch("book_swaps?id=eq." + swapId + "&status=eq.available", {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: {
                status: "claimed",
                claimed_by: claimer.trim()
            }
        });
        await loadSwaps();
        alert("Swap claimed for \"" + bookTitle + "\"! Reach out to the student using their listed contact handle.");
    } catch (err) {
        alert("Could not claim swap: " + err.message);
    }
}

/* ---------------------------------------------------------------------
   13. SHARED COMMUNITY QUOTE WALL (swap.html & index.html)
   --------------------------------------------------------------------- */
function getLikedQuoteIds() {
    try { return JSON.parse(localStorage.getItem("bookshop_liked_quotes") || "[]"); } catch (e) { return []; }
}

async function loadQuoteWall() {
    const fullGrid = document.getElementById("quoteWallGrid");
    const homeGrid = document.getElementById("homeQuoteGrid");
    const quoteBookSel = document.getElementById("quoteBook");

    if (quoteBookSel && booksCache.length > 0) {
        quoteBookSel.innerHTML = booksCache.map(function (b) {
            return "<option value=\"" + b.id + "\">" + escapeHtml(b.title) + "</option>";
        }).join("");
    }

    if (!fullGrid && !homeGrid) return;

    try {
        const quotes = await sbFetch("book_quotes?select=*,books(title,slug,author,cover_image)&order=likes_count.desc,created_at.desc&limit=16");
        const likedIds = getLikedQuoteIds();

        function renderQuoteCards(list) {
            return list.map(function (q) {
                const b = q.books || {};
                const isLiked = likedIds.indexOf(q.id) !== -1;
                return "<article class=\"quote-card\">" +
                    "<span class=\"quote-mark\">&ldquo;</span>" +
                    "<p class=\"quote-body\">" + escapeHtml(q.quote_text) + "</p>" +
                    "<div class=\"quote-book-row\">" +
                    (b.cover_image ? "<img src=\"" + escapeHtml(b.cover_image) + "\" alt=\"" + escapeHtml(b.title) + " cover\">" : "") +
                    "<div class=\"quote-book-info\">" +
                    "<a href=\"book-details.html?slug=" + encodeURIComponent(b.slug || "") + "\">" + escapeHtml(b.title || "Book") + "</a>" +
                    "<span>" + (q.page_number ? "p. " + q.page_number + " &bull; " : "") + "Shared by " + escapeHtml(q.shared_by) + "</span>" +
                    "</div>" +
                    "<button type=\"button\" class=\"quote-like-btn" + (isLiked ? " liked" : "") + "\" onclick=\"likeQuote(" + q.id + ", " + q.likes_count + ")\">&#9829; " + q.likes_count + "</button>" +
                    "</div></article>";
            }).join("");
        }

        if (fullGrid) fullGrid.innerHTML = renderQuoteCards(quotes);
        if (homeGrid) homeGrid.innerHTML = renderQuoteCards(quotes.slice(0, 4));
    } catch (err) {
        console.error("Failed to load quotes:", err);
    }
}

function submitQuote() {
    (async function () {
        const msgBox = document.getElementById("quoteFormMessage");
        try {
            const bookId = Number(document.getElementById("quoteBook").value);
            const quoteText = document.getElementById("quoteText").value.trim();
            const pageRaw = document.getElementById("quotePage").value.trim();
            const sharedBy = document.getElementById("quoteSharedBy").value.trim();

            await sbFetch("book_quotes", {
                method: "POST",
                headers: { Prefer: "return=representation" },
                body: {
                    book_id: bookId,
                    quote_text: quoteText,
                    page_number: pageRaw ? Number(pageRaw) : null,
                    shared_by: sharedBy,
                    likes_count: 0
                }
            });

            await loadQuoteWall();
            msgBox.innerHTML =
                "<h3>Quote Added to the Wall!</h3>" +
                "<p>Thank you, <span class=\"text-strong\">" + escapeHtml(sharedBy) +
                "</span>. Your favourite line is now live in Supabase.</p>";
            document.getElementById("quoteSubmitForm").reset();
        } catch (err) {
            msgBox.innerHTML = "<h3>Could not share quote</h3><p>" + escapeHtml(err.message) + "</p>";
        }
    })();
    return false;
}

async function likeQuote(quoteId, currentLikes) {
    const liked = getLikedQuoteIds();
    if (liked.indexOf(quoteId) !== -1) return;

    try {
        await sbFetch("book_quotes?id=eq." + quoteId, {
            method: "PATCH",
            body: { likes_count: Number(currentLikes) + 1 }
        });
        liked.push(quoteId);
        localStorage.setItem("bookshop_liked_quotes", JSON.stringify(liked));
        await loadQuoteWall();
    } catch (err) {
        console.error("Like failed:", err);
    }
}

/* ---------------------------------------------------------------------
   14. PAGE INITIALIZATION
   --------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", async function () {
    try {
        await Promise.all([loadBooks(), fetchCartItems()]);
        enhanceBookDetailLinks();
        populateCompareDropdowns();
        await loadHomeReviews();
        await initBookDetailsPage();
        enhanceBookDetailsExperience();
        await renderCartPage();
        await renderCheckoutPage();
        initBuybackCalculator();
        await loadSwaps();
        await loadQuoteWall();
    } catch (err) {
        console.error("Supabase initialization error:", err);
    }
});
