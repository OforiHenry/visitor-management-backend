require('dotenv').config(); // Load the variables
const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");




const app = express();
app.use(express.json());


app.use(cors());

/*
app.use(cors({
  //origin: process.env.ALLOWED_ORIGIN || "http://localhost:3000"
}));

*/

//Creating mysql connection
/*const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "root",
  database: "minidb"
});
*/
// Creating mysql connection using Environment Variables
const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_NAME || "minidb",
  port: process.env.DB_PORT || 3306 ,// MySQL default is 3306
  ssl: {
    // This allows the connection even if you don't have the CA certificate file
    rejectUnauthorized: false
  }
});

db.connect((err) => {
  if (err) {
    console.error("Database connection failed: " + err.stack);
    return;
  }
  console.log("Connected to database successfully.");
});


//Generate random code like RJ72
function generateVisitorCode() {
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const digits = Math.floor(10 + Math.random() * 90);
      const randomLetters = letters[Math.floor(Math.random() * letters.length)] +
                            letters[Math.floor(Math.random() * letters.length)];
      return randomLetters + digits;
}


//Creating an API
app.get("/", (req, res) => {
  //res.json('Hello, Backend working!!');
  const sql = "SELECT * FROM visitors";
  db.query(sql, (err, data) => {
    if (err) return res.json('Error');
    return res.json(data);
  });
})

app.post('/create', (req, res) => {
  const { name, whom_visiting, phone_number, address } = req.body;
  const visitor_code = generateVisitorCode();

  //Current date and time
  const now = new Date();


  // Date: YYYY-MM-DD
  const visit_date = now.toISOString().split('T')[0];

  // Time: HH:mm:ss (24-hour format)
  const time_in = now.toTimeString().split(' ')[0];


  const sql = `
    INSERT INTO visitors (name, whom_visiting, visit_date,time_in, phone_number, address, visitor_code)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  
   db.query(sql, [ name, whom_visiting, visit_date, time_in, phone_number, address, visitor_code], (err, result)  => {
     if (err) {
      console.log(err);
      return res.status(500).send('Error');
    } 
    return res.json({success: true, code: visitor_code, visit_date, time_in});
  });

})

/*

app.put('/signout/:code', (req, res) => {
    const { code } = req.params;

    const now = new Date();

    // date and time
    const signout_date = now.toISOString().split('T')[0];       // YYYY-MM-DD
    const time_out = now.toTimeString().split(' ')  [0];  

    const sql = `UPDATE visitors SET time_out = ?, signout_date = ?  WHERE visitor_code = ?`;

    db.query(sql, [time_out, signout_date, code], (err, result) => {
      if (err) {
        console.log(err);
        return res.status(500).send('Error');
      }
      if(result.affectedRows === 0) {
        return res.status(404).send("Visitor not found");
      } 
      res.json( {success: true, message: 'Visitor signed out successfully', time_out, signout_date});
    });
});
*/

app.put('/signout/:phone_number', (req, res) => {
  const { phone_number } = req.params;

  const now = new Date();
  const signout_date = now.toISOString().split('T')[0];  // YYYY-MM-DD
  const time_out = now.toTimeString().split(' ')[0];     // HH:mm:ss

  // First get the visitor details
  const getVisitorSql = `
    SELECT name, time_in 
    FROM visitors 
    WHERE phone_number = ? AND time_out IS NULL
  `;

  db.query(getVisitorSql, [phone_number], (err, visitors) => {
    if (err) {
      console.error("Error finding visitor:", err);
      return res.status(500).send('Error finding visitor');
    }

    if (visitors.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No active visitor found with this phone number"
      });
    }

    const visitor = visitors[0];

    // Then update the record
    const updateSql = `
      UPDATE visitors 
      SET time_out = ?, signout_date = ?
      WHERE phone_number = ? AND time_out IS NULL
    `;

    db.query(updateSql, [time_out, signout_date, phone_number], (err, result) => {
      if (err) {
        console.error("Error signing out visitor:", err);
        return res.status(500).send('Error signing out visitor');
      }

      res.json({
        success: true,
        message: 'Visitor signed out successfully',
        name: visitor.name,
        time_in: visitor.time_in,
        time_out,
        signout_date,
        phone_number
      });
    });
  });
});




const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Listening to the server ${PORT}`);
});

