import os
import json
import io
from flask import Flask, render_template, request, jsonify, send_file, redirect, url_for, session
import pandas as pd
from firestore_store import store

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'vibhava-secret-key-2026')

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login')
def login():
    return render_template('login.html')

# ---------------------------------------------------------
# REST API ENDPOINTS FOR FIRESTORE PLOTS
# ---------------------------------------------------------
@app.route('/api/plots', methods=['GET'])
def get_plots():
    try:
        plots = store.get_all_plots()
        return jsonify({"success": True, "plots": plots})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/plots/<plot_number>', methods=['GET'])
def get_single_plot(plot_number):
    plot = store.get_plot(plot_number)
    if plot:
        return jsonify({"success": True, "plot": plot})
    return jsonify({"success": False, "error": "Plot not found"}), 404

@app.route('/api/plots', methods=['POST'])
@app.route('/api/plots/<plot_number>', methods=['PUT', 'POST'])
def save_plot_endpoint(plot_number=None):
    try:
        data = request.json or request.form.to_dict()
        if plot_number:
            data['plot_number'] = str(plot_number)
        
        if not data.get('plot_number'):
            return jsonify({"success": False, "error": "Plot number is required"}), 400

        # Handle JSON coordinates if passed as string
        if isinstance(data.get('coordinates'), str):
            try:
                data['coordinates'] = json.loads(data['coordinates'])
            except Exception:
                data['coordinates'] = []

        saved = store.save_plot(data)
        return jsonify({"success": True, "plot": saved})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/plots/<plot_number>', methods=['DELETE'])
def delete_plot_endpoint(plot_number):
    try:
        success = store.delete_plot(plot_number)
        if success:
            return jsonify({"success": True, "message": f"Plot {plot_number} deleted"})
        return jsonify({"success": False, "error": "Plot not found"}), 404
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/api/seed', methods=['POST'])
def seed_plots_endpoint():
    from seed_data import seed_sample_plots
    seed_sample_plots()
    return jsonify({"success": True, "message": "Sample plots seeded successfully", "plots": store.get_all_plots()})

# ---------------------------------------------------------
# EXCEL / CSV EXPORT & IMPORT
# ---------------------------------------------------------
@app.route('/export/excel', methods=['GET'])
def export_excel():
    plots_dict = store.get_all_plots()
    plot_list = list(plots_dict.values())
    df = pd.DataFrame(plot_list)
    
    # Drop coordinates array for clean excel output if desired, or serialize
    if 'coordinates' in df.columns:
        df['coordinates'] = df['coordinates'].apply(lambda x: json.dumps(x) if isinstance(x, list) else str(x))

    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Vibhava_Plots')
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        as_attachment=True,
        download_name='Vibhava_Plots_Export.xlsx'
    )

@app.route('/export/csv', methods=['GET'])
def export_csv():
    plots_dict = store.get_all_plots()
    plot_list = list(plots_dict.values())
    df = pd.DataFrame(plot_list)
    
    if 'coordinates' in df.columns:
        df['coordinates'] = df['coordinates'].apply(lambda x: json.dumps(x) if isinstance(x, list) else str(x))

    output = io.StringIO()
    df.to_csv(output, index=False)
    
    return send_file(
        io.BytesIO(output.getvalue().encode('utf-8')),
        mimetype='text/csv',
        as_attachment=True,
        download_name='Vibhava_Plots_Export.csv'
    )

@app.route('/import/file', methods=['POST'])
def import_file():
    if 'file' not in request.files:
        return jsonify({"success": False, "error": "No file uploaded"}), 400

    file = request.files['file']
    if not file.filename:
        return jsonify({"success": False, "error": "No file selected"}), 400

    try:
        filename = file.filename.lower()
        if filename.endswith('.csv'):
            df = pd.read_csv(file)
        elif filename.endswith('.xlsx') or filename.endswith('.xls'):
            df = pd.read_excel(file)
        else:
            return jsonify({"success": False, "error": "Invalid file format. Only CSV or XLSX allowed."}), 400

        count = 0
        for _, row in df.iterrows():
            plot_num = str(row.get('plot_number') or row.get('Plot Number') or row.get('Plot') or '').strip()
            if not plot_num or plot_num == 'nan':
                continue

            existing = store.get_plot(plot_num) or {}
            
            # Parse coordinates if passed in CSV
            raw_coords = row.get('coordinates') or row.get('Coordinates')
            coords = existing.get('coordinates', [])
            if isinstance(raw_coords, str) and raw_coords.strip().startswith('['):
                try:
                    coords = json.loads(raw_coords)
                except Exception:
                    pass

            record = {
                "plot_number": plot_num,
                "status": str(row.get('status') or row.get('Status') or 'Available').capitalize(),
                "facing": str(row.get('facing') or row.get('Facing') or 'East'),
                "length": float(row.get('length') or row.get('Length') or 30),
                "width": float(row.get('width') or row.get('Width') or 50),
                "area": float(row.get('area') or row.get('Area') or 150),
                "price": float(row.get('price') or row.get('Price') or 0),
                "price_per_sq_yard": float(row.get('price_per_sq_yard') or row.get('Price Per Sq Yard') or 0),
                "road_width": float(row.get('road_width') or row.get('Road Width') or 30),
                "corner_plot": bool(row.get('corner_plot') or row.get('Corner Plot') or False),
                "park_facing": bool(row.get('park_facing') or row.get('Park Facing') or False),
                "notes": str(row.get('notes') or row.get('Notes') or ''),
                "svg_element_id": f"plot-{plot_num}",
                "coordinates": coords
            }
            store.save_plot(record)
            count += 1

        return jsonify({"success": True, "message": f"Successfully imported {count} plots into Firestore."})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8080))
    print(f"Starting Vibhava Plot Management Portal on http://127.0.0.1:{port}")
    app.run(host='0.0.0.0', port=port, debug=True)
