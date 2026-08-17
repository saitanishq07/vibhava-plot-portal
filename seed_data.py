"""
Seed sample plots into Firestore for the Vibhava venture.
"""
from firestore_store import store

SAMPLE_PLOTS = [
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
        "corner_plot": True,
        "park_facing": True,
        "notes": "East facing prime corner plot near main 40ft entrance road.",
        "svg_element_id": "plot-101",
        "coordinates": [
            [1200, 800],
            [1320, 800],
            [1320, 880],
            [1200, 880]
        ]
    },
    {
        "plot_number": "102",
        "status": "Available",
        "facing": "East",
        "length": 30,
        "width": 50,
        "area": 166.6,
        "price": 1750000,
        "price_per_sq_yard": 10500,
        "road_width": 30,
        "corner_plot": False,
        "park_facing": True,
        "notes": "Direct park view, excellent ventilation.",
        "svg_element_id": "plot-102",
        "coordinates": [
            [1330, 800],
            [1450, 800],
            [1450, 880],
            [1330, 880]
        ]
    },
    {
        "plot_number": "103",
        "status": "Booked",
        "facing": "East",
        "length": 30,
        "width": 50,
        "area": 166.6,
        "price": 1750000,
        "price_per_sq_yard": 10500,
        "road_width": 30,
        "corner_plot": False,
        "park_facing": False,
        "notes": "Booked by Mr. Rajesh Kumar (Adv. token paid).",
        "svg_element_id": "plot-103",
        "coordinates": [
            [1460, 800],
            [1580, 800],
            [1580, 880],
            [1460, 880]
        ]
    },
    {
        "plot_number": "104",
        "status": "Sold",
        "facing": "North",
        "length": 30,
        "width": 50,
        "area": 166.6,
        "price": 1650000,
        "price_per_sq_yard": 9900,
        "road_width": 30,
        "corner_plot": False,
        "park_facing": False,
        "notes": "Registration completed on 12-August.",
        "svg_element_id": "plot-104",
        "coordinates": [
            [1590, 800],
            [1710, 800],
            [1710, 880],
            [1590, 880]
        ]
    },
    {
        "plot_number": "105",
        "status": "Hold",
        "facing": "North",
        "length": 35,
        "width": 50,
        "area": 194.4,
        "price": 2138400,
        "price_per_sq_yard": 11000,
        "road_width": 40,
        "corner_plot": True,
        "park_facing": False,
        "notes": "On temporary hold for NRI client management review.",
        "svg_element_id": "plot-105",
        "coordinates": [
            [1720, 800],
            [1860, 800],
            [1860, 880],
            [1720, 880]
        ]
    }
]

def seed_sample_plots():
    print("Seeding sample plots into Firestore...")
    for plot in SAMPLE_PLOTS:
        saved = store.save_plot(plot)
        print(f"  [+] Seeded Plot {saved['plot_number']} ({saved['status']}) - Rs. {saved['price']:,.0f}")
    print("Seeding complete! 5 sample plots created.")

if __name__ == '__main__':
    seed_sample_plots()
