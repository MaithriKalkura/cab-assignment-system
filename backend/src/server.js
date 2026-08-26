const express = require('express');
const cors = require('cors');
const { initDb, run, get, all } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ ok: true, message: 'Cab Assignment API is running' });
});

// Get all drivers
app.get('/api/drivers', async (req, res) => {
  try {
    const drivers = await all(
      'SELECT id, name, distance, available FROM drivers ORDER BY distance ASC, id ASC'
    );
    res.json(drivers || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Register a new driver
app.post('/api/drivers', async (req, res) => {
  try {
    const { name, distance } = req.body;
    
    if (!name || distance === undefined || Number(distance) < 0) {
      return res.status(400).json({ error: 'name and non-negative distance are required' });
    }

    const result = await run(
      'INSERT INTO drivers (name, distance, available) VALUES (?, ?, 1)',
      [name, Number(distance)]
    );

    const driver = await get('SELECT * FROM drivers WHERE id = ?', [result.lastID]);
    res.status(201).json(driver);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update driver availability
app.patch('/api/drivers/:id/available', async (req, res) => {
  try {
    const { id } = req.params;
    const { available } = req.body;

    await run(
      'UPDATE drivers SET available = ? WHERE id = ?',
      [available ? 1 : 0, id]
    );

    const driver = await get('SELECT * FROM drivers WHERE id = ?', [id]);
    res.json(driver);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Request a ride - assigns nearest available driver
app.post('/api/rides', async (req, res) => {
  try {
    const { userName } = req.body;

    if (!userName) {
      return res.status(400).json({ error: 'userName is required' });
    }

    // Find nearest available driver using transaction-like behavior
    const driver = await get(
      'SELECT * FROM drivers WHERE available = 1 ORDER BY distance ASC, id ASC LIMIT 1'
    );

    if (!driver) {
      return res.status(400).json({ error: 'No available drivers' });
    }

    // Mark driver as unavailable
    await run('UPDATE drivers SET available = 0 WHERE id = ?', [driver.id]);

    // Create ride record
    const result = await run(
      'INSERT INTO rides (passenger_name, driver_id, driver_name, driver_distance) VALUES (?, ?, ?, ?)',
      [userName, driver.id, driver.name, driver.distance]
    );

    res.status(201).json({
      rideId: result.lastID,
      driver: {
        id: driver.id,
        name: driver.name,
        distance: driver.distance
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all rides
app.get('/api/rides', async (req, res) => {
  try {
    const rides = await all(
      'SELECT * FROM rides ORDER BY assigned_at DESC'
    );
    res.json(rides || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start server
const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`\n✓ Backend running on http://localhost:${PORT}`);
      console.log(`✓ API endpoints ready at http://localhost:${PORT}/api`);
      console.log(`✓ Health check: http://localhost:${PORT}/api/health\n`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
