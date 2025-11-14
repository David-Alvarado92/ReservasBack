const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Mesas predefinidas
const mesas = [
  { id: 1, capacidad: 2, tipo: "interior" },
  { id: 2, capacidad: 2, tipo: "terraza" },
  { id: 3, capacidad: 4, tipo: "interior" },
  { id: 4, capacidad: 4, tipo: "terraza" },
  { id: 5, capacidad: 6, tipo: "interior" },
  { id: 6, capacidad: 6, tipo: "terraza" },
  { id: 7, capacidad: 8, tipo: "interior" },
  { id: 8, capacidad: 8, tipo: "terraza" },
];

const reservas = [];
const historialSugerencias = [];

// -----------------------------
// FUNCIONES AUXILIARES
// -----------------------------
function esHoraPico(date) {
  const h = date.getHours();
  const m = date.getMinutes();
  const minutos = h * 60 + m;
  const inicio = 19 * 60 + 30; // 19:30
  const fin = 21 * 60;         // 21:00
  return minutos >= inicio && minutos <= fin;
}

function mesaOcupada(mesaId, fechaHora) {
  return reservas.some(
    (r) =>
      r.mesaId === mesaId &&
      r.fechaHora.getTime() === fechaHora.getTime()
  );
}

function sugerirMesa(personas, preferencia, fechaHora) {
  const ultimas4 = historialSugerencias.slice(-4);
  const terrazaCount = ultimas4.filter((h) => h.tipoMesaElegida === "terraza").length;
  const interiorCount = ultimas4.filter((h) => h.tipoMesaElegida === "interior").length;

  let tiposPermitidos = [preferencia];

  // Regla crítica
  if (esHoraPico(fechaHora) && terrazaCount > interiorCount) {
    tiposPermitidos = ["interior"];
  }

  let candidatas = mesas.filter(
    (m) => tiposPermitidos.includes(m.tipo) && !mesaOcupada(m.id, fechaHora)
  );

  if (!candidatas.length) return null;

  candidatas = candidatas.filter((m) => m.capacidad >= personas);
  if (!candidatas.length) return null;

  candidatas.sort((a, b) => a.capacidad - b.capacidad);

  return candidatas[0];
}

// -----------------------------
// ENDPOINTS
// -----------------------------

// Listar reservas activas
app.get("/reservas", (req, res) => {
  res.json(reservas);
});

// Crear una nueva reserva
app.post("/reservas", (req, res) => {
  const { cliente, fechaHora, personas, preferencia, mesaId } = req.body;

  if (!cliente || !fechaHora || !personas || !mesaId) {
    return res.status(400).json({ message: "Datos incompletos" });
  }

  const fh = new Date(fechaHora);
  if (isNaN(fh.getTime())) {
    return res.status(400).json({ message: "Fecha/hora inválida" });
  }

  if (mesaOcupada(mesaId, fh)) {
    return res.status(409).json({ message: "La mesa ya está ocupada en ese horario" });
  }

  const nuevaReserva = {
    id: reservas.length + 1,
    cliente,
    fechaHora: fh,
    personas,
    preferencia,
    mesaId
  };

  reservas.push(nuevaReserva);

  res.status(201).json(nuevaReserva);
});

// Sugerir mesa
app.get("/reservas/sugerencia", (req, res) => {
  const personas = parseInt(req.query.personas);
  const preferencia = req.query.preferencia;
  const fechaHora = new Date(req.query.fechaHora);

  if (!personas || !preferencia || isNaN(fechaHora.getTime())) {
    return res.status(400).json({ message: "Parámetros inválidos" });
  }

  const mesa = sugerirMesa(personas, preferencia, fechaHora);

  if (!mesa) {
    return res.status(404).json({ message: "No hay mesas disponibles" });
  }

  historialSugerencias.push({
    fechaHoraSolicitud: new Date(),
    tipoMesaElegida: mesa.tipo,
  });

  res.json(mesa);
});

// -----------------------------
// SERVER LISTEN
// -----------------------------
const PORT = 3000;
app.listen(PORT, () => {
  console.log("API Reservas corriendo en http://localhost:" + PORT);
});
