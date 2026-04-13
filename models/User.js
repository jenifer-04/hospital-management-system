const db = require('../config/db');

class User {
    static async findByUsername(username) {
        const [rows] = await db.execute(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );
        return rows[0];
    }

    static async getUserDetails(userId, role) {
        if (role === 'patient') {
            const [rows] = await db.execute(
                'SELECT * FROM patients WHERE user_id = ?',
                [userId]
            );
            return rows[0];
        } else if (role === 'doctor') {
            const [rows] = await db.execute(
                'SELECT * FROM doctors WHERE user_id = ?',
                [userId]
            );
            return rows[0];
        }
        return null;
    }
}

module.exports = User;