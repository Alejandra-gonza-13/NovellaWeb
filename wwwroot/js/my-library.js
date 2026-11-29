import {
    ref,
    query,
    orderByChild,
    equalTo,
    get
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

import {
    auth,
    db,
    onAuthStateChanged
} from "./firebase.js";

const libraryBooks = document.getElementById("library-books");
const libraryError = document.getElementById("library-error");

// Display a message
function showMessage(message) {
    libraryBooks.replaceChildren();

    const messageElement = document.createElement("div");
    messageElement.className = "col-12 text-center py-4";
    messageElement.textContent = message;

    libraryBooks.appendChild(messageElement);
}

// Display an error message
function showError(message) {
    libraryError.textContent = message;
    libraryError.classList.remove("d-none");

    showMessage("Unable to load your library.");
}

// Create a book card
function displayBook(bookId, book) {

    const column = document.createElement("div");
    column.className = "col-md-4 col-lg-3";

    const card = document.createElement("div");
    card.className = "card h-100 p-3";

    // Book cover
    const cover = document.createElement("img");
    cover.className = "card-img-top";
    cover.alt = book.title || "Book cover";
    cover.style.height = "250px";
    cover.style.objectFit = "contain";

    if (book.coverUrl) {
        cover.src = book.coverUrl;
    }

    // Book title
    const title = document.createElement("h6");
    title.className = "mt-3";
    title.style.color = "#183E33";
    title.textContent = book.title || "Untitled Book";

    // Book author
    const author = document.createElement("p");
    author.className = "text-muted";
    author.textContent = book.author || "Unknown Author";

    // Read Book button
    const readButton = document.createElement("a");
    readButton.className = "btn mt-auto";
    readButton.style.backgroundColor = "#183E33";
    readButton.style.color = "white";
    readButton.textContent = "Read Book";

    readButton.href =
        "/Library/Read?id=" + encodeURIComponent(bookId);

    card.appendChild(cover);
    card.appendChild(title);
    card.appendChild(author);
    card.appendChild(readButton);

    column.appendChild(card);
    libraryBooks.appendChild(column);
}

// Load the customer's purchased books
async function loadLibrary(user) {

    try {
        libraryError.classList.add("d-none");
        showMessage("Loading your library...");

        // Get orders belonging to this customer
        const customerOrders = query(
            ref(db, "orders"),
            orderByChild("userId"),
            equalTo(user.uid)
        );

        const ordersSnapshot = await get(customerOrders);

        if (auth.currentUser?.uid !== user.uid) return;

        // Store purchased book IDs without duplicates
        const purchasedBookIds = new Set();

        ordersSnapshot.forEach(child => {

            const order = child.val();

            if (!order || order.status !== "Paid") {
                return;
            }

            if (order.items) {
                Object.keys(order.items).forEach(bookId => {
                    purchasedBookIds.add(bookId);
                });
            }
        });

        libraryBooks.replaceChildren();

        if (purchasedBookIds.size === 0) {
            showMessage("You have no purchased books yet.");
            return;
        }

        // Get book information from Firebase
        const booksSnapshot = await get(ref(db, "books"));

        if (auth.currentUser?.uid !== user.uid) return;

        const books = booksSnapshot.val() || {};

        let displayedBooks = 0;

        purchasedBookIds.forEach(bookId => {

            const book = books[bookId];

            if (book) {
                displayBook(bookId, book);
                displayedBooks++;
            }
        });

        if (displayedBooks === 0) {
            showMessage(
                "Your purchased books are not available yet."
            );
        }

    } catch (error) {
        if (auth.currentUser?.uid === user.uid) {
            showError("Error loading library: " + error.message);
        }
    }
}

// Wait for Firebase Authentication
onAuthStateChanged(auth, user => {

    if (!user) {
        showMessage("Please log in to view your library.");
        return;
    }

    loadLibrary(user);
});
