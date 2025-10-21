const router = require("express").Router();
const TestHistoryController = require("../controllers/TestHistoryController");

const controller = new TestHistoryController();

router.get("/", controller.list);
router.post("/", controller.create);
router.get("/:id", controller.detail);

module.exports = router;
