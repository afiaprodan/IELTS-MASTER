const GrammarQuestionModel = require("../models/GrammarQuestionModel");
const HttpError = require("../utils/HttpError");
const Validators = require("../utils/Validators");

class GrammarController {
  async getQuestions(req, res) {
    const count = Number.parseInt(req.query.count) || 10;
    const questions = await GrammarQuestionModel.aggregate([
      { $sample: { size: count } },
    ]);
    res.status(200).send(questions);
  }

  async list(req, res) {
    const questions = await GrammarQuestionModel.find();
    res.status(200).send(questions);
  }

  async create(req, res) {
    const value = await Validators.createGrammarQuestion.validateAsync(req.body);
    if (value.correct >= value.options.length) {
      throw new HttpError("Correct option index out of range", 400);
    }
    const created = await GrammarQuestionModel.create(value);
    res.status(201).send(created);
  }

  async update(req, res) {
    const { id } = req.params;
    if (!id) throw new HttpError("Invalid id", 400);
    const value = await Validators.updateGrammarQuestion.validateAsync(req.body);
    const existing = await GrammarQuestionModel.findById(id);
    if (!existing) throw new HttpError("Question not found", 404);
    const mergedOptions = value.options || existing.options;
    const mergedCorrect = value.correct !== undefined ? value.correct : existing.correct;
    if (mergedCorrect >= mergedOptions.length) {
      throw new HttpError("Correct option index out of range", 400);
    }
    const updated = await GrammarQuestionModel.findByIdAndUpdate(id, value, { new: true });
    res.status(200).send(updated);
  }

  async delete(req, res) {
    const { id } = req.params;
    const deleted = await GrammarQuestionModel.findByIdAndDelete(id);
    if (!deleted) throw new HttpError("Question not found", 404);
    res.status(200).send({ message: "Question deleted" });
  }
}

module.exports = GrammarController;
