import { query, execute } from "../connection";

export interface AppointmentRow {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  patient_name: string;
  reason: string;
  provider_name: string;
  created_at: string;
}

export interface Appointment {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  patientName: string;
  reason: string;
  providerName: string;
}

function rowToAppointment(r: AppointmentRow): Appointment {
  return {
    id: r.id,
    date: r.date,
    startTime: r.start_time,
    endTime: r.end_time,
    patientName: r.patient_name,
    reason: r.reason,
    providerName: r.provider_name,
  };
}

export async function getAppointmentsByDate(date: string) {
  const rows = await query<AppointmentRow>(
    "SELECT * FROM appointments WHERE date = ? ORDER BY start_time ASC",
    [date],
  );
  return rows.map(rowToAppointment);
}

export async function nextAppointmentId() {
  const rows = await query<{ id: string }>("SELECT id FROM appointments");
  let max = 0;
  for (const r of rows) {
    const m = /^appt-(\d+)$/.exec(r.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `appt-${String(max + 1).padStart(4, "0")}`;
}

export async function createAppointment(data: {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  patientName: string;
  reason: string;
  providerName: string;
  createdAt: string;
}) {
  await execute(
    "INSERT INTO appointments (id, date, start_time, end_time, patient_name, reason, provider_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [
      data.id,
      data.date,
      data.startTime,
      data.endTime,
      data.patientName,
      data.reason,
      data.providerName,
      data.createdAt,
    ],
  );
}