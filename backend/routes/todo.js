const router = require("express").Router();
const TodoController = require("../controllers/TodoController");

const todoController = new TodoController();

router.get("/", todoController.getTodos);
router.post("/", todoController.createTodo);
router.put("/:id", todoController.updateTodo);
router.delete("/:id", todoController.deleteTodo);

module.exports = router;
