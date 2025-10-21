const TestHistoryModel = require("../models/TestHistoryModel");

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

class ModuleController {
  async list(req, res) {
    const userId = req.user.id;
    const tests = await TestHistoryModel.find({ user: userId }).sort({
      createdAt: 1,
    });
    const modules = [
      "listening",
      "reading",
      "writing",
      "speaking",
      // "grammar"
    ];
    const colorMap = {
      listening: "bg-blue-500",
      reading: "bg-green-500",
      writing: "bg-purple-500",
      speaking: "bg-orange-500",
      // grammar: "bg-red-500",
    };
    const hrefMap = {
      listening: "/practice/listening",
      reading: "/practice/reading",
      writing: "/practice/writing",
      speaking: "/practice/speaking",
      // grammar: "/grammar",
    };
    const iconMap = {
      listening: "Headphones",
      reading: "BookOpen",
      writing: "PenTool",
      speaking: "Mic",
      // grammar: "ListChecks",
    };
    const result = modules.map((m) => {
      const moduleTests = tests.filter((t) => typeof t[m] === "number");
      const lastScore = moduleTests.length
        ? moduleTests[moduleTests.length - 1][m]
        : 0;
      return {
        name: capitalize(m),
        lastScore,
        testsCompleted: moduleTests.length,
        color: colorMap[m],
        href: hrefMap[m],
        icon: iconMap[m],
      };
    });
    res.status(200).send(result);
  }
}

module.exports = ModuleController;
