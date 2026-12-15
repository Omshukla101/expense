const { Cashfree, CFEnvironment } = require("cashfree-pg");

const cashfree = new Cashfree(
    CFEnvironment.SANDBOX,
    process.env.CASHFREE_CLIENT_ID,
    process.env.CASHFREE_CLIENT_SECRET
);

async function createOrder(orderId, customerId) {
    const request = {
        order_amount: 1.00,
        order_currency: "INR",
        order_id: orderId,
        customer_details: {
            customer_id: customerId,
            customer_phone: "9876543210"
        },
        order_meta: {
            return_url:
                "https://www.cashfree.com/devstudio/preview/pg/web/checkout?order_id={order_id}"
        }
    };

    const response = await cashfree.PGCreateOrder(request);
    return response.data;
}

module.exports = {
    cashfree,
    createOrder
};