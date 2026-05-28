import { loginUser } from "./authService.js";

const form = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    // Validaciones
    if (!email || !password) {
        message.textContent = "Por favor, completa todos los campos";
        message.className = "message error";
        return;
    }

    // Mostrar loading
    message.textContent = "Iniciando sesión...";
    message.className = "message";
    loginBtn.classList.add("loading");
    loginBtn.disabled = true;

    const userData = {
        email: email,
        password: password
    };

    try {
        const response = await loginUser(userData);

        if (response.status === 200) {
            // GUARDAR TOKEN - Usando la estructura original
            const token = response.data.data?.token || response.data.token;
            const user = response.data.data?.user || response.data.user;
            
            localStorage.setItem("token", token);
            
            if (user) {
                localStorage.setItem("user", JSON.stringify(user));
                // Guardar nombre para el sidebar
                localStorage.setItem("userName", user.name || user.username || email.split('@')[0]);
                localStorage.setItem("userEmail", user.email || email);
            } else {
                // Intentar decodificar el token para obtener el nombre
                try {
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    localStorage.setItem("userName", payload.name || payload.username || email.split('@')[0]);
                } catch (e) {
                    localStorage.setItem("userName", email.split('@')[0]);
                }
            }

            message.textContent = "✅ Inicio de sesión exitoso. Redirigiendo...";
            message.className = "message success";

            setTimeout(() => {
                window.location.href = "./pages/home_page.html";
            }, 1200);
        } else {
            const errorMsg = response.data?.message || "Credenciales incorrectas";
            message.textContent = `❌ ${errorMsg}`;
            message.className = "message error";
        }
    } catch (error) {
        console.error(error);
        message.textContent = "❌ Error de conexión. Intenta nuevamente.";
        message.className = "message error";
    } finally {
        loginBtn.classList.remove("loading");
        loginBtn.disabled = false;
    }
});