// Burger menu toggle
const burger = document.getElementById("burger");
const nav = document.getElementById("nav-links");

burger.addEventListener("click", () => {
  nav.classList.toggle("nav-active");
  burger.classList.toggle("toggle"); // transforme burger en croix
});

// Reservation
const form = document.getElementById("reservationForm");
const resultDiv = document.getElementById("result");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  // Récupérer le token depuis localStorage
  const token = localStorage.getItem("token");
  if (!token) {
    resultDiv.innerHTML = `<p style="color:red">⚠️ Vous devez être connecté pour réserver</p>`;
    return;
  }

  // Préparer les données de réservation
  const data = {
    nomTerrain: document.getElementById("nomTerrain").value,
    date: document.getElementById("date").value,
    time: document.getElementById("time").value,
    duree: document.getElementById("duree").value,
  };

  // Vérification rapide côté front
  if (!data.nomTerrain || !data.date || !data.time || !data.duree) {
    resultDiv.innerHTML = `<p style="color:red">⚠️ Tous les champs sont obligatoires</p>`;
    return;
  }

  try {
    const res = await fetch("http://localhost:5000/reservations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + token,
      },
      body: JSON.stringify(data),
    });

    const response = await res.json();

    if (res.ok) {
      resultDiv.innerHTML = `<p style="color:green">${response.message}</p>`;
      form.reset(); // vider le formulaire après succès
    } else {
      resultDiv.innerHTML = `<p style="color:red">${response.error}</p>`;
    }
  } catch (err) {
    console.error("Erreur fetch :", err);
    resultDiv.innerHTML = `<p style="color:red">⚠️ Erreur serveur</p>`;
  }
});
