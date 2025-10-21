const router = require("express").Router();
const UserController = require("../controllers/UserController");
const multer = require("multer");

const upload = multer();

const userController = new UserController();

router.get("/", userController.getUser);

router.put("/", userController.updateUser);

router.put("/password", userController.updatePassword);

router.post("/avatar", upload.single("avatar"), userController.updateAvatar);

module.exports = router;
