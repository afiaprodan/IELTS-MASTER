const router = require("express").Router();
const AuthMiddleware = require("../middlewares/AuthMiddleware");
const UserModel = require("../models/UserModel");

const auth = new AuthMiddleware();

// initiate payment using SSLCommerz
router.post("/initiate", auth.validate, async (req, res) => {
  const user = req.user;
  const currency = req.body.currency || "BDT";
  const amount = req.body.amount || (currency === "BDT" ? 500 : 5);

  // Dynamically get base URL from request
  const baseUrl = `${req.protocol}://${req.get("host")}`;

  console.log(user, "Test");

  const data = {
    store_id: process.env.SSL_STORE_ID || "",
    store_passwd: process.env.SSL_STORE_PASS || "",
    total_amount: amount,
    currency,

    tran_id: `sub_${Date.now()}`,
    success_url: `${baseUrl}/api/subscription/success`,
    fail_url: `${baseUrl}/api/subscription/payment/fail`,
    cancel_url: `${baseUrl}/api/subscription/payment/cancel`,
    product_name: "Pro Subscription",
    product_category: "subscription",
    product_profile: "non-physical-goods",
    cus_name: `${user.firstName} ${user.lastName}`,
    cus_email: user.email,
    cus_phone: user.phone || "0000000000",
    value_a: user.id,
  };

  try {
    const response = await fetch(
      "https://sandbox.sslcommerz.com/gwprocess/v3/api.php",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(data),
      }
    );
    const result = await response.json();
    res.status(200).send(result);
  } catch (e) {
    console.error(e);
    res.status(500).send({ message: "Payment initiation failed" });
  }
});

// SSLCommerz success callback
router.post("/success", async (req, res) => {
  try {
    const userId = req.body.value_a;
    if (userId) {
      const expiry = new Date();
      expiry.setMonth(expiry.getMonth() + 1);
      await UserModel.findByIdAndUpdate(userId, {
        subscription: "pro",
        subscriptionExpiresAt: expiry,
      });
    }
  } catch (e) {
    console.error(e);
  }
  res.redirect(
    (process.env.CLIENT_URL || "http://localhost:3000") + "/payment/success"
  );
});

router.post("/payment/fail", (req, res) => {
  res.redirect(
    (process.env.CLIENT_URL || "http://localhost:3000") + "/payment/failed"
  );
});

router.post("/payment/cancel", (req, res) => {
  res.redirect(
    (process.env.CLIENT_URL || "http://localhost:3000") + "/payment/failed"
  );
});

router.post("/cancel", auth.validate, async (req, res) => {
  try {
    await UserModel.findByIdAndUpdate(req.user.id, {
      subscription: "free",
      subscriptionExpiresAt: null,
    });
    res.status(200).send({ message: "Subscription cancelled" });
  } catch (e) {
    console.error(e);
    res.status(500).send({ message: "Unable to cancel subscription" });
  }
});

module.exports = router;
