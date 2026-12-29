/* Danglo Properties: page behaviour.
   Header menu (phase 2), gallery (phase 4), form and tracking hooks (phases 6 and 7). */
"use strict";

// Phone menu
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".site-nav");

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "Close" : "Menu";
}

toggle.hidden = false;
toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
nav.addEventListener("click", (event) => { if (event.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("is-open")) {
    setMenu(false);
    toggle.focus();
  }
});

// Gallery: show one property at a time
const tabBar = document.querySelector(".tabs");
const tabs = [...document.querySelectorAll(".tab")];
const albums = [...document.querySelectorAll(".album")];

const videos = [...document.querySelectorAll(".album__video")];
// Only one video plays at a time
videos.forEach((video) => video.addEventListener("play", () => {
  videos.forEach((other) => { if (other !== video) other.pause(); });
}));

function showAlbum(group) {
  albums.forEach((album) => { album.hidden = album.id !== "album-" + group; });
  tabs.forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.group === group)));
  videos.forEach((video) => video.pause());
}

tabBar.hidden = false;
tabBar.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (tab) showAlbum(tab.dataset.group);
});
showAlbum("estate");

// Inspection form: check the phone number, then open WhatsApp with the request filled in
const form = document.querySelector("#inspection-form");
const phone = form.elements.phone;
const phoneError = document.querySelector("#f-phone-error");
const success = form.querySelector(".form__success");
const nigerianPhone = /^(?:\+?234|0)(?:70|80|81|90|91)\d{8}$/;

function showPhoneError(show) {
  phoneError.hidden = !show;
  phone.setAttribute("aria-invalid", String(show));
}

phone.addEventListener("input", () => showPhoneError(false));

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!nigerianPhone.test(phone.value.replace(/[\s()-]/g, ""))) {
    showPhoneError(true);
    success.hidden = true;
    phone.focus();
    return;
  }
  showPhoneError(false);
  const data = new FormData(form);
  const value = (key) => String(data.get(key) || "").trim();
  const lines = [
    "Hello Danglo Properties, I would like to book an inspection.",
    "Name: " + value("name"),
    "Phone: " + value("phone"),
    "Preferred date: " + value("date"),
    "Property: " + value("property"),
  ];
  if (value("budget")) lines.push("Budget: " + value("budget"));
  const url = "https://wa.me/2347062800040?text=" + encodeURIComponent(lines.join("\n"));
  success.querySelector("[data-name]").textContent = value("name");
  success.querySelector("a").href = url;
  success.hidden = false;
  track("Lead", { property: value("property") });
  window.open(url, "_blank", "noopener");
});

// Floating buttons stay out of the way while the top section is on screen
const float = document.querySelector(".float");
if ("IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => float.classList.toggle("is-hidden", entry.isIntersecting))
    .observe(document.querySelector(".hero"));
}

// Full-screen viewer. If the library did not load, a tap still opens the photo.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (window.GLightbox) {
  const options = { touchNavigation: true, loop: false };
  if (calm) Object.assign(options, { openEffect: "none", closeEffect: "none", slideEffect: "none" });
  GLightbox(options);
}

// Tracking: events go to window.dataLayer, and to gtag once the GA4 ID is added at launch.
// Ad (UTM) tags from the landing link are kept for the visit and sent with every event.
const campaign = {};
new URLSearchParams(location.search).forEach((value, key) => {
  if (key.startsWith("utm_")) campaign[key] = value;
});
try {
  if (Object.keys(campaign).length) sessionStorage.setItem("utm", JSON.stringify(campaign));
  else Object.assign(campaign, JSON.parse(sessionStorage.getItem("utm") || "{}"));
} catch (error) { /* storage blocked: tags from the current link are still used */ }

function track(name, detail) {
  const params = { ...campaign, ...detail };
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: name, ...params });
  if (typeof window.gtag === "function") window.gtag("event", name, params);
}

const eventNames = { whatsapp: "Contact", ask: "Contact", call: "phone_tap", book: "book_click" };
document.addEventListener("click", (event) => {
  const el = event.target.closest("a[data-track]");
  if (el) track(eventNames[el.dataset.track], { button: el.dataset.track, section: el.closest("section, header, footer, .float")?.id || "floating" });
});

// Hero loop: skipped for reduced motion or data saver, so the photo stays
const heroVideo = document.querySelector(".hero__video");
const heroPause = document.querySelector(".hero__pause");
if (heroVideo && window.matchMedia("(max-width: 759px)").matches && !calm && !navigator.connection?.saveData) {
  heroVideo.muted = true;
  heroVideo.src = heroVideo.dataset.src;
  heroVideo.addEventListener("playing", () => { heroVideo.hidden = false; heroPause.hidden = false; }, { once: true });
  heroPause.addEventListener("click", () => {
    if (heroVideo.paused) heroVideo.play(); else heroVideo.pause();
    heroPause.textContent = heroVideo.paused ? "Play video" : "Pause video";
  });
  heroVideo.play().catch(() => {}); // autoplay blocked: the photo stays
}
