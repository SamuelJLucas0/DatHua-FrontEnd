import { getSucursales, getAgentesBySucursal } from "../js/authService.js";

const emptyState = document.querySelector(".empty-state");
let dashboardContainer = null;

document.addEventListener("DOMContentLoaded", initHome);

/* =========================================================
   🔥 DASHBOARD LOGIC MEJORADA - VERSIÓN HORIZONTAL CON AGENTES
========================================================= */

async function initHome() {
    const token = localStorage.getItem("token");

    if (!token) {
        showEmptyState();
        return;
    }

    try {
        const res = await getSucursales(token);
        // Asegurarse de que sucursales sea un array
        const sucursales = Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []);
        
        if (!sucursales.length) {
            showEmptyState();
        } else {
            // Ocultar features cuando hay datos
            const featuresSection = document.querySelector('.features-section');
            if (featuresSection) featuresSection.style.display = 'none';
            
            await showDashboard(sucursales, token);
        }
    } catch (error) {
        console.error(error);
        showEmptyState();
    }
}

function showEmptyState() {
    if (dashboardContainer) dashboardContainer.remove();
    emptyState.style.display = "block";
    
    // Mostrar features section cuando está vacío
    const featuresSection = document.querySelector('.features-section');
    if (featuresSection) featuresSection.style.display = 'block';
}

/* =========================
   DASHBOARD VIEW - DISEÑO HORIZONTAL CON AGENTES VISIBLES
========================= */
async function showDashboard(sucursales, token) {
    emptyState.style.display = "none";
    
    // Ocultar features cuando hay datos
    const featuresSection = document.querySelector('.features-section');
    if (featuresSection) featuresSection.style.display = 'none';

    if (!dashboardContainer) {
        dashboardContainer = document.createElement("section");
        dashboardContainer.className = "dashboard-section";
        document.querySelector(".main-content").appendChild(dashboardContainer);
    }

    // Calcular estadísticas reales
    let totalAgentes = 0;
    let totalCriticos = 0;
    let totalAdvertencia = 0;
    
    // Obtener agentes por sucursal y calcular stats
    const sucursalesConAgentes = await Promise.all(
        sucursales.map(async (sucursal) => {
            try {
                const res = await getAgentesBySucursal(sucursal.sucursalId, token);
                // CORRECCIÓN: acceder a res.data.data porque la respuesta tiene dos niveles
                let agentes = [];
                
                // La respuesta es { status, data: { success, data: [] } }
                if (res && res.data && res.data.data) {
                    agentes = Array.isArray(res.data.data) ? res.data.data : [];
                } else if (res && res.data && Array.isArray(res.data)) {
                    agentes = res.data;
                } else if (Array.isArray(res)) {
                    agentes = res;
                }
                
                console.log(`Agentes para sucursal ${sucursal.sucursalId}:`, agentes);
                totalAgentes += agentes.length;
                
                if (sucursal.status === 'Critico') totalCriticos++;
                if (sucursal.status === 'Advertencia') totalAdvertencia++;
                
                return { ...sucursal, agentes };
            } catch (error) {
                console.error(`Error obteniendo agentes de ${sucursal.name}:`, error);
                return { ...sucursal, agentes: [] };
            }
        })
    );

    // Calcular latencia promedio simulada (puedes cambiarla por datos reales después)
    const latenciaPromedio = Math.floor(Math.random() * 50) + 20;
    const totalSucursales = sucursalesConAgentes.length;

    // Renderizar KPIs
    dashboardContainer.innerHTML = `
        <!-- KPIs -->
        <div class="kpi-grid">
            <div class="kpi-card">
                <div class="kpi-header">
                    <span>Total</span>
                    <div class="kpi-icon orange">
                        <i class="fas fa-building"></i>
                    </div>
                </div>
                <div class="kpi-value">${totalSucursales}</div>
                <div class="kpi-label">Sucursales</div>
                <div class="kpi-trend">
                    <i class="fas fa-check-circle trend-up"></i>
                    <span>Activas</span>
                </div>
            </div>
            
            <div class="kpi-card">
                <div class="kpi-header">
                    <span>Desplegados</span>
                    <div class="kpi-icon blue">
                        <i class="fas fa-microchip"></i>
                    </div>
                </div>
                <div class="kpi-value">${totalAgentes}</div>
                <div class="kpi-label">Agentes monitoreados</div>
                <div class="kpi-trend">
                    <i class="fas fa-chart-line trend-up"></i>
                    <span>En línea</span>
                </div>
            </div>
            
            <div class="kpi-card">
                <div class="kpi-header">
                    <span>Promedio</span>
                    <div class="kpi-icon green">
                        <i class="fas fa-chart-line"></i>
                    </div>
                </div>
                <div class="kpi-value">${latenciaPromedio}ms</div>
                <div class="kpi-label">Latencia</div>
                <div class="kpi-trend">
                    <i class="fas fa-arrow-down trend-up"></i>
                    <span>Estable</span>
                </div>
            </div>
            
            <div class="kpi-card">
                <div class="kpi-header">
                    <span>Alertas</span>
                    <div class="kpi-icon purple">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                </div>
                <div class="kpi-value">${totalCriticos + totalAdvertencia}</div>
                <div class="kpi-label">Incidencias activas</div>
                <div class="kpi-trend">
                    ${totalCriticos > 0 ? '<i class="fas fa-arrow-up trend-down"></i><span style="color:#ef4444">Crítico</span>' : '<i class="fas fa-check-circle trend-up"></i><span>Normal</span>'}
                </div>
            </div>
        </div>
        
        <!-- Sucursales Section -->
        <div class="section-header">
            <div>
                <h2>🌆 Mis sucursales</h2>
                <p>Estado actual de tu infraestructura desplegada</p>
            </div>
            <button class="primary-btn" onclick="window.location.href='../pages/create-sucursal.html'" style="padding: 12px 20px;">
                <i class="fas fa-plus"></i>
                Nueva sucursal
            </button>
        </div>
        
        <div class="sucursales-grid" id="sucursalesGrid"></div>
    `;

    // Renderizar cada sucursal con el nuevo diseño horizontal Y agentes visibles
    const grid = document.getElementById("sucursalesGrid");
    grid.innerHTML = "";

    sucursalesConAgentes.forEach((sucursal) => {
        const agentes = Array.isArray(sucursal.agentes) ? sucursal.agentes : [];
        const agentesPreview = agentes.slice(0, 5); // Mostrar máximo 5 agentes
        const tieneMasAgentes = agentes.length > 5;
        
        // Generar métricas simuladas basadas en el estado de la sucursal
        const latencia = Math.floor(Math.random() * 200) + 20;
        const enviados = Math.floor(Math.random() * 500) + 100;
        const recibidos = Math.floor(Math.random() * 500) + 100;
        const perdida = ((Math.abs(enviados - recibidos) / enviados) * 100).toFixed(1);
        
        // Determinar clases según el estado
        const isCritical = sucursal.status === 'Critico';
        const isWarning = sucursal.status === 'Advertencia';
        
        // Color de fondo para el estado
        let statusColor = '';
        if (isCritical) statusColor = '#fef2f2';
        if (isWarning) statusColor = '#fffbeb';
        
        const card = document.createElement("div");
        card.className = "sucursal-card";
        card.style.background = statusColor || 'white';
        
        card.innerHTML = `
            <div class="sucursal-header">
                <h3>
                    <i class="fas fa-building"></i>
                    ${escapeHtml(sucursal.name)}
                </h3>
                <div class="location-badge">
                    <i class="fas fa-location-dot"></i>
                    <span>${escapeHtml(sucursal.location) || 'Ubicación no especificada'}</span>
                </div>
            </div>
            
            <div class="sucursal-metrics">
                <div class="metric-item ${isCritical ? 'critical' : (isWarning ? 'warning' : 'success')}">
                    <div class="metric-label">
                        <i class="fas fa-chart-line"></i> LATENCIA
                    </div>
                    <div class="metric-value">${latencia}</div>
                    <div class="metric-unit">ms</div>
                    <div class="status-badge-metric ${sucursal.status?.toLowerCase() || 'normal'}">
                        <i class="fas ${isCritical ? 'fa-circle-exclamation' : (isWarning ? 'fa-triangle-exclamation' : 'fa-check-circle')}"></i>
                        ${sucursal.status || 'Normal'}
                    </div>
                </div>
                
                <div class="metric-item">
                    <div class="metric-label">
                        <i class="fas fa-upload"></i> ENVIADOS
                    </div>
                    <div class="metric-value">${enviados}</div>
                    <div class="metric-unit">k/s</div>
                </div>
                
                <div class="metric-item">
                    <div class="metric-label">
                        <i class="fas fa-download"></i> RECIBIDOS
                    </div>
                    <div class="metric-value">${recibidos}</div>
                    <div class="metric-unit">k/s</div>
                </div>
                
                <div class="metric-item ${perdida > 30 ? 'critical' : (perdida > 10 ? 'warning' : 'success')}">
                    <div class="metric-label">
                        <i class="fas fa-exclamation-triangle"></i> PÉRDIDA
                    </div>
                    <div class="metric-value">${perdida}%</div>
                    <div class="metric-sub">
                        ${perdida > 30 ? '⚠️ Crítico' : (perdida > 10 ? '⚠️ Advertencia' : '✅ Estable')}
                    </div>
                </div>
            </div>
            
            <!-- SECCIÓN DE AGENTES VISIBLE -->
            <div class="sucursal-agents-section">
                <div class="agents-section-header">
                    <h4>
                        <i class="fas fa-microchip"></i> 
                        Agentes de monitoreo (${agentes.length})
                    </h4>
                </div>
                <div class="agents-list-horizontal">
                    ${agentesPreview.length > 0 ? agentesPreview.map(agente => `
                        <div class="agent-card-horizontal">
                            <div class="agent-info">
                                <div class="agent-status-indicator ${agente.status?.toLowerCase() || 'activo'}"></div>
                                <div class="agent-details">
                                    <div class="agent-name-horizontal">${escapeHtml(agente.name)}</div>
                                    <div class="agent-ip-horizontal">${agente.ipAddress || 'N/A'}</div>
                                </div>
                            </div>
                            ${agente.description ? `<div class="agent-description">${escapeHtml(agente.description)}</div>` : ''}
                        </div>
                    `).join('') : `
                        <div class="no-agents-message">
                            <i class="fas fa-info-circle"></i>
                            <span>Sin agentes configurados en esta sucursal</span>
                        </div>
                    `}
                    ${tieneMasAgentes ? `
                        <div class="more-agents-indicator">
                            <i class="fas fa-ellipsis-h"></i>
                            <span>+${agentes.length - 5} agentes más</span>
                        </div>
                    ` : ''}
                </div>
            </div>
            
            <div class="sucursal-footer">
                <div class="update-time">
                    <i class="fas fa-clock"></i>
                    Última actualización: ${new Date().toLocaleTimeString()}
                </div>
                <button class="btn-details" data-sucursal-id="${sucursal.sucursalId}">
                    Ver métricas detalladas
                    <i class="fas fa-arrow-right"></i>
                </button>
            </div>
        `;
        
        grid.appendChild(card);
        
        // Evento para el botón de detalles
        const btnDetails = card.querySelector('.btn-details');
        btnDetails.addEventListener('click', () => {
            window.location.href = `../pages/sucursal-detalle.html?sucursalId=${sucursal.sucursalId}`;
        });
    });
    
    // Actualizar el preview de la derecha con datos reales
    updateNetworkPreview(totalSucursales, totalAgentes, latenciaPromedio);
}

/* =========================
   ACTUALIZAR PREVIEW DERECHO
========================= */
function updateNetworkPreview(totalSucursales, totalAgentes, latencia) {
    const previewContainer = document.querySelector('.network-preview');
    if (!previewContainer) return;
    
    // Actualizar los valores numéricos
    const previewCards = previewContainer.querySelectorAll('.preview-card h4');
    if (previewCards.length >= 4) {
        previewCards[0].textContent = totalSucursales;
        previewCards[1].textContent = totalAgentes;
        previewCards[2].textContent = `${latencia}ms`;
    }
    
    // Cambiar el mensaje si ya hay datos
    const previewMessage = previewContainer.querySelector('.preview-message');
    if (previewMessage && (totalSucursales > 0 || totalAgentes > 0)) {
        previewMessage.innerHTML = `
            <div class="message-icon">
                <i class="fas fa-chart-line"></i>
            </div>
            <div>
                <h4>📊 Monitoreo activo</h4>
                <p>
                    ${totalSucursales} sucursal(es) y ${totalAgentes} agente(s) están siendo monitoreados.
                    Revisa las métricas en tiempo real desde el panel de control.
                </p>
            </div>
        `;
    }
}

// Función de seguridad para evitar XSS
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

console.log("Dathua Home Page Loaded - Versión Horizontal con Agentes Visibles");