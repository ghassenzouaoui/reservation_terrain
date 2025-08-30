let allClubs = []; // On stocke tous les clubs ici pour filtrage

async function loadBasketClubs() {
  try {
    const response = await fetch("http://localhost:5000/clubs/type/basket");
    if (!response.ok) throw new Error(`Erreur HTTP: ${response.status}`);
    const clubs = await response.json();

    allClubs = clubs; // sauvegarde pour filtrer localement
    displayClubs(clubs);

  } catch (err) {
    console.error(err);
    document.getElementById("clubsContainer").innerHTML = "<p>⚠️ Erreur serveur ou endpoint non trouvé.</p>";
  }
}

function displayClubs(clubs) {
  const container = document.getElementById("clubsContainer");
  container.innerHTML = "";

  if (!clubs || clubs.length === 0) {
    container.innerHTML = "<p>Aucun club de basket trouvé pour ce lieu.</p>";
    return;
  }

  clubs.forEach(club => {
    const div = document.createElement("div");
    div.className = "terrain";
    div.innerHTML = `
      <img src="${club.photo || './img/basket.jpg'}" alt="${club.name}">
      <div class="terrain-content">
        <h2>${club.name}</h2>
        <p>${club.location} - Capacité: ${club.capacity}</p>
      </div>
    `;
    container.appendChild(div);
  });
}

// Filtrage par lieu
document.getElementById("filterBtn").addEventListener("click", () => {
  const filterValue = document.getElementById("filterInput").value.toLowerCase();
  const filteredClubs = allClubs.filter(club => club.location.toLowerCase().includes(filterValue));
  displayClubs(filteredClubs);
});

// Chargement initial
loadBasketClubs();
