import { getSucursales, getAgentesBySucursal } from "../js/authService.js";

// Variables globales
let sucursales = [];
let agentes = [];
let incidentes = [];
let currentToken = null;

// Elementos DOM
const loadingState = document.getElementById('loadingState');
const mainContent = document.getElementById('mainContent');
const criticalCountSpan = document.getElementById('criticalCount');
const warningCountSpan = document.getElementById('warningCount');
const infoCountSpan = document.getElementById('infoCount');
const resolvedCountSpan = document.getElementById('resolvedCount');
const incidentsList = document.getElementById('incidentsList');
const emptyState = document.getElementById('emptyState');
const statusFilter = document.getElementById('statusFilter');
const severityFilter = document.getElementById('severityFilter');
const sucursalFilter = document.getElementById('sucursalFilter');
const searchInput = document.getElementById('searchInput');
const lastUpdateSpan = document.getElementById('lastUpdate');
const refreshBtn = document.getElementById('refreshIncidentsBtn');
const acknowledgeAllBtn = document.getElementById('acknowledgeAllBtn');

// Modal
const incidentModal = document.getElementById('incidentModal');
const confirmModal = document.getElementById('confirmModal');
let currentIncidentId = null;

// Toast
const toast = document.getElementById('toast');

function showToast(message, type = 'success') {
    toast.className = `toast ${type}`;
    toast.querySelector('#toastMessage').textContent = message;
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

function closeModals() {
    incidentModal.style.display = 'none';
    confirmModal.style.display = 'none';
    currentIncidentId = null;
}

function updateLastUpdate() {
    const now = new Date();
    lastUpdateSpan.textContent = `Última actualización: ${now.toLocaleTimeString()}`;
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Generar incidentes simulados basados en sucursales y agentes - CORREGIDO
function generateIncidentes() {
    // Array de incidentes posibles con estructura correcta
    const incidentesPosibles = [
        // Incidentes críticos
        { severidad: 'critico', titulo: 'Pérdida de conectividad', descripcion: 'El agente ha perdido comunicación con el servidor central' },
        { severidad: 'critico', titulo: 'Latencia crítica', descripcion: 'La latencia superó el umbral permitido (>200ms)' },
        { severidad: 'critico', titulo: 'Agente offline', descripcion: 'El agente no reporta métricas desde hace más de 5 minutos' },
        { severidad: 'critico', titulo: 'Servicio caído', descripcion: 'El servicio de monitoreo se encuentra interrumpido' },
        // Incidentes de advertencia
        { severidad: 'advertencia', titulo: 'Alta pérdida de paquetes', descripcion: 'La pérdida de paquetes superó el 10%' },
        { severidad: 'advertencia', titulo: 'Latencia elevada', descripcion: 'La latencia superó el umbral de advertencia (>100ms)' },
        { severidad: 'advertencia', titulo: 'Tráfico anómalo', descripcion: 'Se detectó un pico inusual de tráfico' },
        { severidad: 'advertencia', titulo: 'CPU elevada', descripcion: 'El uso de CPU superó el 80%' },
        { severidad: 'advertencia', titulo: 'Memoria baja', descripcion: 'La memoria disponible está por debajo del 20%' },
        // Incidentes informativos
        { severidad: 'info', titulo: 'Agente reconectado', descripcion: 'El agente restableció la conexión exitosamente' },
        { severidad: 'info', titulo: 'Mantenimiento programado', descripcion: 'Se ha programado una ventana de mantenimiento' },
        { severidad: 'info', titulo: 'Actualización completada', descripcion: 'La actualización del firmware se completó con éxito' },
        { severidad: 'info', titulo: 'Respaldo exitoso', descripcion: 'El respaldo de configuración se completó correctamente' },
        { severidad: 'info', titulo: 'Nuevo agente registrado', descripcion: 'Se ha registrado un nuevo agente en la sucursal' }
    ];
    
    const incidentesGenerados = [];
    const now = new Date();
    
    // Si no hay sucursales, devolver array vacío
    if (!sucursales || sucursales.length === 0) {
        return incidentesGenerados;
    }
    
    // Generar incidentes para cada sucursal
    for (const sucursal of sucursales) {
        // Determinar severidad base basada en el estado de la sucursal
        let severidadBase = 'info';
        if (sucursal.status === 'Critico') severidadBase = 'critico';
        else if (sucursal.status === 'Advertencia') severidadBase = 'advertencia';
        
        // Generar 1-3 incidentes por sucursal
        const numIncidentes = Math.floor(Math.random() * 3) + 1;
        
        for (let i = 0; i < numIncidentes; i++) {
            let severidad = severidadBase;
            // Aleatoriamente cambiar severidad para variedad
            const random = Math.random();
            if (random < 0.2 && severidadBase !== 'critico') severidad = 'critico';
            else if (random < 0.4 && severidadBase !== 'advertencia') severidad = 'advertencia';
            else if (random < 0.6 && severidadBase !== 'info') severidad = 'info';
            
            // Filtrar incidentes posibles por severidad
            const incidentesFiltrados = incidentesPosibles.filter(inc => inc.severidad === severidad);
            
            // Si no hay incidentes de esa severidad, usar informativo
            if (incidentesFiltrados.length === 0) {
                const incidentesInfo = incidentesPosibles.filter(inc => inc.severidad === 'info');
                if (incidentesInfo.length > 0) {
                    const incidenteInfo = incidentesInfo[Math.floor(Math.random() * incidentesInfo.length)];
                    severidad = 'info';
                    agregarIncidente();
                }
            } else {
                const incidenteSeleccionado = incidentesFiltrados[Math.floor(Math.random() * incidentesFiltrados.length)];
                agregarIncidente(incidenteSeleccionado);
            }
            
            function agregarIncidente(incidenteData = null) {
                if (!incidenteData) {
                    const incidenteInfo = incidentesPosibles.find(inc => inc.severidad === 'info');
                    if (!incidenteInfo) return;
                    incidenteData = incidenteInfo;
                }
                
                const fecha = new Date(now);
                fecha.setHours(now.getHours() - Math.floor(Math.random() * 48));
                
                const agentesSucursal = agentes.filter(a => a.sucursalId === sucursal.sucursalId);
                const agente = agentesSucursal.length > 0 ? agentesSucursal[Math.floor(Math.random() * agentesSucursal.length)] : null;
                
                incidentesGenerados.push({
                    id: incidentesGenerados.length + 1,
                    sucursalId: sucursal.sucursalId,
                    sucursalNombre: sucursal.name,
                    agenteId: agente ? agente.agenteId : null,
                    agenteNombre: agente ? agente.name : 'Sistema',
                    titulo: incidenteData.titulo,
                    descripcion: incidenteData.descripcion,
                    severidad: incidenteData.severidad,
                    estado: Math.random() > 0.6 ? 'resuelto' : 'activo',
                    fecha: fecha,
                    fechaResolucion: null,
                    metrica: {
                        latency: Math.floor(Math.random() * 200 + 20),
                        loss: parseFloat((Math.random() * 30).toFixed(1)),
                        traffic: Math.floor(Math.random() * 500 + 100)
                    }
                });
            }
        }
    }
    
    // Ordenar por fecha (más recientes primero)
    incidentesGenerados.sort((a, b) => b.fecha - a.fecha);
    
    return incidentesGenerados;
}

async function loadData() {
    currentToken = localStorage.getItem('token');
    
    if (!currentToken) {
        showToast('Sesión no encontrada', 'error');
        setTimeout(() => {
            window.location.href = '../login.html';
        }, 2000);
        return;
    }
    
    try {
        const res = await getSucursales(currentToken);
        sucursales = res.data || res;
        
        if (!Array.isArray(sucursales)) {
            sucursales = [];
        }
        
        // Cargar agentes
        agentes = [];
        for (const sucursal of sucursales) {
            try {
                const agentesRes = await getAgentesBySucursal(sucursal.sucursalId, currentToken);
                let agentesList = [];
                
                if (agentesRes && agentesRes.data && agentesRes.data.data) {
                    agentesList = agentesRes.data.data;
                } else if (agentesRes && agentesRes.data && Array.isArray(agentesRes.data)) {
                    agentesList = agentesRes.data;
                } else if (Array.isArray(agentesRes)) {
                    agentesList = agentesRes;
                }
                
                agentesList.forEach(agente => {
                    agentes.push({
                        ...agente,
                        sucursalNombre: sucursal.name,
                        sucursalId: sucursal.sucursalId
                    });
                });
            } catch (error) {
                console.error(`Error cargando agentes para sucursal ${sucursal.sucursalId}:`, error);
            }
        }
        
        // Generar incidentes
        incidentes = generateIncidentes();
        
        // Llenar filtro de sucursales
        sucursalFilter.innerHTML = '<option value="all">Todas</option>';
        sucursales.forEach(s => {
            sucursalFilter.innerHTML += `<option value="${s.sucursalId}">${escapeHtml(s.name)}</option>`;
        });
        
        updateKPIs();
        renderIncidentes();
        updateLastUpdate();
        
        loadingState.style.display = 'none';
        mainContent.style.display = 'block';
        
    } catch (error) {
        console.error('Error cargando datos:', error);
        showToast('Error al cargar datos', 'error');
        loadingState.style.display = 'none';
        // Mostrar al menos un mensaje en la lista
        incidentsList.innerHTML = `
            <div class="empty-state" style="display: block;">
                <div class="empty-card">
                    <div class="empty-icon">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <h2>Error al cargar incidentes</h2>
                    <p>No se pudieron cargar los datos. Por favor, intenta nuevamente.</p>
                    <button class="btn-primary" id="retryBtn">
                        <i class="fas fa-sync-alt"></i>
                        Reintentar
                    </button>
                </div>
            </div>
        `;
        
        const retryBtn = document.getElementById('retryBtn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => {
                loadingState.style.display = 'flex';
                mainContent.style.display = 'none';
                loadData();
            });
        }
    }
}

function updateKPIs() {
    const critical = incidentes.filter(i => i.severidad === 'critico' && i.estado === 'activo').length;
    const warning = incidentes.filter(i => i.severidad === 'advertencia' && i.estado === 'activo').length;
    const info = incidentes.filter(i => i.severidad === 'info' && i.estado === 'activo').length;
    const resolved = incidentes.filter(i => i.estado === 'resuelto').length;
    
    criticalCountSpan.textContent = critical;
    warningCountSpan.textContent = warning;
    infoCountSpan.textContent = info;
    resolvedCountSpan.textContent = resolved;
}

function filterIncidentes() {
    const status = statusFilter.value;
    const severity = severityFilter.value;
    const sucursalId = parseInt(sucursalFilter.value);
    const searchTerm = searchInput.value.toLowerCase();
    
    let filtered = [...incidentes];
    
    if (status !== 'all') {
        filtered = filtered.filter(i => i.estado === status);
    }
    
    if (severity !== 'all') {
        filtered = filtered.filter(i => i.severidad === severity);
    }
    
    if (sucursalId !== 'all') {
        filtered = filtered.filter(i => i.sucursalId === sucursalId);
    }
    
    if (searchTerm) {
        filtered = filtered.filter(i => 
            i.titulo.toLowerCase().includes(searchTerm) ||
            i.descripcion.toLowerCase().includes(searchTerm) ||
            i.sucursalNombre.toLowerCase().includes(searchTerm)
        );
    }
    
    return filtered;
}

function renderIncidentes() {
    const filtered = filterIncidentes();
    
    if (filtered.length === 0) {
        incidentsList.style.display = 'none';
        emptyState.style.display = 'block';
        return;
    }
    
    incidentsList.style.display = 'flex';
    emptyState.style.display = 'none';
    
    const severityIcon = {
        critico: 'fa-circle-exclamation',
        advertencia: 'fa-triangle-exclamation',
        info: 'fa-info-circle'
    };
    
    incidentsList.innerHTML = filtered.map(incidente => {
        const severityClass = incidente.severidad;
        const statusClass = incidente.estado;
        const fecha = new Date(incidente.fecha);
        const tiempoRelativo = getRelativeTime(fecha);
        
        return `
            <div class="incident-card ${incidente.estado}" data-id="${incidente.id}">
                <div class="incident-left">
                    <div class="incident-icon ${severityClass}">
                        <i class="fas ${severityIcon[severityClass]}"></i>
                    </div>
                    <div class="incident-info">
                        <div class="incident-title">
                            ${escapeHtml(incidente.titulo)}
                            <span class="severity-badge ${severityClass}">
                                ${severityClass === 'critico' ? 'Crítico' : (severityClass === 'advertencia' ? 'Advertencia' : 'Informativo')}
                            </span>
                        </div>
                        <div class="incident-description">
                            ${escapeHtml(incidente.descripcion)}
                        </div>
                        <div class="incident-meta">
                            <span><i class="fas fa-building"></i> ${escapeHtml(incidente.sucursalNombre)}</span>
                            <span><i class="fas fa-microchip"></i> ${escapeHtml(incidente.agenteNombre)}</span>
                            <span><i class="fas fa-clock"></i> ${tiempoRelativo}</span>
                        </div>
                    </div>
                </div>
                <div class="incident-right">
                    <span class="incident-status ${statusClass}">
                        ${incidente.estado === 'activo' ? 'Activo' : 'Resuelto'}
                    </span>
                    ${incidente.estado === 'activo' ? `
                        <button class="btn-resolve" data-id="${incidente.id}">
                            <i class="fas fa-check"></i> Resolver
                        </button>
                    ` : ''}
                    <button class="btn-view-detail" data-id="${incidente.id}">
                        <i class="fas fa-eye"></i> Detalle
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // Event listeners para botones
    document.querySelectorAll('.btn-resolve').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            resolveIncidente(id);
        });
    });
    
    document.querySelectorAll('.btn-view-detail').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.id);
            showIncidentDetail(id);
        });
    });
}

function getRelativeTime(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Hace unos segundos';
    if (diffMins < 60) return `Hace ${diffMins} minuto${diffMins !== 1 ? 's' : ''}`;
    if (diffHours < 24) return `Hace ${diffHours} hora${diffHours !== 1 ? 's' : ''}`;
    return `Hace ${diffDays} día${diffDays !== 1 ? 's' : ''}`;
}

function resolveIncidente(id) {
    const incidente = incidentes.find(i => i.id === id);
    if (incidente && incidente.estado === 'activo') {
        incidente.estado = 'resuelto';
        incidente.fechaResolucion = new Date();
        updateKPIs();
        renderIncidentes();
        showToast(`Incidente "${incidente.titulo}" resuelto`, 'success');
    }
}

function resolveAllIncidentes() {
    incidentes.forEach(incidente => {
        if (incidente.estado === 'activo') {
            incidente.estado = 'resuelto';
            incidente.fechaResolucion = new Date();
        }
    });
    updateKPIs();
    renderIncidentes();
    showToast('Todos los incidentes han sido marcados como resueltos', 'success');
}

function showIncidentDetail(id) {
    const incidente = incidentes.find(i => i.id === id);
    if (!incidente) return;
    
    const severityClass = incidente.severidad;
    const severityIcon = {
        critico: 'fa-circle-exclamation',
        advertencia: 'fa-triangle-exclamation',
        info: 'fa-info-circle'
    };
    
    const modalBody = document.getElementById('incidentModalBody');
    const fecha = new Date(incidente.fecha);
    const fechaResolucion = incidente.fechaResolucion ? new Date(incidente.fechaResolucion) : null;
    
    modalBody.innerHTML = `
        <div class="incident-detail-header">
            <div class="incident-detail-icon ${severityClass}">
                <i class="fas ${severityIcon[severityClass]}"></i>
            </div>
            <div class="incident-detail-title">
                <h4>${escapeHtml(incidente.titulo)}</h4>
                <span class="severity-badge ${severityClass}">
                    ${severityClass === 'critico' ? 'Crítico' : (severityClass === 'advertencia' ? 'Advertencia' : 'Informativo')}
                </span>
            </div>
        </div>
        
        <div class="incident-detail-info">
            <div class="info-row">
                <span class="info-label">Sucursal:</span>
                <span class="info-value">${escapeHtml(incidente.sucursalNombre)}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Agente:</span>
                <span class="info-value">${escapeHtml(incidente.agenteNombre)}</span>
            </div>
            <div class="info-row">
                <span class="info-label">Fecha y hora:</span>
                <span class="info-value">${fecha.toLocaleString()}</span>
            </div>
            ${incidente.fechaResolucion ? `
                <div class="info-row">
                    <span class="info-label">Fecha resolución:</span>
                    <span class="info-value">${fechaResolucion.toLocaleString()}</span>
                </div>
            ` : ''}
            <div class="info-row">
                <span class="info-label">Estado:</span>
                <span class="info-value">${incidente.estado === 'activo' ? 'Activo' : 'Resuelto'}</span>
            </div>
        </div>
        
        <div class="incident-detail-description">
            <h5>Descripción del incidente</h5>
            <p>${escapeHtml(incidente.descripcion)}</p>
        </div>
        
        <div class="incident-detail-description">
            <h5>Métricas asociadas</h5>
            <div class="info-row">
                <span class="info-label">Latencia:</span>
                <span class="info-value">${incidente.metrica.latency} ms</span>
            </div>
            <div class="info-row">
                <span class="info-label">Pérdida de paquetes:</span>
                <span class="info-value">${incidente.metrica.loss}%</span>
            </div>
            <div class="info-row">
                <span class="info-label">Tráfico:</span>
                <span class="info-value">${incidente.metrica.traffic} MB/s</span>
            </div>
        </div>
    `;
    
    currentIncidentId = id;
    incidentModal.style.display = 'flex';
    
    // Configurar botón resolver en modal
    const resolveBtn = document.getElementById('resolveIncidentBtn');
    if (incidente.estado === 'activo') {
        resolveBtn.style.display = 'inline-flex';
        resolveBtn.onclick = () => {
            resolveIncidente(id);
            incidentModal.style.display = 'none';
        };
    } else {
        resolveBtn.style.display = 'none';
    }
}

// Event listeners
statusFilter.addEventListener('change', () => renderIncidentes());
severityFilter.addEventListener('change', () => renderIncidentes());
sucursalFilter.addEventListener('change', () => renderIncidentes());
searchInput.addEventListener('input', () => renderIncidentes());

refreshBtn.addEventListener('click', () => {
    incidentes = generateIncidentes();
    updateKPIs();
    renderIncidentes();
    updateLastUpdate();
    showToast('Incidentes actualizados', 'success');
});

acknowledgeAllBtn.addEventListener('click', () => {
    const modalMessage = document.getElementById('modalMessage');
    modalMessage.textContent = '¿Estás seguro de marcar todos los incidentes activos como resueltos?';
    confirmModal.style.display = 'flex';
});

document.getElementById('modalConfirmBtn').onclick = () => {
    resolveAllIncidentes();
    confirmModal.style.display = 'none';
};

document.getElementById('modalCancelBtn').onclick = () => {
    confirmModal.style.display = 'none';
};

// Modal close handlers
document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', closeModals);
});

document.getElementById('closeModalBtn')?.addEventListener('click', closeModals);

window.addEventListener('click', (e) => {
    if (e.target === incidentModal) closeModals();
    if (e.target === confirmModal) closeModals();
});

// Inicializar
loadData();
console.log('Incidentes Page Loaded');