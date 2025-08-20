//Créeation du fichier serveur
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.get('/', (req,res)=> res.send("Serveur Node.js fonctionne !"));

app.listen(5000, ()=> console.log("Serveur démarré sur http://localhost:5000"));
