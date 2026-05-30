// Core Data Structure & Persistence
let notes = [];
let currentFilterTag = 'All';
let currentSearchQuery = '';

// Load Initial Data
document.addEventListener("DOMContentLoaded", () => {
    // Load theme
    const savedTheme = localStorage.getItem("scribe-theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
    updateThemeIcons(savedTheme);

    // Load notes
    const savedNotes = localStorage.getItem("scribe-notes");
    if (savedNotes) {
        try {
            notes = JSON.parse(savedNotes);
        } catch (e) {
            console.error("Failed to parse notes from localStorage", e);
            notes = [];
        }
    }
    
    // Initial Render
    displayNotes();
});

// Toast Notification Manager
function showToast(message, type = 'info') {
    const container = document.getElementById("toastContainer");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    // Choose appropriate icon based on type
    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === 'danger') {
        iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    } else {
        iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    }

    toast.innerHTML = `${iconSvg}<span>${message}</span>`;
    container.appendChild(toast);

    // Auto dismiss after 3 seconds
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-10px)';
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000);
}

// LocalStorage Synchronization
function saveToLocalStorage() {
    localStorage.setItem("scribe-notes", JSON.stringify(notes));
}

// Open / Close Creator Form Panel
function toggleCreator(show) {
    const panel = document.getElementById("creatorSection");
    if (!panel) return;
    
    if (show) {
        panel.classList.add("expanded");
        document.getElementById("noteInput").focus();
    } else {
        panel.classList.remove("expanded");
        document.getElementById("noteInput").value = "";
    }
}

// Open / Close Favorites Side Drawer
function toggleDrawer(open) {
    const drawer = document.getElementById("favoritesDrawer");
    const backdrop = document.getElementById("drawerBackdrop");
    if (!drawer || !backdrop) return;

    if (open) {
        drawer.classList.add("active");
        backdrop.classList.add("active");
        displayFavoritesOnly();
        
        // Highlight active state in sidebar
        document.getElementById("menuFavNotes").classList.add("active");
        document.getElementById("menuAllNotes").classList.remove("active");
    } else {
        drawer.classList.remove("active");
        backdrop.classList.remove("active");
        
        // Restore sidebar highlights
        document.getElementById("menuFavNotes").classList.remove("active");
        document.getElementById("menuAllNotes").classList.add("active");
    }
}

// Sidebar view switching
function setView(view) {
    if (view === 'all') {
        toggleDrawer(false);
        filterByTag('All');
    }
}

// Filter Tag handler
function filterByTag(tag) {
    currentFilterTag = tag;
    
    // Update Active class on sidebar filters
    const filterIds = {
        'All': 'tagFilterAll',
        'Work': 'tagFilterWork',
        'Personal': 'tagFilterPersonal',
        'Study': 'tagFilterStudy',
        'Ideas': 'tagFilterIdeas'
    };

    Object.keys(filterIds).forEach(key => {
        const el = document.getElementById(filterIds[key]);
        if (el) {
            if (key === tag) el.classList.add("active");
            else el.classList.remove("active");
        }
    });

    displayNotes();
}

// Search field handler
function handleSearch() {
    currentSearchQuery = document.getElementById("searchInput").value.toLowerCase().trim();
    displayNotes();
}

// Theme Toggle
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
    const nextTheme = currentTheme === "dark" ? "light" : "dark";
    
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("scribe-theme", nextTheme);
    updateThemeIcons(nextTheme);
    showToast(`Switched to ${nextTheme === 'dark' ? 'Dark Mode 🌙' : 'Light Mode ☀️'}`, 'info');
}

function updateThemeIcons(theme) {
    const sun = document.getElementById("themeSunIcon");
    const moon = document.getElementById("themeMoonIcon");
    if (!sun || !moon) return;

    if (theme === 'dark') {
        sun.style.display = 'none';
        moon.style.display = 'block';
    } else {
        sun.style.display = 'block';
        moon.style.display = 'none';
    }
}

// Core functions for notes management
function addNote() {
    const input = document.getElementById("noteInput");
    const select = document.getElementById("tagSelect");
    
    const noteText = input.value.trim();
    const noteTag = select.value || "Work";

    if (noteText === "") {
        showToast("Please write something before saving!", "warning");
        return;
    }

    const currentDate = new Date();
    const note = {
        text: noteText,
        date: currentDate.toLocaleString(),
        favourite: false,
        tag: noteTag
    };

    notes.push(note);
    saveToLocalStorage();
    
    // UI Reset & Notifications
    input.value = "";
    toggleCreator(false);
    displayNotes();
    showToast("Note created successfully!", "success");
}

function deleteNote(index) {
    notes.splice(index, 1);
    saveToLocalStorage();
    displayNotes();
    
    // If favorites drawer is open, refresh it as well
    const drawer = document.getElementById("favoritesDrawer");
    if (drawer && drawer.classList.contains("active")) {
        displayFavoritesOnly();
    }
    
    showToast("Note deleted successfully.", "danger");
}

function enableEdit(index) {
    const textarea = document.getElementById(`edit-${index}`);
    const saveBtn = document.getElementById(`save-btn-${index}`);
    if (!textarea || !saveBtn) return;

    textarea.disabled = false;
    textarea.focus();
    
    // Slide cursor to the end of the text
    const val = textarea.value;
    textarea.value = '';
    textarea.value = val;
    
    saveBtn.classList.add("visible");
}

function saveNote(index) {
    const textarea = document.getElementById(`edit-${index}`);
    const saveBtn = document.getElementById(`save-btn-${index}`);
    if (!textarea) return;

    const updatedText = textarea.value.trim();
    if (updatedText === "") {
        showToast("Note content cannot be empty!", "warning");
        return;
    }

    notes[index].text = updatedText;
    notes[index].date = "Updated: " + new Date().toLocaleString();
    
    saveToLocalStorage();
    
    // UI resets & updates
    textarea.disabled = true;
    if (saveBtn) saveBtn.classList.remove("visible");
    
    displayNotes();
    
    // If drawer is active, refresh it
    const drawer = document.getElementById("favoritesDrawer");
    if (drawer && drawer.classList.contains("active")) {
        displayFavoritesOnly();
    }

    showToast("Note updated successfully!", "success");
}

function toggleFavourite(index) {
    notes[index].favourite = !notes[index].favourite;
    saveToLocalStorage();
    
    displayNotes();
    
    // If favorites drawer is active, refresh it
    const drawer = document.getElementById("favoritesDrawer");
    if (drawer && drawer.classList.contains("active")) {
        displayFavoritesOnly();
    }

    const state = notes[index].favourite ? "added to favorites ✨" : "removed from favorites";
    showToast(`Note ${state}`, notes[index].favourite ? "success" : "info");
}

// Helpers to style tags dynamically on cards
function getTagColorStyles(tag) {
    const colorMap = {
        'Work': { color: '#6366f1', bg: 'rgba(99, 102, 241, 0.1)' },
        'Personal': { color: '#10b981', bg: 'rgba(16, 185, 129, 0.1)' },
        'Study': { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)' },
        'Ideas': { color: '#ec4899', bg: 'rgba(236, 72, 153, 0.1)' }
    };
    return colorMap[tag] || { color: '#64748b', bg: 'var(--bg-element)' };
}

// Dynamic Counter Badge updates
function updateBadgesAndStats() {
    const totalCount = notes.length;
    const favCount = notes.filter(n => n.favourite).length;

    // Badges
    document.getElementById("badgeAllCount").innerText = totalCount;
    document.getElementById("badgeFavCount").innerText = favCount;
    
    // Stats Widget
    document.getElementById("statTotal").innerText = totalCount;
    document.getElementById("statFavs").innerText = favCount;

    // Small dot indicator in top action bar
    const favDot = document.getElementById("favBadgeDot");
    if (favDot) {
        favDot.style.display = favCount > 0 ? 'block' : 'none';
    }
}

// Card layout HTML Generator
function generateNoteCardHtml(note, index) {
    const style = getTagColorStyles(note.tag);
    const starClass = note.favourite ? 'is-fav' : '';
    
    return `
        <div class="note-card" style="--card-tag-color: ${style.color}; --card-tag-bg: ${style.bg};">
            <div class="note-card-header">
                <span class="note-tag-badge">${note.tag}</span>
                <span class="note-date">${note.date}</span>
            </div>
            
            <div class="note-body">
                <textarea id="edit-${index}" class="note-text-edit" disabled>${note.text}</textarea>
            </div>
            
            <div class="note-card-footer">
                <div class="card-actions">
                    <button class="card-btn fav-toggle-btn ${starClass}" onclick="toggleFavourite(${index})" title="Toggle Favorite">
                        <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                    </button>
                    <button class="card-btn edit-toggle-btn" onclick="enableEdit(${index})" title="Edit Note">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button class="card-btn save-toggle-btn" id="save-btn-${index}" onclick="saveNote(${index})" title="Save Changes">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    </button>
                </div>
                <button class="card-btn delete-toggle-btn" onclick="deleteNote(${index})" title="Delete Note">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            </div>
        </div>
    `;
}

// Display Main Canvas Grid (with category & search filtering)
function displayNotes() {
    const notesList = document.getElementById("notesList");
    if (!notesList) return;

    notesList.innerHTML = "";
    updateBadgesAndStats();

    // Filtering logic
    const filteredNotes = notes.map((note, index) => ({ note, index }))
        .filter(item => {
            const matchesTag = currentFilterTag === 'All' || item.note.tag === currentFilterTag;
            const matchesSearch = item.note.text.toLowerCase().includes(currentSearchQuery);
            return matchesTag && matchesSearch;
        });

    if (filteredNotes.length === 0) {
        // Render Empty State
        notesList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="9" y1="9" x2="15" y2="9"></line><line x1="9" y1="13" x2="15" y2="13"></line><line x1="9" y1="17" x2="13" y2="17"></line></svg>
                </div>
                <h3 class="empty-title">No notes found</h3>
                <p class="empty-desc">
                    ${currentSearchQuery 
                        ? 'Try adjusting your search keywords to find what you are looking for.' 
                        : 'Your canvas is clear. Click "Create Note" to write down your first set of notes!'}
                </p>
            </div>
        `;
        return;
    }

    filteredNotes.forEach(item => {
        notesList.innerHTML += generateNoteCardHtml(item.note, item.index);
    });
}

// Display Favorites Drawer Content
function displayFavoritesOnly() {
    const favSection = document.getElementById("favouriteSection");
    if (!favSection) return;

    favSection.innerHTML = "";
    const favNotes = notes.map((note, index) => ({ note, index })).filter(item => item.note.favourite);

    if (favNotes.length === 0) {
        favSection.innerHTML = `
            <div class="empty-state" style="padding: 32px 16px; border-style: solid;">
                <div class="empty-icon" style="background-color: var(--fav-glow); color: var(--fav);">
                    <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                </div>
                <h3 class="empty-title" style="font-size: 16px;">No favorites yet</h3>
                <p class="empty-desc" style="font-size: 12px;">Mark some notes as favorites, and they will display in this separate section!</p>
            </div>
        `;
        return;
    }

    favNotes.forEach(item => {
        favSection.innerHTML += generateNoteCardHtml(item.note, item.index);
    });
}