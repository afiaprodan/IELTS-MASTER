const router = require("express").Router();
const GrammarController = require("../controllers/GrammarController");
const AuthMiddleware = require("../middlewares/AuthMiddleware");

const grammarController = new GrammarController();
const auth = new AuthMiddleware();

router.get("/", grammarController.getQuestions);
router.get("/all", auth.validateAdmin, grammarController.list);
router.post("/", auth.validateAdmin, grammarController.create);
router.put("/:id", auth.validateAdmin, grammarController.update);
router.delete("/:id", auth.validateAdmin, grammarController.delete);

module.exports = router;
