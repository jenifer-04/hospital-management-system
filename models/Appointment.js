const db = require('../config/db');

class Appointment {

    // ✅ UPCOMING APPOINTMENTS (fixed with date + time)
    static async getPatientUpcomingAppointments(patientId) {
        console.log('Querying upcoming appointments for patient_id:', patientId);

        const [rows] = await db.execute(`
            SELECT 
                a.appointment_id,
                a.appointment_date,
                a.appointment_time,
                a.status,
                a.symptoms,
                d.doctor_id,
                d.name AS doctor_name,
                d.specialization,
                d.phone AS doctor_phone,
                d.consultation_fee
            FROM appointments a
            JOIN doctors d ON a.doctor_id = d.doctor_id
            WHERE a.patient_id = ? 
              AND TIMESTAMP(a.appointment_date, a.appointment_time) >= NOW()
              AND a.status != 'Cancelled'
            ORDER BY a.appointment_date ASC, a.appointment_time ASC
        `, [patientId]);

        console.log('Upcoming appointments found:', rows);
        return rows;
    }

    // ✅ PAST APPOINTMENTS (fixed with date + time)
    static async getPatientPastAppointments(patientId) {
        console.log('Querying past appointments for patient_id:', patientId);

        const [rows] = await db.execute(`
            SELECT 
                a.appointment_id,
                a.appointment_date,
                a.appointment_time,
                a.status,
                d.name AS doctor_name,
                d.specialization,
                mr.diagnosis,
                mr.prescription
            FROM appointments a
            JOIN doctors d ON a.doctor_id = d.doctor_id
            LEFT JOIN medical_records mr ON a.appointment_id = mr.appointment_id
            WHERE a.patient_id = ? 
              AND TIMESTAMP(a.appointment_date, a.appointment_time) < NOW()
            ORDER BY a.appointment_date DESC, a.appointment_time DESC
        `, [patientId]);

        console.log('Past appointments found:', rows);
        return rows;
    }
}

module.exports = Appointment;