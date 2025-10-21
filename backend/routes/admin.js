const router = require("express").Router();
const AdminController = require("../controllers/AdminController");

const adminController = new AdminController();

router.get("/stats", adminController.getStats);
router.get("/tests", adminController.getTestCounts);
router.get("/users", adminController.getUsers);
router.get("/users/:id", adminController.getUser);
router.delete("/users/:id", adminController.deleteUser);

module.exports = router;
