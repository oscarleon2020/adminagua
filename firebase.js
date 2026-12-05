import {initializeApp} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {getAuth,setPersistence,browserLocalPersistence} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {getFirestore} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
export const firebaseConfig={apiKey:"AIzaSyBUNwDfp4CIpK74ymOmcQUh4-JcRk8HC8c",authDomain:"agua-18711.firebaseapp.com",projectId:"agua-18711",storageBucket:"agua-18711.firebasestorage.app",messagingSenderId:"752731942343",appId:"1:752731942343:web:061a246b8ad9abafe83de2",measurementId:"G-KVKFB95RC9"};
export const app=initializeApp(firebaseConfig);
export const auth=getAuth(app);
setPersistence(auth,browserLocalPersistence); // la sesión queda abierta
export const db=getFirestore(app);
export const ADMIN_EMAIL="admin@admin.com"; // misma cuenta que en firestore.rules
