// Configuración Page - Sin conexión a backend, solo UI/UX

// Elementos DOM
const tabs = document.querySelectorAll('.tab-btn');
const panes = document.querySelectorAll('.tab-pane');
const toast = document.getElementById('toast');
const modal = document.getElementById('confirmModal');

// ============================================================
// UTILIDADES
// ============================================================

function showToast(message, type = 'success') {
    toast.className = `toast ${type}`;
    toast.querySelector('#toastMessage').textContent = message;
    toast.style.display = 'block';
    
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

function showModal(message, onConfirm) {
    const modalMessage = document.getElementById('modalMessage');
    modalMessage.textContent = message;
    
    modal.style.display = 'flex';
    
    const confirmBtn = document.getElementById('modalConfirmBtn');
    const closeModal = () => {
        modal.style.display = 'none';
        confirmBtn.removeEventListener('click', onConfirmWrapper);
    };
    
    const onConfirmWrapper = () => {
        onConfirm();
        closeModal();
    };
    
    confirmBtn.removeEventListener('click', onConfirmWrapper);
    confirmBtn.addEventListener('click', onConfirmWrapper);
    
    document.querySelector('.modal-close').onclick = closeModal;
    document.getElementById('modalCancelBtn').onclick = closeModal;
    modal.onclick = (e) => {
        if (e.target === modal) closeModal();
    };
}

function closeModal() {
    modal.style.display = 'none';
}

// ============================================================
// TABS
// ============================================================

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const tabId = tab.dataset.tab;
        
        // Actualizar tabs
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Actualizar paneles
        panes.forEach(pane => {
            pane.style.display = 'none';
        });
        
        const activePane = document.getElementById(`${tabId}Tab`);
        if (activePane) {
            activePane.style.display = 'block';
        }
    });
});

// ============================================================
// CARGAR DATOS DEL PERFIL DESDE TOKEN
// ============================================================

function loadProfileFromToken() {
    const token = localStorage.getItem('token');
    
    if (!token) return;
    
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        
        const payload = JSON.parse(jsonPayload);
        
        let userName = payload.name || payload.username || payload.userName || payload.email?.split('@')[0] || "Usuario";
        let userEmail = payload.email || payload.mail || "usuario@dathua.com";
        let userRole = payload.role || payload.userRole || "Administrador";
        
        // Actualizar perfil
        document.getElementById('profileName').textContent = userName;
        document.getElementById('profileEmail').textContent = userEmail;
        document.getElementById('profileRole').textContent = userRole;
        
        document.getElementById('fullName').value = userName;
        document.getElementById('displayName').value = userName;
        document.getElementById('email').value = userEmail;
        
        // Actualizar última conexión
        const lastLogin = localStorage.getItem('lastLogin') || new Date().toLocaleString();
        document.getElementById('lastLogin').textContent = lastLogin;
        
    } catch (error) {
        console.error('Error decodificando token:', error);
    }
}

// ============================================================
// PERFIL
// ============================================================

const profileForm = document.getElementById('profileForm');

if (profileForm) {
    profileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const fullName = document.getElementById('fullName').value;
        const displayName = document.getElementById('displayName').value;
        const email = document.getElementById('email').value;
        const phone = document.getElementById('phone').value;
        const bio = document.getElementById('bio').value;
        
        // Guardar en localStorage
        localStorage.setItem('userFullName', fullName);
        localStorage.setItem('userDisplayName', displayName);
        localStorage.setItem('userEmail', email);
        localStorage.setItem('userPhone', phone);
        localStorage.setItem('userBio', bio);
        
        // Actualizar nombre mostrado
        const profileName = document.getElementById('profileName');
        if (profileName) profileName.textContent = displayName || fullName;
        
        showToast('Perfil actualizado correctamente', 'success');
    });
}

document.getElementById('cancelProfileBtn')?.addEventListener('click', () => {
    // Recargar datos guardados
    const savedName = localStorage.getItem('userFullName') || '';
    const savedDisplayName = localStorage.getItem('userDisplayName') || '';
    const savedEmail = localStorage.getItem('userEmail') || '';
    const savedPhone = localStorage.getItem('userPhone') || '';
    const savedBio = localStorage.getItem('userBio') || '';
    
    document.getElementById('fullName').value = savedName;
    document.getElementById('displayName').value = savedDisplayName;
    document.getElementById('email').value = savedEmail;
    document.getElementById('phone').value = savedPhone;
    document.getElementById('bio').value = savedBio;
    
    showToast('Cambios descartados', 'success');
});

document.getElementById('changeAvatarBtn')?.addEventListener('click', () => {
    showToast('Funcionalidad de avatar próximamente', 'success');
});

// ============================================================
// SEGURIDAD
// ============================================================

const securityForm = document.getElementById('securityForm');

if (securityForm) {
    securityForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const currentPassword = document.getElementById('currentPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        
        if (!currentPassword) {
            showToast('Ingresa tu contraseña actual', 'error');
            return;
        }
        
        if (newPassword.length < 8) {
            showToast('La nueva contraseña debe tener al menos 8 caracteres', 'error');
            return;
        }
        
        if (newPassword !== confirmPassword) {
            showToast('Las contraseñas no coinciden', 'error');
            return;
        }
        
        // Simular cambio de contraseña
        const lastChange = new Date().toLocaleDateString();
        document.getElementById('lastPasswordChange').textContent = `Hoy, ${new Date().toLocaleTimeString()}`;
        
        // Limpiar campos
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
        
        showToast('Contraseña actualizada correctamente', 'success');
    });
}

document.getElementById('cancelSecurityBtn')?.addEventListener('click', () => {
    document.getElementById('currentPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';
    showToast('Cambios descartados', 'success');
});

// Eliminar cuenta
document.getElementById('deleteAccountBtn')?.addEventListener('click', () => {
    showModal(
        '⚠️ Esta acción es irreversible. ¿Estás seguro de que deseas eliminar tu cuenta? Todos tus datos serán eliminados permanentemente.',
        () => {
            showToast('Cuenta eliminada. Redirigiendo...', 'success');
            setTimeout(() => {
                localStorage.clear();
                window.location.href = '../login.html';
            }, 2000);
        }
    );
});

// ============================================================
// PREFERENCIAS
// ============================================================

function loadPreferences() {
    const darkMode = localStorage.getItem('darkMode') === 'true';
    const autoRefresh = localStorage.getItem('autoRefresh') !== 'false';
    const collapsibleSidebar = localStorage.getItem('collapsibleSidebar') !== 'false';
    const language = localStorage.getItem('language') || 'es';
    const timezone = localStorage.getItem('timezone') || 'America/Mexico_City';
    
    document.getElementById('darkModeToggle').checked = darkMode;
    document.getElementById('autoRefreshToggle').checked = autoRefresh;
    document.getElementById('collapsibleSidebarToggle').checked = collapsibleSidebar;
    document.getElementById('timezone').value = timezone;
    
    // Aplicar modo oscuro si está activado
    if (darkMode) {
        document.body.classList.add('dark-mode');
    }
    
    // Marcar idioma activo
    document.querySelectorAll('.lang-btn').forEach(btn => {
        if (btn.dataset.lang === language) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
}

document.getElementById('darkModeToggle')?.addEventListener('change', (e) => {
    if (e.target.checked) {
        document.body.classList.add('dark-mode');
    } else {
        document.body.classList.remove('dark-mode');
    }
});

document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const lang = btn.dataset.lang;
        localStorage.setItem('language', lang);
        document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        showToast(`Idioma cambiado a ${lang === 'es' ? 'Español' : 'English'}`, 'success');
    });
});

document.getElementById('savePreferencesBtn')?.addEventListener('click', () => {
    const darkMode = document.getElementById('darkModeToggle').checked;
    const autoRefresh = document.getElementById('autoRefreshToggle').checked;
    const collapsibleSidebar = document.getElementById('collapsibleSidebarToggle').checked;
    const timezone = document.getElementById('timezone').value;
    
    localStorage.setItem('darkMode', darkMode);
    localStorage.setItem('autoRefresh', autoRefresh);
    localStorage.setItem('collapsibleSidebar', collapsibleSidebar);
    localStorage.setItem('timezone', timezone);
    
    showToast('Preferencias guardadas', 'success');
    
    // Recargar página para aplicar cambios
    setTimeout(() => {
        window.location.reload();
    }, 1500);
});

// ============================================================
// NOTIFICACIONES
// ============================================================

function loadNotifications() {
    const sucursalAlerts = localStorage.getItem('sucursalAlerts') !== 'false';
    const agenteAlerts = localStorage.getItem('agenteAlerts') !== 'false';
    const metricReports = localStorage.getItem('metricReports') === 'true';
    const emailNotifications = localStorage.getItem('emailNotifications') !== 'false';
    const reportFrequency = localStorage.getItem('reportFrequency') || 'weekly';
    
    document.getElementById('sucursalAlerts').checked = sucursalAlerts;
    document.getElementById('agenteAlerts').checked = agenteAlerts;
    document.getElementById('metricReports').checked = metricReports;
    document.getElementById('emailNotifications').checked = emailNotifications;
    document.getElementById('reportFrequency').value = reportFrequency;
}

document.getElementById('saveNotificationsBtn')?.addEventListener('click', () => {
    const sucursalAlerts = document.getElementById('sucursalAlerts').checked;
    const agenteAlerts = document.getElementById('agenteAlerts').checked;
    const metricReports = document.getElementById('metricReports').checked;
    const emailNotifications = document.getElementById('emailNotifications').checked;
    const reportFrequency = document.getElementById('reportFrequency').value;
    
    localStorage.setItem('sucursalAlerts', sucursalAlerts);
    localStorage.setItem('agenteAlerts', agenteAlerts);
    localStorage.setItem('metricReports', metricReports);
    localStorage.setItem('emailNotifications', emailNotifications);
    localStorage.setItem('reportFrequency', reportFrequency);
    
    showToast('Preferencias de notificaciones guardadas', 'success');
});

// ============================================================
// INICIALIZACIÓN
// ============================================================

function init() {
    loadProfileFromToken();
    loadPreferences();
    loadNotifications();
    
    // Guardar última conexión si no existe
    if (!localStorage.getItem('lastLogin')) {
        localStorage.setItem('lastLogin', new Date().toLocaleString());
    }
    
    // Fecha de último cambio de contraseña simulada
    if (!localStorage.getItem('lastPasswordChange')) {
        const lastChange = new Date();
        lastChange.setDate(lastChange.getDate() - 30);
        localStorage.setItem('lastPasswordChange', lastChange.toLocaleDateString());
    }
    
    document.getElementById('lastPasswordChange').textContent = localStorage.getItem('lastPasswordChange');
}

init();
console.log('Configuración Page Loaded');