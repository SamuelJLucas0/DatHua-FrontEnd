import { registerUser } from "./authService.js";

const form = document.getElementById("registerForm");
const message = document.getElementById("message");
const registerBtn = document.getElementById("registerBtn");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    // Validaciones
    if (!name || !email || !password) {
        message.textContent = "Por favor, completa todos los campos";
        message.className = "message error";
        return;
    }

    if (password.length < 6) {
        message.textContent = "La contraseña debe tener al menos 6 caracteres";
        message.className = "message error";
        return;
    }

    // Mostrar loading
    message.textContent = "Creando cuenta...";
    message.className = "message";
    registerBtn.classList.add("loading");
    registerBtn.disabled = true;

    const userData = {
        name: name,
        email: email,
        password: password
    };

    try {
        const response = await registerUser(userData);

        if (response.status === 200 || response.status === 201) {
            message.textContent = "✅ Cuenta creada correctamente. Redirigiendo al inicio de sesión...";
            message.className = "message success";

            form.reset();
            
            setTimeout(() => {
                window.location.href = "./login.html";
            }, 1500);
        } else {
            const errorMsg = response.data?.message || "Error al crear la cuenta";
            message.textContent = `❌ ${errorMsg}`;
            message.className = "message error";
        }
    } catch (error) {
        console.error(error);
        message.textContent = "❌ Error de conexión. Intenta nuevamente.";
        message.className = "message error";
    } finally {
        registerBtn.classList.remove("loading");
        registerBtn.disabled = false;
    }
});