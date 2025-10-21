const TestHistoryModel = require("../models/TestHistoryModel");
const Validators = require("../utils/Validators");
const HttpError = require("../utils/HttpError");

class TestHistoryController {
  async list(req, res) {
    const { type = "all", search = "", sortBy = "date" } = req.query;
    const filter = { user: req.user.id };
    if (type !== "all") {
      filter.type = new RegExp(type, "i");
    }
    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [{ type: regex }, { testTitle: regex }];
    }
    let sort = { createdAt: -1 };
    if (sortBy === "score") sort = { overall: -1 };
    if (sortBy === "type") sort = { type: 1 };
    const items = await TestHistoryModel.find(filter).sort(sort);
    res.status(200).send(items);
  }

  async create(req, res) {
    const value = await Validators.createTestHistory.validateAsync(req.body);
    const item = await TestHistoryModel.create({ ...value, user: req.user.id });
    res.status(201).send(item);
  }

  async detail(req, res) {
    const { id } = req.params;
    const item = await TestHistoryModel.findOne({ _id: id, user: req.user.id });
    if (!item) throw new HttpError("Test not found", 404);
    res.status(200).send(item);
  }
}

module.exports = TestHistoryController;
