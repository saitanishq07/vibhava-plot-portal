/* --------------------------------------------------------------------------
   VIBHAVA PORTAL MAIN CONTROLLER ENGINE - REAL-TIME FIREBASE FIRESTORE SYNC
   -------------------------------------------------------------------------- */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    onSnapshot, 
    doc, 
    setDoc, 
    deleteDoc 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {
    // DOM Handles
    const svgEl = document.getElementById('vibhava-svg');
    const wrapperEl = document.getElementById('canvas-wrapper');
    const overlayLayer = document.getElementById('plot-overlay-layer');
    const detailsPanel = document.getElementById('plot-details-panel');
    const plotTableBody = document.getElementById('plot-table-body');
    const plotModal = document.getElementById('plot-modal');
    const importModal = document.getElementById('import-modal');
    const plotForm = document.getElementById('plot-form');

    // App State
    let plotsData = {};
    let selectedPlotNum = null;
    let tempDrawnCoords = [];

    // Initialize Firebase Cloud Firestore
    let db = null;
    const config = window.VibhavaFirebaseConfig;
    if (config && config.apiKey && !config.apiKey.includes("YOUR_FIREBASE")) {
        try {
            const firebaseApp = initializeApp(config);
            db = getFirestore(firebaseApp);
            console.log("[Firebase Realtime Cloud] Live Firestore Connected Successfully!");
        } catch (e) {
            console.warn("[Firebase Cloud Init Warning]", e);
        }
    }

    // Default Sample Plots
    const SAMPLE_PLOTS = {
        "101": {
            "plot_number": "101",
            "status": "Available",
            "facing": "East",
            "length": 30,
            "width": 50,
            "area": 166.6,
            "price": 1833333,
            "price_per_sq_yard": 11000,
            "road_width": 40,
            "corner_plot": true,
            "park_facing": true,
            "notes": "East facing prime corner plot near entrance.",
            "svg_element_id": "plot-101",
            "coordinates": [[1200, 800], [1320, 800], [1320, 880], [1200, 880]]
        },
        "102": {
            "plot_number": "102",
            "status": "Available",
            "facing": "East",
            "length": 30,
            "width": 50,
            "area": 166.6,
            "price": 1750000,
            "price_per_sq_yard": 10500,
            "road_width": 30,
            "corner_plot": false,
            "park_facing": true,
            "notes": "Park facing plot.",
            "svg_element_id": "plot-102",
            "coordinates": [[1330, 800], [1450, 800], [1450, 880], [1330, 880]]
        },
        "103": {
            "plot_number": "103",
            "status": "Booked",
            "facing": "East",
            "length": 30,
            "width": 50,
            "area": 166.6,
            "price": 1750000,
            "price_per_sq_yard": 10500,
            "road_width": 30,
            "corner_plot": false,
            "park_facing": false,
            "notes": "Booked by Mr. Rajesh Kumar.",
            "svg_element_id": "plot-103",
            "coordinates": [[1460, 800], [1580, 800], [1580, 880], [1460, 880]]
        },
        "104": {
            "plot_number": "104",
            "status": "Sold",
            "facing": "North",
            "length": 30,
            "width": 50,
            "area": 166.6,
            "price": 1650000,
            "price_per_sq_yard": 9900,
            "road_width": 30,
            "corner_plot": false,
            "park_facing": false,
            "notes": "Sold and registered.",
            "svg_element_id": "plot-104",
            "coordinates": [[1590, 800], [1710, 800], [1710, 880], [1590, 880]]
        },
        "105": {
            "plot_number": "105",
            "status": "Hold",
            "facing": "North",
            "length": 35,
            "width": 50,
            "area": 194.4,
            "price": 2138400,
            "price_per_sq_yard": 11000,
            "road_width": 40,
            "corner_plot": true,
            "park_facing": false,
            "notes": "On temporary hold for NRI client.",
            "svg_element_id": "plot-105",
            "coordinates": [[1720, 800], [1860, 800], [1860, 880], [1720, 880]]
        }
    };

    // Initialize PanZoom Engine
    const panZoom = new SVGPanZoom(svgEl, wrapperEl);

    // Initialize Admin Drawing Engine
    const adminEditor = new AdminLayoutEditor(svgEl, panZoom, (coords) => {
        tempDrawnCoords = coords;
        openPlotModal(null, coords);
    });

    // ---------------------------------------------------------
    // 1. DATA LOADING & REALTIME CLOUD LISTENER
    // ---------------------------------------------------------
    function initDataSync() {
        if (db) {
            console.log("[Firebase Cloud] Subscribing to real-time plots collection...");
            const plotsRef = collection(db, "plots");
            
            onSnapshot(plotsRef, (snapshot) => {
                const livePlots = {};
                snapshot.forEach((docSnap) => {
                    livePlots[docSnap.id] = docSnap.data();
                });
                
                if (Object.keys(livePlots).length > 0) {
                    plotsData = livePlots;
                } else {
                    // Seed initial sample plots into Firestore if empty
                    plotsData = { ...SAMPLE_PLOTS };
                    Object.values(SAMPLE_PLOTS).forEach(p => {
                        setDoc(doc(db, "plots", p.plot_number), p, { merge: true }).catch(() => {});
                    });
                }
                
                console.log("[Realtime Sync Success] Total plots updated across devices:", Object.keys(plotsData).length);
                renderAll();
            }, (err) => {
                console.error("[Firestore Listener Error]", err);
                loadLocalFallback();
            });

            return;
        }

        // Fallback to local storage if Firestore is not initialized
        loadLocalFallback();
    }

    function loadLocalFallback() {
        const stored = localStorage.getItem('vibhava_plots');
        if (stored) {
            try { plotsData = JSON.parse(stored); } catch (e) { plotsData = { ...SAMPLE_PLOTS }; }
        } else {
            plotsData = { ...SAMPLE_PLOTS };
            localStorage.setItem('vibhava_plots', JSON.stringify(plotsData));
        }
        renderAll();
    }

    async function savePlotRecord(plotData) {
        plotsData[plotData.plot_number] = plotData;
        localStorage.setItem('vibhava_plots', JSON.stringify(plotsData));

        if (db) {
            try {
                const plotId = String(plotData.plot_number);
                await setDoc(doc(db, "plots", plotId), plotData, { merge: true });
                console.log(`[Firebase Cloud] Plot ${plotId} saved to Firestore cloud.`);
            } catch (e) {
                console.error(`[Firebase Cloud Save Error]`, e);
            }
        }

        renderAll();
    }

    async function deletePlotRecord(plotNum) {
        delete plotsData[plotNum];
        localStorage.setItem('vibhava_plots', JSON.stringify(plotsData));

        if (db) {
            try {
                const plotId = String(plotNum);
                await deleteDoc(doc(db, "plots", plotId));
                console.log(`[Firebase Cloud] Plot ${plotId} deleted from Firestore cloud.`);
            } catch (e) {
                console.error(`[Firebase Cloud Delete Error]`, e);
            }
        }

        deselectPlot();
        renderAll();
    }

    function renderAll() {
        renderOverlay();
        renderMetrics();
        renderTable();
    }

    function renderOverlay() {
        overlayLayer.innerHTML = '';
        
        Object.keys(plotsData).forEach(plotNum => {
            const plot = plotsData[plotNum];
            if (!plot.coordinates || !Array.isArray(plot.coordinates) || plot.coordinates.length < 3) return;

            const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
            polygon.setAttribute('id', `plot-${plotNum}`);
            const pointsStr = plot.coordinates.map(p => `${p[0]},${p[1]}`).join(' ');
            polygon.setAttribute('points', pointsStr);
            
            const statusClass = `plot-${(plot.status || 'Available').toLowerCase()}`;
            polygon.setAttribute('class', `plot-polygon ${statusClass} ${selectedPlotNum === plotNum ? 'plot-selected' : ''}`);

            polygon.addEventListener('click', (e) => {
                e.stopPropagation();
                selectPlot(plotNum);
            });

            overlayLayer.appendChild(polygon);

            const centroid = getCentroid(plot.coordinates);
            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', centroid.x);
            text.setAttribute('y', centroid.y);
            text.setAttribute('class', 'plot-label');
            text.textContent = plotNum;
            overlayLayer.appendChild(text);
        });
    }

    function getCentroid(coords) {
        let xSum = 0, ySum = 0;
        coords.forEach(p => {
            xSum += p[0];
            ySum += p[1];
        });
        return { x: xSum / coords.length, y: ySum / coords.length };
    }

    // ---------------------------------------------------------
    // 2. DASHBOARD METRICS CALCULATION
    // ---------------------------------------------------------
    function renderMetrics() {
        const total = Object.keys(plotsData).length;
        let available = 0, booked = 0, sold = 0, hold = 0;

        Object.values(plotsData).forEach(p => {
            const st = (p.status || '').toLowerCase();
            if (st === 'available') available++;
            else if (st === 'booked') booked++;
            else if (st === 'sold') sold++;
            else if (st === 'hold') hold++;
        });

        document.getElementById('metric-total').textContent = total;
        document.getElementById('metric-available').textContent = available;
        document.getElementById('metric-booked').textContent = booked;
        document.getElementById('metric-sold').textContent = sold;
        document.getElementById('metric-hold').textContent = hold;
    }

    // ---------------------------------------------------------
    // 3. PLOT SELECTION & SIDE PANEL
    // ---------------------------------------------------------
    function selectPlot(plotNum, zoomToIt = false) {
        selectedPlotNum = plotNum;
        renderOverlay();

        const plot = plotsData[plotNum];
        if (!plot) return;

        document.getElementById('panel-plot-num').textContent = `PLOT ${plot.plot_number}`;
        const statusBadge = document.getElementById('panel-status-badge');
        statusBadge.textContent = plot.status;
        statusBadge.className = `status-badge ${plot.status.toLowerCase()}`;

        document.getElementById('panel-price').textContent = `₹${Number(plot.price || 0).toLocaleString('en-IN')}`;
        document.getElementById('panel-price-sqyd').textContent = `₹${Number(plot.price_per_sq_yard || 0).toLocaleString('en-IN')}`;
        document.getElementById('panel-facing').textContent = plot.facing || 'East';
        document.getElementById('panel-dims').textContent = `${plot.length || 0} × ${plot.width || 0}`;
        document.getElementById('panel-area').textContent = `${plot.area || 0} Sq. Yds`;
        document.getElementById('panel-road').textContent = `${plot.road_width || 30} Feet`;
        document.getElementById('panel-corner').textContent = plot.corner_plot ? 'Yes' : 'No';
        document.getElementById('panel-park').textContent = plot.park_facing ? 'Yes' : 'No';
        document.getElementById('panel-notes').textContent = plot.notes || 'No extra notes recorded.';

        detailsPanel.classList.add('open');

        if (zoomToIt && plot.coordinates && plot.coordinates.length >= 3) {
            const poly = document.getElementById(`plot-${plotNum}`);
            if (poly) {
                const bbox = poly.getBBox();
                panZoom.zoomToBoundingBox(bbox);
            }
        }
    }

    function deselectPlot() {
        selectedPlotNum = null;
        renderOverlay();
        detailsPanel.classList.remove('open');
    }

    document.getElementById('close-panel-btn').addEventListener('click', deselectPlot);

    // ---------------------------------------------------------
    // 4. MANAGEMENT TABLE & SEARCH & FILTERS
    // ---------------------------------------------------------
    function renderTable() {
        plotTableBody.innerHTML = '';

        const searchTerm = (document.getElementById('search-input').value || '').toLowerCase().trim();
        const statusFilter = document.getElementById('status-filter').value;
        const facingFilter = document.getElementById('facing-filter').value;

        Object.values(plotsData).forEach(plot => {
            if (searchTerm && !plot.plot_number.toLowerCase().includes(searchTerm)) return;
            if (statusFilter !== 'ALL' && plot.status.toLowerCase() !== statusFilter.toLowerCase()) return;
            if (facingFilter !== 'ALL' && (plot.facing || '').toLowerCase() !== facingFilter.toLowerCase()) return;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${plot.plot_number}</strong></td>
                <td><span class="status-badge ${plot.status.toLowerCase()}">${plot.status}</span></td>
                <td>${plot.facing || 'East'}</td>
                <td>${plot.area || 0} Sq.Yd</td>
                <td>${plot.length} × ${plot.width}</td>
                <td>₹${Number(plot.price || 0).toLocaleString('en-IN')}</td>
                <td>
                    <button class="btn btn-secondary btn-sm locate-btn" data-plot="${plot.plot_number}">📍 Locate</button>
                    <button class="btn btn-primary btn-sm edit-btn" data-plot="${plot.plot_number}">✏️ Edit</button>
                    <button class="btn btn-danger btn-sm delete-btn" data-plot="${plot.plot_number}">🗑️</button>
                </td>
            `;
            plotTableBody.appendChild(tr);
        });

        document.querySelectorAll('.locate-btn').forEach(btn => {
            btn.addEventListener('click', () => selectPlot(btn.dataset.plot, true));
        });
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => openPlotModal(btn.dataset.plot));
        });
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => deletePlotRecord(btn.dataset.plot));
        });
    }

    document.getElementById('search-input').addEventListener('input', () => {
        renderTable();
        const val = document.getElementById('search-input').value.trim();
        if (plotsData[val]) {
            selectPlot(val, true);
        }
    });
    document.getElementById('status-filter').addEventListener('change', renderTable);
    document.getElementById('facing-filter').addEventListener('change', renderTable);

    // ---------------------------------------------------------
    // 5. PAN ZOOM CONTROLS
    // ---------------------------------------------------------
    document.getElementById('zoom-in-btn').addEventListener('click', () => panZoom.zoomIn());
    document.getElementById('zoom-out-btn').addEventListener('click', () => panZoom.zoomOut());
    document.getElementById('zoom-reset-btn').addEventListener('click', () => panZoom.reset());

    // ---------------------------------------------------------
    // 6. ADMIN DRAWING & MODAL FORMS
    // ---------------------------------------------------------
    const drawBtn = document.getElementById('draw-boundary-btn');
    drawBtn.addEventListener('click', () => {
        if (adminEditor.active) {
            adminEditor.cancelDrawing();
            drawBtn.textContent = '📐 Draw Plot Boundary';
            drawBtn.className = 'btn btn-secondary';
        } else {
            adminEditor.startDrawing();
            drawBtn.textContent = '❌ Cancel Drawing';
            drawBtn.className = 'btn btn-danger';
            showToast('Click points on the canvas to draw polygon. Press Enter when done.');
        }
    });

    document.getElementById('panel-edit-btn').addEventListener('click', () => {
        if (selectedPlotNum) openPlotModal(selectedPlotNum);
    });

    document.getElementById('add-plot-btn').addEventListener('click', () => openPlotModal(null));

    function openPlotModal(plotNum = null, drawnCoords = null) {
        plotForm.reset();
        tempDrawnCoords = drawnCoords || (plotNum && plotsData[plotNum] ? plotsData[plotNum].coordinates : []);

        if (plotNum && plotsData[plotNum]) {
            const plot = plotsData[plotNum];
            document.getElementById('modal-title').textContent = `Edit Plot ${plot.plot_number}`;
            document.getElementById('form-plot-num').value = plot.plot_number;
            document.getElementById('form-plot-num').readOnly = true;
            document.getElementById('form-status').value = plot.status;
            document.getElementById('form-facing').value = plot.facing || 'East';
            document.getElementById('form-length').value = plot.length || 30;
            document.getElementById('form-width').value = plot.width || 50;
            document.getElementById('form-area').value = plot.area || 150;
            document.getElementById('form-price').value = plot.price || 0;
            document.getElementById('form-price-sqyd').value = plot.price_per_sq_yard || 0;
            document.getElementById('form-road').value = plot.road_width || 30;
            document.getElementById('form-corner').checked = !!plot.corner_plot;
            document.getElementById('form-park').checked = !!plot.park_facing;
            document.getElementById('form-notes').value = plot.notes || '';
        } else {
            document.getElementById('modal-title').textContent = 'Add New Plot';
            document.getElementById('form-plot-num').readOnly = false;
        }

        plotModal.classList.add('active');
    }

    document.getElementById('close-modal-btn').addEventListener('click', () => plotModal.classList.remove('active'));
    document.getElementById('cancel-modal-btn').addEventListener('click', () => plotModal.classList.remove('active'));

    ['form-length', 'form-width'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            const l = parseFloat(document.getElementById('form-length').value) || 0;
            const w = parseFloat(document.getElementById('form-width').value) || 0;
            const sqft = l * w;
            const sqyd = (sqft / 9).toFixed(2);
            document.getElementById('form-area').value = sqyd;
            
            const psqyd = parseFloat(document.getElementById('form-price-sqyd').value) || 0;
            if (psqyd > 0) {
                document.getElementById('form-price').value = Math.round(sqyd * psqyd);
            }
        });
    });

    plotForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const plotNum = document.getElementById('form-plot-num').value.trim();
        
        const payload = {
            plot_number: plotNum,
            status: document.getElementById('form-status').value,
            facing: document.getElementById('form-facing').value,
            length: parseFloat(document.getElementById('form-length').value) || 0,
            width: parseFloat(document.getElementById('form-width').value) || 0,
            area: parseFloat(document.getElementById('form-area').value) || 0,
            price: parseFloat(document.getElementById('form-price').value) || 0,
            price_per_sq_yard: parseFloat(document.getElementById('form-price-sqyd').value) || 0,
            road_width: parseFloat(document.getElementById('form-road').value) || 0,
            corner_plot: document.getElementById('form-corner').checked,
            park_facing: document.getElementById('form-park').checked,
            notes: document.getElementById('form-notes').value,
            coordinates: tempDrawnCoords
        };

        savePlotRecord(payload);
        plotModal.classList.remove('active');
        showToast(`Plot ${plotNum} saved to Cloud Database!`);
        selectPlot(plotNum);
    });

    // Export CSV
    document.getElementById('export-btn').addEventListener('click', () => {
        const rows = [["Plot Number", "Status", "Facing", "Length", "Width", "Area", "Price", "Price Per Sq Yard", "Road Width", "Corner Plot", "Park Facing", "Notes"]];
        Object.values(plotsData).forEach(p => {
            rows.push([
                p.plot_number, p.status, p.facing, p.length, p.width, p.area, p.price, p.price_per_sq_yard, p.road_width, p.corner_plot ? "Yes" : "No", p.park_facing ? "Yes" : "No", p.notes || ""
            ]);
        });
        const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "Vibhava_Plots_Export.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    document.getElementById('import-btn').addEventListener('click', () => {
        importModal.classList.add('active');
    });
    document.getElementById('close-import-modal').addEventListener('click', () => importModal.classList.remove('active'));

    function showToast(msg) {
        const toast = document.getElementById('toast-msg');
        toast.textContent = msg;
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 3500);
    }

    // Start Data Sync
    initDataSync();
});
