const mongoose = require("mongoose");

class Database {
    static initialize() {
        mongoose
            .connect(process.env.MONGO_URL)
            .then(() => {
                console.log("Server & Database");
            })
            .catch(() => {
                console.log("Problem with database connection");
                process.exit(1);
            });
    }
}

module.exports = Database;
