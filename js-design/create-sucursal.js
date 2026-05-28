const toggleAgents = document.getElementById("toggleAgents");
const agentsContainer = document.getElementById("agentsContainer");
const agentsList = document.getElementById("agentsList");
const addAgentBtn = document.getElementById("addAgentBtn");
import { createSucursal, createAgente } from "../js/authService.js";
let agentCounter = 0;

/* =========================
   TOGGLE AGENTS
========================= */

toggleAgents.addEventListener("change", () => {

    if(toggleAgents.checked){

        agentsContainer.classList.remove("hidden");

        if(agentCounter === 0){
            createAgentCard();
        }

    }else{

        agentsContainer.classList.add("hidden");
        agentsList.innerHTML = "";
        agentCounter = 0;

    }

});

/* =========================
   ADD AGENT
========================= */

addAgentBtn.addEventListener("click", () => {
    createAgentCard();
});

/* =========================
   CREATE CARD - CORREGIDO
========================= */

function createAgentCard(){

    agentCounter++;
    const currentId = agentCounter;

    const card = document.createElement("div");
    card.classList.add("agent-card");
    card.dataset.agentId = currentId;

    card.innerHTML = `

        <div class="agent-top">

            <h3>
                Agente ${currentId}
            </h3>

            <button
                type="button"
                class="remove-agent"
                data-id="${currentId}"
            >
                <i class="fas fa-trash"></i>
            </button>

        </div>

        <div class="form-grid">

            <div class="input-group">

                <label>Nombre del agente</label>

                <div class="input-icon">

                    <i class="fas fa-microchip"></i>

                    <input
                        type="text"
                        class="agent-name-input"
                        data-id="${currentId}"
                        placeholder="Router principal"
                        required
                    >

                </div>

            </div>

            <div class="input-group">

                <label>Dirección IP</label>

                <div class="input-icon">

                    <i class="fas fa-network-wired"></i>

                    <input
                        type="text"
                        class="agent-ip-input"
                        data-id="${currentId}"
                        placeholder="192.168.1.1"
                        required
                    >

                </div>

            </div>

            <div class="input-group full-width">

                <label>Descripción</label>

                <textarea
                    class="agent-description-input"
                    data-id="${currentId}"
                    placeholder="Información del agente..."
                ></textarea>

            </div>

        </div>

    `;

    agentsList.appendChild(card);

    const removeBtn = card.querySelector(".remove-agent");

    removeBtn.addEventListener("click", () => {
        card.remove();
        // Nota: No decrementamos agentCounter para mantener IDs únicos
    });

}

/* =========================
   SAVE AGENTS - CORREGIDO
========================= */

async function saveAgents(sucursalId, token) {

    // Seleccionar todas las tarjetas de agentes
    const cards = document.querySelectorAll(".agent-card");
    
    if (cards.length === 0) {
        console.log("No hay agentes para guardar");
        return;
    }

    console.log(`Guardando ${cards.length} agente(s)...`);

    for (let card of cards) {
        // Buscar los inputs dentro de esta tarjeta específica
        const nameInput = card.querySelector(".agent-name-input");
        const ipInput = card.querySelector(".agent-ip-input");
        const descriptionInput = card.querySelector(".agent-description-input");
        
        const name = nameInput ? nameInput.value.trim() : "";
        const ipAddress = ipInput ? ipInput.value.trim() : "";
        const description = descriptionInput ? descriptionInput.value.trim() : "";

        // Validar campos requeridos
        if (!name) {
            console.warn("Agente sin nombre, omitiendo...");
            continue;
        }
        
        if (!ipAddress) {
            console.warn(`Agente "${name}" sin IP, omitiendo...`);
            continue;
        }

        console.log(`Creando agente: ${name} - ${ipAddress}`);

        try {
            const result = await createAgente(
                {
                    sucursalId: sucursalId,
                    name: name,
                    ipAddress: ipAddress,
                    description: description || ""
                },
                token
            );
            
            console.log(`✅ Agente ${name} creado:`, result);
        } catch (error) {
            console.error(`❌ Error creando agente ${name}:`, error);
        }
    }
    
    console.log("Proceso de creación de agentes completado");
}


/* =========================
   SUBMIT FORM - CORREGIDO
========================= */

const form = document.querySelector(".sucursal-form");

form.addEventListener("submit", async (e) => {

    e.preventDefault();

    // Mostrar indicador de carga
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
    submitBtn.disabled = true;

    try {

        const token = localStorage.getItem("token");

        if (!token) {
            alert("No hay sesión iniciada. Por favor, inicia sesión nuevamente.");
            window.location.href = "../login.html";
            return;
        }

        // Obtener valores del formulario
        const nameInput = form.querySelector('input[name="name"]');
        const locationInput = form.querySelector('input[name="location"]');
        const descriptionInput = form.querySelector('textarea[name="description"]');

        const name = nameInput ? nameInput.value.trim() : "";
        const location = locationInput ? locationInput.value.trim() : "";
        const description = descriptionInput ? descriptionInput.value.trim() : "";

        // Validar nombre de sucursal
        if (!name) {
            alert("Por favor, ingresa el nombre de la sucursal");
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            return;
        }

        console.log("Creando sucursal:", { name, location, description });

        // 1. CREAR SUCURSAL
        const sucursalRes = await createSucursal(
            { name, location, description },
            token
        );

        console.log("Respuesta creación sucursal:", sucursalRes);

        if (sucursalRes.status !== 200 && sucursalRes.status !== 201) {
            const errorMsg = sucursalRes.data?.message || "Error creando sucursal";
            alert(errorMsg);
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            return;
        }

        // Obtener el ID de la sucursal (puede venir en diferentes formatos)
        const sucursalId = sucursalRes.data.sucursalId || sucursalRes.data.data?.sucursalId;
        
        if (!sucursalId) {
            console.error("No se pudo obtener el ID de la sucursal:", sucursalRes.data);
            alert("Error: No se pudo obtener el ID de la sucursal creada");
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            return;
        }

        console.log("Sucursal creada con ID:", sucursalId);

        // 2. CREAR AGENTES (SI ESTÁ ACTIVADO)
        const toggle = document.getElementById("toggleAgents");

        if (toggle && toggle.checked) {
            console.log("Creando agentes para la sucursal...");
            await saveAgents(sucursalId, token);
        } else {
            console.log("No se crearán agentes (toggle desactivado)");
        }

        // 3. REDIRECCIÓN A HOME
        alert("✅ Sucursal guardada exitosamente!");
        window.location.href = "../pages/home_page.html";

    } catch (error) {
        console.error("Error en el servidor:", error);
        alert("Error en el servidor: " + (error.message || "Intenta nuevamente"));
    } finally {
        // Restaurar botón si la redirección no ocurre
        if (submitBtn) {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    }

});

console.log("Create sucursal page loaded - Versión Corregida");