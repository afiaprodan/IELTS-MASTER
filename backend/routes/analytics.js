const router = require("express").Router();
const AnalyticsController = require("../controllers/AnalyticsController");

const controller = new AnalyticsController();

router.get("/", controller.overview);

module.exports = router;
