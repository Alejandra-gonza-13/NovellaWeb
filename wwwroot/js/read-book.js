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

const reader = document.getElementById("book-reader");
const bookId = reader.dataset.bookId;

const readerTitle = document.getElementById("reader-title");
const readerAuthor = document.getElementById("reader-author");
const readerMessage = document.getElementById("reader-message");

// Show a reader message
function showMessage(message) {
    readerMessage.textContent = message;
}

// Check if the customer purchased this book
async function checkBookAccess(user) {

    try {
        showMessage("Checking your book access...");

        const customerOrders = query(
            ref(db, "orders"),
            orderByChild("userId"),
            equalTo(user.uid)
        );

        const ordersSnapshot = await get(customerOrders);

        if (auth.currentUser?.uid !== user.uid) return;

        let purchased = false;

        ordersSnapshot.forEach(child => {
            const order = child.val();

            if (
                order.status === "Paid" &&
                order.items &&
                Object.prototype.hasOwnProperty.call(
                    order.items, bookId
                )
            ) {
                purchased = true;
            }
        });

        if (!purchased) {
            showMessage(
                "This book is not in your purchased library."
            );
            return;
        }

        const bookSnapshot = await get(
            ref(db, "books/" + bookId)
        );

        if (auth.currentUser?.uid !== user.uid) return;

        if (!bookSnapshot.exists()) {
            showMessage("Book not found.");
            return;
        }

        const book = bookSnapshot.val();

        readerTitle.textContent = book.title || "Read Book";
        readerAuthor.textContent = book.author || "";

        // The PDF must be delivered through a protected service.
        showMessage(
            "Book found in your library. " +
            "The secure PDF reader is not connected yet."
        );

    } catch (error) {
        showMessage(
            "Unable to check book access: " + error.message
        );
    }
}

// Wait for Firebase Authentication
onAuthStateChanged(auth, user => {

    if (!user) {
        showMessage("Please log in to read your books.");
        return;
    }

    checkBookAccess(user);
});
