const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

if (menuToggle && siteNav) {
  const mobileNav = window.matchMedia("(max-width: 768px)");
  function closeMenu(returnFocus = false) {
    siteNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    if (returnFocus) menuToggle.focus();
  }
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    siteNav.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && siteNav.classList.contains("open")) {
      closeMenu(true);
    }
  });
  document.addEventListener("click", (event) => {
    if (!siteNav.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
  document.addEventListener("focusin", (event) => {
    if (!siteNav.contains(event.target) && event.target !== menuToggle) closeMenu();
  });
  siteNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  mobileNav.addEventListener("change", () => {
    const hiddenFocus = mobileNav.matches && siteNav.contains(document.activeElement);
    closeMenu(hiddenFocus);
  });
}
