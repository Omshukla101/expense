
const { randomUUID } = require("crypto");

const {
    createOrder: createCashfreeOrder,
    fetchOrder: fetchCashfreeOrder,
    PREMIUM_AMOUNT
} = require("../services/cashfreeService");

const User = require("../utils/userutil");

exports.createOrder = async (req, res) => {
    try {
        if (!req.user?.id) {
            return res.status(401).json({
                message: "Please login first"
            });
        }

        const orderId = `order_${randomUUID()}`;
        const customerId = `user_${req.user.id}`;

        const orderData = await createCashfreeOrder(
            orderId,
            customerId
        );

        return res.status(200).json({
            message: "Order created successfully",
            orderId: orderData.order_id,
            paymentSessionId: orderData.payment_session_id
        });

    } catch (error) {
        console.error("Cashfree Error:",
            error.response?.data || error.message
        );

        return res.status(500).json({
            message: "Payment order creation failed"
        });
    }
};


// VERIFY PAYMENT
exports.verifyPayment = async (req, res) => {
    try {
        const { orderId } = req.body;

        if (!orderId) {
            return res.status(400).json({
                message: "Order ID is required"
            });
        }

        // Fetch order directly from Cashfree
        const orderData = await fetchCashfreeOrder(orderId);

        // Check order ownership
        const expectedCustomerId = `user_${req.user.id}`;

        if (
            orderData.order_id !== orderId ||
            orderData.customer_details?.customer_id !== expectedCustomerId
        ) {
            return res.status(403).json({
                message: "Invalid payment order"
            });
        }

        // Verify amount and currency
        if (
            Number(orderData.order_amount) !== PREMIUM_AMOUNT ||
            orderData.order_currency !== "INR"
        ) {
            return res.status(400).json({
                message: "Invalid payment amount"
            });
        }

        // Check actual payment status
        if (orderData.order_status !== "PAID") {
            return res.status(400).json({
                message: "Payment is not successful",
                paymentStatus: orderData.order_status
            });
        }

        // Activate premium only after verification
        await User.update(
            { isPremium: true },
            {
                where: { id: req.user.id }
            }
        );

        return res.status(200).json({
            success: true,
            isPremium: true,
            message: "Payment verified. You are now a Premium User!"
        });

    } catch (error) {
        console.error("Payment Verification Error:",
            error.response?.data || error.message
        );

        return res.status(500).json({
            message: "Payment verification failed"
        });
    }
};
