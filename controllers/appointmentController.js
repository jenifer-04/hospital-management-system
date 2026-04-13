const db = require('../config/db');
const Appointment = require('../models/Appointment');

const getPatientAppointments = async (req, res) => {
    // ... existing code ...
};

const getDoctorTodayAppointments = async (req, res) => {
    try {
        console.log('=== GET DOCTOR TODAY APPOINTMENTS ===');
        console.log('User ID from token:', req.user.userId);
        
        // Get doctor_id from the users table
        const [doctorRows] = await db.execute(
            'SELECT doctor_id FROM doctors WHERE user_id = ?',
            [req.user.userId]
        );
        
        if (doctorRows.length === 0) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        
        const doctorId = doctorRows[0].doctor_id;
        console.log('Doctor ID:', doctorId);
        
        const [appointments] = await db.execute(`
            SELECT 
                a.appointment_id,
                a.appointment_time,
                a.status,
                a.symptoms,
                p.patient_id,
                p.name AS patient_name,
                p.phone,
                p.email,
                p.blood_group
            FROM appointments a
            JOIN patients p ON a.patient_id = p.patient_id
            WHERE a.doctor_id = ? 
              AND a.appointment_date = CURDATE()
            ORDER BY a.appointment_time ASC
        `, [doctorId]);
        
        console.log('Today\'s appointments found:', appointments.length);
        
        res.json({
            success: true,
            appointments: appointments,
            date: new Date().toISOString().split('T')[0]
        });
    } catch (error) {
        console.error('ERROR in getDoctorTodayAppointments:', error);
        res.status(500).json({ message: 'Server error: ' + error.message });
    }
};

module.exports = { getPatientAppointments, getDoctorTodayAppointments };