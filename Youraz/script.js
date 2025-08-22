// Global variables
let staff = JSON.parse(localStorage.getItem('staff')) || [];
let absences = JSON.parse(localStorage.getItem('absences')) || [];
let currentEditingStaff = null;

// Gestion des utilisateurs
let users = JSON.parse(localStorage.getItem('users')) || [
    {
        username: 'admin',
        password: 'admin123',
        role: 'Admin',
        email: 'admin@example.com',
        active: true,
        createdAt: new Date().toISOString()
    }
];

let connectionLogs = JSON.parse(localStorage.getItem('connectionLogs')) || [];
let currentEditingUser = null;

// DOM elements
const navLinks = document.querySelectorAll('.nav-link');
const contentSections = document.querySelectorAll('.content-section');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    checkAdminAccess();
    
    // Gestionnaire pour le bouton de déconnexion
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    // Le reste de votre code d'initialisation
    initializeNavigation();
    initializeModals();
    initializeConverter();
    loadStaff();
    loadAbsences();
    updateDashboard();
    
    // Ajouter l'initialisation admin
    initializeAdminModals();
    initializeAdmin();
});

// Vérification de connexion
function checkAuth() {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn !== 'true') {
        window.location.href = 'login.html';
        return;
    }
    
    // Afficher le nom d'utilisateur
    const username = localStorage.getItem('username') || 'Admin';
    const userElement = document.getElementById('current-user');
    if (userElement) {
        userElement.textContent = username;
    }
}

// Contrôle d'accès à la section Admin
function checkAdminAccess() {
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const adminLink = document.querySelector('a[href="#admin"]');
    
    if (currentUser && currentUser.role === 'Staff') {
        // Cacher le lien Admin pour les utilisateurs Staff
        if (adminLink) {
            adminLink.style.display = 'none';
        }
        
        // Si on est déjà sur la page Admin, rediriger vers le Dashboard
        if (window.location.hash === '#admin') {
            window.location.hash = '#dashboard';
            showSection('dashboard');
        }
    } else {
        // Afficher le lien Admin pour les autres rôles
        if (adminLink) {
            adminLink.style.display = 'block';
        }
    }
}

// Fonction de déconnexion
function logout() {
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('username');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

// Navigation
function initializeNavigation() {
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = link.getAttribute('href').substring(1);
            
            // Vérifier l'accès à la section Admin
            if (targetSection === 'admin') {
                const currentUser = JSON.parse(localStorage.getItem('currentUser'));
                if (currentUser && currentUser.role === 'Staff') {
                    alert('Accès refusé. Vous n\'avez pas les permissions nécessaires.');
                    return;
                }
            }
            
            showSection(targetSection);
            
            // Update active link
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });
}

function showSection(sectionId) {
    contentSections.forEach(section => {
        section.classList.remove('active');
    });
    document.getElementById(sectionId).classList.add('active');
}

// Modal management
function initializeModals() {
    // Staff modal
    const staffModal = document.getElementById('staff-modal');
    const addStaffBtn = document.getElementById('add-staff-btn');
    const closeStaffModal = document.getElementById('close-staff-modal');
    const cancelStaff = document.getElementById('cancel-staff');
    const staffForm = document.getElementById('staff-form');

    if (addStaffBtn) {
        addStaffBtn.addEventListener('click', () => {
            currentEditingStaff = null;
            document.getElementById('staff-modal-title').textContent = 'Ajouter un membre';
            staffForm.reset();
            staffModal.style.display = 'block';
        });
    }

    if (closeStaffModal) {
        closeStaffModal.addEventListener('click', () => {
            staffModal.style.display = 'none';
        });
    }

    if (cancelStaff) {
        cancelStaff.addEventListener('click', () => {
            staffModal.style.display = 'none';
        });
    }

    if (staffForm) {
        staffForm.addEventListener('submit', handleStaffSubmit);
    }

    // Absence modal
    const absenceModal = document.getElementById('absence-modal');
    const addAbsenceBtn = document.getElementById('add-absence-btn');
    const closeAbsenceModal = document.getElementById('close-absence-modal');
    const cancelAbsence = document.getElementById('cancel-absence');
    const absenceForm = document.getElementById('absence-form');

    if (addAbsenceBtn) {
        addAbsenceBtn.addEventListener('click', () => {
            absenceForm.reset();
            populateStaffSelect();
            absenceModal.style.display = 'block';
        });
    }

    if (closeAbsenceModal) {
        closeAbsenceModal.addEventListener('click', () => {
            absenceModal.style.display = 'none';
        });
    }

    if (cancelAbsence) {
        cancelAbsence.addEventListener('click', () => {
            absenceModal.style.display = 'none';
        });
    }

    if (absenceForm) {
        absenceForm.addEventListener('submit', handleAbsenceSubmit);
    }

    // Close modals when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === staffModal) {
            staffModal.style.display = 'none';
        }
        if (e.target === absenceModal) {
            absenceModal.style.display = 'none';
        }
    });
}

// Staff management
function handleStaffSubmit(e) {
    e.preventDefault();
    
    const staffData = {
        id: currentEditingStaff ? currentEditingStaff.id : Date.now(),
        name: document.getElementById('staff-name').value,
        position: document.getElementById('staff-position').value,
        role: document.getElementById('staff-role').value,
        createdAt: currentEditingStaff ? currentEditingStaff.createdAt : new Date().toISOString()
    };

    if (currentEditingStaff) {
        const index = staff.findIndex(s => s.id === currentEditingStaff.id);
        staff[index] = staffData;
        addRecentActivity(`${staffData.name} a été modifié(e)`);
    } else {
        staff.push(staffData);
        addRecentActivity(`${staffData.name} a été ajouté(e) au staff`);
    }

    localStorage.setItem('staff', JSON.stringify(staff));
    loadStaff();
    updateDashboard();
    document.getElementById('staff-modal').style.display = 'none';
}

function loadStaff() {
    const staffGrid = document.getElementById('staff-grid');
    if (!staffGrid) return;
    
    if (staff.length === 0) {
        staffGrid.innerHTML = '<div class="no-data">Aucun membre du staff ajouté</div>';
        return;
    }

    staffGrid.innerHTML = staff.map(member => `
        <div class="staff-card">
            <div class="staff-header">
                <div class="staff-avatar">
                    ${member.name.charAt(0).toUpperCase()}
                </div>
                <div class="staff-info">
                    <h3>${member.name}</h3>
                    <p>${member.position}</p>
                </div>
            </div>
            <div class="staff-details">
                <div class="staff-detail">
                    <span class="detail-label">Rôle:</span>
                    <span class="detail-value">${member.role}</span>
                </div>
                <div class="staff-detail">
                    <span class="detail-label">Date d'ajout:</span>
                    <span class="detail-value">${new Date(member.createdAt).toLocaleDateString('fr-FR')}</span>
                </div>
            </div>
            <div class="staff-actions">
                <button class="btn btn-secondary" onclick="editStaff(${member.id})">
                    <i class="fas fa-edit"></i> Modifier
                </button>
                <button class="btn btn-danger" onclick="deleteStaff(${member.id})">
                    <i class="fas fa-trash"></i> Supprimer
                </button>
            </div>
        </div>
    `).join('');
}

function editStaff(id) {
    const member = staff.find(s => s.id === id);
    if (!member) return;
    
    currentEditingStaff = member;
    document.getElementById('staff-modal-title').textContent = 'Modifier le membre';
    document.getElementById('staff-name').value = member.name;
    document.getElementById('staff-position').value = member.position;
    document.getElementById('staff-role').value = member.role;
    
    document.getElementById('staff-modal').style.display = 'block';
}

function deleteStaff(id) {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce membre du staff ?')) {
        const member = staff.find(s => s.id === id);
        staff = staff.filter(s => s.id !== id);
        localStorage.setItem('staff', JSON.stringify(staff));
        addRecentActivity(`${member.name} a été supprimé(e) du staff`);
        loadStaff();
        updateDashboard();
    }
}

// Absence management
function handleAbsenceSubmit(e) {
    e.preventDefault();
    
    const absenceData = {
        id: Date.now(),
        staffId: document.getElementById('absence-staff').value,
        startDate: document.getElementById('absence-start').value,
        endDate: document.getElementById('absence-end').value,
        reason: document.getElementById('absence-reason').value,
        createdAt: new Date().toISOString()
    };

    absences.push(absenceData);
    localStorage.setItem('absences', JSON.stringify(absences));
    loadAbsences();
    updateDashboard();
    document.getElementById('absence-modal').style.display = 'none';
}

function loadAbsences() {
    const absencesGrid = document.getElementById('absences-grid');
    if (!absencesGrid) return;
    
    if (absences.length === 0) {
        absencesGrid.innerHTML = '<div class="no-data">Aucune absence enregistrée</div>';
        return;
    }

    absencesGrid.innerHTML = absences.map(absence => {
        const staffMember = staff.find(s => s.id == absence.staffId);
        return `
            <div class="absence-card">
                <div class="absence-header">
                    <h3>${staffMember ? staffMember.name : 'Membre inconnu'}</h3>
                    <span class="absence-status">En cours</span>
                </div>
                <div class="absence-details">
                    <div class="absence-detail">
                        <span class="detail-label">Du:</span>
                        <span class="detail-value">${new Date(absence.startDate).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <div class="absence-detail">
                        <span class="detail-label">Au:</span>
                        <span class="detail-value">${new Date(absence.endDate).toLocaleDateString('fr-FR')}</span>
                    </div>
                    <div class="absence-detail">
                        <span class="detail-label">Raison:</span>
                        <span class="detail-value">${absence.reason}</span>
                    </div>
                </div>
                <div class="absence-actions">
                    <button class="btn btn-danger" onclick="deleteAbsence(${absence.id})">
                        <i class="fas fa-trash"></i> Supprimer
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteAbsence(id) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette absence ?')) {
        const absence = absences.find(a => a.id === id);
        absences = absences.filter(a => a.id !== id);
        localStorage.setItem('absences', JSON.stringify(absences));
        loadAbsences();
        updateDashboard();
    }
}

function populateStaffSelect() {
    const staffSelect = document.getElementById('absence-staff');
    if (!staffSelect) return;
    
    staffSelect.innerHTML = '<option value="">Sélectionner un membre</option>';
    staff.forEach(member => {
        staffSelect.innerHTML += `<option value="${member.id}">${member.name}</option>`;
    });
}

// Dashboard
function updateDashboard() {
    const totalStaffElement = document.getElementById('total-staff');
    const presentStaffElement = document.getElementById('present-staff');
    const absentStaffElement = document.getElementById('absent-staff');
    
    if (totalStaffElement) totalStaffElement.textContent = staff.length;
    
    const today = new Date().toISOString().split('T')[0];
    const presentStaff = staff.filter(member => {
        const hasAbsence = absences.some(absence => 
            absence.staffId == member.id && 
            absence.startDate <= today && 
            absence.endDate >= today
        );
        return !hasAbsence;
    });
    
    if (presentStaffElement) presentStaffElement.textContent = presentStaff.length;
    if (absentStaffElement) absentStaffElement.textContent = staff.length - presentStaff.length;
}

// Converter
function initializeConverter() {
    const calculateBtn = document.getElementById('calculate-p2c');
    if (calculateBtn) {
        calculateBtn.addEventListener('click', calculateP2C);
    }
}

function calculateP2C() {
    const originalAmount = parseFloat(document.getElementById('original-amount').value);
    const p2cPercentage = parseFloat(document.getElementById('p2c-percentage').value);
    
    if (isNaN(originalAmount) || isNaN(p2cPercentage)) {
        alert('Veuillez entrer des valeurs valides');
        return;
    }
    
    const discountAmount = (originalAmount * p2cPercentage) / 100;
    const refundAmount = originalAmount - discountAmount;
    
    document.getElementById('discount-amount').textContent = discountAmount.toFixed(2) + ' €';
    document.getElementById('refund-amount').textContent = refundAmount.toFixed(2) + ' €';
}

// Admin functions
function initializeAdmin() {
    loadUsers();
    updateAdminStats();
}

function loadUsers() {
    const usersGrid = document.getElementById('users-grid');
    if (!usersGrid) return;
    
    if (users.length === 0) {
        usersGrid.innerHTML = '<div class="no-data">Aucun utilisateur créé</div>';
        return;
    }

    usersGrid.innerHTML = users.map(user => `
        <div class="user-card">
            <div class="user-header">
                <div class="user-avatar">
                    ${user.username.charAt(0).toUpperCase()}
                </div>
                <div class="user-info">
                    <h3>${user.username}</h3>
                    <p>${user.role}</p>
                </div>
            </div>
            <div class="user-details">
                <div class="user-detail">
                    <span class="detail-label">Email:</span>
                    <span class="detail-value">${user.email}</span>
                </div>
                <div class="user-detail">
                    <span class="detail-label">Statut:</span>
                    <span class="detail-value ${user.active ? 'active' : 'inactive'}">${user.active ? 'Actif' : 'Inactif'}</span>
                </div>
                <div class="user-detail">
                    <span class="detail-label">Créé le:</span>
                    <span class="detail-value">${new Date(user.createdAt).toLocaleDateString('fr-FR')}</span>
                </div>
            </div>
            <div class="user-actions">
                <button class="btn btn-secondary" onclick="editUser('${user.username}')">
                    <i class="fas fa-edit"></i> Modifier
                </button>
                <button class="btn btn-danger" onclick="deleteUser('${user.username}')">
                    <i class="fas fa-trash"></i> Supprimer
                </button>
            </div>
        </div>
    `).join('');
}

function editUser(username) {
    const user = users.find(u => u.username === username);
    if (!user) return;
    
    // Remplir le formulaire avec les données de l'utilisateur
    document.getElementById('user-modal-title').textContent = 'Modifier l\'utilisateur';
    document.getElementById('user-username').value = user.username;
    document.getElementById('user-username').readOnly = true; // Empêcher la modification du nom d'utilisateur
    document.getElementById('user-password').value = ''; // Ne pas afficher le mot de passe
    document.getElementById('user-password').placeholder = 'Laissez vide pour ne pas changer';
    document.getElementById('user-role').value = user.role;
    document.getElementById('user-email').value = user.email;
    
    currentEditingUser = user;
    document.getElementById('user-modal').style.display = 'block';
}

function deleteUser(username) {
    if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
        users = users.filter(u => u.username !== username);
        localStorage.setItem('users', JSON.stringify(users));
        loadUsers();
        updateAdminStats();
        alert('Utilisateur supprimé avec succès !');
    }
}

function updateAdminStats() {
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.active).length;
    
    // Mettre à jour les statistiques si les éléments existent
    const totalUsersElement = document.getElementById('total-users');
    const activeUsersElement = document.getElementById('active-users');
    
    if (totalUsersElement) totalUsersElement.textContent = totalUsers;
    if (activeUsersElement) activeUsersElement.textContent = activeUsers;
}

function handleUserSubmit(e) {
    e.preventDefault();
    
    const username = document.getElementById('user-username').value;
    const password = document.getElementById('user-password').value;
    const role = document.getElementById('user-role').value;
    const email = document.getElementById('user-email').value;
    
    if (!username || !role || !email) {
        alert('Veuillez remplir tous les champs obligatoires');
        return;
    }
    
    if (currentEditingUser) {
        // Modification d'un utilisateur existant
        const userIndex = users.findIndex(u => u.username === username);
        if (userIndex === -1) return;
        
        users[userIndex] = {
            ...users[userIndex],
            role: role,
            email: email
        };
        
        // Mettre à jour le mot de passe seulement s'il a été saisi
        if (password) {
            users[userIndex].password = password;
        }
        
        localStorage.setItem('users', JSON.stringify(users));
        
        // Réinitialiser le formulaire
        currentEditingUser = null;
        document.getElementById('user-username').readOnly = false;
        document.getElementById('user-password').placeholder = 'Entrez le mot de passe';
        
        loadUsers();
        updateAdminStats();
        document.getElementById('user-modal').style.display = 'none';
        
        alert('Utilisateur modifié avec succès !');
    } else {
        // Création d'un nouvel utilisateur
        if (!password) {
            alert('Le mot de passe est obligatoire pour un nouvel utilisateur');
            return;
        }
        
        const userData = {
            username: username,
            password: password,
            role: role,
            email: email,
            active: true,
            createdAt: new Date().toISOString()
        };

        // Vérifier si l'utilisateur existe déjà
        const existingUser = users.find(u => u.username === username);
        if (existingUser) {
            alert('Un utilisateur avec ce nom existe déjà !');
            return;
        }

        users.push(userData);
        localStorage.setItem('users', JSON.stringify(users));
        
        loadUsers();
        updateAdminStats();
        document.getElementById('user-modal').style.display = 'none';
        
        alert('Utilisateur créé avec succès ! Vous pouvez maintenant vous connecter avec ces identifiants.');
    }
}

function initializeAdminModals() {
    const userModal = document.getElementById('user-modal');
    const addUserBtn = document.getElementById('add-user-btn');
    const closeUserModal = document.getElementById('close-user-modal');
    const cancelUser = document.getElementById('cancel-user');
    const userForm = document.getElementById('user-form');

    if (addUserBtn) {
        addUserBtn.addEventListener('click', () => {
            // Réinitialiser le formulaire pour la création
            currentEditingUser = null;
            document.getElementById('user-modal-title').textContent = 'Ajouter un utilisateur';
            userForm.reset();
            document.getElementById('user-username').readOnly = false;
            document.getElementById('user-password').placeholder = 'Entrez le mot de passe';
            userModal.style.display = 'block';
        });
    }

    if (closeUserModal) {
        closeUserModal.addEventListener('click', () => {
            // Réinitialiser lors de la fermeture
            currentEditingUser = null;
            document.getElementById('user-username').readOnly = false;
            document.getElementById('user-password').placeholder = 'Entrez le mot de passe';
            userModal.style.display = 'none';
        });
    }

    if (cancelUser) {
        cancelUser.addEventListener('click', () => {
            // Réinitialiser lors de l'annulation
            currentEditingUser = null;
            document.getElementById('user-username').readOnly = false;
            document.getElementById('user-password').placeholder = 'Entrez le mot de passe';
            userModal.style.display = 'none';
        });
    }

    if (userForm) {
        userForm.addEventListener('submit', handleUserSubmit);
    }

    // Fermer le modal en cliquant à l'extérieur
    window.addEventListener('click', (e) => {
        if (e.target === userModal) {
            // Réinitialiser lors de la fermeture
            currentEditingUser = null;
            document.getElementById('user-username').readOnly = false;
            document.getElementById('user-password').placeholder = 'Entrez le mot de passe';
            userModal.style.display = 'none';
        }
    });
}

// Recent activity
function addRecentActivity(activity) {
    // Cette fonction peut être implémentée pour ajouter des activités récentes
    console.log('Activité:', activity);
}