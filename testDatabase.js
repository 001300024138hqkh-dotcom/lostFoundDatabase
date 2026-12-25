const db = require("./database/database.js");

// Retrieve all records
const items = db.prepare("SELECT * FROM items").all();

// Display the number of records
console.log("Total records:", items.length);

// Display all records
console.table(items);