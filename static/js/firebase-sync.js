/* --------------------------------------------------------------------------
   REAL-TIME FIREBASE FIRESTORE CLOUD SYNCHRONIZER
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

const firebaseConfig = window.VibhavaFirebaseConfig;

let app = null;
let db = null;
let isLiveFirestore = false;

if (firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("YOUR_FIREBASE")) {
    try {
        app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        isLiveFirestore = true;
        console.log("[Firebase Cloud] Initialized Firebase Firestore Realtime Sync!");
    } catch (e) {
        console.warn("[Firebase Cloud] Initialization error:", e);
    }
}

window.VibhavaCloud = {
    isLive: function() {
        return isLiveFirestore;
    },

    // Listen for real-time changes across all connected devices worldwide
    listenPlots: function(onUpdateCallback) {
        if (!isLiveFirestore || !db) return false;

        const plotsRef = collection(db, "plots");
        onSnapshot(plotsRef, (snapshot) => {
            const livePlots = {};
            snapshot.forEach((docSnap) => {
                livePlots[docSnap.id] = docSnap.data();
            });
            console.log("[Firebase Realtime] Received live update for plots:", Object.keys(livePlots).length);
            onUpdateCallback(livePlots);
        }, (error) => {
            console.error("[Firebase Realtime Error]", error);
        });

        return true;
    },

    // Save or update plot directly in Firestore cloud
    savePlot: async function(plotData) {
        if (!isLiveFirestore || !db) return false;
        const plotId = String(plotData.plot_number);
        const docRef = doc(db, "plots", plotId);
        await setDoc(docRef, plotData, { merge: true });
        console.log(`[Firebase Cloud] Plot ${plotId} saved to Firestore.`);
        return true;
    },

    // Delete plot from Firestore cloud
    deletePlot: async function(plotNumber) {
        if (!isLiveFirestore || !db) return false;
        const plotId = String(plotNumber);
        const docRef = doc(db, "plots", plotId);
        await deleteDoc(docRef);
        console.log(`[Firebase Cloud] Plot ${plotId} deleted from Firestore.`);
        return true;
    }
};
