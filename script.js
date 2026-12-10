/* =====================================================================
   BOOKSHOP – JAVASCRIPT
   ---------------------------------------------------------------------
   This file uses ONLY introductory JavaScript concepts:
     - Variables: var, let and const
     - Browser dialogues: alert(), prompt() and confirm()
     - DOM: document.getElementById(), innerHTML and value
     - Basic if / else statements, comparisons and arithmetic

   Each function is run from an HTML attribute such as onclick,
   onsubmit or onchange, for example:
       <button onclick="addToCart('Book Title')">Add to Cart</button>

   IMPORTANT: This is a frontend demonstration. Nothing is saved,
   no order is sent anywhere and no payment is ever taken.
   ===================================================================== */


/* ---------------------------------------------------------------------
   1. CART BADGE COUNTER (all pages)
   The badge in the navigation starts at 3 because the sample cart on
   cart.html contains 3 books. The number only changes on the current
   page – it is not saved when you move to another page.
   --------------------------------------------------------------------- */
let cartItemCount = 3;

/* Store name used in messages */
const STORE_NAME = "BookShop";


/* ---------------------------------------------------------------------
   2. ADD TO CART (book cards on index.html and books.html)
   Uses confirm() to ask the visitor, then updates the badge with
   innerHTML.
   --------------------------------------------------------------------- */
function addToCart(bookTitle) {
    let wantsBook = confirm("Add \"" + bookTitle + "\" to your cart?\n\n" +
        "(Demonstration only – the cart is not saved between pages.)");

    if (wantsBook) {
        cartItemCount = cartItemCount + 1;
        document.getElementById("cartCount").innerHTML = cartItemCount;
        alert("\"" + bookTitle + "\" was added to your demo cart.\n" +
            "Your cart badge now shows " + cartItemCount + " items.");
    } else {
        alert("No problem – \"" + bookTitle + "\" was not added.");
    }
}


/* ---------------------------------------------------------------------
   3. ADD TO CART WITH QUANTITY (book-details.html)
   The quantity box has min="1" and max="5", so the browser checks the
   number before this function runs. Multiplying the text value by a
   number turns it into a number automatically.
   --------------------------------------------------------------------- */
function addDetailsToCart() {
    const bookTitle = "The Lantern Keeper's Daughter";
    const bookPrice = 499;
    let quantity = document.getElementById("detailsQty").value;
    let lineTotal = quantity * bookPrice;

    let wantsBook = confirm("Add " + quantity + " × \"" + bookTitle + "\" to your cart?\n\n" +
        "Price: ₹" + bookPrice + " each\nTotal for this book: ₹" + lineTotal +
        "\n\n(Demonstration only – the cart is not saved.)");

    if (wantsBook) {
        cartItemCount = cartItemCount + (quantity * 1);
        document.getElementById("cartCount").innerHTML = cartItemCount;
        document.getElementById("detailsMessage").innerHTML =
            "<h3>Added to your demo cart</h3>" +
            "<p>" + quantity + " × " + bookTitle + " = ₹" + lineTotal +
            ". The cart badge now shows " + cartItemCount + " items. " +
            "<a href=\"cart.html\">View the sample cart →</a></p>";
    } else {
        document.getElementById("detailsMessage").innerHTML = "";
    }

    // Returning false stops the form from reloading the page
    return false;
}


/* ---------------------------------------------------------------------
   4. WISHLIST (book-details.html) – simple alert demonstration
   --------------------------------------------------------------------- */
function addToWishlist() {
    alert("\"The Lantern Keeper's Daughter\" was saved to your wishlist.\n\n" +
        "(Demonstration only – wishlists need an account and a server, " +
        "which this frontend project does not have.)");
}


/* ---------------------------------------------------------------------
   5. BOOK SEARCH (index.html and books.html)
   Reads the text typed in the search box with .value and writes a
   message into the page with innerHTML. Real searching would need a
   database, so this is a clearly labelled demonstration.
   --------------------------------------------------------------------- */
function searchBooks() {
    let searchText = document.getElementById("searchInput").value;

    if (searchText === "") {
        alert("Please type a book title before searching.");
        document.getElementById("searchResult").innerHTML = "";
    } else {
        document.getElementById("searchResult").innerHTML =
            "You searched for <span class=\"text-strong\">\"" + searchText + "\"</span>. " +
            "<span class=\"demo-tag\">Demo</span> Live search results need a database, " +
            "so this search is a demonstration. All 16 titles are listed on the " +
            "<a href=\"books.html\">Browse Books</a> page, sorted by category.";
    }

    return false;
}


/* ---------------------------------------------------------------------
   6. NEWSLETTER (index.html)
   type="email" and required make the browser check the address first.
   --------------------------------------------------------------------- */
function subscribeNewsletter() {
    let email = document.getElementById("newsletterEmail").value;

    document.getElementById("newsletterMessage").innerHTML =
        "<h3>Thank you for subscribing!</h3>" +
        "<p><span class=\"text-strong\">" + email + "</span> would receive our monthly reading list. " +
        "This is a demonstration – no email address has been stored or sent.</p>";

    // Clear the input box
    document.getElementById("newsletterEmail").value = "";

    return false;
}


/* ---------------------------------------------------------------------
   7. SHOPPING CART CALCULATIONS (cart.html)
   Prices are fixed values, so they are stored in const variables.
   The quantity boxes use min="0" and max="10"; setting a quantity to 0
   removes that book from the totals.
   --------------------------------------------------------------------- */
const PRICE_BOOK_1 = 499;           // The Lantern Keeper's Daughter
const PRICE_BOOK_2 = 599;           // The Quiet Universe
const PRICE_BOOK_3 = 399;           // One Calm Hour
const FREE_DELIVERY_FROM = 999;     // Free standard delivery threshold
const STANDARD_DELIVERY = 49;
const COUPON_CODE = "SHELF150";
const COUPON_VALUE = 150;

let couponDiscount = 0;             // Changes when a coupon is applied

function updateCart() {
    // Read the quantities typed by the visitor
    let qty1 = document.getElementById("qty1").value;
    let qty2 = document.getElementById("qty2").value;
    let qty3 = document.getElementById("qty3").value;

    // Multiplying text by a number gives a number
    let subtotal1 = qty1 * PRICE_BOOK_1;
    let subtotal2 = qty2 * PRICE_BOOK_2;
    let subtotal3 = qty3 * PRICE_BOOK_3;
    let itemsTotal = subtotal1 + subtotal2 + subtotal3;
    let totalBooks = (qty1 * 1) + (qty2 * 1) + (qty3 * 1);

    // Delivery charge: free above the threshold, otherwise standard rate
    let delivery = STANDARD_DELIVERY;
    if (itemsTotal >= FREE_DELIVERY_FROM) {
        delivery = 0;
    } else if (itemsTotal === 0) {
        delivery = 0;
    }

    // The coupon only works when the order reaches the threshold
    let discount = couponDiscount;
    if (itemsTotal < FREE_DELIVERY_FROM) {
        discount = 0;
    }

    let grandTotal = itemsTotal + delivery - discount;

    // Show the new figures on the page
    document.getElementById("subtotal1").innerHTML = "₹" + subtotal1;
    document.getElementById("subtotal2").innerHTML = "₹" + subtotal2;
    document.getElementById("subtotal3").innerHTML = "₹" + subtotal3;
    document.getElementById("summaryItems").innerHTML = totalBooks;
    document.getElementById("summarySubtotal").innerHTML = "₹" + itemsTotal;
    document.getElementById("summaryDiscount").innerHTML = "– ₹" + discount;
    document.getElementById("summaryTotal").innerHTML = "₹" + grandTotal;
    document.getElementById("cartCount").innerHTML = totalBooks;

    if (delivery === 0) {
        document.getElementById("summaryDelivery").innerHTML = "Free";
    } else {
        document.getElementById("summaryDelivery").innerHTML = "₹" + delivery;
    }

    if (itemsTotal === 0) {
        document.getElementById("cartMessage").innerHTML =
            "<h3>Your demo cart is empty</h3><p>Set a quantity above 0 or " +
            "<a href=\"books.html\">continue shopping</a>.</p>";
    } else if (itemsTotal < FREE_DELIVERY_FROM) {
        document.getElementById("cartMessage").innerHTML =
            "<h3>Cart updated</h3><p>Add books worth ₹" + (FREE_DELIVERY_FROM - itemsTotal) +
            " more to get free standard delivery.</p>";
    } else {
        document.getElementById("cartMessage").innerHTML =
            "<h3>Cart updated</h3><p>Your order qualifies for free standard delivery.</p>";
    }

    // Stop the form from reloading the page
    return false;
}

/* Coupon code – uses prompt() to ask for the code */
function applyCoupon() {
    let code = prompt("Enter your coupon code (hint: " + COUPON_CODE + "):");

    if (code === null) {
        // The visitor pressed Cancel – keep the current discount
    } else if (code === COUPON_CODE) {
        couponDiscount = COUPON_VALUE;
        alert("Coupon applied! You save ₹" + COUPON_VALUE +
            " on orders of ₹" + FREE_DELIVERY_FROM + " or more.");
        updateCart();
    } else if (code === "shelf150") {
        couponDiscount = COUPON_VALUE;
        alert("Coupon applied! You save ₹" + COUPON_VALUE + ".");
        updateCart();
    } else if (code === "") {
        alert("You did not type a code.");
    } else {
        couponDiscount = 0;
        alert("Sorry, \"" + code + "\" is not a valid coupon code.");
        updateCart();
    }
}


/* ---------------------------------------------------------------------
   8. CHECKOUT (checkout.html)
   The order summary uses the sample cart (3 books, subtotal ₹1497).
   --------------------------------------------------------------------- */
const CHECKOUT_SUBTOTAL = 1497;
const EXPRESS_DELIVERY = 149;

/* Runs when the delivery option changes (onchange) */
function updateDelivery() {
    let method = document.getElementById("deliveryMethod").value;
    let charge = 0;

    if (method === "express") {
        charge = EXPRESS_DELIVERY;
    } else if (CHECKOUT_SUBTOTAL >= FREE_DELIVERY_FROM) {
        charge = 0;
    } else {
        charge = STANDARD_DELIVERY;
    }

    let finalTotal = CHECKOUT_SUBTOTAL + charge;

    if (charge === 0) {
        document.getElementById("checkoutDelivery").innerHTML = "Free";
    } else {
        document.getElementById("checkoutDelivery").innerHTML = "₹" + charge;
    }
    document.getElementById("checkoutTotal").innerHTML = "₹" + finalTotal;
}

/* Runs when the checkout form is submitted (after browser validation) */
function placeOrder() {
    let fullName = document.getElementById("fullName").value;
    let city = document.getElementById("city").value;
    let payment = document.getElementById("paymentMethod").value;
    let total = document.getElementById("checkoutTotal").innerHTML;

    let isConfirmed = confirm("Please confirm your DEMONSTRATION order\n\n" +
        "Name: " + fullName + "\n" +
        "City: " + city + "\n" +
        "Payment method: " + payment + "\n" +
        "Total: " + total + "\n\n" +
        "No real order will be placed and no payment will be taken.");

    if (isConfirmed) {
        document.getElementById("orderMessage").innerHTML =
            "<h3>Thank you, " + fullName + "!</h3>" +
            "<p>Your demonstration order for " + total + " has been completed on this page. " +
            "Because " + STORE_NAME + " is a frontend demonstration, <span class=\"text-strong\">no order has been sent, " +
            "no payment has been processed and no details have been saved</span>.</p>";
        alert("Demonstration complete!\n\nNo payment was taken and no order was sent.");
    } else {
        alert("Your demonstration order was not placed. You can review your details.");
    }

    return false;
}


/* ---------------------------------------------------------------------
   9. CONTACT FORM (contact.html)
   --------------------------------------------------------------------- */
function sendMessage() {
    let name = document.getElementById("contactName").value;
    let subject = document.getElementById("contactSubject").value;

    document.getElementById("contactMessage").innerHTML =
        "<h3>Thank you, " + name + "!</h3>" +
        "<p>Your message about \"" + subject + "\" is ready. This is a demonstration form, " +
        "so nothing has actually been sent. Please use the email address or phone number " +
        "on this page to reach us.</p>";

    // Clear the form fields
    document.getElementById("contactName").value = "";
    document.getElementById("contactEmail").value = "";
    document.getElementById("contactSubject").value = "";
    document.getElementById("contactText").value = "";

    return false;
}


/* ---------------------------------------------------------------------
   10. BOOK COMPARISON DEMONSTRATION (index.html)
   Uses only let, const, document.getElementById(), .value, .innerHTML,
   alert(), basic if / else statements, comparisons and subtraction.
   --------------------------------------------------------------------- */
function compareSelectedBooks() {
    let choice1 = document.getElementById("compareBook1").value;
    let choice2 = document.getElementById("compareBook2").value;

    if (choice1 === choice2) {
        alert("Please choose two different books to compare side by side.");
        return false;
    }

    // Variables for the first selected book
    let title1 = "The Lantern Keeper's Daughter";
    let author1 = "Meera Vashisht";
    let category1 = "Fiction";
    let format1 = "Clothbound Hardcover";
    let pages1 = 368;
    let rating1 = "4.9 / 5.0";
    let price1 = 499;
    let cover1 = "images/book-01.jpg";

    if (choice1 === "book2") {
        title1 = "Salt and Silence";
        author1 = "Daniel Okafor";
        category1 = "Fiction";
        format1 = "Paperback";
        pages1 = 284;
        rating1 = "4.7 / 5.0";
        price1 = 449;
        cover1 = "images/book-02.jpg";
    } else if (choice1 === "book3") {
        title1 = "The Quiet Universe";
        author1 = "Dr. Aarav Menon";
        category1 = "Science";
        format1 = "Illustrated Hardcover";
        pages1 = 312;
        rating1 = "4.9 / 5.0";
        price1 = 599;
        cover1 = "images/book-03.jpg";
    } else if (choice1 === "book5") {
        title1 = "Code of Tomorrow";
        author1 = "Rohan Iyer";
        category1 = "Technology";
        format1 = "Hardcover";
        pages1 = 356;
        rating1 = "4.8 / 5.0";
        price1 = 649;
        cover1 = "images/book-05.jpg";
    } else if (choice1 === "book8") {
        title1 = "The Patient Investor";
        author1 = "Sarah Whitfield";
        category1 = "Business";
        format1 = "Hardcover";
        pages1 = 296;
        rating1 = "4.8 / 5.0";
        price1 = 599;
        cover1 = "images/book-08.jpg";
    } else if (choice1 === "book9") {
        title1 = "One Calm Hour";
        author1 = "Ananya Kapoor";
        category1 = "Self-Help";
        format1 = "Paperback";
        pages1 = 224;
        rating1 = "4.8 / 5.0";
        price1 = 399;
        cover1 = "images/book-09.jpg";
    } else if (choice1 === "book13") {
        title1 = "Empires of the Monsoon";
        author1 = "Vikram Sethi";
        category1 = "History";
        format1 = "Hardcover";
        pages1 = 420;
        rating1 = "4.9 / 5.0";
        price1 = 649;
        cover1 = "images/book-13.jpg";
    } else if (choice1 === "book15") {
        title1 = "The Examined Morning";
        author1 = "Julian Ashford";
        category1 = "Philosophy";
        format1 = "Paperback";
        pages1 = 256;
        rating1 = "4.7 / 5.0";
        price1 = 469;
        cover1 = "images/book-15.jpg";
    }

    // Variables for the second selected book
    let title2 = "The Quiet Universe";
    let author2 = "Dr. Aarav Menon";
    let category2 = "Science";
    let format2 = "Illustrated Hardcover";
    let pages2 = 312;
    let rating2 = "4.9 / 5.0";
    let price2 = 599;
    let cover2 = "images/book-03.jpg";

    if (choice2 === "book1") {
        title2 = "The Lantern Keeper's Daughter";
        author2 = "Meera Vashisht";
        category2 = "Fiction";
        format2 = "Clothbound Hardcover";
        pages2 = 368;
        rating2 = "4.9 / 5.0";
        price2 = 499;
        cover2 = "images/book-01.jpg";
    } else if (choice2 === "book2") {
        title2 = "Salt and Silence";
        author2 = "Daniel Okafor";
        category2 = "Fiction";
        format2 = "Paperback";
        pages2 = 284;
        rating2 = "4.7 / 5.0";
        price2 = 449;
        cover2 = "images/book-02.jpg";
    } else if (choice2 === "book5") {
        title2 = "Code of Tomorrow";
        author2 = "Rohan Iyer";
        category2 = "Technology";
        format2 = "Hardcover";
        pages2 = 356;
        rating2 = "4.8 / 5.0";
        price2 = 649;
        cover2 = "images/book-05.jpg";
    } else if (choice2 === "book8") {
        title2 = "The Patient Investor";
        author2 = "Sarah Whitfield";
        category2 = "Business";
        format2 = "Hardcover";
        pages2 = 296;
        rating2 = "4.8 / 5.0";
        price2 = 599;
        cover2 = "images/book-08.jpg";
    } else if (choice2 === "book9") {
        title2 = "One Calm Hour";
        author2 = "Ananya Kapoor";
        category2 = "Self-Help";
        format2 = "Paperback";
        pages2 = 224;
        rating2 = "4.8 / 5.0";
        price2 = 399;
        cover2 = "images/book-09.jpg";
    } else if (choice2 === "book13") {
        title2 = "Empires of the Monsoon";
        author2 = "Vikram Sethi";
        category2 = "History";
        format2 = "Hardcover";
        pages2 = 420;
        rating2 = "4.9 / 5.0";
        price2 = 649;
        cover2 = "images/book-13.jpg";
    } else if (choice2 === "book15") {
        title2 = "The Examined Morning";
        author2 = "Julian Ashford";
        category2 = "Philosophy";
        format2 = "Paperback";
        pages2 = 256;
        rating2 = "4.7 / 5.0";
        price2 = 469;
        cover2 = "images/book-15.jpg";
    }

    // Render Book 1 and Book 2 comparison cards
    document.getElementById("compareResultLeft").innerHTML =
        "<img src=\"" + cover1 + "\" alt=\"" + title1 + " cover\">" +
        "<div class=\"comparator-details\">" +
        "<span class=\"book-category\">" + category1 + "</span>" +
        "<h4>" + title1 + "</h4>" +
        "<p class=\"book-author\">by " + author1 + "</p>" +
        "<ul class=\"comparator-meta-list\">" +
        "<li><span>Price</span><span class=\"text-strong\">₹" + price1 + "</span></li>" +
        "<li><span>Format</span><span>" + format1 + "</span></li>" +
        "<li><span>Length</span><span>" + pages1 + " pages</span></li>" +
        "<li><span>Rating</span><span class=\"compare-stars\">★ " + rating1 + "</span></li>" +
        "</ul></div>";

    document.getElementById("compareResultRight").innerHTML =
        "<img src=\"" + cover2 + "\" alt=\"" + title2 + " cover\">" +
        "<div class=\"comparator-details\">" +
        "<span class=\"book-category\">" + category2 + "</span>" +
        "<h4>" + title2 + "</h4>" +
        "<p class=\"book-author\">by " + author2 + "</p>" +
        "<ul class=\"comparator-meta-list\">" +
        "<li><span>Price</span><span class=\"text-strong\">₹" + price2 + "</span></li>" +
        "<li><span>Format</span><span>" + format2 + "</span></li>" +
        "<li><span>Length</span><span>" + pages2 + " pages</span></li>" +
        "<li><span>Rating</span><span class=\"compare-stars\">★ " + rating2 + "</span></li>" +
        "</ul></div>";

    // Calculate price difference and page difference using basic arithmetic
    let priceSummary = "";
    if (price1 < price2) {
        let diff = price2 - price1;
        priceSummary = "<span class=\"text-strong\">" + title1 + "</span> is ₹" + diff + " more affordable than <span class=\"text-strong\">" + title2 + "</span>.";
    } else if (price2 < price1) {
        let diff = price1 - price2;
        priceSummary = "<span class=\"text-strong\">" + title2 + "</span> is ₹" + diff + " more affordable than <span class=\"text-strong\">" + title1 + "</span>.";
    } else {
        priceSummary = "Both editions are priced identically at <span class=\"text-strong\">₹" + price1 + "</span>.";
    }

    let pageSummary = "";
    if (pages1 > pages2) {
        let pageDiff = pages1 - pages2;
        pageSummary = " <span class=\"text-strong\">" + title1 + "</span> offers " + pageDiff + " additional pages.";
    } else if (pages2 > pages1) {
        let pageDiff = pages2 - pages1;
        pageSummary = " <span class=\"text-strong\">" + title2 + "</span> offers " + pageDiff + " additional pages.";
    } else {
        pageSummary = " Both editions have the same page count.";
    }

    document.getElementById("compareVerdict").innerHTML =
        "<p><span class=\"demo-tag\">Comparison Summary</span> " + priceSummary + pageSummary +
        " Buying both together totals <span class=\"text-strong\">₹" + (price1 + price2) + "</span>.</p>";

    return false;
}


/* ---------------------------------------------------------------------
   11. READER REVIEW SUBMISSION DEMONSTRATIONS
   (index.html and book-details.html)
   Displays the visitor's review on the current page using innerHTML.
   --------------------------------------------------------------------- */
function submitHomeReview() {
    let bookName = document.getElementById("reviewBook").value;
    let readerName = document.getElementById("reviewerName").value;
    let rating = document.getElementById("reviewRating").value;
    let headline = document.getElementById("reviewTitle").value;
    let comment = document.getElementById("reviewComment").value;

    let stars = "★★★★★";
    if (rating === "4") {
        stars = "★★★★☆";
    } else if (rating === "3") {
        stars = "★★★☆☆";
    } else if (rating === "2") {
        stars = "★★☆☆☆";
    } else if (rating === "1") {
        stars = "★☆☆☆☆";
    }

    let existingReviews = document.getElementById("userReviewPreview").innerHTML;

    document.getElementById("userReviewPreview").innerHTML =
        "<article class=\"reader-review-card\">" +
        "<div class=\"review-book-meta\">" +
        "<div><span class=\"demo-tag\">Your Demo Review</span> " +
        "<span class=\"review-book-title\">" + bookName + "</span>" +
        "<span class=\"review-stars\">" + stars + " (" + rating + "/5)</span></div>" +
        "</div>" +
        "<h3>\"" + headline + "\"</h3>" +
        "<p>" + comment + "</p>" +
        "<div class=\"review-author-row\">" +
        "<span>— " + readerName + "</span>" +
        "<span>Displayed on this page only (no database storage)</span>" +
        "</div></article>" + existingReviews;

    document.getElementById("reviewFormMessage").innerHTML =
        "<h3>Review Preview Added!</h3>" +
        "<p>Thank you, <span class=\"text-strong\">" + readerName + "</span>. Your review for " +
        "<span class=\"text-strong\">" + bookName + "</span> now appears in the Reader Reviews list. " +
        "Because this is a frontend demonstration, reviews are not saved after reloading.</p>";

    document.getElementById("reviewerName").value = "";
    document.getElementById("reviewTitle").value = "";
    document.getElementById("reviewComment").value = "";

    return false;
}

function submitBookReview() {
    const bookName = "The Lantern Keeper's Daughter";
    let readerName = document.getElementById("detailReviewerName").value;
    let rating = document.getElementById("detailReviewRating").value;
    let headline = document.getElementById("detailReviewTitle").value;
    let comment = document.getElementById("detailReviewComment").value;

    let stars = "★★★★★";
    if (rating === "4") {
        stars = "★★★★☆";
    } else if (rating === "3") {
        stars = "★★★☆☆";
    } else if (rating === "2") {
        stars = "★★☆☆☆";
    } else if (rating === "1") {
        stars = "★☆☆☆☆";
    }

    let existingReviews = document.getElementById("detailReviewPreview").innerHTML;

    document.getElementById("detailReviewPreview").innerHTML =
        "<div class=\"review-card\">" +
        "<span class=\"demo-tag\">Your Demo Review</span> " +
        "<span class=\"review-stars\">" + stars + " (" + rating + "/5)</span>" +
        "<h3>\"" + headline + "\"</h3>" +
        "<p>" + comment + " — " + readerName + "</p>" +
        "</div>" + existingReviews;

    document.getElementById("detailReviewMessage").innerHTML =
        "<h3>Thank you, " + readerName + "!</h3>" +
        "<p>Your demonstration review for <span class=\"text-strong\">" + bookName +
        "</span> has been added above (not stored on a server).</p>";

    document.getElementById("detailReviewerName").value = "";
    document.getElementById("detailReviewTitle").value = "";
    document.getElementById("detailReviewComment").value = "";

    return false;
}
