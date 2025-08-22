// Récupérer les utilisateurs depuis le localStorage
function getUsers() {
    const users = JSON.parse(localStorage.getItem('users'));
    if (!users || users.length === 0) {
        // Créer un utilisateur admin par défaut
        const defaultUsers = [
            {
                username: 'admin',
                password: 'admin123',
                role: 'Admin',
                email: 'admin@example.com',
                active: true,
                createdAt: new Date().toISOString()
            }
        ];
        localStorage.setItem('users', JSON.stringify(defaultUsers));
        return defaultUsers;
    }
    return users;
}

// Fonction de connexion
function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (!username || !password) {
        alert('Veuillez remplir tous les champs');
        return;
    }
    
    const users = getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user && user.active) {
        // Connexion réussie
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('username', user.username);
        localStorage.setItem('currentUser', JSON.stringify(user));
        
        // Rediriger vers le dashboard
        window.location.href = 'index.html';
    } else {
        alert('Nom d\'utilisateur ou mot de passe incorrect');
    }
}

// Initialisation de la page de connexion
document.addEventListener('DOMContentLoaded', function() {
    // Vérifier si l'utilisateur est déjà connecté
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn === 'true') {
        // Rediriger vers le dashboard si déjà connecté
        window.location.href = 'index.html';
        return;
    }
    
    // Ajouter l'événement de connexion au formulaire
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            login();
        });
    }
    
    // Ajouter l'événement de connexion au bouton
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', login);
    }
});