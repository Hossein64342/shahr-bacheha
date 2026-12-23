import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// مقادیر پروژه خودتان را از Project settings > Your apps اینجا بگذارید
const config = { apiKey: "AIzaSyANUDYRG_C_ivpLXYClTyVCeJHgdlFowIM", authDomain: "shahr-bacheha.firebaseapp.com", projectId: "shahr-bacheha", appId: "1:1003103121320:web:0581b5be503f643131379d" };
// UID مدیرها (پایین صفحه اصلی برنامه دیده می‌شود)
export const ADMIN_UIDS = [];

let auth, db;
export async function login() {
  if (!config.apiKey) throw new Error("تنظیمات Firebase در firebase.js وارد نشده است");
  const app = initializeApp(config);
  auth = getAuth(app); db = getFirestore(app);
  return (await signInAnonymously(auth)).user.uid;
}
export const watchPeople = (ok, fail) =>
  onSnapshot(collection(db, "people"), s => ok(s.docs.map(d => d.data())), fail);
export const createPerson = p => setDoc(doc(db, "people", p.telegramId),
  { ...p, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
export const updatePerson = (id, p) => updateDoc(doc(db, "people", id), { ...p, updatedAt: serverTimestamp() });
export const removePerson = id => deleteDoc(doc(db, "people", id));
