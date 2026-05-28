import { getAgenteById, updateAgente, getSucursalById } from "../js/authService.js";

// Variables globales
let agenteActual = null;
let sucursalActual = null;
let currentToken = null;
let isNewAgente = false;

// Obtener parámetros de la URL
const urlParams = new URLSearchParams(window.location.search);
const agenteId = urlParams.get('agenteId');
const sucursalIdParam = urlParams.get('sucursalId');
const isNew = urlParams.get('new') === 'true';

// Elementos DOM
const loadingState = document.getElementById('loadingState');
const formContent = document.getElementById('formContent');
const form = document.getElementById('editAgenteForm');
const saveBtn = document.getElementById('saveBtn');
const cancelBtn = document.getElementById('cancelBtn');
const breadcrumbDetalle = document.getElementById('breadcrumbDetalle');
const breadcrumbAction = document.getElementById('breadcrumbAction');
const pageTitle = document.getElementById('pageTitle');
const pageDescription = document.getElementById('pageDescription');

// Campos del formulario
const agenteIdInput = document.getElementById('agenteId');
const sucursalIdInput = document.getElementById('sucursalId');
const nameInput = document.getElementById('name');
const ipAddressInput = document.getElementById('ipAddress');
const statusSelect = document.getElementById('status');
const descriptionInput = document.getElementById('description');

// Info adicional
const infoAgenteIdSpan = document.getElementById('infoAgenteId');
const infoSucursalNombreSpan = document.getElementById('infoSucursalNombre');
const createdAtSpan = document.getElementById('createdAt');

// Modal
const modal = document.getElementById('confirmModal');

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

function validateIP(ip) {
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    return ipRegex.test(ip);
}

// ============================================================
// CARGA DE DATOS
// ============================================================

async function loadSucursalInfo(sucursalId) {
    try {
        const result = await getSucursalById(sucursalId, currentToken);
        
        if (result.status === 200) {
            sucursalActual = result.data.data || result.data;
            infoSucursalNombreSpan.textContent = sucursalActual.name || 'No disponible';
            
            // Actualizar breadcrumb del detalle
            if (breadcrumbDetalle) {
                breadcrumbDetalle.href = `sucursal-detalle.html?sucursalId=${sucursalId}`;
                breadcrumbDetalle.textContent = sucursalActual.name;
            }
        } else {
            infoSucursalNombreSpan.textContent = 'No disponible';
        }
    } catch (error) {
        console.error('Error cargando sucursal:', error);
        infoSucursalNombreSpan.textContent = 'Error al cargar';
    }
}

async function loadAgente() {
    // Verificar si es nuevo agente o edición
    if (isNew) {
        isNewAgente = true;
        
        if (!sucursalIdParam) {
            showToast('No se especificó la sucursal', 'error');
            setTimeout(() => {
                window.location.href = 'home_page.html';
            }, 2000);
            return;
        }
        
        // Configurar UI para nuevo agente
        pageTitle.innerHTML = '<i class="fas fa-plus-circle"></i> Nuevo agente';
        pageDescription.textContent = 'Agrega un nuevo agente de monitoreo a la sucursal';
        breadcrumbAction.textContent = 'Nuevo agente';
        
        sucursalIdInput.value = sucursalIdParam;
        agenteIdInput.value = '';
        
        // Ocultar info de ID de agente
        infoAgenteIdSpan.textContent = 'Nuevo';
        
        // Cargar info de la sucursal
        await loadSucursalInfo(sucursalIdParam);
        
        // Mostrar formulario
        loadingState.style.display = 'none';
        formContent.style.display = 'block';
        return;
    }
    
    // Edición de agente existente
    if (!agenteId) {
        showToast('No se especificó un agente', 'error');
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
        const result = await getAgenteById(agenteId, currentToken);
        
        if (result.status !== 200) {
            throw new Error(result.data?.message || 'Error al cargar el agente');
        }
        
        // Manejar diferentes formatos de respuesta
        agenteActual = result.data.data || result.data;
        
        // Llenar formulario
        agenteIdInput.value = agenteActual.agenteId;
        sucursalIdInput.value = agenteActual.sucursalId;
        nameInput.value = agenteActual.name || '';
        ipAddressInput.value = agenteActual.ipAddress || '';
        statusSelect.value = agenteActual.status || 'Activo';
        descriptionInput.value = agenteActual.description || '';
        
        // Mostrar info adicional
        infoAgenteIdSpan.textContent = agenteActual.agenteId;
        if (agenteActual.createdAt) {
            createdAtSpan.textContent = new Date(agenteActual.createdAt).toLocaleString();
        }
        
        // Cargar información de la sucursal asociada
        await loadSucursalInfo(agenteActual.sucursalId);
        
        // Actualizar breadcrumb
        pageTitle.innerHTML = '<i class="fas fa-microchip"></i> Editar agente';
        breadcrumbAction.textContent = `Editar: ${escapeHtml(agenteActual.name)}`;
        
        // Mostrar contenido
        loadingState.style.display = 'none';
        formContent.style.display = 'block';
        
    } catch (error) {
        console.error('Error cargando agente:', error);
        showToast(error.message || 'Error al cargar el agente', 'error');
        setTimeout(() => {
            window.location.href = 'home_page.html';
        }, 2000);
    }
}

// ============================================================
// VALIDACIÓN DE IP EN TIEMPO REAL
// ============================================================

ipAddressInput.addEventListener('input', () => {
    const ip = ipAddressInput.value.trim();
    if (ip && !validateIP(ip)) {
        ipAddressInput.classList.add('error');
        ipAddressInput.classList.remove('valid');
    } else if (ip && validateIP(ip)) {
        ipAddressInput.classList.remove('error');
        ipAddressInput.classList.add('valid');
    } else {
        ipAddressInput.classList.remove('error');
        ipAddressInput.classList.remove('valid');
    }
});

// ============================================================
// GUARDAR DATOS
// ============================================================

async function saveAgente() {
    // Validaciones
    const name = nameInput.value.trim();
    if (!name) {
        showToast('El nombre del agente es requerido', 'error');
        nameInput.focus();
        return;
    }
    
    const ipAddress = ipAddressInput.value.trim();
    if (!ipAddress) {
        showToast('La dirección IP es requerida', 'error');
        ipAddressInput.focus();
        return;
    }
    
    if (!validateIP(ipAddress)) {
        showToast('Formato de IP inválido. Ejemplo: 192.168.1.1', 'error');
        ipAddressInput.focus();
        return;
    }
    
    const data = {
        sucursalId: parseInt(sucursalIdInput.value),
        name: name,
        ipAddress: ipAddress,
        description: descriptionInput.value.trim() || null,
        status: statusSelect.value
    };
    
    // Si es edición, incluir agenteId
    if (!isNewAgente && agenteIdInput.value) {
        data.agenteId = parseInt(agenteIdInput.value);
    }
    
    console.log('Enviando datos:', data);
    
    setLoading(true);
    
    try {
        let result;
        
        if (isNewAgente) {
            // Crear nuevo agente
            const { createAgente } = await import("../js/authService.js");
            result = await createAgente(data, currentToken);
        } else {
            // Actualizar agente existente
            result = await updateAgente(data, currentToken);
        }
        
        console.log('Respuesta:', result);
        
        if (result.status === 200 || result.status === 201) {
            showToast(`✅ ${isNewAgente ? 'Agente creado' : 'Agente actualizado'} exitosamente`, 'success');
            
            // Redirigir al detalle de la sucursal después de 1.5 segundos
            setTimeout(() => {
                window.location.href = `sucursal-detalle.html?sucursalId=${sucursalIdInput.value}`;
            }, 1500);
        } else {
            const errorMsg = result.data?.message || `Error al ${isNewAgente ? 'crear' : 'actualizar'} el agente`;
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
    
    const actionText = isNewAgente ? 'crear este nuevo agente' : 'guardar los cambios en este agente';
    showModal(`¿Estás seguro de ${actionText}?`, () => {
        saveAgente();
    });
});

// Botón cancelar
cancelBtn.addEventListener('click', () => {
    const redirectId = sucursalIdParam || (agenteActual?.sucursalId);
    if (redirectId) {
        window.location.href = `sucursal-detalle.html?sucursalId=${redirectId}`;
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

// Inicializar token
currentToken = localStorage.getItem('token');

loadAgente();
console.log('Editar Agente Page Loaded');