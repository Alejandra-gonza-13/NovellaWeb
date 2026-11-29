import {
    ref,
    get
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

import {
    auth,
    db,
    onAuthStateChanged
} from "./firebase.js";

// Dashboard elements
const totalRevenue = document.getElementById("totalRevenue");
const totalBooks = document.getElementById("totalBooks");
const totalOrders = document.getElementById("totalOrders");
const totalCustomers = document.getElementById("totalCustomers");

const monthlySales = document.getElementById("monthlySales");
const bestSellingBooks = document.getElementById("bestSellingBooks");
const dashboardError = document.getElementById("dashboard-error");

// Display a message inside a table
function showMessage(table, message) {
    table.replaceChildren();

    const row = table.insertRow();
    const cell = row.insertCell();

    cell.colSpan = 2;
    cell.className = "text-center";
    cell.textContent = message;
}

// Display Firebase errors
function showError(message) {
    dashboardError.textContent = message;
    dashboardError.classList.remove("d-none");
}

// Calculate dashboard statistics
async function loadDashboard(user) {

    try {
        dashboardError.classList.add("d-none");

        // Load real orders and books
        const [ordersSnapshot, booksSnapshot] = await Promise.all([
            get(ref(db, "orders")),
            get(ref(db, "books"))
        ]);

        // Avoid displaying data after the user signs out
        if (auth.currentUser?.uid !== user.uid) return;

        const orders = ordersSnapshot.val() || {};
        const books = booksSnapshot.val() || {};

        const orderList = Object.values(orders);
        const bookList = Object.values(books);

        // Total Books
        totalBooks.textContent = bookList.length;

        // Total Orders
        totalOrders.textContent = orderList.length;

        // Unique customers with orders
        const customerIds = new Set();

        orderList.forEach(order => {
            if (order.userId) {
                customerIds.add(order.userId);
            }
        });

        totalCustomers.textContent = customerIds.size;

        // Calculate sales using Paid orders only
        const paidOrders = orderList.filter(
            order => order.status === "Paid"
        );

        let revenue = 0;

        const monthlyTotals = {};
        const bookSales = {};

        paidOrders.forEach(order => {

            const total = Number(order.total);

            if (Number.isFinite(total) && total >= 0) {
                revenue += total;
            }

            // Monthly Sales
            const timestamp = Number(order.date);

            if (Number.isFinite(timestamp) && timestamp > 0) {

                const date = new Date(timestamp);

                if (!Number.isNaN(date.getTime())) {

                    const month = date.toLocaleDateString(
                        "en-CA",
                        {
                            year: "numeric",
                            month: "long"
                        }
                    );

                    monthlyTotals[month] =
                        (monthlyTotals[month] || 0) +
                        (Number.isFinite(total) && total >= 0 ? total : 0);
                }
            }

            // Best-selling Books
            if (order.items) {

                Object.entries(order.items).forEach(([bookId, item]) => {

                    if (!bookSales[bookId]) {
                        bookSales[bookId] = {
                            title: item.title || books[bookId]?.title || "Unknown Book",
                            quantity: 0
                        };
                    }

                    const quantity = Number(item.quantity ?? 1);

                    bookSales[bookId].quantity +=
                        Number.isFinite(quantity) && quantity > 0
                            ? quantity
                            : 1;
                });
            }
        });

        // Total Revenue
        totalRevenue.textContent = "$" + revenue.toFixed(2);

        // Monthly Sales table
        monthlySales.replaceChildren();

        const months = Object.keys(monthlyTotals).sort().reverse();

        if (months.length === 0) {
            showMessage(monthlySales, "No sales yet.");
        } else {

            months.forEach(month => {
                const row = monthlySales.insertRow();

                row.insertCell().textContent = month;

                row.insertCell().textContent =
                    "$" + monthlyTotals[month].toFixed(2);
            });
        }

        // Best-selling Books table
        bestSellingBooks.replaceChildren();

        const bestSellers = Object.values(bookSales).sort(
            (a, b) => b.quantity - a.quantity
        );

        if (bestSellers.length === 0) {
            showMessage(bestSellingBooks, "No purchases yet.");
        } else {

            bestSellers.forEach(book => {
                const row = bestSellingBooks.insertRow();

                row.insertCell().textContent = book.title;
                row.insertCell().textContent = book.quantity;
            });
        }

    } catch (error) {
        if (auth.currentUser?.uid === user.uid) {
            showError("Error loading dashboard: " + error.message);
            showMessage(monthlySales, "Unable to load sales.");
            showMessage(bestSellingBooks, "Unable to load books.");
        }
    }
}

// Wait for Firebase Authentication
onAuthStateChanged(auth, user => {

    if (!user) {
        showError("Please log in to view the dashboard.");
        return;
    }

    loadDashboard(user);
});
