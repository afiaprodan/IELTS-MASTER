const UserModel = require("../models/UserModel");
const Validators = require("../utils/Validators");
const HttpError = require("../utils/HttpError");

class TodoController {
  async getTodos(req, res) {
    const id = req.user?.id;
    const user = await UserModel.findById(id, "todos");
    if (!user) throw HttpError("User not found");
    res.status(200).send(user.todos);
  }

  async createTodo(req, res) {
    const id = req.user?.id;
    const value = await Validators.createTodo.validateAsync(req.body);
    const user = await UserModel.findById(id);
    if (!user) throw HttpError("User not found");
    user.todos.push(value);
    await user.save();
    const todo = user.todos[user.todos.length - 1];
    res.status(201).send(todo);
  }

  async updateTodo(req, res) {
    const id = req.user?.id;
    const todoId = req.params.id;
    const value = await Validators.updateTodo.validateAsync(req.body);
    const user = await UserModel.findOne({ _id: id, "todos._id": todoId });
    if (!user) throw HttpError("Todo not found");

    const update = {};
    if (value.text !== undefined) update["todos.$.text"] = value.text;
    if (value.completed !== undefined) update["todos.$.completed"] = value.completed;
    if (value.priority !== undefined) update["todos.$.priority"] = value.priority;

    await UserModel.updateOne({ _id: id, "todos._id": todoId }, { $set: update });
    const updated = await UserModel.findOne(
      { _id: id, "todos._id": todoId },
      { "todos.$": 1 }
    );
    res.status(200).send(updated.todos[0]);
  }

  async deleteTodo(req, res) {
    const id = req.user?.id;
    const todoId = req.params.id;
    await UserModel.updateOne({ _id: id }, { $pull: { todos: { _id: todoId } } });
    res.status(200).send({ message: "Todo deleted" });
  }
}

module.exports = TodoController;
