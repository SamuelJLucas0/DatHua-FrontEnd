import { getSucursalById, updateSucursal } from "../js/authService.js";

// Variables globales
let sucursalActual = null;
let currentToken = null;

// Obtener ID de la URL
const urlParams = new URLSearchParams(window.location.search);
const sucursalId = urlParams.get('sucursalId');

// Elementos DOM
const loadingState = document.getElementById('loadingState');
const formContent = document.getElementById('formContent');
const form = document.getElementById('editSucursalForm');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const breadcrumbDetalle = document.getElementById('breadcrumbDetalle');

// Campos del formulario
const sucursalIdInput = document.getElementById('sucursalId');
const nameInput = document.getElementById('name');
const locationInput = document.getElementById('location');
const descriptionInput = document.getElementById('description');
const statusSelect = document.getElementById('status');
const createdAtSpan = document.getElementById('createdAt');
const updatedAtSpan = document.getElementById('updatedAt');

// Modal
const modal = document.getElementById('confirmModal');
let pendingSave = false;

// Toast
const toast = document.getElementById('toast');

// ============================================================
// FUNCIONES DE UTILIDAD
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
    
    // Cerrar modal
    document.querySelector('.modal-close').onclick = closeModal;
    document.getElementById('modalCancelBtn').onclick = closeModal;
    modal.onclick = (e) => {
        if (e.target === modal) closeModal();
    };
}

function setLoading(loading) {
    if (loading) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    } else {
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Guardar cambios';
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================================
// CARGA DE DATOS
// ============================================================

async function loadSucursal() {
    if (!sucursalId) {
        showToast('No se especificó una sucursal', 'error');
        setTimeout(() => {
            window.location.href = 'home_page.html';
        }, 2000);
        return;
    }

    currentToken = localStorage.getItem('token');
    if (!currentToken) {
        showToast('Sesión no encontrada', 'error');
        setTimeout(() => {
            window.location.href = '../login.html';
        }, 2000);
        return;
    }

    try {
        const result = await getSucursalById(sucursalId, currentToken);
        
        if (result.status !== 200) {
            throw new Error(result.data?.message || 'Error al cargar la sucursal');
        }
        
        // Manejar diferentes formatos de respuesta
        sucursalActual = result.data.data || result.data;
        
        // Llenar formulario
        sucursalIdInput.value = sucursalActual.sucursalId;
        nameInput.value = sucursalActual.name || '';
        locationInput.value = sucursalActual.location || '';
        descriptionInput.value = sucursalActual.description || '';
        statusSelect.value = sucursalActual.status || 'Normal';
        
        // Mostrar fechas
        if (sucursalActual.createdAt) {
            createdAtSpan.textContent = new Date(sucursalActual.createdAt).toLocaleString();
        }
        if (sucursalActual.updatedAt) {
            updatedAtSpan.textContent = new Date(sucursalActual.updatedAt).toLocaleString();
        } else {
            updatedAtSpan.textContent = 'No disponible';
        }
        
        // Actualizar breadcrumb del detalle
        if (breadcrumbDetalle) {
            breadcrumbDetalle.href = `sucursal-detalle.html?sucursalId=${sucursalActual.sucursalId}`;
        }
        
        // Mostrar contenido
        loadingState.style.display = 'none';
        formContent.style.display = 'block';
        
    } catch (error) {
        console.error('Error cargando sucursal:', error);
        showToast(error.message || 'Error al cargar la sucursal', 'error');
        setTimeout(() => {
            window.location.href = 'home_page.html';
        }, 2000);
    }
}

// ============================================================
// GUARDAR DATOS
// ============================================================

async function saveSucursal() {
    // Validaciones
    const name = nameInput.value.trim();
    if (!name) {
        showToast('El nombre de la sucursal es requerido', 'error');
        nameInput.focus();
        return;
    }
    
    const data = {
        sucursalId: parseInt(sucursalIdInput.value),
        name: name,
        location: locationInput.value.trim() || null,
        description: descriptionInput.value.trim() || null,
        status: statusSelect.value
    };
    
    console.log('Enviando datos:', data);
    
    setLoading(true);
    
    try {
        const result = await updateSucursal(data, currentToken);
        
        console.log('Respuesta:', result);
        
        if (result.status === 200) {
            showToast('✅ Sucursal actualizada exitosamente', 'success');
            
            // Redirigir al detalle después de 1.5 segundos
            setTimeout(() => {
                window.location.href = `sucursal-detalle.html?sucursalId=${sucursalActual.sucursalId}`;
            }, 1500);
        } else {
            const errorMsg = result.data?.message || 'Error al actualizar la sucursal';
            showToast(`❌ ${errorMsg}`, 'error');
            setLoading(false);
        }
    } catch (error) {
        console.error('Error guardando:', error);
        showToast(`❌ ${error.message || 'Error de conexión'}`, 'error');
        setLoading(false);
    }
}

// ============================================================
// EVENT LISTENERS
// ============================================================

// Submit del formulario
form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Mostrar modal de confirmación
    showModal('¿Estás seguro de guardar los cambios en esta sucursal?', () => {
        saveSucursal();
    });
});

// Botón cancelar
cancelBtn.addEventListener('click', () => {
    if (sucursalActual) {
        window.location.href = `sucursal-detalle.html?sucursalId=${sucursalActual.sucursalId}`;
    } else {
        window.location.href = 'home_page.html';
    }
});

// Validación en tiempo real para el nombre
nameInput.addEventListener('input', () => {
    if (nameInput.value.trim() === '') {
        nameInput.style.borderColor = '#ef4444';
    } else {
        nameInput.style.borderColor = '';
    }
});

// ============================================================
// INICIALIZACIÓN
// ============================================================

loadSucursal();
console.log('Editar Sucursal Page Loaded');