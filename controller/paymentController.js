const { randomUUID } = require("crypto");
const { createOrder: createCashfreeOrder } = require("../services/cashfreeService");

exports.createOrder = async (req, res) => {
    try {
        if (!process.env.CASHFREE_CLIENT_ID || !process.env.CASHFREE_CLIENT_SECRET) {
            return res.status(500).json({
                message: "Payment gateway credentials not configured"
            });
        }

        const orderId = `order_${randomUUID()}`;
        const customerId = `user_${req.user.id}`;

        const orderData = await createCashfreeOrder(orderId, customerId);

        return res.status(200).json({
            message: "Order created successfully",
            orderId: orderData.order_id,
            paymentSessionId: orderData.payment_session_id
        });

    } catch (error) {
        console.error(
            "Cashfree Error:",
            error.response?.data || error.message
        );

        return res.status(500).json({
            message: "Payment order creation failed"
        });
    }
};
