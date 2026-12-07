// ===== 1. SAMPLE INVENTORY (the single source of truth) =====
const resources = [
  { id: "chairs",      name: "Monoblock Chairs", icon: "🪑", desc: "Sturdy plastic chairs for guests.",        available: 100, unit: "units" },
  { id: "tables",      name: "Folding Tables",   icon: "🛠️", desc: "Portable tables for food and registration.", available: 20,  unit: "units" },
  { id: "tarpaulin",   name: "Tarpaulin Stand",  icon: "🖼️", desc: "Stands for banners and event signs.",       available: 5,   unit: "units" },
  { id: "tents",       name: "Event Tents",      icon: "⛺", desc: "Shade and shelter for outdoor events.",      available: 5,   unit: "units" },
  { id: "sound",       name: "Sound System",     icon: "🔊", desc: "Speaker set for programs and parties.",      available: 2,   unit: "sets" },
  { id: "microphones", name: "Microphones",      icon: "🎤", desc: "Wireless microphones for speakers.",         available: 4,   unit: "units" },
  { id: "basketballs", name: "Basketballs",      icon: "🏀", desc: "Balls for barangay games.",                  available: 5,   unit: "units" },
  { id: "volleyballs", name: "Volleyballs",      icon: "🏐", desc: "Balls for volleyball tournaments.",          available: 5,   unit: "units" }
];

// ===== 2. GET PAGE ELEMENTS =====
const form = document.getElementById("requestForm");
const errorBox = document.getElementById("errorBox");
const confirmation = document.getElementById("confirmation");
const confirmationDetails = document.getElementById("confirmationDetails");
const toast = document.getElementById("toast");

// ===== 3. BUILD THE RESOURCE CARDS AND THE EQUIPMENT CHECKLIST =====
function buildResourceCards() {
  const grid = document.getElementById("resourceGrid");
  resources.forEach(function (item) {
    const card = document.createElement("article");
    card.className = "resource-card";

    const icon = document.createElement("div");
    icon.className = "resource-icon";
    icon.textContent = item.icon;

    const title = document.createElement("h3");
    title.textContent = item.name;

    const desc = document.createElement("p");
    desc.textContent = item.desc;

    const badge = document.createElement("span");
    badge.className = "stock-badge";
    badge.textContent = "Available: " + item.available + " " + item.unit;

    card.append(icon, title, desc, badge);
    grid.appendChild(card);
  });
}

function buildEquipmentList() {
  const list = document.getElementById("equipmentList");
  resources.forEach(function (item) {
    const row = document.createElement("div");
    row.className = "equipment-item";

    const label = document.createElement("label");
    label.htmlFor = "eq-" + item.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = "eq-" + item.id;

    const text = document.createElement("span");
    text.textContent = item.name + " ";
    const note = document.createElement("span");
    note.className = "stock-note";
    note.textContent = "(Available: " + item.available + " " + item.unit + ")";
    text.appendChild(note);
    label.append(checkbox, text);

    // Quantity box: disabled until the item is ticked.
    // NOTE: no "max" attribute on purpose, so OUR JavaScript rule shows the error message.
    const qty = document.createElement("input");
    qty.type = "number";
    qty.id = "qty-" + item.id;
    qty.className = "qty-input";
    qty.min = "1";
    qty.disabled = true;
    qty.setAttribute("aria-label", "Quantity of " + item.name);

    // Enable or disable the quantity box when the checkbox changes
    checkbox.addEventListener("change", function () {
      qty.disabled = !checkbox.checked;
      qty.required = checkbox.checked;
      qty.value = checkbox.checked ? "1" : "";
    });

    row.append(label, qty);
    list.appendChild(row);
  });
}

// ===== 4. DATE HELPERS =====
// Returns today's date as "YYYY-MM-DD" (same format as <input type="date">)
function getToday() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + month + "-" + day;
}

// ISO date strings can be compared directly: "2026-05-02" < "2026-05-10"
function formatDate(isoString) {
  const parts = isoString.split("-");
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
}

// ===== 5. VALIDATION =====
// Returns a list of error messages (empty list = everything is valid)
function validateRequest(data) {
  const errors = [];
  const today = getToday();

  if (data.fullName.trim() === "") errors.push("Please enter your full name.");
  if (data.address.trim() === "") errors.push("Please enter your Purok / Street address.");
  if (data.eventName.trim() === "") errors.push("Please enter the event name.");

  // Rule: event date must not be in the past
  if (data.eventDate < today) errors.push("The event date cannot be in the past.");

  // Rule: borrowing date must not be in the past
  if (data.borrowDate < today) errors.push("The borrowing date cannot be in the past.");

  // Rule: return date must be later than borrowing date
  if (data.returnDate <= data.borrowDate) errors.push("The expected return date must be later than the borrowing date.");

  // Rule: at least one equipment item must be selected
  if (data.items.length === 0) errors.push("Please select at least one equipment item.");

  // PROJECT-SPECIFIC RULE: requested quantity must not exceed available inventory
  data.items.forEach(function (item) {
    if (item.quantity < 1 || !Number.isInteger(item.quantity)) {
      errors.push(item.name + ": quantity must be a whole number of at least 1.");
    } else if (item.quantity > item.available) {
      errors.push(item.name + ": you requested " + item.quantity + ", but only " +
                  item.available + " " + item.unit + " are available.");
    }
  });

  return errors;
}

// ===== 6. SHOW ERRORS / CONFIRMATION =====
function showErrors(errors) {
  errorBox.textContent = "";
  const title = document.createElement("strong");
  title.textContent = "Please fix the following before submitting:";
  const list = document.createElement("ul");
  errors.forEach(function (message) {
    const li = document.createElement("li");
    li.textContent = message;
    list.appendChild(li);
  });
  errorBox.append(title, list);
  errorBox.hidden = false;
  confirmation.hidden = true;
  errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
  // The form is NOT reset here, so the resident's answers stay in place.
}

function addDetail(label, value) {
  const dt = document.createElement("dt");
  dt.textContent = label;
  const dd = document.createElement("dd");
  dd.textContent = value;               // textContent keeps user input safe
  confirmationDetails.append(dt, dd);
}

function showConfirmation(data) {
  errorBox.hidden = true;
  confirmationDetails.textContent = "";

  // Sample reference number (demonstration only)
  const reference = "BRGY-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000);

  addDetail("Reference No.", reference + " (sample)");
  addDetail("Resident", data.fullName);
  addDetail("Contact", data.contact);
  addDetail("Address", data.address);
  addDetail("Event", data.eventName + " (" + data.eventType + ")");
  addDetail("Event Date", formatDate(data.eventDate));
  addDetail("Attendees", data.attendees);
  addDetail("Equipment", data.items.map(function (i) { return i.name + " x " + i.quantity; }).join(", "));
  addDetail("Borrow Date", formatDate(data.borrowDate));
  addDetail("Return Date", formatDate(data.returnDate));
  if (data.purpose.trim() !== "") addDetail("Purpose", data.purpose);

  confirmation.hidden = false;
  confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
  showToast("Request submitted! Awaiting barangay staff approval.");
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;
  setTimeout(function () { toast.hidden = true; }, 4000);
}

// ===== 7. FORM SUBMISSION =====
form.addEventListener("submit", function (event) {
  event.preventDefault();               // stop the page from reloading

  // Read all values entered by the resident
  const data = {
    fullName:  document.getElementById("fullName").value,
    contact:   document.getElementById("contact").value,
    address:   document.getElementById("address").value,
    eventName: document.getElementById("eventName").value,
    eventType: document.getElementById("eventType").value,
    eventDate: document.getElementById("eventDate").value,
    attendees: document.getElementById("attendees").value,
    borrowDate: document.getElementById("borrowDate").value,
    returnDate: document.getElementById("returnDate").value,
    purpose:   document.getElementById("purpose").value,
    items: []
  };

  // Collect only the ticked equipment and their quantities
  resources.forEach(function (res) {
    if (document.getElementById("eq-" + res.id).checked) {
      data.items.push({
        name: res.name,
        unit: res.unit,
        available: res.available,
        quantity: Number(document.getElementById("qty-" + res.id).value)
      });
    }
  });

  const errors = validateRequest(data);
  if (errors.length > 0) {
    showErrors(errors);                 // invalid: show errors, keep the form values
  } else {
    showConfirmation(data);             // valid: show confirmation card
  }
});

// ===== 8. RESET BUTTON =====
form.addEventListener("reset", function () {
  errorBox.hidden = true;
  confirmation.hidden = true;
  // Wait until the browser finishes resetting, then disable the quantity boxes again
  setTimeout(function () {
    resources.forEach(function (res) {
      const qty = document.getElementById("qty-" + res.id);
      qty.disabled = true;
      qty.required = false;
    });
  }, 0);
});

// ===== 9. START-UP =====
buildResourceCards();
buildEquipmentList();
// Browser date pickers will not allow dates before today
["eventDate", "borrowDate", "returnDate"].forEach(function (id) {
  document.getElementById(id).min = getToday();
});