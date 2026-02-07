// === Init / helpers ===
console.log("Script is running!");
const qs  = (sel, root = document) => root.querySelector(sel);
const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
function scrollLock(on) {
  document.documentElement.style.overflow = on ? 'hidden' : '';
  document.body.style.overflow = on ? 'hidden' : '';
}
// === Mobile toggle ===
const toggleButton = qs("[data-toggle]");
const mobileNav    = qs("[data-menu]");
let menuOpen = false;
function closeMobileMenu() {
  if (!mobileNav || !toggleButton) return;
  mobileNav.classList.remove('active');
  toggleButton.classList.remove('active');
  menuOpen = false;
  scrollLock(false);
}
if (toggleButton && mobileNav) {
  toggleButton.addEventListener("click", () => {
    menuOpen = !menuOpen;
    mobileNav.classList.toggle("active", menuOpen);
    toggleButton.classList.toggle("active", menuOpen);
    scrollLock(menuOpen);
  });
  // Stäng mobilmeny vid klick på valfri länk i mobilmenyn
  mobileNav.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('#')) {
      e.preventDefault();
      const target = qs(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.pushState(null, '', href);
      }
    }
    closeMobileMenu();
    e.stopPropagation();
  });
  // ESC stänger mobilmenyn
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) closeMobileMenu();
  });
} else {
  console.error("Could not find nav-toggle or mobile-nav");
}
// === Hero scroll-effekt ===
const heroInner = qs(".hero-inner");
if (heroInner) {
  let lastState = ""; // för att inte upprepa klassbyten
  window.addEventListener('scroll', () => {
    if (menuOpen) return;
    const scrollY = window.scrollY;
    const triggerPoint = window.innerHeight / 2;
    if (scrollY > triggerPoint && lastState !== "scrolled") {
      heroInner.classList.add('scrolled');
      heroInner.classList.remove('reset');
      lastState = "scrolled";
    } else if (scrollY <= triggerPoint && lastState !== "reset") {
      heroInner.classList.remove('scrolled');
      heroInner.classList.add('reset');
      lastState = "reset";
    }
  }, { passive: true });
}
// === COUNTDOWN: 25 okt 2025 kl 13:00 Finland (UTC+3) – korrekt globalt ===
const daysEl    = qs("#days");
const hoursEl   = qs("#hours");
const minsEl    = qs("#minutes");
const secsEl    = qs("#seconds");
if (daysEl && hoursEl && minsEl && secsEl) {
  const targetMs = Date.parse("2025-10-25T13:00:00+03:00"); // ✅ offset gör att alla ser rätt
  function renderCountdown(distance) {
    if (distance <= 0) {
      daysEl.textContent  = "000";
      hoursEl.textContent = "00";
      minsEl.textContent  = "00";
      secsEl.textContent  = "00";
      return false;
    }
    const days    = Math.floor(distance / 86400000);
    const hours   = Math.floor((distance % 86400000) / 3600000);
    const minutes = Math.floor((distance % 3600000) / 60000);
    const seconds = Math.floor((distance % 60000) / 1000);
    daysEl.textContent  = String(days).padStart(3, "0");
    hoursEl.textContent = String(hours).padStart(2, "0");
    minsEl.textContent  = String(minutes).padStart(2, "0");
    secsEl.textContent  = String(seconds).padStart(2, "0");
    return true;
  }
  // Drift-säker tick synkad till sekundgräns
  (function tick() {
    const now = Date.now();
    const distance = targetMs - now;
    const cont = renderCountdown(distance);
    if (!cont) return;
    const nextDelay = 1000 - (now % 1000) + 5;
    setTimeout(tick, nextDelay);
  })();
}
// === VENUE MODAL: ESC + fokus in/ut + focus-trap ===
const venueModal          = document.getElementById("venueModal"); // overlay
const venuePasswordInput  = document.getElementById("venuePassword");
const venueError          = document.getElementById("venueError");
const venueInfo           = document.getElementById("venueInfo");
const venueFormContainer  = document.getElementById("venueFormContainer");
const rsvpVideo           = qs(".rsvp-video video");
const venuePassword = "EH-SyysHäät25"; // OBS: endast "spoiler block", inte säkerhet
let lockout = false;
let hasSubmitted = false;
let lastFocusEl = null;
function getFocusable(root){
  return Array.from(root.querySelectorAll(
    'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])'
  ));
}
// Överskugga din tidigare open-funktion med fokus + scrollLock
function openVenueModal() {
  if (lockout || !venueModal) return;
  lastFocusEl = document.activeElement;
  venueModal.classList.add("active");
  document.body.classList.add("modal-open");
  scrollLock(true);
  // fokus in
  setTimeout(() => {
    if (venuePasswordInput) venuePasswordInput.focus();
    else {
      const f = getFocusable(venueModal)[0];
      f?.focus();
    }
  }, 0);
}
window.openVenueModal = openVenueModal; // eftersom du anropar via onclick i HTML
// ESC + klick på overlay stänger
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && venueModal?.classList.contains("active")) closeVenueModal();
});
window.addEventListener("click", function (e) {
  if (e.target === venueModal) closeVenueModal();
});
// Focus-trap inne i modalen
venueModal?.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const els = getFocusable(venueModal);
  if (!els.length) return;
  const first = els[0], last = els[els.length - 1];
  if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
  else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
});
// Enter i lösenordsfält triggar check
venuePasswordInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    checkPassword();
  }
});
function checkPassword() {
  const input = venuePasswordInput?.value.trim() || "";
  if (!venueError || !venueInfo || !venueFormContainer) return;
  if (input === venuePassword) {
    venueFormContainer.style.display = "none";
    venueInfo.style.display = "block";
    venueError.textContent = "";
    venueError.classList.remove("warning");
  } else {
    venueError.innerHTML = `
      <strong>Incorrect password. Please try again.</strong><br>
      If you haven’t received an invitation to the party, please know that you’re still a cherished part of our journey. 
      We’re keeping the celebration small, but your kind wishes mean the world to us.
    `;
    venueError.classList.add("warning");
    lockout = true;
    setTimeout(() => {
      lockout = false;
      venueError.textContent = "";
      venueError.classList.remove("warning");
      if (venuePasswordInput) venuePasswordInput.value = "";
    }, 10000);
  }
}
window.checkPassword = checkPassword;
// Trigga omstart av videon + fokus ut + scroll unlock
function closeVenueModal() {
  if (!venueModal) return;
  venueModal.classList.remove("active");
  document.body.classList.remove("modal-open");
  scrollLock(false);
  if (venuePasswordInput) venuePasswordInput.value = "";
  if (venueError) { venueError.textContent = ""; venueError.classList.remove("warning"); }
  if (venueInfo) venueInfo.style.display = "none";
  if (venueFormContainer) venueFormContainer.style.display = "block";
  if (rsvpVideo && !prefersReducedMotion) {
    try {
      rsvpVideo.pause();
      rsvpVideo.currentTime = 0;
      rsvpVideo.play().catch(err => { console.warn("Video couldn't autoplay:", err); });
    } catch (e) {}
  }
  if (lastFocusEl && typeof lastFocusEl.focus === 'function') lastFocusEl.focus();
}
window.closeVenueModal = closeVenueModal;
// === RSVP Form – timeout/abort för robusthet ===
const rsvpForm   = document.getElementById("rsvpForm");
const rsvpStatus = document.getElementById("rsvpStatus");
rsvpForm?.addEventListener("submit", async function (e) {
  e.preventDefault();
  if (hasSubmitted) return;
  const form = e.target;
  const formData = new FormData(form);
  // (valfritt) Honeypot ifall du har ett dolt fält "website"
  const hp = form.querySelector('input[name="website"]');
  if (hp?.value) {
    rsvpStatus.textContent = "Thank you!";
    rsvpStatus.classList.add("success");
    rsvpStatus.style.display = "block";
    form.style.display = "none";
    hasSubmitted = true;
    return;
  }
  rsvpStatus.classList.remove("success", "error");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000); // 10s timeout
  try {
    const response = await fetch("https://formspree.io/f/mdkdpbpy", {
      method: "POST",
      headers: { 'Accept': 'application/json' },
      body: formData,
      signal: controller.signal
    });
    clearTimeout(timer);
    if (response.ok) {
      rsvpStatus.textContent = "Thank you for your RSVP! We’ve received your response.";
      rsvpStatus.classList.add("success");
      rsvpStatus.style.display = "block";
      form.style.display = "none";
      hasSubmitted = true;
    } else {
      rsvpStatus.textContent = "Something went wrong. Please try again or contact Eemeli.";
      rsvpStatus.classList.add("error");
      rsvpStatus.style.display = "block";
    }
  } catch (err) {
    rsvpStatus.textContent = "Network error. Please try again later.";
    rsvpStatus.classList.add("error");
    rsvpStatus.style.display = "block";
  }
  setTimeout(() => {
    rsvpStatus.style.display = "none";
    rsvpStatus.textContent = "";
    rsvpStatus.classList.remove("success", "error");
  }, 8000);
});
// Visa / dölj fälten beroende på svar
qsa('input[name="attending"]').forEach((input) => {
  input.addEventListener("change", (e) => {
    const shouldShow = e.target.value === "Yes";
    const nameInput = qs('input[name="names"]');
    const allergyInput = qs('input[name="allergies"]');
    if (nameInput) {
      const wrap = nameInput.closest(".hidden-field, .form-field");
      if (wrap) wrap.style.display = "block"; // namn alltid synligt
    }
    if (allergyInput) {
      const wrap = allergyInput.closest(".hidden-field, .form-field");
      if (wrap) wrap.style.display = shouldShow ? "block" : "none";
    }
  });
});
// === FAQ section (din befintliga, men med guards) ===
qsa('.faq-item').forEach(item => {
  item.addEventListener('click', () => {
    const isActive = item.classList.contains('active');
    // Collapse all
    qsa('.faq-item').forEach(i => {
      i.classList.remove('active');
      const t = i.querySelector('.faq-toggle');
      if (t) t.textContent = '+';
    });
    // Expand clicked if not already open
    if (!isActive) {
      item.classList.add('active');
      const t = item.querySelector('.faq-toggle');
      if (t) t.textContent = '×';
    }
  });
});
// === Footer enhancements ===
// År
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
// Smooth scroll för alla interna länkar + stäng mobilmeny om den är öppen
qsa('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id && id.length > 1) {
      const target = qs(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.pushState(null, '', id);
      }
    }
    if (mobileNav?.classList.contains('active')) closeMobileMenu();
  });
});
// Back-to-top med progress
const toTopBtn  = qs('.to-top');
const toTopProg = qs('.to-top-progress');

function updateToTop() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
  if (toTopProg) toTopProg.style.setProperty('--p', pct + '%');
  if (toTopBtn) toTopBtn.hidden = scrollTop <= 480;
}
updateToTop();
window.addEventListener('scroll', updateToTop, { passive: true });

toTopBtn?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
// Slide-in on scroll (IntersectionObserver)
const revealEls = qsa('.reveal');
if ('IntersectionObserver' in window && revealEls.length) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('in-view'));
}
// Bonus: mjuk zoom på loggan när footern syns
const footerLogo = qs('.footer-logo-link img');
const footer = qs('.site-footer');
if (footerLogo && footer && 'IntersectionObserver' in window) {
  const logoIO = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        footerLogo.style.transform = 'scale(1.04)';
        setTimeout(() => { footerLogo.style.transform = ''; }, 550);
      }
    });
  }, { threshold: 0.35 });
  logoIO.observe(footer);
}
