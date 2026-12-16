
const { Cashfree, CFEnvironment } = require("cashfree-pg");

const cashfree = new Cashfree(
    CFEnvironment.SANDBOX,
    process.env.CASHFREE_CLIENT_ID,
    process.env.CASHFREE_CLIENT_SECRET
);

// Testing amount: ₹1
const PREMIUM_AMOUNT = 1.00;

async function createOrder(orderId, customerId) {
    const request = {
        order_amount: PREMIUM_AMOUNT,
        order_currency: "INR",
        order_id: orderId,

        customer_details: {
            customer_id: customerId,
            customer_phone: "9876543210"
        },

        order_meta: {
            return_url:
                process.env.CASHFREE_RETURN_URL ||
                "http://localhost:3000/dashboard.html?order_id={order_id}"
        }
    };

    const response = await cashfree.PGCreateOrder(request);

    return response.data;
}

// Fetch actual payment order status from Cashfree
async function fetchOrder(orderId) {
    const response = await cashfree.PGFetchOrder(orderId);

    return response.data;
}

module.exports = {
    cashfree,
    createOrder,
    fetchOrder,
    PREMIUM_AMOUNT
};
