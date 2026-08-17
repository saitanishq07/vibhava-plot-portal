import os
import json
from config import init_firebase

LOCAL_DB_FILE = 'firestore_db.json'

class FirestoreStore:
    def __init__(self):
        self.db = init_firebase()
        self._ensure_local_db()

    def _ensure_local_db(self):
        if not os.path.exists(LOCAL_DB_FILE):
            with open(LOCAL_DB_FILE, 'w', encoding='utf-8') as f:
                json.dump({}, f, indent=2)

    def _get_local_plots(self):
        if not os.path.exists(LOCAL_DB_FILE):
            return {}
        try:
            with open(LOCAL_DB_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            return {}

    def _save_local_plots(self, data):
        with open(LOCAL_DB_FILE, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2)

    def get_all_plots(self):
        """Fetch all plots from Firestore (or local db fallback)."""
        if self.db:
            try:
                plots_ref = self.db.collection('plots').stream()
                result = {}
                for doc in plots_ref:
                    result[doc.id] = doc.to_dict()
                if result:
                    return result
            except Exception as e:
                print(f"[Firestore Error] get_all_plots failed: {e}")

        # Fallback to local db file
        return self._get_local_plots()

    def get_plot(self, plot_number):
        """Fetch single plot by plot_number."""
        plot_id = str(plot_number)
        if self.db:
            try:
                doc_ref = self.db.collection('plots').document(plot_id)
                doc = doc_ref.get()
                if doc.exists:
                    return doc.to_dict()
            except Exception as e:
                print(f"[Firestore Error] get_plot failed: {e}")

        local_plots = self._get_local_plots()
        return local_plots.get(plot_id)

    def save_plot(self, plot_data):
        """Save or update a plot document in Firestore."""
        plot_number = str(plot_data.get('plot_number'))
        plot_data['plot_number'] = plot_number
        plot_data['svg_element_id'] = f"plot-{plot_number}"

        # Ensure types
        plot_data['price'] = float(plot_data.get('price', 0))
        plot_data['price_per_sq_yard'] = float(plot_data.get('price_per_sq_yard', 0))
        plot_data['area'] = float(plot_data.get('area', 0))
        plot_data['length'] = float(plot_data.get('length', 0))
        plot_data['width'] = float(plot_data.get('width', 0))
        plot_data['road_width'] = float(plot_data.get('road_width', 0))
        plot_data['corner_plot'] = bool(plot_data.get('corner_plot', False))
        plot_data['park_facing'] = bool(plot_data.get('park_facing', False))

        if self.db:
            try:
                self.db.collection('plots').document(plot_number).set(plot_data, merge=True)
            except Exception as e:
                print(f"[Firestore Error] save_plot failed: {e}")

        # Always update local store to mirror state
        local_plots = self._get_local_plots()
        if plot_number in local_plots:
            local_plots[plot_number].update(plot_data)
        else:
            local_plots[plot_number] = plot_data
        self._save_local_plots(local_plots)

        return plot_data

    def delete_plot(self, plot_number):
        """Delete a plot document from Firestore."""
        plot_id = str(plot_number)
        if self.db:
            try:
                self.db.collection('plots').document(plot_id).delete()
            except Exception as e:
                print(f"[Firestore Error] delete_plot failed: {e}")

        local_plots = self._get_local_plots()
        if plot_id in local_plots:
            del local_plots[plot_id]
            self._save_local_plots(local_plots)
            return True
        return False

# Global instance
store = FirestoreStore()
