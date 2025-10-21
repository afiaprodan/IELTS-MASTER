const router = require("express").Router();
const PracticeController = require("../controllers/PracticeController");
const AuthMiddleware = require("../middlewares/AuthMiddleware");
const multer = require("multer");

const upload = multer({ storage: multer.memoryStorage() });

const practiceController = new PracticeController();
const auth = new AuthMiddleware();

router.get("/:module/random", auth.validate, practiceController.random);
router.post(
  "/:module/:id/submit",
  auth.validate,
  practiceController.submit
);
router.get("/:module", auth.validate, practiceController.list);
router.post(
  "/:module",
  auth.validateAdmin,
  upload.single("audio"),
  practiceController.create
);
router.put(
  "/:module/:id",
  auth.validateAdmin,
  upload.single("audio"),
  practiceController.update
);
router.delete("/:module/:id", auth.validateAdmin, practiceController.delete);

module.exports = router;
