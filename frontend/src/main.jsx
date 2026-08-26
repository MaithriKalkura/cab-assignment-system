import React, { useEffect, useState, useCallback } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

const API = "http://localhost:5000/api";

function App() {
  const [drivers, setDrivers] = useState([]);
  const [rides, setRides] = useState([]);
  const [userName, setUserName] = useState("");
  const [driverName, setDriverName] = useState("");
  const [distance, setDistance] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);
  const [healthOk, setHealthOk] = useState(false);
  const [searchDriver, setSearchDriver] = useState("");
  const [sortBy, setSortBy] = useState("distance");
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [rideFilter, setRideFilter] = useState("all");

  const load = useCallback(async () => {
    try {
      const [d, r, h] = await Promise.all([
        fetch(`${API}/drivers`).then(x => x.json()),
        fetch(`${API}/rides`).then(x => x.json()),
        fetch(`${API}/health`).then(x => x.json())
      ]);
      setDrivers(Array.isArray(d) ? d : []);
      setRides(Array.isArray(r) ? r : []);
      setHealthOk(h?.ok || false);
      setLastUpdate(new Date());
    } catch (err) {
      setHealthOk(false);
    }
  }, []);

  useEffect(() => { 
    load();
    const interval = setInterval(load, 4000);
    
    // Keyboard shortcuts
    const handleKeyPress = (e) => {
      if (e.ctrlKey && e.key === 'r') {
        e.preventDefault();
        load();
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [load]);

  const showMessage = (text, type = "info") => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(""), 5000);
  };

  async function requestRide(e) {
    e.preventDefault();
    if (!userName.trim()) {
      showMessage("Please enter a passenger name", "error");
      return;
    }
    setLoading(true);
    setMessageType("loading");
    setMessage("Assigning ride...");
    try {
      const response = await fetch(`${API}/rides`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName })
      });
      const data = await response.json();
      if (response.ok) {
        showMessage(`✓ ${data.driver.name} assigned to ${userName}`, "success");
        setUserName("");
      } else {
        showMessage(data.error || "Failed to assign ride", "error");
      }
    } catch (err) {
      showMessage("Connection error", "error");
    }
    setLoading(false);
    load();
  }

  async function addDriver(e) {
    e.preventDefault();
    if (!driverName.trim() || distance === "") {
      showMessage("Please fill all fields", "error");
      return;
    }
    if (Number(distance) < 0) {
      showMessage("Distance cannot be negative", "error");
      return;
    }
    setLoading(true);
    setMessageType("loading");
    setMessage("Registering driver...");
    try {
      const response = await fetch(`${API}/drivers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: driverName, distance: Number(distance) })
      });
      const data = await response.json();
      if (response.ok) {
        showMessage(`✓ ${data.name} registered successfully`, "success");
        setDriverName("");
        setDistance("");
      } else {
        showMessage(data.error || "Failed to register driver", "error");
      }
    } catch (err) {
      showMessage("Connection error", "error");
    }
    setLoading(false);
    load();
  }

  async function setAvailable(id, available) {
    try {
      const response = await fetch(`${API}/drivers/${id}/available`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ available })
      });
      if (response.ok) {
        showMessage(`Driver status updated`, "success");
      } else {
        showMessage("Failed to update status", "error");
      }
    } catch (err) {
      showMessage("Failed to update status", "error");
    }
    load();
  }

  async function concurrentTest() {
    setLoading(true);
    setMessageType("loading");
    setMessage("Testing concurrent requests...");
    try {
      const results = await Promise.all([
        fetch(`${API}/rides`, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ userName: "Concurrent User A" })
        }).then(r => r.json()),
        fetch(`${API}/rides`, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({ userName: "Concurrent User B" })
        }).then(r => r.json())
      ]);
      
      const driverA = results[0]?.driver?.name || "Unknown";
      const driverB = results[1]?.driver?.name || "Unknown";
      const isSafe = driverA !== driverB;
      
      showMessage(
        `User A → ${driverA} | User B → ${driverB} | ${isSafe ? "✓ Concurrency Safe" : "✗ Conflict!"}`,
        isSafe ? "success" : "error"
      );
    } catch (err) {
      showMessage("Test failed", "error");
    }
    setLoading(false);
    load();
  }

  // Filtered and sorted drivers
  const filteredDrivers = drivers.filter(d =>
    d.name.toLowerCase().includes(searchDriver.toLowerCase())
  ).sort((a, b) => {
    if (sortBy === "distance") return a.distance - b.distance;
    if (sortBy === "name") return a.name.localeCompare(b.name);
    if (sortBy === "availability") return b.available - a.available;
    return 0;
  });

  const availableCount = drivers.filter(d => d.available).length;
  const unavailableCount = drivers.length - availableCount;
  const totalRides = rides.length;
  const avgDistance = drivers.length > 0 
    ? (drivers.reduce((sum, d) => sum + d.distance, 0) / drivers.length).toFixed(1)
    : 0;

  return (
    <div>
      <header>
        <div className="header-content">
          <div>
            <h1>🚕 Cab Assignment System</h1>
            <p className="subtitle">Smart, concurrency-safe ride dispatch platform</p>
          </div>
          <div className="header-right" style={{display: 'flex', gap: '16px', alignItems: 'center'}}>
            <div className="health-badge">
              <span className="status-dot" style={{background: healthOk ? '#10b981' : '#ef4444'}}></span>
              {healthOk ? "API Connected" : "Connecting..."}
            </div>
            <small style={{color: 'var(--text-lighter)', fontSize: '12px'}}>
              Updated {lastUpdate.toLocaleTimeString()}
            </small>
          </div>
        </div>
      </header>

      <div className="container">
        {/* Statistics Dashboard */}
        <div className="stats">
          <div className="stat-card">
            <div className="stat-number">{drivers.length}</div>
            <div className="stat-label">Total Drivers</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{color: '#10b981'}}>{availableCount}</div>
            <div className="stat-label">Available Now</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{color: '#ef4444'}}>{unavailableCount}</div>
            <div className="stat-label">On Ride</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{color: '#3b82f6'}}>{totalRides}</div>
            <div className="stat-label">Total Rides</div>
          </div>
          <div className="stat-card">
            <div className="stat-number" style={{color: '#f59e0b'}}>{avgDistance}</div>
            <div className="stat-label">Avg Distance (km)</div>
          </div>
        </div>

        {/* Action Forms */}
        <div className="grid">
          <section className="card primary-card">
            <h2>📍 Request a Ride</h2>
            <form onSubmit={requestRide}>
              <div className="form-group">
                <label>Passenger Name</label>
                <input 
                  value={userName} 
                  onChange={e => setUserName(e.target.value)}
                  placeholder="Enter your name" 
                  disabled={loading}
                  maxLength="50"
                />
              </div>
              <button className="primary" type="submit" disabled={loading || !healthOk}>
                {loading && <span className="spinner"></span>}
                {loading ? "Assigning..." : "🎯 Request Ride"}
              </button>
            </form>
            <button className="secondary" onClick={concurrentTest} style={{marginTop: '12px'}} disabled={loading || drivers.length === 0}>
              🔄 Test Concurrent (2 reqs)
            </button>
          </section>

          <section className="card primary-card">
            <h2>🚗 Register New Driver</h2>
            <form onSubmit={addDriver}>
              <div className="form-group">
                <label>Driver Name</label>
                <input 
                  value={driverName} 
                  onChange={e => setDriverName(e.target.value)}
                  placeholder="e.g., John Smith" 
                  disabled={loading}
                  maxLength="50"
                />
              </div>
              <div className="form-group">
                <label>Initial Distance (km)</label>
                <input 
                  type="number"
                  value={distance} 
                  onChange={e => setDistance(e.target.value)}
                  placeholder="0" 
                  min="0"
                  max="9999"
                  disabled={loading}
                />
              </div>
              <button className="primary" type="submit" disabled={loading}>
                {loading && <span className="spinner"></span>}
                {loading ? "Registering..." : "✅ Register Driver"}
              </button>
            </form>
          </section>
        </div>

        {/* Messages */}
        {message && (
          <div className={`message ${messageType}`}>
            {messageType === "loading" && <span className="spinner"></span>}
            {message}
          </div>
        )}

        {/* Drivers Section */}
        <section className="card">
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
            <h2>🚖 Available Drivers</h2>
            <button className="secondary" onClick={load} style={{padding: '8px 12px', fontSize: '12px'}}>
              🔄 Refresh
            </button>
          </div>

          {drivers.length > 0 && (
            <div style={{display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap'}}>
              <input 
                type="text"
                placeholder="🔍 Search drivers..."
                value={searchDriver}
                onChange={e => setSearchDriver(e.target.value)}
                style={{flex: '1', minWidth: '200px'}}
              />
              <select 
                value={sortBy} 
                onChange={e => setSortBy(e.target.value)}
                style={{padding: '10px 12px', border: '1px solid var(--border)', borderRadius: '8px'}}
              >
                <option value="distance">Sort by Distance</option>
                <option value="name">Sort by Name</option>
                <option value="availability">Sort by Status</option>
              </select>
            </div>
          )}

          {filteredDrivers.length === 0 ? (
            <div className="empty-state">
              <p style={{fontSize: '16px', marginBottom: '8px'}}>
                {drivers.length === 0 ? "No drivers registered yet" : "No matching drivers"}
              </p>
              <p style={{fontSize: '13px', color: 'var(--text-lighter)'}}>
                {drivers.length === 0 ? "Register your first driver to get started" : "Try a different search term"}
              </p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th style={{width: '30%'}}>Name</th>
                    <th style={{width: '20%'}}>Distance</th>
                    <th style={{width: '25%'}}>Status</th>
                    <th style={{width: '25%'}}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDrivers.map(d => (
                    <tr key={d.id}>
                      <td><strong>{d.name}</strong></td>
                      <td>{d.distance} km</td>
                      <td>
                        <span className={`status-badge ${d.available ? 'available' : 'unavailable'}`}>
                          <span className="status-dot" style={{background: d.available ? '#10b981' : '#ef4444', width: '10px', height: '10px'}}></span>
                          {d.available ? '🟢 Available' : '🔴 On Ride'}
                        </span>
                      </td>
                      <td>
                        <button 
                          className={d.available ? "danger" : "success"}
                          onClick={() => setAvailable(d.id, !d.available)}
                          style={{fontSize: '12px', padding: '8px 14px', borderRadius: '8px'}}
                        >
                          {d.available ? '⏸ Set Busy' : '▶ Set Free'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Rides History Section */}
        <section className="card">
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
            <h2>🎫 Ride History</h2>
            <select 
              value={rideFilter} 
              onChange={e => setRideFilter(e.target.value)}
              style={{padding: '8px 12px', border: '1px solid var(--border)', borderRadius: '8px', fontSize: '12px'}}
            >
              <option value="all">All Rides</option>
              <option value="recent">Recent (Last 10)</option>
            </select>
          </div>

          {rides.length === 0 ? (
            <div className="empty-state">
              <p style={{fontSize: '16px', marginBottom: '8px'}}>No rides completed yet</p>
              <p style={{fontSize: '13px', color: 'var(--text-lighter)'}}>
                Request a ride to see history here
              </p>
            </div>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th style={{width: '20%'}}>#</th>
                    <th style={{width: '25%'}}>Passenger</th>
                    <th style={{width: '25%'}}>Driver</th>
                    <th style={{width: '15%'}}>Distance</th>
                    <th style={{width: '15%'}}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {[...rides]
                    .reverse()
                    .slice(0, rideFilter === "recent" ? 10 : undefined)
                    .map((r, idx) => (
                    <tr key={r.id}>
                      <td><strong>#{rides.length - idx}</strong></td>
                      <td>{r.passenger_name}</td>
                      <td><strong style={{color: 'var(--primary)'}}>{r.driver_name}</strong></td>
                      <td>{r.driver_distance} km</td>
                      <td><small>{new Date(r.assigned_at).toLocaleTimeString()}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Footer Info */}
        <div style={{textAlign: 'center', marginTop: '40px', paddingBottom: '20px', color: 'var(--text-lighter)', fontSize: '12px'}}>
          <p>💡 Tip: Press <kbd>Ctrl + R</kbd> to manually refresh data</p>
          <p>🔄 Auto-refresh every 4 seconds | Last update: {lastUpdate.toLocaleTimeString()}</p>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
