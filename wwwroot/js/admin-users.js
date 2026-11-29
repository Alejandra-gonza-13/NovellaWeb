import {
    onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

import {
    auth,
    ordersRef,
    onAuthStateChanged
} from "./firebase.js";

// HTML elements
const usersList = document.getElementById("users-list");
const searchUsers = document.getElementById("searchUsers");
const totalCustomers = document.getElementById("totalCustomers");
const payingCustomers = document.getElementById("payingCustomers");
const usersError = document.getElementById("users-error");

let allCustomers = [];
let stopListening = null;

// Show a message in the table
function showMessage(message) {
    usersList.replaceChildren();

    const row = usersList.insertRow();
    const cell = row.insertCell();

    cell.colSpan = 4;
    cell.className = "text-center";
    cell.textContent = message;
}

// Show an error
function showError(message) {
    usersError.textContent = message;
    usersError.classList.remove("d-none");
    showMessage("Unable to load customers.");
}

// Build customer information from orders
function processOrders(snapshot) {

    const customers = new Map();

    snapshot.forEach(child => {
        const order = child.val();

        if (!order || !order.userId) return;

        const uid = order.userId;

        if (!customers.has(uid)) {
            customers.set(uid, {
                email: order.userEmail || "Unknown",
                role: "Customer",
                orders: 0,
                spending: 0,
                hasPaidOrder: false
            });
        }

        const customer = customers.get(uid);

        customer.orders++;

        if (order.userEmail) {
            customer.email = order.userEmail;
        }

        if (order.status === "Paid") {
            customer.hasPaidOrder = true;

            const total = Number(order.total);

            if (Number.isFinite(total) && total >= 0) {
                customer.spending += total;
            }
        }
    });

    allCustomers = Array.from(customers.values());

    // Update statistics
    totalCustomers.textContent = allCustomers.length;

    payingCustomers.textContent = allCustomers.filter(
        customer => customer.hasPaidOrder
    ).length;

    usersError.classList.add("d-none");

    displayCustomers();
}

// Display customers with search
function displayCustomers() {

    usersList.replaceChildren();

    const search = searchUsers.value.toLowerCase().trim();

    const filteredCustomers = allCustomers.filter(customer =>
        customer.email.toLowerCase().includes(search)
    );

    if (filteredCustomers.length === 0) {
        showMessage(
            allCustomers.length === 0
                ? "No customers with orders yet."
                : "No matching customers found."
        );
        return;
    }

    filteredCustomers.forEach(customer => {

        const row = usersList.insertRow();

        // Email
        row.insertCell().textContent = customer.email;

        // Role
        const roleCell = row.insertCell();
        const badge = document.createElement("span");

        badge.className = "badge";
        badge.style.backgroundColor = "#183E33";
        badge.textContent = customer.role;

        roleCell.appendChild(badge);

        // Total orders
        row.insertCell().textContent = customer.orders;

        // Spending from Paid orders
        row.insertCell().textContent =
            "$" + customer.spending.toFixed(2);
    });
}

// Search by customer email
searchUsers.addEventListener("input", displayCustomers);

// Wait for Firebase Authentication
onAuthStateChanged(auth, user => {

    // Stop previous listener
    if (stopListening) {
        stopListening();
        stopListening = null;
    }

    if (!user) {
        allCustomers = [];
        totalCustomers.textContent = "0";
        payingCustomers.textContent = "0";
        showMessage("Please log in to view customers.");
        return;
    }

    // Read orders from Firebase
    stopListening = onValue(
        ordersRef,
        processOrders,
        error => {
            showError("Error loading customers: " + error.message);
        }
    );
});
