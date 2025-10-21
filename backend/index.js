require("dotenv").config();
require("express-async-errors");
const express = require("express");
const cors = require("cors");
const path = require("path");
const Database = require("./configs/database");
const AuthMiddleware = require("./middlewares/AuthMiddleware");
const HttpError = require("./utils/HttpError");

const app = express();

app.use(
  cors({
    origin: "*",
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const authMiddleware = new AuthMiddleware();

app.use("/api/auth", require("./routes/auth"));
app.use("/api/user", authMiddleware.validate, require("./routes/user"));
app.use("/api/admin", authMiddleware.validateAdmin, require("./routes/admin"));
app.use("/api/todo", authMiddleware.validate, require("./routes/todo"));
app.use("/api/modules", authMiddleware.validate, require("./routes/modules"));
app.use("/api/grammar", require("./routes/grammar"));
app.use("/api/practice", require("./routes/practice"));
app.use("/api/subscription", require("./routes/subscription"));
app.use(
  "/api/test-history",
  authMiddleware.validate,
  require("./routes/testHistory")
);
app.use(
  "/api/analytics",
  authMiddleware.validate,
  require("./routes/analytics")
);

app.use(HttpError.errorHandler);

app.listen(process.env.PORT || 4400, Database.initialize);
