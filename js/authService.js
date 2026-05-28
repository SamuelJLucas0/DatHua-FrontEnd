const BASE_URL =
    "https://testapp-hhggcbbtbfckb6gf.mexicocentral-01.azurewebsites.net/api";


// =========================
// 👤 USERS
// =========================

// REGISTER
export async function registerUser(userData) {
    const response = await fetch(`${BASE_URL}/registerUser`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData)
    });

    const data = await response.json();

    return { status: response.status, data };
}


// LOGIN
export async function loginUser(userData) {
    const response = await fetch(`${BASE_URL}/loginUser`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData)
    });

    const data = await response.json();

    return { status: response.status, data };
}


// =========================
// 🏢 SUCURSALES
// =========================

// CREATE SUCURSAL
export async function createSucursal(sucursalData, token) {
    const response = await fetch(`${BASE_URL}/createSucursal`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(sucursalData)
    });

    const data = await response.json();

    return { status: response.status, data };
}


// GET ALL SUCURSALES
export async function getSucursales(token) {
    const response = await fetch(`${BASE_URL}/getSucursales`, {
        method: "GET",
        headers: {
            "Authorization": `Bearer ${token}`
        }
    });

    return await response.json();
}


// GET SUCURSAL BY ID
export async function getSucursalById(sucursalId, token) {
    const response = await fetch(
        `${BASE_URL}/getSucursalById?sucursalId=${sucursalId}`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    const data = await response.json();

    return { status: response.status, data };
}


// UPDATE SUCURSAL
export async function updateSucursal(sucursalData, token) {
    const response = await fetch(`${BASE_URL}/updateSucursal`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(sucursalData)
    });

    const data = await response.json();

    return { status: response.status, data };
}


// DELETE SUCURSAL
export async function deleteSucursal(sucursalId, token) {
    const response = await fetch(`${BASE_URL}/deleteSucursal`, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ sucursalId })
    });

    const data = await response.json();

    return { status: response.status, data };
}

// GET AGENTES BY SUCURSAL
export async function getAgentesBySucursal(sucursalId, token) {
    const response = await fetch(
        `${BASE_URL}/getAgentesBySucursal?sucursalId=${sucursalId}`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    const data = await response.json();
    console.log(data)
    return { status: response.status, data };
}


// =========================
// 🧑‍💼 AGENTES
// =========================

// CREATE AGENTE
export async function createAgente(agenteData, token) {
    const response = await fetch(`${BASE_URL}/createAgente`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(agenteData)
    });

    const data = await response.json();

    return { status: response.status, data };
}


// GET AGENTE BY ID
export async function getAgenteById(agenteId, token) {
    const response = await fetch(
        `${BASE_URL}/getAgenteById?agenteId=${agenteId}`,
        {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${token}`
            }
        }
    );

    const data = await response.json();

    return { status: response.status, data };
}


// UPDATE AGENTE
export async function updateAgente(agenteData, token) {
    const response = await fetch(`${BASE_URL}/updateAgente`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify(agenteData)
    });

    const data = await response.json();

    return { status: response.status, data };
}


// DELETE AGENTE
export async function deleteAgente(agenteId, token) {
    const response = await fetch(`${BASE_URL}/deleteAgente`, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ agenteId })  // ← Enviar en el body
    });

    const data = await response.json();

    return { status: response.status, data };
}