const router = require("express").Router();
const ModuleController = require("../controllers/ModuleController");
const AuthMiddleware = require("../middlewares/AuthMiddleware");

const controller = new ModuleController();
const auth = new AuthMiddleware();

router.get("/", auth.validate, controller.list);

module.exports = router;
