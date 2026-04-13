const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

// ============================================
// PATIENT APPOINTMENTS - FIXED VERSION
// ============================================
router.get('/patient/appointments', authenticateToken, async (req, res) => {
    try {
        console.log('=== GET PATIENT APPOINTMENTS ===');
        console.log('User ID from token:', req.user.userId);
        
        // Convert user_id to patient_id
        const [patientRows] = await db.execute(
            'SELECT patient_id FROM patients WHERE user_id = ?',
            [req.user.userId]
        );
        
        if (patientRows.length === 0) {
            return res.status(404).json({ message: 'Patient not found' });
        }
        
        const patientId = patientRows[0].patient_id;
        console.log('Actual Patient ID:', patientId);
        
        // Get upcoming appointments (today and future)
        const [upcoming] = await db.execute(`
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
              AND a.appointment_date >= CURDATE() 
              AND a.status != 'Cancelled'
            ORDER BY a.appointment_date ASC, a.appointment_time ASC
        `, [patientId]);
        
        // Get past appointments
        const [past] = await db.execute(`
            SELECT 
                a.appointment_id,
                a.appointment_date,
                a.appointment_time,
                a.status,
                d.name AS doctor_name,
                d.specialization
            FROM appointments a
            JOIN doctors d ON a.doctor_id = d.doctor_id
            WHERE a.patient_id = ? 
              AND a.appointment_date < CURDATE()
            ORDER BY a.appointment_date DESC, a.appointment_time DESC
        `, [patientId]);
        
        console.log('Upcoming appointments found:', upcoming.length);
        console.log('Past appointments found:', past.length);
        
        res.json({
            success: true,
            upcoming: upcoming,
            past: past
        });
    } catch (error) {
        console.error('Error in patient appointments:', error);
        res.status(500).json({ message: error.message });
    }
});

// ============================================
// DOCTOR TODAY'S APPOINTMENTS
// ============================================
router.get('/doctor/today', authenticateToken, async (req, res) => {
    try {
        console.log('=== GET DOCTOR TODAY APPOINTMENTS ===');
        
        // Get doctor_id from the users table
        const [doctorRows] = await db.execute(
            'SELECT doctor_id FROM doctors WHERE user_id = ?',
            [req.user.userId]
        );
        
        if (doctorRows.length === 0) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        
        const doctorId = doctorRows[0].doctor_id;
        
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
        
        // Also get all scheduled appointments (not just today)
        const [allScheduled] = await db.execute(`
            SELECT 
                a.appointment_id,
                a.appointment_date,
                a.appointment_time,
                a.status,
                a.symptoms,
                p.name AS patient_name,
                p.phone
            FROM appointments a
            JOIN patients p ON a.patient_id = p.patient_id
            WHERE a.doctor_id = ? 
              AND a.status = 'Scheduled'
              AND a.appointment_date >= CURDATE()
            ORDER BY a.appointment_date ASC, a.appointment_time ASC
        `, [doctorId]);
        
        res.json({
            success: true,
            today: appointments,
            scheduled: allScheduled,
            date: new Date().toISOString().split('T')[0]
        });
    } catch (error) {
        console.error('ERROR:', error);
        res.status(500).json({ message: 'Server error: ' + error.message });
    }
});

// ============================================
// ADD NEW APPOINTMENT
// ============================================
router.post('/add', authenticateToken, async (req, res) => {
    try {
        const { patientName, patientPhone, appointmentDate, appointmentTime, symptoms } = req.body;
        
        // Get doctor_id
        const [doctorRows] = await db.execute(
            'SELECT doctor_id FROM doctors WHERE user_id = ?',
            [req.user.userId]
        );
        
        if (doctorRows.length === 0) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        
        const doctorId = doctorRows[0].doctor_id;
        
        // Check if patient exists
        let [patientRows] = await db.execute(
            'SELECT patient_id FROM patients WHERE phone = ?',
            [patientPhone]
        );
        
        let patientId;
        if (patientRows.length === 0) {
            // Create new user for patient
            const username = patientName.toLowerCase().replace(/\s/g, '_');
            const [newUser] = await db.execute(
                'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
                [username, 'patient123', 'patient']
            );
            
            // Create new patient
            const [newPatient] = await db.execute(
                'INSERT INTO patients (user_id, name, phone) VALUES (?, ?, ?)',
                [newUser.insertId, patientName, patientPhone]
            );
            patientId = newPatient.insertId;
        } else {
            patientId = patientRows[0].patient_id;
        }
        
        // Add appointment
        await db.execute(
            'INSERT INTO appointments (patient_id, doctor_id, appointment_date, appointment_time, symptoms, status) VALUES (?, ?, ?, ?, ?, ?)',
            [patientId, doctorId, appointmentDate, appointmentTime, symptoms, 'Scheduled']
        );
        
        res.json({ success: true, message: 'Appointment added successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: error.message });
    }
});

// ============================================
// UPDATE APPOINTMENT STATUS
// ============================================
router.put('/update-status', authenticateToken, async (req, res) => {
    try {
        const { appointmentId, status } = req.body;
        
        await db.execute(
            'UPDATE appointments SET status = ? WHERE appointment_id = ?',
            [status, appointmentId]
        );
        
        res.json({ success: true, message: 'Status updated' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// ============================================
// DELETE APPOINTMENT
// ============================================
router.delete('/delete/:id', authenticateToken, async (req, res) => {
    try {
        const appointmentId = req.params.id;
        console.log('Deleting appointment:', appointmentId);
        
        // Get doctor_id from the logged-in user
        const [doctorRows] = await db.execute(
            'SELECT doctor_id FROM doctors WHERE user_id = ?',
            [req.user.userId]
        );
        
        if (doctorRows.length === 0) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        
        const doctorId = doctorRows[0].doctor_id;
        
        // Verify appointment belongs to this doctor
        const [apptRows] = await db.execute(
            'SELECT * FROM appointments WHERE appointment_id = ? AND doctor_id = ?',
            [appointmentId, doctorId]
        );
        
        if (apptRows.length === 0) {
            return res.status(404).json({ message: 'Appointment not found or unauthorized' });
        }
        
        // Delete the appointment
        await db.execute('DELETE FROM appointments WHERE appointment_id = ?', [appointmentId]);
        
        res.json({ success: true, message: 'Appointment deleted successfully' });
    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;