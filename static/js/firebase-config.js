/* --------------------------------------------------------------------------
   FIREBASE CLIENT CONFIG & UTILITIES
   -------------------------------------------------------------------------- */
window.VibhavaFirebase = {
    // Client-side config placeholder (Replace with your Firebase Project keys if using direct JS Client SDK)
    config: {
        apiKey: "AIzaSy_Vibhava_Portal_Key_2026",
        authDomain: "vibhava-venture.firebaseapp.com",
        projectId: "vibhava-venture",
        storageBucket: "vibhava-venture.appspot.com",
        messagingSenderId: "102938475610",
        appId: "1:102938475610:web:vibhava2026"
    },
    
    // Auth state helper
    isAdmin: function() {
        return localStorage.getItem('vibhava_admin_logged_in') === 'true';
    },

    setAdminStatus: function(status) {
        if (status) {
            localStorage.setItem('vibhava_admin_logged_in', 'true');
        } else {
            localStorage.removeItem('vibhava_admin_logged_in');
        }
    }
};
