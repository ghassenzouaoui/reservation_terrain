 document.getElementById("togglePassword").addEventListener("click", function() {
  const passwordField = document.getElementById("password");
  const eyeOpen = document.getElementById("eyeOpen");
  const eyeClosed = document.getElementById("eyeClosed");

  if (passwordField.type === "password") {
    passwordField.type = "text";    // Affiche le mot de passe
    eyeOpen.style.display = "none";
    eyeClosed.style.display = "block";
  } else {
    passwordField.type = "password"; // Masque le mot de passe
    eyeOpen.style.display = "block";
    eyeClosed.style.display = "none";
  }
});