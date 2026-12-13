async function initializeApp() {
  try {
    console.log("OH TECH ERP Starting...");

    if (!isLoggedIn()) {
      renderLogin();
      return;
    }

    if (typeof refreshMenuByRole === "function") {
      refreshMenuByRole();
    }

    showPage("dashboard");

    console.log("Application Ready");
  } catch (err) {
    console.error("Initialization Error:", err);
  }
}

document.addEventListener("DOMContentLoaded", initializeApp);

function toggleMenuGroup(id) {
  const el = document.getElementById(id);

  if (!el) return;

  el.classList.toggle("open");
}

window.toggleMenuGroup = toggleMenuGroup;