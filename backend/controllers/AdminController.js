const UserModel = require("../models/UserModel");
const TestHistoryModel = require("../models/TestHistoryModel");
const PracticeModel = require("../models/PracticeModel");
const GrammarQuestionModel = require("../models/GrammarQuestionModel");
const HttpError = require("../utils/HttpError");

class AdminController {
  async getStats(req, res) {
    const [totalUsers, activeUsers, histories] = await Promise.all([
      UserModel.countDocuments(),
      UserModel.countDocuments({ status: "active" }),
      TestHistoryModel.find({}, "overall"),
    ]);

    const totalOverall = histories.reduce(
      (sum, h) => sum + (typeof h.overall === "number" ? h.overall : 0),
      0
    );
    const historyCount = histories.length;
    const averageBandScore = historyCount ? totalOverall / historyCount : 0;

    res.status(200).send({ totalUsers, activeUsers, averageBandScore });
  }

  async getTestCounts(req, res) {
    const modules = ["listening", "reading", "writing", "speaking"];
    const counts = await Promise.all(
      modules.map((m) => PracticeModel.countDocuments({ module: m }))
    );
    const grammarCount = await GrammarQuestionModel.countDocuments();
    const result = modules.reduce(
      (acc, m, i) => ({ ...acc, [m]: counts[i] }),
      { grammar: grammarCount }
    );
    res.status(200).send(result);
  }

  async getUsers(req, res) {
    const users = await UserModel.find()
      .select("-password")
      .populate("testHistories")
      .lean();

    const enriched = users.map((u) => {
      const tests = (u.testHistories || []).sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );

      const progress = ["listening", "reading", "writing", "speaking"].reduce(
        (acc, key) => {
          const scores = tests
            .map((t) => t[key])
            .filter((s) => typeof s === "number");
          acc[key] =
            scores.length > 0
              ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
              : 0;
          return acc;
        },
        {}
      );

      const testsCompleted = tests.length;
      const totalSeconds = tests.reduce((acc, t) => {
        const secs = Number(t.duration);
        return acc + (isNaN(secs) ? 0 : secs);
      }, 0);
      const studyHours = Number((totalSeconds / 3600).toFixed(1));
      const currentBand = testsCompleted
        ? tests[testsCompleted - 1].overall
        : 0;

      return {
        ...u,
        progress,
        testsCompleted,
        studyHours,
        currentBand,
      };
    });

    res.status(200).send(enriched);
  }

  async getUser(req, res) {
    const { id } = req.params;
    const user = await UserModel.findById(id).select("-password");
    if (!user) throw new HttpError("User not found");

    const history = await TestHistoryModel.find({ user: id }).sort({
      createdAt: -1,
    });
    const progress = ["listening", "reading", "writing", "speaking"].reduce(
      (acc, key) => {
        const scores = history
          .map((h) => h[key])
          .filter((s) => typeof s === "number");
        acc[key] =
          scores.length > 0
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : 0;
        return acc;
      },
      {}
    );

    res
      .status(200)
      .send({ ...user.toObject(), progress, testHistory: history });
  }

  async deleteUser(req, res) {
    const { id } = req.params;
    const user = await UserModel.findByIdAndDelete(id);
    if (!user) throw new HttpError("User not found");
    res.status(200).send({ message: "User deleted" });
  }
}

module.exports = AdminController;
