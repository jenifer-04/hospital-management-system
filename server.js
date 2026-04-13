const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const os = require("os");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

const authRoutes = require("./routes/auth");
const appointmentRoutes = require("./routes/appointments");

// Serve static files (HTML, CSS, JS)
app.use(express.static(__dirname));

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/appointments", appointmentRoutes);

app.get("/", (req, res) => {
    res.json({ message: "Hospital Management API is running!" });
});

// Get local IP address
function getLocalIP() {
    const interfaces = os.networkInterfaces();
    for (let name of Object.keys(interfaces)) {
        for (let iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return 'localhost';
}

app.listen(port, '0.0.0.0', () => {
    const localIP = getLocalIP();
    console.log('\n=================================');
    console.log('🚀 SERVER IS RUNNING!');
    console.log('=================================');
    console.log(`📱 Local access:     http://localhost:${port}`);
    console.log(`📱 Local IP:         http://${localIP}:${port}`);
    console.log(`📁 Patient App:      http://localhost:${port}/patient-app.html`);
    console.log(`👨‍⚕️ Doctor Dashboard:  http://localhost:${port}/doctor-dashboard.html`);
    console.log('=================================');
    console.log('💡 For mobile access:');
    console.log('   1. Run: ngrok http 3000');
    console.log('   2. Use the ngrok URL on your phone');
    console.log('=================================\n');
});