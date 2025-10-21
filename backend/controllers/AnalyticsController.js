const TestHistoryModel = require("../models/TestHistoryModel");
const UserModel = require("../models/UserModel");

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

class AnalyticsController {
  async overview(req, res) {
    const userId = req.user.id;
    const tests = await TestHistoryModel.find({ user: userId }).sort({ createdAt: 1 });
    const user = await UserModel.findById(userId);

    const overallStats = {
      currentBand: 0,
      targetBand: user?.targetBand ? Number(user.targetBand) : 0,
      testsCompleted: tests.length,
      studyHours: 0,
      studyStreak: 0,
      improvement: 0,
    };

    if (tests.length) {
      overallStats.currentBand = Number(tests[tests.length - 1].overall.toFixed(1));
      if (tests.length > 1) {
        overallStats.improvement = Number(
          (tests[tests.length - 1].overall - tests[tests.length - 2].overall).toFixed(1)
        );
      }
    }

    const totalSeconds = tests.reduce((acc, t) => {
      const secs = Number(t.duration);
      return acc + (isNaN(secs) ? 0 : secs);
    }, 0);
    overallStats.studyHours = Number((totalSeconds / 3600).toFixed(1));

    const dates = new Set(tests.map((t) => t.createdAt.toDateString()));
    const d = new Date();
    while (dates.has(d.toDateString())) {
      overallStats.studyStreak += 1;
      d.setDate(d.getDate() - 1);
    }

    const modules = ["listening", "reading", "writing", "speaking"];
    const colorMap = {
      listening: "bg-blue-500",
      reading: "bg-green-500",
      writing: "bg-purple-500",
      speaking: "bg-orange-500",
    };

    const modulePerformance = modules.map((m) => {
      const moduleTests = tests.filter((t) => typeof t[m] === "number");
      const currentScore = moduleTests.length
        ? moduleTests[moduleTests.length - 1][m]
        : 0;
      const previousScore = moduleTests.length > 1
        ? moduleTests[moduleTests.length - 2][m]
        : currentScore;
      const trend =
        currentScore > previousScore
          ? "up"
          : currentScore < previousScore
          ? "down"
          : "stable";
      return {
        module: capitalize(m),
        currentScore,
        previousScore,
        trend,
        progress: Number(((currentScore / 9) * 100).toFixed(0)),
        testsCompleted: moduleTests.length,
        averageTime: "-",
        color: colorMap[m],
      };
    });

    const testHistory = tests
      .slice(-5)
      .reverse()
      .map((t) => ({
        date: t.createdAt.toISOString().slice(0, 10),
        type: t.type,
        testTitle: t.testTitle,
        listening: t.listening ?? "-",
        reading: t.reading ?? "-",
        writing: t.writing ?? "-",
        speaking: t.speaking ?? "-",
        overall: t.overall,
      }));

    const suggestionMap = {
      Listening: "Practice active listening with diverse materials",
      Reading: "Improve skimming and scanning techniques",
      Writing: "Practice organizing ideas and using varied vocabulary",
      Speaking: "Practice speaking with partners and work on pronunciation",
    };

    const areasToImprove = modulePerformance
      .slice()
      .sort((a, b) => a.currentScore - b.currentScore)
      .map((m) => ({
        area: m.module,
        currentScore: m.currentScore,
        priority: m.currentScore < 6 ? "High" : m.currentScore < 7 ? "Medium" : "Low",
        suggestion: suggestionMap[m.module] || "",
      }));

    res.status(200).send({ overallStats, modulePerformance, testHistory, areasToImprove });
  }
}

module.exports = AnalyticsController;

