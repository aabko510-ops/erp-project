function openModalHtml(id, html) {
  let modal = document.getElementById(id);

  if (!modal) {
    modal = document.createElement("div");
    modal.className = "modal-overlay";
    modal.id = id;
    document.body.appendChild(modal);
  }

  modal.innerHTML = html;
}

function openModal(id) {
  const modal = document.getElementById(id);

  if (!modal) {
    console.error("Modal not found:", id);
    return;
  }

  document.querySelectorAll(".modal-overlay").forEach(item => {
    if (item.id !== id) {
      item.classList.remove("open");
    }
  });

  modal.classList.add("open");

  setTimeout(() => {
    const firstInput = modal.querySelector(
      'input:not([type="hidden"]), select, textarea'
    );

    if (firstInput) {
      firstInput.focus();
    }
  }, 100);
}

function closeModal(id) {
  const modal = document.getElementById(id);

  if (modal) {
    modal.classList.remove("open");
  }
}

document.addEventListener("click", event => {
  if (event.target.classList.contains("modal-overlay")) {
    event.target.classList.remove("open");
  }
});