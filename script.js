// =============================================
//   CONFIGURACIÓN DE SUPABASE
// =============================================
const SUPABASE_URL = "https://ivpqmvvdsqyacgrweokj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_CYn-1GUoDOpCbkbsEJZw7A_B9To7hfv";

async function cargarSupabase() {
  if (!window._supabaseClient) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
    window._supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return window._supabaseClient;
}


// =============================================
//   MOSTRAR / OCULTAR CAMPO TIPO DE SEGURO
// =============================================
document.getElementById("cuenta_seguro").addEventListener("change", function () {
  const tipoField = document.getElementById("tipo_seguro_field");
  tipoField.style.display = this.checked ? "flex" : "none";
  if (!this.checked) {
    document.getElementById("tipo_seguro").value = "";
  }
});


// =============================================
//   CARGA DINÁMICA: GRADOS ACADÉMICOS
// =============================================
async function cargarGrados() {
  const select = document.getElementById("grado_academico");
  try {
    const db = await cargarSupabase();
    const { data, error } = await db
      .from("grados_academicos")
      .select("id, nombre")
      .eq("activo", true)
      .order("id");

    if (error) throw error;

    select.innerHTML = '<option value="">-- Seleccionar --</option>';
    data.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.nombre;
      select.appendChild(option);
    });
  } catch (err) {
    select.innerHTML = '<option value="">Error al cargar</option>';
    console.error("Error cargando grados académicos:", err);
  }
}


// =============================================
//   CARGA DINÁMICA: ENFERMEDADES
// =============================================
async function cargarEnfermedades() {
  const select = document.getElementById("enfermedad");
  try {
    const db = await cargarSupabase();
    const { data, error } = await db
      .from("enfermedades_preexistentes")
      .select("id, nombre")
      .eq("activo", true)
      .order("id");

    if (error) throw error;

    select.innerHTML = '<option value="">-- Seleccionar --</option>';
    data.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.nombre;
      select.appendChild(option);
    });
  } catch (err) {
    select.innerHTML = '<option value="">Error al cargar</option>';
    console.error("Error cargando enfermedades:", err);
  }
}


// =============================================
//   MOSTRAR MENSAJES AL USUARIO
// =============================================
function mostrarMensaje(texto, tipo) {
  const div = document.getElementById("mensaje");
  div.textContent = texto;
  div.className = tipo;
  div.style.display = "block";
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });

  setTimeout(() => {
    div.style.display = "none";
  }, 6000);
}


// =============================================
//   VALIDACIONES DEL FORMULARIO
// =============================================
function validarFormulario() {
  const nombres = document.getElementById("nombres").value.trim();
  const apellidos = document.getElementById("apellidos").value.trim();
  const dni = document.getElementById("dni").value.trim();
  const correo = document.getElementById("correo").value.trim();
  const celular = document.getElementById("celular").value.trim();
  const grado = document.getElementById("grado_academico").value;
  const enfermedad = document.getElementById("enfermedad").value;

  if (!nombres) {
    mostrarMensaje("⚠️ El campo Nombres es obligatorio.", "error");
    return false;
  }
  if (!apellidos) {
    mostrarMensaje("⚠️ El campo Apellidos es obligatorio.", "error");
    return false;
  }
  if (!/^\d{8}$/.test(dni)) {
    mostrarMensaje("⚠️ El DNI debe tener exactamente 8 dígitos numéricos.", "error");
    return false;
  }
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    mostrarMensaje("⚠️ El correo electrónico no tiene un formato válido.", "error");
    return false;
  }
  if (celular && celular.replace(/\D/g, "").length < 9) {
    mostrarMensaje("⚠️ El celular debe tener mínimo 9 dígitos.", "error");
    return false;
  }
  if (!grado) {
    mostrarMensaje("⚠️ Debes seleccionar un Grado Académico.", "error");
    return false;
  }
  if (!enfermedad) {
    mostrarMensaje("⚠️ Debes seleccionar una Enfermedad Preexistente.", "error");
    return false;
  }

  return true;
}


// =============================================
//   REGISTRO DEL PACIENTE EN SUPABASE
// =============================================
async function registrarPaciente() {
  if (!validarFormulario()) return;

  const btn = document.getElementById("btn-registrar");
  btn.disabled = true;
  btn.textContent = "Registrando...";

  const cuentaSeguro = document.getElementById("cuenta_seguro").checked;

  const paciente = {
    nombres:                    document.getElementById("nombres").value.trim(),
    apellidos:                  document.getElementById("apellidos").value.trim(),
    dni:                        document.getElementById("dni").value.trim(),
    fecha_nacimiento:           document.getElementById("fecha_nacimiento").value || null,
    edad:                       parseInt(document.getElementById("edad").value) || null,
    sexo:                       document.getElementById("sexo").value || null,
    celular:                    document.getElementById("celular").value.trim() || null,
    correo:                     document.getElementById("correo").value.trim() || null,
    direccion:                  document.getElementById("direccion").value.trim() || null,
    distrito:                   document.getElementById("distrito").value.trim() || null,
    estado_civil:               document.getElementById("estado_civil").value || null,
    grado_academico_id:         parseInt(document.getElementById("grado_academico").value),
    enfermedad_preexistente_id: parseInt(document.getElementById("enfermedad").value),
    cuenta_seguro:              cuentaSeguro,
    tipo_seguro:                cuentaSeguro ? document.getElementById("tipo_seguro").value.trim() : null,
    observaciones:              document.getElementById("observaciones").value.trim() || null,
  };

  try {
    const db = await cargarSupabase();
    const { error } = await db.from("pacientes").insert([paciente]);

    if (error) {
      if (error.code === "23505") {
        mostrarMensaje("⚠️ Usuario ya registrado. El DNI ingresado ya existe en el sistema.", "error");
      } else {
        mostrarMensaje("❌ No se pudo registrar el paciente. Verifique los datos ingresados.", "error");
        console.error("Error Supabase:", error);
      }
      return;
    }

    mostrarMensaje("✅ Paciente registrado correctamente.", "exito");
    limpiarFormulario();
    cargarPacientes(); // Actualiza la tabla automáticamente tras registrar

  } catch (err) {
    mostrarMensaje("❌ No se pudo registrar el paciente. Verifique los datos ingresados.", "error");
    console.error("Error inesperado:", err);
  } finally {
    btn.disabled = false;
    btn.textContent = "Registrar Paciente";
  }
}


// =============================================
//   LIMPIAR FORMULARIO TRAS REGISTRO EXITOSO
// =============================================
function limpiarFormulario() {
  const campos = ["nombres", "apellidos", "dni", "fecha_nacimiento", "edad",
                  "celular", "correo", "direccion", "distrito", "observaciones", "tipo_seguro"];
  campos.forEach((id) => {
    document.getElementById(id).value = "";
  });

  const selects = ["sexo", "estado_civil", "grado_academico", "enfermedad"];
  selects.forEach((id) => {
    document.getElementById(id).selectedIndex = 0;
  });

  document.getElementById("cuenta_seguro").checked = false;
  document.getElementById("tipo_seguro_field").style.display = "none";
}


// =============================================
//   CARGAR Y MOSTRAR PACIENTES EN LA TABLA
// =============================================
async function cargarPacientes() {
  const estado = document.getElementById("tabla-estado");
  const wrapper = document.getElementById("tabla-wrapper");
  const tbody = document.getElementById("tabla-body");
  const totalSpan = document.getElementById("total-pacientes");

  estado.textContent = "Cargando pacientes...";
  estado.style.display = "block";
  wrapper.style.display = "none";

  try {
    const db = await cargarSupabase();

    // Traer pacientes junto con los nombres de grado y enfermedad
    const { data, error } = await db
      .from("pacientes")
      .select(`
        id,
        nombres,
        apellidos,
        dni,
        edad,
        sexo,
        celular,
        correo,
        distrito,
        estado_civil,
        cuenta_seguro,
        tipo_seguro,
        created_at,
        grados_academicos ( nombre ),
        enfermedades_preexistentes ( nombre )
      `)
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (data.length === 0) {
      estado.textContent = "No hay pacientes registrados aún.";
      totalSpan.textContent = "0 pacientes";
      return;
    }

    // Construir las filas de la tabla
    tbody.innerHTML = "";
    data.forEach((p, index) => {
      const fecha = p.created_at
        ? new Date(p.created_at).toLocaleDateString("es-PE", {
            day: "2-digit", month: "2-digit", year: "numeric"
          })
        : "—";

      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td>${index + 1}</td>
        <td>${p.nombres || "—"}</td>
        <td>${p.apellidos || "—"}</td>
        <td>${p.dni || "—"}</td>
        <td>${p.edad ?? "—"}</td>
        <td>${p.sexo || "—"}</td>
        <td>${p.celular || "—"}</td>
        <td>${p.correo || "—"}</td>
        <td>${p.distrito || "—"}</td>
        <td>${p.estado_civil || "—"}</td>
        <td>${p.grados_academicos?.nombre || "—"}</td>
        <td>${p.enfermedades_preexistentes?.nombre || "—"}</td>
        <td>
          <span class="badge ${p.cuenta_seguro ? 'badge-si' : 'badge-no'}">
            ${p.cuenta_seguro ? "Sí" : "No"}
          </span>
        </td>
        <td>${p.tipo_seguro || "—"}</td>
        <td>${fecha}</td>
      `;
      tbody.appendChild(fila);
    });

    totalSpan.textContent = `${data.length} paciente${data.length !== 1 ? "s" : ""} registrado${data.length !== 1 ? "s" : ""}`;
    estado.style.display = "none";
    wrapper.style.display = "block";

  } catch (err) {
    estado.textContent = "❌ Error al cargar los pacientes. Intenta de nuevo.";
    console.error("Error cargando pacientes:", err);
  }
}


// =============================================
//   INICIALIZACIÓN AL CARGAR LA PÁGINA
// =============================================
document.addEventListener("DOMContentLoaded", () => {
  cargarGrados();
  cargarEnfermedades();
  cargarPacientes();
});