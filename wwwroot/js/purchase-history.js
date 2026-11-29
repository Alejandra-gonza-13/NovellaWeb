import {
    ref,
    query,
    orderByChild,
    equalTo,
    onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

import {
    auth,
    db,
    onAuthStateChanged
} from "./firebase.js";

const historyList = document.getElementById("purchase-history-list");
const historyError = document.getElementById("purchase-history-error");

let stopListening = null;

// Display a message inside the table
function showMessage(message) {
    historyList.replaceChildren();

    const row = historyList.insertRow();
    const cell = row.insertCell();

    cell.colSpan = 5;
    cell.className = "text-center";
    cell.textContent = message;
}

// Display an error message
function showError(message) {
    historyError.textContent = message;
    historyError.classList.remove("d-none");
    showMessage("Unable to load purchases.");
}

// Display the customer's orders
function displayPurchases(snapshot) {

    historyList.replaceChildren();

    if (!snapshot.exists()) {
        showMessage("You have no purchases yet.");
        return;
    }

    const orders = [];

    snapshot.forEach(child => {
        const order = child.val();

        orders.push({
            id: child.key,
            ...order
        });
    });

    // Newest orders first
    orders.sort((a, b) =>
        Number(b.date || 0) - Number(a.date || 0)
    );

    orders.forEach(order => {

        const row = historyList.insertRow();

        // Order ID
        row.insertCell().textContent = order.id;

        // Purchase date
        const date = Number(order.date);

        row.insertCell().textContent =
            Number.isFinite(date) && date > 0
                ? new Date(date).toLocaleDateString("en-CA")
                : "Unknown";

        // Order total
        const total = Number(order.total);

        row.insertCell().textContent =
            Number.isFinite(total)
                ? "$" + total.toFixed(2)
                : "Unknown";

        // Order status
        const statusCell = row.insertCell();
        const badge = document.createElement("span");

        badge.className = "badge";
        badge.style.backgroundColor =
            order.status === "Paid" ? "#183E33" : "#BD964F";

        badge.textContent = order.status || "Unknown";
        statusCell.appendChild(badge);

        // Purchase details
        row.insertCell().textContent = "Coming soon";
    });
}

// Load only the logged-in customer's orders
onAuthStateChanged(auth, user => {

    // Stop listening to the previous user's orders
    if (stopListening) {
        stopListening();
        stopListening = null;
    }

    historyError.classList.add("d-none");

    if (!user) {
        showMessage("Please log in to view your purchases.");
        return;
    }

    const customerOrders = query(
        ref(db, "orders"),
        orderByChild("userId"),
        equalTo(user.uid)
    );

    stopListening = onValue(
        customerOrders,

        snapshot => {
            historyError.classList.add("d-none");
            displayPurchases(snapshot);
        },

        error => {
            showError("Error loading purchases: " + error.message);
        }
    );
});
