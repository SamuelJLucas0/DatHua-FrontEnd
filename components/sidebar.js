// Función para inicializar la navegación del sidebar
window.initializeSidebar = function() {
    const navButtons = document.querySelectorAll(".nav-btn");
    const currentPage = window.location.pathname.split("/").pop();

    navButtons.forEach(button => {
        const page = button.dataset.page;

        if (page === currentPage) {
            button.classList.add("active");
        }

        // Remover event listeners anteriores para evitar duplicados
        button.removeEventListener("click", button._listener);
        
        // Crear nuevo listener y guardar referencia
        const listener = () => {
            window.location.href = `./${page}`;
        };
        button.addEventListener("click", listener);
        button._listener = listener;
    });
};

// Función para obtener el nombre del usuario desde el token
window.loadUserFromToken = function() {
    const token = localStorage.getItem("token");
    const userNameElement = document.getElementById("sidebarUserName");
    const userRoleElement = document.getElementById("sidebarUserRole");
    
    if (!token) {
        if (userNameElement) userNameElement.textContent = "Usuario";
        return;
    }
    
    // Evitar ejecución múltiple
    if (window._userLoaded) return;
    window._userLoaded = true;
    
    try {
        // Decodificar el token JWT
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        
        const payload = JSON.parse(jsonPayload);
        
        console.log("Token payload (once):", payload);
        
        // Buscar el nombre del usuario
        let userName = null;
        let userRole = null;
        
        if (payload.name) userName = payload.name;
        else if (payload.username) userName = payload.username;
        else if (payload.userName) userName = payload.userName;
        else if (payload.email) userName = payload.email.split('@')[0];
        else if (payload.sub) userName = payload.sub;
        else if (payload.unique_name) userName = payload.unique_name;
        
        if (payload.role) userRole = payload.role;
        else if (payload.userRole) userRole = payload.userRole;
        else if (payload.rol) userRole = payload.rol;
        
        if (userNameElement) {
            userNameElement.textContent = userName || "Usuario";
        }
        
        if (userRoleElement) {
            userRoleElement.textContent = userRole || "Administrador";
        }
        
    } catch (error) {
        console.error("Error decodificando token:", error);
        if (userNameElement) userNameElement.textContent = "Usuario";
    }
};

// Función para logout
window.logout = function() {
    localStorage.removeItem("token");
    localStorage.removeItem("userName");
    localStorage.removeItem("userRole");
    window.location.href = "../login.html";
};

// Configurar logout button cuando exista
function setupLogoutButton() {
    const logoutBtn = document.getElementById("sidebarLogoutBtn");
    if (logoutBtn) {
        logoutBtn.removeEventListener("click", window.logout);
        logoutBtn.addEventListener("click", window.logout);
    }
}

// Observer para cuando el DOM cambie y se agregue el botón de logout
const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        if (mutation.addedNodes.length) {
            setupLogoutButton();
        }
    });
});

observer.observe(document.body, { childList: true, subtree: true });

// NO ejecutar nada automáticamente aquí
console.log("Sidebar script loaded, waiting for initialization");