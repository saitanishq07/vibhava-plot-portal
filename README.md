# 🏡 Vibhava Venture - Plot Management Portal

A full-stack single-venture plot management application for **Vibhava Venture** built with **Python (Flask)**, **Firebase Firestore**, **Firebase Authentication**, **Vanilla CSS**, and an **Interactive SVG Map Overlay**.

---

## ✨ Features

- **Exact Venture Layout**: Uses `Vibhava August.svg` (`viewBox="0 0 5401.92 4288.32"`) as the visual background layout.
- **Web-Optimized Performance**: Extracted and optimized visual background asset (`static/vibhava_layout_opt.jpg`) for blazingly fast page loads (<100ms).
- **Proportional Interactive Plot Overlay**: Proportional coordinate overlay system for plot polygons (`plot-101`, `plot-102`, etc.) that scales perfectly across desktop, laptop, tablet, and mobile displays.
- **Firebase Firestore Integration**: Database collection `plots` storing plot details, pricing, availability status, dimensions, facing, and viewBox coordinates.
- **Admin Layout Editor**: Built-in visual boundary drawing tool allowing admins to click points directly on the layout map to trace plot boundaries and save coordinates into Firestore without editing code.
- **Interactive Plot Details Panel**: Slide-over right drawer displaying formatted pricing (`₹18,33,333`), facing, dimensions, area (`166.6 Sq.Yds`), road width, corner plot status, park facing status, notes, and edit controls.
- **Plot Directory & Auto-Locate**: Search plot numbers with instant pan and zoom highlighting, status filters (Available, Booked, Sold, Hold), and plot inventory management table.
- **Excel / CSV Import & Export**: Export plot inventory to formatted `.xlsx` / `.csv` files and bulk import spreadsheets.

---

## 🛠️ Technology Stack

- **Backend**: Python 3.14, Flask, Firebase Admin SDK
- **Database**: Firebase Cloud Firestore (with persistent local store fallback)
- **Authentication**: Firebase Authentication
- **Frontend**: HTML5, CSS3 (Vanilla System Tokens), JavaScript (ES6+), SVGPanZoom Engine

---

## 🚀 Quickstart Guide

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/YOUR_USERNAME/vibhava-plot-portal.git
cd vibhava-plot-portal

# Install Python packages
pip install -r requirements.txt
```

### 2. Seed Sample Plots
```bash
python seed_data.py
```

### 3. Run Application Server
```bash
python app.py
```

Open your browser and navigate to:
**`http://127.0.0.1:8080/`**

---

## 📊 Database Schema (Firestore `plots` collection)

```json
{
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
  "coordinates": [
    [1200, 800],
    [1320, 800],
    [1320, 880],
    [1200, 880]
  ]
}
```
