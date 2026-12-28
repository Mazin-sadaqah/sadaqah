import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDZ4TcKpjQh_kyLBn4XerW30nksGA0ywIo",
    authDomain: "mazen-sadaqah.firebaseapp.com",
    projectId: "mazen-sadaqah",
    storageBucket: "mazen-sadaqah.firebasestorage.app",
    messagingSenderId: "346900828168",
    appId: "1:346900828168:web:a548771195dd977049c1bd"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);