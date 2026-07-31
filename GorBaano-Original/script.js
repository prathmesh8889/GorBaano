/**
 * GORBAANO FASHION DESIGN ACADEMY
 * Main Client Application Script
 * Vanilla JavaScript (ES6+)
 */

"use strict";

/* ==================================================
   GLOBAL CONFIGURATION & CONSTANTS
   ================================================== */
const CONFIG = {
  // Replace this placeholder with the academy's real WhatsApp number (include country code without +)
  WHATSAPP_NUMBER: "919999999999",

  // Course Fee Constants
  MONTHLY_FEE: 3000,
  ADMISSION_FEE: 150,

  // LocalStorage Key
  STORAGE_KEY: "gorbaanoAdmissions",

  // Academy Name
  ACADEMY_NAME: "GorBaano Fashion Design Academy"
};

function getCourseFees() {
  try {
    return {
      monthlyFee: CONFIG.MONTHLY_FEE,
      admissionFee: CONFIG.ADMISSION_FEE,
      currency: "₹",
      ...JSON.parse(localStorage.getItem("gorbaanoCourseFees") || "{}")
    };
  } catch {
    return { monthlyFee: CONFIG.MONTHLY_FEE, admissionFee: CONFIG.ADMISSION_FEE, currency: "₹" };
  }
}

/* ==================================================
   DOM CONTENT LOADED INITIALIZATION
   ================================================== */
document.addEventListener("DOMContentLoaded", () => {
  trackWebsiteActivity();
  applyManagedLinks();
  applyCourseFees();
  syncPublicDataFromSupabase();
  initLoader();
  initNavbar();
  initMobileMenu();
  initSmoothScroll();
  initScrollSpy();
  initScrollProgress();
  initScrollReveal();
  initCounters();
  initAccordion();
  initSameAsMobile();
  initFormValidation();
  initBackToTop();
  setCurrentYear();
  initVideoFallback();
});

async function syncPublicDataFromSupabase() {
  if (!window.gorbaanoSupabase) return;
  try {
    const [{ data: feeData, error: feeError }, { data: linkData, error: linkError }] = await Promise.all([
      window.gorbaanoSupabase.from("course_fees").select("*").eq("id", 1).single(),
      window.gorbaanoSupabase.from("managed_links").select("*").eq("enabled", true)
    ]);
    if (!feeError && feeData) {
      localStorage.setItem("gorbaanoCourseFees", JSON.stringify({
        monthlyFee: Number(feeData.monthly_fee),
        admissionFee: Number(feeData.admission_fee),
        currency: feeData.currency
      }));
      applyCourseFees();
    }
    if (!linkError && linkData) {
      localStorage.setItem("gorbaanoManagedLinks", JSON.stringify(linkData));
      applyManagedLinks();
    }
  } catch (error) {
    console.warn("Supabase sync unavailable; cached website data is being used.", error);
  }
}

function applyCourseFees() {
  const fees = getCourseFees();
  const format = value => Number(value || 0).toLocaleString("en-IN");
  document.querySelectorAll('[data-fee="monthly-full"]').forEach(el => el.textContent = `${fees.currency}${format(fees.monthlyFee)}`);
  document.querySelectorAll('[data-fee="admission-full"]').forEach(el => el.textContent = `${fees.currency}${format(fees.admissionFee)}`);
  document.querySelectorAll('[data-fee="monthly-number"]').forEach(el => el.textContent = format(fees.monthlyFee));
  document.querySelectorAll('[data-fee="admission-number"]').forEach(el => el.textContent = format(fees.admissionFee));
}

/* ==================================================
   ADMIN ANALYTICS & MANAGED LINKS
   ================================================== */
function trackWebsiteActivity() {
  try {
    const key = "gorbaanoAnalytics";
    const analytics = JSON.parse(localStorage.getItem(key)) || {
      totalViews: 0,
      dailyViews: {},
      sections: {},
      lastVisit: null
    };
    const today = new Date().toISOString().slice(0, 10);
    analytics.totalViews += 1;
    analytics.dailyViews[today] = (analytics.dailyViews[today] || 0) + 1;
    analytics.lastVisit = new Date().toISOString();
    localStorage.setItem(key, JSON.stringify(analytics));

    document.querySelectorAll("a[href^='#']").forEach(link => {
      link.addEventListener("click", () => {
        const section = link.getAttribute("href").replace("#", "") || "home";
        const current = JSON.parse(localStorage.getItem(key)) || analytics;
        current.sections = current.sections || {};
        current.sections[section] = (current.sections[section] || 0) + 1;
        localStorage.setItem(key, JSON.stringify(current));
      });
    });
  } catch (error) {
    console.warn("Analytics storage unavailable:", error);
  }
}

function applyManagedLinks() {
  try {
    const links = JSON.parse(localStorage.getItem("gorbaanoManagedLinks")) || [];
    links.forEach(link => {
      if (!link.enabled || !link.selector || !link.url) return;
      document.querySelectorAll(link.selector).forEach(element => {
        element.setAttribute("href", link.url);
      });
    });
  } catch (error) {
    console.warn("Managed links could not be applied:", error);
  }
}

/* ==================================================
   1. WEBSITE LOADER
   ================================================== */
function initLoader() {
  const loader = document.getElementById("loader");
  if (!loader) return;

  // Fade out loader smoothly after content load
  setTimeout(() => {
    loader.classList.add("hidden");
  }, 600);
}

/* ==================================================
   2. NAVBAR SCROLL EFFECT
   ================================================== */
function initNavbar() {
  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  const handleScroll = () => {
    if (window.scrollY > 50) {
      navbar.classList.add("scrolled");
    } else {
      navbar.classList.remove("scrolled");
    }
  };

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll(); // Initial state check
}

/* ==================================================
   3. MOBILE HAMBURGER MENU
   ================================================== */
function initMobileMenu() {
  const hamburger = document.getElementById("hamburger");
  const navMenu = document.getElementById("nav-menu");
  const navLinks = document.querySelectorAll(".nav-link");

  if (!hamburger || !navMenu) return;

  const toggleMenu = () => {
    const isActive = hamburger.classList.toggle("active");
    navMenu.classList.toggle("active");
    hamburger.setAttribute("aria-expanded", isActive ? "true" : "false");
  };

  hamburger.addEventListener("click", toggleMenu);

  // Close menu when clicking a nav link
  navLinks.forEach(link => {
    link.addEventListener("click", () => {
      if (hamburger.classList.contains("active")) {
        toggleMenu();
      }
    });
  });

  // Close menu when clicking outside
  document.addEventListener("click", (e) => {
    if (
      hamburger.classList.contains("active") &&
      !navMenu.contains(e.target) &&
      !hamburger.contains(e.target)
    ) {
      toggleMenu();
    }
  });
}

/* ==================================================
   4. SMOOTH SCROLLING
   ================================================== */
function initSmoothScroll() {
  const anchorLinks = document.querySelectorAll('a[href^="#"]');

  anchorLinks.forEach(anchor => {
    anchor.addEventListener("click", function (e) {
      const targetId = this.getAttribute("href");
      if (targetId === "#") return;

      const targetSection = document.querySelector(targetId);
      if (targetSection) {
        e.preventDefault();
        const navHeight = document.getElementById("navbar")?.offsetHeight || 80;
        const targetPosition = targetSection.getBoundingClientRect().top + window.pageYOffset - navHeight;

        window.scrollTo({
          top: targetPosition,
          behavior: "smooth"
        });
      }
    });
  });
}

/* ==================================================
   5. SCROLLSPY (ACTIVE MENU HIGHLIGHT)
   ================================================== */
function initScrollSpy() {
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav-link");

  if (!sections.length || !navLinks.length) return;

  const onScroll = () => {
    const scrollPosition = window.scrollY + 120;

    sections.forEach(section => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.offsetHeight;
      const sectionId = section.getAttribute("id");

      if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
        navLinks.forEach(link => {
          link.classList.remove("active");
          if (link.getAttribute("href") === `#${sectionId}`) {
            link.classList.add("active");
          }
        });
      }
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
}

/* ==================================================
   6. SCROLL PROGRESS BAR
   ================================================== */
function initScrollProgress() {
  const progressBar = document.getElementById("scroll-progress");
  if (!progressBar) return;

  const updateProgress = () => {
    const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPosition = window.scrollY;
    const progress = (scrollPosition / totalHeight) * 100;
    progressBar.style.width = `${Math.min(progress, 100)}%`;
  };

  window.addEventListener("scroll", updateProgress, { passive: true });
}

/* ==================================================
   7. SCROLL REVEAL ANIMATIONS (INTERSECTION OBSERVER)
   ================================================== */
function initScrollReveal() {
  const revealElements = document.querySelectorAll(".reveal-up, .reveal-left, .reveal-right, .reveal-scale");

  if (!("IntersectionObserver" in window)) {
    // Fallback for very old browsers
    revealElements.forEach(el => el.classList.add("active"));
    return;
  }

  const observerOptions = {
    root: null,
    rootMargin: "0px 0px -50px 0px",
    threshold: 0.15
  };

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("active");
        obs.unobserve(entry.target); // Animate only once
      }
    });
  }, observerOptions);

  revealElements.forEach(el => observer.observe(el));
}

/* ==================================================
   8. ANIMATED COUNTERS
   ================================================== */
function initCounters() {
  const counterElements = document.querySelectorAll(".stat-number");
  if (!counterElements.length) return;

  const animateCounter = (counter) => {
    const target = parseInt(counter.getAttribute("data-target"), 10);
    const prefix = counter.getAttribute("data-prefix") || "";
    const duration = 1800; // ms
    const stepTime = 20; // ms
    const totalSteps = duration / stepTime;
    const increment = target / totalSteps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      counter.textContent = `${prefix}${Math.floor(current).toLocaleString("en-IN")}`;
    }, stepTime);
  };

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counterElements.forEach(counter => observer.observe(counter));
}

/* ==================================================
   9. SYLLABUS ACCORDION
   ================================================== */
function initAccordion() {
  const accordionHeaders = document.querySelectorAll(".accordion-header");

  accordionHeaders.forEach(header => {
    header.addEventListener("click", function () {
      const currentItem = this.closest(".accordion-item");
      const isAlreadyActive = currentItem.classList.contains("active");

      // Close all other accordion items
      document.querySelectorAll(".accordion-item").forEach(item => {
        item.classList.remove("active");
        const headerBtn = item.querySelector(".accordion-header");
        if (headerBtn) headerBtn.setAttribute("aria-expanded", "false");
      });

      // Toggle clicked item
      if (!isAlreadyActive) {
        currentItem.classList.add("active");
        this.setAttribute("aria-expanded", "true");
      }
    });
  });
}

/* ==================================================
   10. SAME AS MOBILE NUMBER FUNCTIONALITY
   ================================================== */
function initSameAsMobile() {
  const sameAsMobileCheckbox = document.getElementById("sameAsMobile");
  const mobileInput = document.getElementById("mobile");
  const whatsappInput = document.getElementById("whatsapp");

  if (!sameAsMobileCheckbox || !mobileInput || !whatsappInput) return;

  const syncNumbers = () => {
    if (sameAsMobileCheckbox.checked) {
      whatsappInput.value = mobileInput.value;
      clearFieldError("whatsapp");
    }
  };

  sameAsMobileCheckbox.addEventListener("change", syncNumbers);
  mobileInput.addEventListener("input", syncNumbers);
}

/* ==================================================
   11. FORM VALIDATION & SUBMISSION
   ================================================== */
function initFormValidation() {
  const form = document.getElementById("admission-form");
  const whatsappDirectBtn = document.getElementById("whatsapp-direct-btn");

  if (!form) return;

  // Real-time validation on input change
  const inputs = form.querySelectorAll(".form-control, input[type='checkbox']");
  inputs.forEach(input => {
    input.addEventListener("input", () => clearFieldError(input.name || input.id));
    input.addEventListener("change", () => clearFieldError(input.name || input.id));
  });

  // Main Form Submit Handler
  form.addEventListener("submit", function (e) {
    e.preventDefault();

    if (validateForm()) {
      handleFormSubmit();
    }
  });

  // Direct WhatsApp Submit Button Handler
  if (whatsappDirectBtn) {
    whatsappDirectBtn.addEventListener("click", async function () {
      if (validateForm()) {
        const formData = getFormData();
        const appId = generateApplicationId();
        formData.applicationId = appId;
        formData.status = "Pending";
        await saveAdmission(formData);
        openWhatsApp(buildWhatsAppMessage(formData));
        showSuccessModal(formData);
      } else {
        showToast("Please correct the highlighted fields first.", "error");
      }
    });
  }
}

/* Form Validation Rules */
function validateForm() {
  let isValid = true;

  // Student Name Validation
  const studentName = document.getElementById("studentName")?.value.trim();
  if (!studentName || studentName.length < 3 || /^\d+$/.test(studentName)) {
    showFieldError("studentName", "Please enter a valid full name (at least 3 characters).");
    isValid = false;
  } else {
    clearFieldError("studentName");
  }

  // Mobile Number Validation (10 digits Indian)
  const mobile = document.getElementById("mobile")?.value.trim().replace(/\D/g, "");
  if (!mobile || mobile.length !== 10 || !/^[6-9]\d{9}$/.test(mobile)) {
    showFieldError("mobile", "Please enter a valid 10-digit Indian mobile number.");
    isValid = false;
  } else {
    clearFieldError("mobile");
  }

  // WhatsApp Number Validation
  const whatsapp = document.getElementById("whatsapp")?.value.trim().replace(/\D/g, "");
  if (!whatsapp || whatsapp.length !== 10 || !/^[6-9]\d{9}$/.test(whatsapp)) {
    showFieldError("whatsapp", "Please enter a valid 10-digit WhatsApp number.");
    isValid = false;
  } else {
    clearFieldError("whatsapp");
  }

  // Email Address Validation
  const email = document.getElementById("email")?.value.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !emailRegex.test(email)) {
    showFieldError("email", "Please enter a valid email address.");
    isValid = false;
  } else {
    clearFieldError("email");
  }

  // Date of Birth Validation
  const dob = document.getElementById("dob")?.value;
  if (!dob) {
    showFieldError("dob", "Please select your date of birth.");
    isValid = false;
  } else {
    const selectedDate = new Date(dob);
    const today = new Date();
    if (selectedDate >= today) {
      showFieldError("dob", "Date of birth cannot be today or in the future.");
      isValid = false;
    } else {
      clearFieldError("dob");
    }
  }

  // Gender Selection Validation
  const gender = document.getElementById("gender")?.value;
  if (!gender) {
    showFieldError("gender", "Please select your gender.");
    isValid = false;
  } else {
    clearFieldError("gender");
  }

  // Address Validation (min 10 characters)
  const address = document.getElementById("address")?.value.trim();
  if (!address || address.length < 10) {
    showFieldError("address", "Please enter complete address (min 10 characters).");
    isValid = false;
  } else {
    clearFieldError("address");
  }

  // City Validation
  const city = document.getElementById("city")?.value.trim();
  if (!city) {
    showFieldError("city", "Please enter your city.");
    isValid = false;
  } else {
    clearFieldError("city");
  }

  // Qualification Validation
  const qualification = document.getElementById("qualification")?.value;
  if (!qualification) {
    showFieldError("qualification", "Please select your educational qualification.");
    isValid = false;
  } else {
    clearFieldError("qualification");
  }

  // Preferred Batch Validation
  const preferredBatch = document.getElementById("preferredBatch")?.value;
  if (!preferredBatch) {
    showFieldError("preferredBatch", "Please select your preferred batch timing.");
    isValid = false;
  } else {
    clearFieldError("preferredBatch");
  }

  // Declaration Checkbox Validation
  const declaration = document.getElementById("declaration")?.checked;
  if (!declaration) {
    showFieldError("declaration", "You must accept the declaration to proceed.");
    isValid = false;
  } else {
    clearFieldError("declaration");
  }

  return isValid;
}

function showFieldError(fieldId, message) {
  const field = document.getElementById(fieldId);
  const errorElement = document.getElementById(`error-${fieldId}`);

  if (field) {
    field.classList.add("is-invalid");
    field.classList.remove("is-valid");
  }
  if (errorElement) {
    errorElement.textContent = message;
  }
}

function clearFieldError(fieldId) {
  const field = document.getElementById(fieldId);
  const errorElement = document.getElementById(`error-${fieldId}`);

  if (field) {
    field.classList.remove("is-invalid");
    if (field.value.trim() !== "") {
      field.classList.add("is-valid");
    }
  }
  if (errorElement) {
    errorElement.textContent = "";
  }
}

/* Collect Form Data into Object */
function getFormData() {
  const fees = getCourseFees();
  return {
    studentName: document.getElementById("studentName").value.trim(),
    mobile: document.getElementById("mobile").value.trim(),
    whatsapp: document.getElementById("whatsapp").value.trim(),
    email: document.getElementById("email").value.trim(),
    dateOfBirth: document.getElementById("dob").value,
    gender: document.getElementById("gender").value,
    address: document.getElementById("address").value.trim(),
    city: document.getElementById("city").value.trim(),
    qualification: document.getElementById("qualification").value,
    preferredBatch: document.getElementById("preferredBatch").value,
    joiningMonth: document.getElementById("joiningMonth").value || "N/A",
    message: document.getElementById("message").value.trim() || "N/A",
    monthlyFee: Number(fees.monthlyFee),
    admissionFee: Number(fees.admissionFee),
    paymentStatus: "Unpaid",
    amountPaid: 0,
    submittedAt: new Date().toISOString()
  };
}

/* Generate Unique Application ID */
function generateApplicationId() {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `GOR2026-${randomDigits}`;
}

/* Save Form Data to Browser LocalStorage */
function saveAdmissionToLocalStorage(formData) {
  try {
    const existingRecords = JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEY)) || [];
    existingRecords.push(formData);
    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(existingRecords));
  } catch (err) {
    console.warn("LocalStorage unavailable:", err);
  }
}

async function saveAdmission(formData) {
  if (!window.gorbaanoSupabase) {
    saveAdmissionToLocalStorage(formData);
    return;
  }
  const row = {
    application_id: formData.applicationId,
    student_name: formData.studentName,
    mobile: formData.mobile,
    whatsapp: formData.whatsapp,
    email: formData.email,
    date_of_birth: formData.dateOfBirth || null,
    gender: formData.gender,
    address: formData.address,
    city: formData.city,
    qualification: formData.qualification,
    preferred_batch: formData.preferredBatch,
    joining_month: formData.joiningMonth === "N/A" ? null : formData.joiningMonth,
    message: formData.message === "N/A" ? null : formData.message,
    application_status: "Pending",
    monthly_fee: Number(formData.monthlyFee),
    admission_fee: Number(formData.admissionFee),
    payment_status: "Unpaid",
    amount_paid: 0
  };
  const { error } = await window.gorbaanoSupabase.from("applications").insert(row);
  if (error) throw error;
}

/* Handle Form Submission Processing */
function handleFormSubmit() {
  const submitBtn = document.getElementById("submit-btn");
  const btnText = submitBtn.querySelector(".btn-text");
  const btnSpinner = submitBtn.querySelector(".btn-spinner");

  // Show Loading Spinner State
  submitBtn.disabled = true;
  if (btnText) btnText.style.display = "none";
  if (btnSpinner) btnSpinner.style.display = "inline-block";

  setTimeout(async () => {
    const formData = getFormData();
    formData.applicationId = generateApplicationId();
    formData.status = "Pending";

    // Save Data
    try {
      await saveAdmission(formData);
    } catch (error) {
      submitBtn.disabled = false;
      if (btnText) btnText.style.display = "inline-block";
      if (btnSpinner) btnSpinner.style.display = "none";
      showToast("Application could not be submitted. Please try again.", "error");
      console.error("Supabase application error:", error);
      return;
    }

    // Reset Button State
    submitBtn.disabled = false;
    if (btnText) btnText.style.display = "inline-block";
    if (btnSpinner) btnSpinner.style.display = "none";

    // Reset Form Fields
    document.getElementById("admission-form").reset();
    document.querySelectorAll(".form-control").forEach(el => el.classList.remove("is-valid"));

    // Show Success Modal
    showSuccessModal(formData);
    showToast("Application submitted successfully!", "success");
  }, 700);
}

/* ==================================================
   12. WHATSAPP MESSAGE FORMATTER & REDIRECT
   ================================================== */
function buildWhatsAppMessage(data) {
  const text = `Hello GorBaano Fashion Design Academy,

I want to apply for the Fashion Design Course.

Application ID: ${data.applicationId}
Student Name: ${data.studentName}
Mobile Number: ${data.mobile}
WhatsApp Number: ${data.whatsapp}
Email: ${data.email}
City: ${data.city}
Qualification: ${data.qualification}
Preferred Batch: ${data.preferredBatch}
Joining Month: ${data.joiningMonth}

Monthly Fee: ₹${CONFIG.MONTHLY_FEE.toLocaleString("en-IN")}
Admission Fee: ₹${CONFIG.ADMISSION_FEE}

Please contact me regarding admission.`;

  return encodeURIComponent(text);
}

function openWhatsApp(encodedMessage) {
  const url = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodedMessage}`;
  window.open(url, "_blank");
}

/* ==================================================
   13. SUCCESS MODAL & PRINT RECEIPT
   ================================================== */
function showSuccessModal(data) {
  const modal = document.getElementById("success-modal");
  if (!modal) return;

  document.getElementById("modal-app-id").textContent = data.applicationId;
  document.getElementById("modal-student-name").textContent = data.studentName;
  document.getElementById("modal-student-phone").textContent = data.mobile;
  document.getElementById("modal-student-batch").textContent = data.preferredBatch;

  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");

  // Setup Modal Action Buttons
  const modalWhatsappBtn = document.getElementById("modal-whatsapp-btn");
  const modalPrintBtn = document.getElementById("modal-print-btn");
  const modalCloseBtn = document.getElementById("modal-close-btn");

  if (modalWhatsappBtn) {
    modalWhatsappBtn.onclick = () => openWhatsApp(buildWhatsAppMessage(data));
  }

  if (modalPrintBtn) {
    modalPrintBtn.onclick = () => window.print();
  }

  if (modalCloseBtn) {
    modalCloseBtn.onclick = closeSuccessModal;
  }

  // Close on Backdrop Click or ESC Key
  modal.onclick = (e) => {
    if (e.target === modal) closeSuccessModal();
  };

  document.onkeydown = (e) => {
    if (e.key === "Escape" && modal.classList.contains("active")) {
      closeSuccessModal();
    }
  };
}

function closeSuccessModal() {
  const modal = document.getElementById("success-modal");
  if (modal) {
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
  }
}

/* ==================================================
   14. TOAST NOTIFICATIONS
   ================================================== */
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${type === "success" ? "✓" : "ℹ"}</span>
    <span class="toast-msg">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000);
}

/* ==================================================
   15. BACK TO TOP BUTTON
   ================================================== */
function initBackToTop() {
  const backToTopBtn = document.getElementById("back-to-top");
  if (!backToTopBtn) return;

  window.addEventListener("scroll", () => {
    if (window.scrollY > 400) {
      backToTopBtn.classList.add("visible");
    } else {
      backToTopBtn.classList.remove("visible");
    }
  }, { passive: true });

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });
}

/* ==================================================
   16. DYNAMIC CURRENT YEAR IN FOOTER
   ================================================== */
function setCurrentYear() {
  const yearElement = document.getElementById("current-year");
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }
}

/* ==================================================
   17. VIDEO FALLBACK HANDLING
   ================================================== */
function initVideoFallback() {
  const video = document.getElementById("hero-video");
  const posterImg = document.getElementById("hero-poster-img");

  if (!video) return;

  // Handle video playback error gracefully
  video.addEventListener("error", function () {
    console.log("Hero background video unavailable, switching to poster image.");
    if (posterImg) posterImg.style.display = "block";
    video.style.display = "none";
  });
}
