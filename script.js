// FindIt — local-first Lost & Found portal
// Reports are saved in this browser using localStorage.
// Images are compressed before saving to reduce browser storage usage.

"use strict";

const STORAGE_KEY = "finditItems";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const reportForm = document.getElementById("reportForm");
const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const clearSearchButton = document.getElementById("clearSearch");
const itemImageInput = document.getElementById("itemImage");
const imagePreview = document.getElementById("imagePreview");
const previewImage = document.getElementById("previewImage");
const removeImageButton = document.getElementById("removeImage");
const itemsGrid = document.getElementById("itemsGrid");
const emptyState = document.getElementById("emptyState");
const resultsSummary = document.getElementById("resultsSummary");
const sortSelect = document.getElementById("sortSelect");
const toast = document.getElementById("toast");
const detailsDialog = document.getElementById("detailsDialog");
const dialogContent = document.getElementById("dialogContent");

let activeFilter = "All";
let selectedImageData = "";
let toastTimer;

function readItems() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        console.error("Could not read saved FindIt reports:", error);
        return [];
    }
}

let items = readItems();

function saveItems() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        return true;
    } catch (error) {
        console.error("Could not save FindIt reports:", error);
        showToast("Browser storage is full. Try removing a large photo.");
        return false;
    }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2800);
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
}

function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date not available";
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function updateStats() {
    const lost = items.filter(item => item.status === "Lost").length;
    const found = items.filter(item => item.status === "Found").length;
    document.getElementById("totalCount").textContent = items.length;
    document.getElementById("lostCount").textContent = lost;
    document.getElementById("foundCount").textContent = found;
    document.getElementById("allTabCount").textContent = items.length;
    document.getElementById("lostTabCount").textContent = lost;
    document.getElementById("foundTabCount").textContent = found;
}

function getVisibleItems() {
    const query = searchInput.value.trim().toLowerCase();
    let visible = items.filter(item => {
        const matchesStatus = activeFilter === "All" || item.status === activeFilter;
        const searchable = [item.name, item.category, item.location, item.description, item.status].join(" ").toLowerCase();
        return matchesStatus && searchable.includes(query);
    });

    const sort = sortSelect.value;
    visible.sort((a, b) => {
        if (sort === "az") return a.name.localeCompare(b.name);
        const dateA = Number(a.createdAt || a.id || 0);
        const dateB = Number(b.createdAt || b.id || 0);
        return sort === "oldest" ? dateA - dateB : dateB - dateA;
    });
    return visible;
}

function createItemCard(item) {
    const card = document.createElement("article");
    card.className = "item-card";
    card.dataset.id = String(item.id);

    const photo = document.createElement("div");
    photo.className = "item-photo";
    if (item.image) {
        const image = document.createElement("img");
        image.src = item.image;
        image.alt = `Photo of ${item.name}`;
        photo.appendChild(image);
    } else {
        const placeholder = document.createElement("span");
        placeholder.className = "photo-placeholder";
        placeholder.textContent = item.status === "Lost" ? "🔎" : "🎁";
        photo.appendChild(placeholder);
    }

    const status = document.createElement("span");
    status.className = `status-pill ${item.status === "Lost" ? "status-lost" : "status-found"}`;
    status.textContent = item.status;
    photo.appendChild(status);

    const content = document.createElement("div");
    content.className = "item-content";

    const title = document.createElement("h3");
    title.textContent = item.name;

    const category = document.createElement("p");
    category.className = "item-meta";
    category.textContent = `▦  ${item.category}`;

    const location = document.createElement("p");
    location.className = "item-meta";
    location.textContent = `⌖  ${item.location}`;

    const description = document.createElement("p");
    description.className = "item-description";
    description.textContent = item.description;

    const date = document.createElement("p");
    date.className = "item-meta";
    date.textContent = `◷  ${formatDate(item.createdAt || item.id)}`;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const detailsButton = document.createElement("button");
    detailsButton.type = "button";
    detailsButton.className = "details-button";
    detailsButton.textContent = "View details";
    detailsButton.addEventListener("click", () => openDetails(item.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.setAttribute("aria-label", `Delete ${item.name}`);
    deleteButton.addEventListener("click", () => deleteItem(item.id));

    actions.append(detailsButton, deleteButton);
    content.append(title, category, location, description, date, actions);
    card.append(photo, content);
    return card;
}

function renderItems() {
    const visibleItems = getVisibleItems();
    itemsGrid.replaceChildren(...visibleItems.map(createItemCard));
    emptyState.hidden = visibleItems.length !== 0;
    itemsGrid.hidden = visibleItems.length === 0;
    resultsSummary.textContent = `${visibleItems.length} ${visibleItems.length === 1 ? "report" : "reports"} shown`;
    updateStats();
}

function deleteItem(id) {
    const item = items.find(report => String(report.id) === String(id));
    if (!item) return;
    const confirmed = window.confirm(`Delete the report for "${item.name}"? This cannot be undone.`);
    if (!confirmed) return;
    items = items.filter(report => String(report.id) !== String(id));
    if (saveItems()) {
        renderItems();
        showToast("Report deleted.");
    }
}

function openDetails(id) {
    const item = items.find(report => String(report.id) === String(id));
    if (!item) return;

    dialogContent.replaceChildren();
    if (item.image) {
        const photo = document.createElement("div");
        photo.className = "dialog-photo";
        const img = document.createElement("img");
        img.src = item.image;
        img.alt = `Photo of ${item.name}`;
        photo.appendChild(img);
        dialogContent.appendChild(photo);
    }

    const body = document.createElement("div");
    body.className = "dialog-body";
    const label = document.createElement("span");
    label.className = "dialog-label";
    label.textContent = `${item.status} report · ${formatDate(item.createdAt || item.id)}`;
    const heading = document.createElement("h2");
    heading.textContent = item.name;
    const detail = document.createElement("p");
    detail.textContent = `Category: ${item.category}\nLocation: ${item.location}\n\n${item.description}`;
    detail.style.whiteSpace = "pre-line";
    body.append(label, heading, detail);
    dialogContent.appendChild(body);

    if (typeof detailsDialog.showModal === "function") detailsDialog.showModal();
    else alert(`${item.name}\n${item.status}\n${item.category}\n${item.location}\n${item.description}`);
}

function compressImage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Could not read the selected image."));
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => reject(new Error("This image could not be opened."));
            image.onload = () => {
                const maxSide = 1000;
                const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);
                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.78));
            };
            image.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

itemImageInput.addEventListener("change", async () => {
    const file = itemImageInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
        showToast("Please choose an image file.");
        itemImageInput.value = "";
        return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
        showToast("Please choose an image smaller than 2 MB.");
        itemImageInput.value = "";
        return;
    }
    try {
        selectedImageData = await compressImage(file);
        previewImage.src = selectedImageData;
        imagePreview.hidden = false;
    } catch (error) {
        showToast(error.message);
        itemImageInput.value = "";
    }
});

function clearImage() {
    selectedImageData = "";
    itemImageInput.value = "";
    previewImage.removeAttribute("src");
    imagePreview.hidden = true;
}
removeImageButton.addEventListener("click", clearImage);

reportForm.addEventListener("submit", event => {
    event.preventDefault();
    if (!reportForm.reportValidity()) return;

    const formData = new FormData(reportForm);
    const newItem = {
        id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
        name: String(formData.get("name")).trim(),
        status: String(formData.get("status")),
        category: String(formData.get("category")),
        location: String(formData.get("location")).trim(),
        description: String(formData.get("description")).trim(),
        image: selectedImageData,
        createdAt: Date.now()
    };

    items.unshift(newItem);
    if (!saveItems()) {
        items.shift();
        return;
    }
    reportForm.reset();
    clearImage();
    activeFilter = "All";
    document.querySelectorAll(".filter-tab").forEach(button => {
        button.classList.toggle("active", button.dataset.filter === "All");
    });
    searchInput.value = "";
    renderItems();
    showToast(`${newItem.status} report published successfully!`);
    document.getElementById("browse").scrollIntoView({ behavior: "smooth" });
});

document.querySelectorAll(".filter-tab").forEach(button => {
    button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;
        document.querySelectorAll(".filter-tab").forEach(tab => tab.classList.toggle("active", tab === button));
        renderItems();
    });
});

searchButton.addEventListener("click", renderItems);
searchInput.addEventListener("input", renderItems);
searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        renderItems();
    }
});
clearSearchButton.addEventListener("click", () => {
    searchInput.value = "";
    renderItems();
    searchInput.focus();
});
sortSelect.addEventListener("change", renderItems);

document.querySelectorAll("[data-prefill-status]").forEach(link => {
    link.addEventListener("click", () => {
        document.getElementById("itemStatus").value = link.dataset.prefillStatus;
    });
});

document.getElementById("closeDialog").addEventListener("click", () => detailsDialog.close());
detailsDialog.addEventListener("click", event => {
    if (event.target === detailsDialog) detailsDialog.close();
});

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");
menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
});
navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
    });
});

renderItems();
console.log("FindIt is ready!");
