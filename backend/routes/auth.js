const router = require("express").Router();

const AuthController = require("../controllers/AuthController.js");

const authController = new AuthController();

router.post("/signup", authController.signup);

router.post("/login", authController.login);

router.post("/login/admin", authController.loginAdmin);

router.get("/verify-email/:token", authController.verifyEmail);

router.post("/forgot-password", authController.forgotPassword);

router.post("/reset-password", authController.resetPassword);

module.exports = router;
