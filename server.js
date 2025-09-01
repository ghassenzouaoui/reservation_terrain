// === Dépendances & App ===
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Pool } = require("pg");

const app = express();
app.use(cors());
app.use(express.json()); // Parser JSON

// === Config JWT ===
const SECRET = process.env.JWT_SECRET || "secret123"; // ⚠️ change en production

// === Connexion PostgreSQL ===
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "reservation",
  password: "ghassen",
  port: 5432,
});

// === Middleware d'authentification ===
function authMiddleware(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return res.status(401).json({ error: "Accès refusé" });

  const token = authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Token manquant" });

  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded; // { id: ... }
    next();
  } catch (err) {
    return res.status(403).json({ error: "Token invalide" });
  }
}

// === Routes ===

// Test serveur
app.get("/", (req, res) => res.send("Serveur Node.js fonctionne ✅"));

// === Authentification ===

// Inscription
app.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email et mot de passe sont requis" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (name, email, password, phone) VALUES ($1, $2, $3, $4)",
      [name || null, email, hashedPassword, phone || null]
    );

    res.status(201).json({ message: "Utilisateur créé avec succès" });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Email déjà utilisé" });
    console.error("❌ Erreur signup:", e);
    res.status(400).json({ error: "Erreur lors de l'inscription" });
  }
});

// Connexion
app.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];
    if (!user) return res.status(400).json({ error: "Email ou mot de passe incorrect" });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ error: "Email ou mot de passe incorrect" });

    const token = jwt.sign({ id: user.id }, SECRET, { expiresIn: "1h" });
    res.json({ token });
  } catch (e) {
    console.error("❌ Erreur login:", e);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Profil (protégé)
app.get("/user/profile", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT name, email, phone FROM users WHERE id = $1",
      [req.user.id]
    );
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: "Utilisateur non trouvé" });
    res.json(user);
  } catch (e) {
    console.error("❌ Erreur profile:", e);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Supprimer compte (protégé)
app.delete("/user/delete", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM users WHERE id = $1 RETURNING id",
      [req.user.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Utilisateur non trouvé" });
    res.json({ message: "Compte supprimé avec succès" });
  } catch (e) {
    console.error("❌ Erreur suppression:", e);
    res.status(500).json({ error: "Erreur lors de la suppression du compte" });
  }
});

// === Clubs / Terrains ===

// Ajouter un club
app.post("/clubs/add", async (req, res) => {
  try {
    const { name, location, type, capacity, photo } = req.body;
    if (!name || !location || !type || !capacity)
      return res.status(400).json({ error: "Tous les champs sauf photo sont requis." });

    const result = await pool.query(
      "INSERT INTO clubs (name, location, type, capacity, photo) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [name, location, type, capacity, photo || null]
    );

    res.status(201).json({ message: "Club ajouté avec succès !", club: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur lors de l'ajout du club." });
  }
});

// Lister tous les clubs
app.get("/clubs", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM clubs ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur lors de la récupération des clubs." });
  }
});

// Récupérer tous les clubs d'un type spécifique
app.get("/clubs/type/:type", async (req, res) => {
  const { type } = req.params;
  try {
    const result = await pool.query(
      "SELECT * FROM clubs WHERE type = $1 ORDER BY created_at DESC",
      [type]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur lors de la récupération des clubs." });
  }
});
// === Réservations ===
// === Réservations ===
app.post("/reservations", authMiddleware, async (req, res) => {
  try {
    console.log("👉 Body reçu :", req.body);
    console.log("Utilisateur :", req.user);

    const { nomTerrain, date, time, duree } = req.body;

    if (!nomTerrain || !date || !time || !duree) {
      return res.status(400).json({ error: "⚠️ Champs manquants." });
    }

    // 1️⃣ Vérifier que le terrain existe
    const clubResult = await pool.query(
      "SELECT * FROM clubs WHERE name = $1",
      [nomTerrain]
    );

    if (clubResult.rows.length === 0) {
      return res.status(404).json({ error: "❌ Ce terrain n’existe pas." });
    }

    const club = clubResult.rows[0];

    // 2️⃣ Calcul heure début / fin correctement
    const [h, m] = time.split(":").map(Number);
    const heureDebut = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:00`;

    const dureeHeures = Math.floor(parseFloat(duree));
    const dureeMinutes = Math.round((parseFloat(duree) - dureeHeures) * 60);

    let finH = h + dureeHeures;
    let finM = m + dureeMinutes;
    if (finM >= 60) { 
      finH += Math.floor(finM / 60); 
      finM = finM % 60; 
    }

    const heureFin = `${String(finH).padStart(2,'0')}:${String(finM).padStart(2,'0')}:00`;

    // 3️⃣ Vérifier disponibilité
    const check = await pool.query(
      `SELECT * FROM reservations 
       WHERE club_id = $1 
       AND date_reservation = $2 
       AND (
          (heure_debut <= $3 AND heure_fin > $3) OR
          (heure_debut < $4 AND heure_fin >= $4)
       )`,
      [club.id, date, heureDebut, heureFin]
    );

    if (check.rows.length > 0) {
      return res.status(400).json({ error: "⛔ Ce créneau est déjà réservé." });
    }

    // 4️⃣ Insérer réservation
    await pool.query(
      `INSERT INTO reservations 
       (user_id, club_id, date_reservation, heure_debut, heure_fin, duree, status) 
       VALUES ($1,$2,$3,$4,$5,$6,'confirmée')`,
      [
        req.user.id,
        club.id,
        date,
        heureDebut,
        heureFin,
        parseFloat(duree)
      ]
    );

    res.json({ message: "✅ Réservation confirmée !" });

  } catch (err) {
    console.error("❌ Erreur réservation backend :", err.message);
    res.status(500).json({ error: "Erreur serveur lors de la réservation." });
  }
});

// === Détails d'un terrain + ses réservations ===
app.get("/clubs/:id/details", async (req, res) => {
  const { id } = req.params;
  try {
    // Récupérer les infos du club
    const clubResult = await pool.query(
      "SELECT id, name, location, capacity, photo, type FROM clubs WHERE id = $1",
      [id]
    );
    if (clubResult.rows.length === 0) {
      return res.status(404).json({ error: "Terrain non trouvé" });
    }

    const club = clubResult.rows[0];

    // Récupérer les réservations formatées
    const reservationsResult = await pool.query(
      `SELECT 
          id,
          user_id,
          TO_CHAR(date_reservation, 'YYYY-MM-DD') AS date,
          TO_CHAR(heure_debut, 'HH24:MI') AS start_time,
          TO_CHAR(heure_fin, 'HH24:MI') AS end_time,
          status
       FROM reservations
       WHERE club_id = $1
       ORDER BY date_reservation, heure_debut`,
      [id]
    );

    club.reservations = reservationsResult.rows;

    res.json(club);
  } catch (err) {
    console.error("❌ Erreur détails terrain:", err.message);
    res.status(500).json({ error: "Erreur serveur lors de la récupération du terrain." });
  }
});


// === Lancer le serveur ===
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`));


