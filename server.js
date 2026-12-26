const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "",
    database: "CRUD Task"
});
db.connect((error)=>{if(error) {
    console.log("error connected to database:",error);
} else {
    console.log("connected to mysql");
}
});


app.listen(3000,() => {
    console.log("Server running on http://localhost:3000");
});

app.post("/register",(req,res) => {
    const { FIRSTNAME,LASTNAME,email,password } = req.body;
    const insql="INSERT INTO users (FIRSTNAME,LASTNAME,email,password) VALUES (?,?,?,?)";

    db.query(insql,[FIRSTNAME,LASTNAME,email,password],(error,result)=>{
        if(error) {
        console.error("database error:",error);
        return res.status(500).json({message:"database error"})
        }
        res.json({message: user registrated successfully" });
    });
});