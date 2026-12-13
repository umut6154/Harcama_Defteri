import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Pencil, Trash2, Cloud, Download, Upload, CircleDot, Plus, TrendingUp, TrendingDown, Wallet, UserPlus, ChevronDown, X } from 'lucide-react';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, onSnapshot, setDoc } from 'firebase/firestore';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

/* ---------- Firebase (Google girişi) ---------- */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyB042bsauPaln_IaNQuCbvNKC_kdxg7Yk8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'hesap-e6709.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'hesap-e6709',
  storageBucket: 'hesap-e6709.firebasestorage.app',
  messagingSenderId: '741274434933',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:741274434933:web:8522dd927a08d2088f273c',
};
const getFirebaseApp = () => {
  if (!firebaseConfig.apiKey) return null;
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
};
const getFirebaseAuth = () => {
  const app = getFirebaseApp();
  return app ? getAuth(app) : null;
};
const getFirebaseDb = () => {
  const app = getFirebaseApp();
  return app ? getFirestore(app) : null;
};

/* ---------- Sabitler ---------- */
const CATEGORIES = {
  gider: [
    { name: 'Yemek', icon: '🍽️' },
    { name: 'Market', icon: '🛒' },
    { name: 'Yurt/KYK', icon: '🏠' },
    { name: 'Abonelik', icon: '📺' },
    { name: 'Eğlence', icon: '🎬' },
    { name: 'Kişisel Bakım', icon: '💈' },
    { name: 'Ulaşım', icon: '🚌' },
    { name: 'Diğer', icon: '📦' },
  ],
  gelir: [
    { name: 'Harçlık', icon: '👛' },
    { name: 'Burs', icon: '🎓' },
    { name: 'Maaş', icon: '💼' },
    { name: 'Hediye', icon: '🎁' },
    { name: 'Borç İadesi', icon: '🤝' },
    { name: 'Diğer Gelir', icon: '💵' },
  ],
};
// Eski kayıtlarda kalan, artık listede olmayan kategoriler (görünmeye devam eder)
const LEGACY_CATEGORIES = { gelir: [{ name: 'Burs/Harçlık', icon: '🎓' }], gider: [] };
const CAT_COLORS = {
  'Yemek': '#ff7a1a',
  'Market': '#14b8d4',
  'Yurt/KYK': '#3b7bff',
  'Abonelik': '#9b5cff',
  'Eğlence': '#ff4d8d',
  'Kişisel Bakım': '#06b6d4',
  'Ulaşım': '#f5b700',
  'Diğer': '#7c83c9',
  'Burs/Harçlık': '#2f9bff',
  'Harçlık': '#10b981',
  'Burs': '#2f9bff',
  'Maaş': '#6a7cff',
  'Hediye': '#ec4899',
  'Borç İadesi': '#8b5cf6',
  'Diğer Gelir': '#5bc8f5',
};
const colorOf = (name) => CAT_COLORS[name] || '#7c83c9';
const ALL_CATEGORIES = [...CATEGORIES.gider, ...CATEGORIES.gelir, ...LEGACY_CATEGORIES.gelir];
// Kullanıcının yazdığı dal adına göre uygun simge (ilk eşleşen kazanır)
const KEYWORD_ICONS = [
  ['🎂', ['dogum gun', 'dogumgun', 'birthday', 'pasta', 'cake']],
  ['🐑', ['kurban']],
  ['🍬', ['seker bayram', 'ramazan', 'bayram', 'eid']],
  ['🎄', ['yilbasi', 'noel', 'christmas', 'new year']],
  ['💍', ['dugun', 'nisan', 'evlilik', 'wedding', 'nikah']],
  ['🎓', ['mezun', 'diploma', 'graduat', 'karne', 'okul', 'school', 'universite', 'ogrenim', 'tuition', 'scholar']],
  ['📚', ['kitap', 'kirtasiye', ' ders', 'kurs', 'book', 'course', 'egitim']],
  ['🏆', ['odul', 'ikramiye', 'prim', 'bonus', 'award', 'prize', 'basari']],
  ['✈️', ['tatil', 'seyahat', 'gezi', 'yolculuk', 'travel', 'trip', 'holiday', 'vacation']],
  ['🚌', ['yol para', 'ulasim', 'otobus', 'akbil', 'bilet', 'transport', 'bus']],
  ['🍔', ['yemek', 'kantin', 'yemekhane', 'food', 'lunch', 'meal']],
  ['🛒', ['market', 'alisveris', 'shopping', 'grocer']],
  ['👕', ['kiyafet', 'giysi', 'elbise', 'ayakkabi', 'clothes', 'shoe']],
  ['🏠', ['kira ', ' ev ', 'yurt', 'rent', 'dorm']],
  ['📱', ['telefon', 'fatura', 'internet', 'phone', 'bill']],
  ['💊', ['saglik', 'ilac', 'doktor', 'hastane', 'health', 'medic']],
  ['🎮', ['oyun', 'game', 'eglence', ' fun ']],
  ['🎵', ['muzik', 'konser', 'music', 'concert']],
  ['⚽', ['spor', 'futbol', 'basketbol', 'gym', 'sport']],
  ['🐶', ['kedi', 'kopek', 'mama', ' pet ', ' cat ', ' dog ']],
  ['🚗', ['araba', 'benzin', ' car ', 'fuel']],
  ['💻', ['bilgisayar', 'laptop', 'tablet', 'computer']],
  ['🎉', ['kutlama', 'parti', 'party', 'celebrat']],
  ['🎁', ['hediye', 'gift', 'surpriz', 'present']],
  ['💼', ['maas', ' is ', 'staj', 'salary', 'job', 'intern', 'mesai', 'freelance']],
  ['🤝', ['borc', 'iade', 'loan', 'debt']],
  ['📈', ['yatirim', 'faiz', 'hisse', 'invest', 'interest']],
  ['🐷', ['birikim', 'kumbara', 'saving']],
  ['👛', ['harclik', ' cep ', 'pocket', 'allowance']],
];
const normalizeTr = (s) => ` ${String(s)}`.toLocaleLowerCase('tr').replace(/[çğıöşüâî]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' })[c]) + ' ';
const guessIcon = (name) => {
  const n = normalizeTr(name);
  return KEYWORD_ICONS.find(([, words]) => words.some((w) => n.includes(w)))?.[0];
};
const iconOf = (name, type) => ALL_CATEGORIES.find((c) => c.name === name)?.icon || guessIcon(name) || (type === 'gelir' ? '💵' : '📦');
const MONTHS = {
  tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
const DAYS = {
  tr: ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};

/* ---------- Diller (kayıtlar her zaman Türkçe kategori adıyla saklanır; sadece görünüm çevrilir) ---------- */
const STR = {
  tr: {
    sub: 'Gelir gider takibim',
    synced: 'Eşleşti', syncing: 'Eşleniyor…', syncErr: 'Eşleme hatası',
    balance: 'Güncel bakiye', monthIn: 'Bu ay gelen', monthOut: 'Bu ay harcanan',
    summary: 'Aylık özet', byCat: 'Kategoriye göre harcama', noSpend: 'Bu ay henüz harcama yok.', daily: 'Günlük harcama',
    noRec: 'Bu ay için kayıt yok', startMonth: (m) => `İlk gelir ya da giderini ekleyerek ${m} ayını başlat.`, addFirst: 'İlk kaydı ekle',
    logout: 'Çıkış yap', login: 'Google ile giriş', exp: 'Yedek indir', imp: 'Yedek yükle', initBal: 'Başlangıç bakiyesi',
    newRec: 'Yeni kayıt', editRec: '✏️ Kaydı düzenle', newRecT: '✨ Yeni kayıt', expense: 'Gider', income: 'Gelir',
    amount: 'Tutar (₺)', category: 'Kategori', incomeCat: 'Neden geldi?', from: 'Kimden geldi?', noPerson: 'Seçilmedi', people: 'Kişilerim', addPerson: 'Kişi ekle', newPerson: '👤 Yeni kişi', editPerson: '👤 Kişiyi düzenle', pName: 'İsim', pNamePh: 'Kişinin adını yaz', branches: 'Dallar (neden para gönderir?)', branchPh: 'Yeni dal, örn. Bayram harçlığı', addBtn: 'Ekle', quick: 'Hızlı ekle:', peopleEmpty: 'Para gönderen kişileri ekle, her birine harçlık, burs gibi dallar tanımla.', thisMonth: 'Bu ay', total: 'Toplam', noPersonRec: 'Bu kişiden henüz gelir yok.', delPersonAsk: (n, c, a) => (c ? `${n} ve ondan gelen ${c} kayıt (${a} ₺) silinsin mi?\n\nBu paralar bakiyenden de düşer.` : `${n} silinsin mi?`), personDeleted: (n, c) => (c ? `${n} ve ${c} kayıt silindi` : `${n} silindi`), needName: 'Lütfen bir isim yaz.', newBranch: 'Yeni dal ekle', newBranchAsk: (n) => `${n} için yeni dalın adı:`, removeBranch: 'Dalı kaldır', fromChip: (n) => n, date: 'Tarih', desc: 'Açıklama', optional: 'İsteğe bağlı', cancel: 'Vazgeç', save: 'Kaydet', ok: 'Tamam',
    edit: 'Düzenle', del: 'Sil', deleted: 'Kayıt silindi', undo: 'Geri al', dayN: (n) => `${n}. gün`, langBtn: 'Dili değiştir',
    delAsk: (d, t, a) => `${d} - ${t} - ${a} ₺ silinsin mi?`,
    initPrompt: 'Başlangıç bakiyesi (₺):',
    noReadable: (k) => `Dosyada okunabilir kayıt bulunamadı. (Dosyadaki alanlar: ${k})`, listWord: 'liste', emptyWord: 'boş',
    importAsk: (a, b) => `Uygulamada şu an ${a} kayıt var, yedek dosyasında ${b} kayıt var.\n\nBirleştir: ikisi bir arada tutulur, aynı kayıtlar iki kez eklenmez.\nDeğiştir: şu anki kayıtlar silinir, yerine yedektekiler gelir.`,
    merge: 'Birleştir', replace: 'Değiştir',
    merged: (n, d) => (n ? `${n} yeni kayıt eklendi${d ? `, ${d} kayıt zaten vardı` : ''}.` : 'Yedekteki kayıtların hepsi zaten var, bir şey eklenmedi.'),
    importDone: 'Yedek yüklendi', importUndoSub: (n) => `${n} kayıt aktarıldı`,
    imported: (n) => `Yedek yüklendi! ${n} kayıt aktarıldı.`, badFile: 'Geçersiz dosya! Dosya bozuk veya JSON değil.',
    fbMissing: 'Firebase ayarı eksik: .env dosyasına VITE_FIREBASE_API_KEY ve VITE_FIREBASE_APP_ID ekleyip siteyi yeniden başlat.',
    badKey: "API anahtarı geçersiz. Firebase Console'daki apiKey değerini koddaki firebaseConfig içine harfi harfine kopyala.",
    gOff: "Google girişi kapalı. Firebase > Authentication > Sign-in method > Google'ı etkinleştir.",
    badDomain: "Bu alan adı Firebase'de yetkili değil. Authentication > Settings > Authorized domains kısmına ekle.",
    popup: 'Tarayıcı giriş penceresini engelledi. Adres çubuğundaki "pencere engellendi" simgesinden izin verip tekrar dene.',
    loginFail: (c) => `Giriş yapılamadı (${c})`,
    outSynced: 'Çıkış yapınca bu cihazdaki kayıtlar temizlenir; hesabında kayıtlı kalır. Devam edilsin mi?',
    outUnsynced: '⚠ Kayıtların buluta eşlenmedi! Çıkarsan bu cihazdaki kayıtlar kalıcı olarak silinir. Önce "Yedek indir" ile yedek al. Yine de çıkılsın mı?',
    cats: {},
  },
  en: {
    sub: 'My income & expense tracker',
    synced: 'Synced', syncing: 'Syncing…', syncErr: 'Sync error',
    balance: 'Current balance', monthIn: 'Income this month', monthOut: 'Spent this month',
    summary: 'Monthly summary', byCat: 'Spending by category', noSpend: 'No spending this month yet.', daily: 'Daily spending',
    noRec: 'No records this month', startMonth: (m) => `Add your first income or expense to start ${m}.`, addFirst: 'Add first record',
    logout: 'Sign out', login: 'Sign in with Google', exp: 'Download backup', imp: 'Upload backup', initBal: 'Starting balance',
    newRec: 'New record', editRec: '✏️ Edit record', newRecT: '✨ New record', expense: 'Expense', income: 'Income',
    amount: 'Amount (₺)', category: 'Category', incomeCat: 'Reason', from: 'From whom', noPerson: 'Not selected', people: 'My people', addPerson: 'Add person', newPerson: '👤 New person', editPerson: '👤 Edit person', pName: 'Name', pNamePh: "Enter the person's name", branches: 'Branches (why do they send money?)', branchPh: 'New branch, e.g. Holiday money', addBtn: 'Add', quick: 'Quick add:', peopleEmpty: 'Add the people who send you money and give each one branches like allowance or scholarship.', thisMonth: 'This month', total: 'Total', noPersonRec: 'No income from this person yet.', delPersonAsk: (n, c, a) => (c ? `Delete ${n} and the ${c} records from them (${a} ₺)?\n\nThis money is also removed from your balance.` : `Delete ${n}?`), personDeleted: (n, c) => (c ? `${n} and ${c} records deleted` : `${n} deleted`), needName: 'Please enter a name.', newBranch: 'Add new branch', newBranchAsk: (n) => `Name of the new branch for ${n}:`, removeBranch: 'Remove branch', fromChip: (n) => `from ${n}`, date: 'Date', desc: 'Description', optional: 'Optional', cancel: 'Cancel', save: 'Save', ok: 'OK',
    edit: 'Edit', del: 'Delete', deleted: 'Record deleted', undo: 'Undo', dayN: (n) => `Day ${n}`, langBtn: 'Change language',
    delAsk: (d, t, a) => `Delete ${d} - ${t} - ${a} ₺?`,
    initPrompt: 'Starting balance (₺):',
    noReadable: (k) => `No readable records found in the file. (Fields in file: ${k})`, listWord: 'list', emptyWord: 'empty',
    importAsk: (a, b) => `You currently have ${a} records and the backup file has ${b}.\n\nMerge: keep both, the same record is never added twice.\nReplace: your current records are deleted and replaced with the backup.`,
    merge: 'Merge', replace: 'Replace',
    merged: (n, d) => (n ? `${n} new records added${d ? `, ${d} were already there` : ''}.` : 'Every record in the backup is already here, nothing was added.'),
    importDone: 'Backup loaded', importUndoSub: (n) => `${n} records imported`,
    imported: (n) => `Backup loaded! ${n} records imported.`, badFile: 'Invalid file! The file is corrupted or not JSON.',
    fbMissing: 'Firebase config is missing: add VITE_FIREBASE_API_KEY and VITE_FIREBASE_APP_ID to your .env file and restart the site.',
    badKey: 'Invalid API key. Copy the apiKey from the Firebase Console exactly into firebaseConfig in the code.',
    gOff: 'Google sign-in is disabled. Enable Google in Firebase > Authentication > Sign-in method.',
    badDomain: 'This domain is not authorized in Firebase. Add it under Authentication > Settings > Authorized domains.',
    popup: 'The browser blocked the sign-in window. Allow pop-ups from the address bar icon and try again.',
    loginFail: (c) => `Could not sign in (${c})`,
    outSynced: 'Signing out clears the records on this device; they stay saved in your account. Continue?',
    outUnsynced: '⚠ Your records are not synced to the cloud! If you sign out, the records on this device will be permanently deleted. Download a backup first. Sign out anyway?',
    cats: { 'Yemek': 'Food', 'Market': 'Groceries', 'Yurt/KYK': 'Dorm/KYK', 'Abonelik': 'Subscriptions', 'Eğlence': 'Entertainment', 'Kişisel Bakım': 'Personal Care', 'Ulaşım': 'Transport', 'Diğer': 'Other', 'Burs/Harçlık': 'Scholarship/Allowance', 'Harçlık': 'Allowance', 'Burs': 'Scholarship', 'Maaş': 'Salary', 'Hediye': 'Gift', 'Borç İadesi': 'Debt Repayment', 'Diğer Gelir': 'Other Income' },
  },
};
let curLang = 'tr';
const catLabel = (name) => STR[curLang].cats[name] || name;

/* ---------- Yardımcılar ---------- */
const pad = (n) => String(n).padStart(2, '0');
const newId = () => Date.now().toString();
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const loc = () => (curLang === 'en' ? 'en-US' : 'tr-TR');
const fmt = (n) => Number(n).toLocaleString(loc(), { minimumFractionDigits: 0, maximumFractionDigits: 2, useGrouping: 'always' });
const fmt2 = (n) => Number(n).toLocaleString(loc(), { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' });
const trDate = (iso) => {
  const [y, m, d] = iso.split('-');
  return curLang === 'en' ? `${m}/${d}/${y}` : `${d}.${m}.${y}`;
};
const monthLabel = (ym) => {
  const [y, m] = ym.split('-');
  return `${MONTHS[curLang][parseInt(m, 10) - 1]} ${y}`;
};
const dayName = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return DAYS[curLang][new Date(y, m - 1, d).getDay()];
};
const readJSON = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

/* ---------- Yedek dosyası okuyucu (eski/farklı formatları da tanır) ---------- */
const pick = (o, keys) => {
  for (const k of keys) if (o[k] !== undefined && o[k] !== null && o[k] !== '') return o[k];
  return undefined;
};
const toNumber = (v) => {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  let t = v.replace(/[₺\s]/g, '').replace(/^\+/, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  return parseFloat(t);
};
const toDateStr = (v) => {
  if (v === undefined || v === null) return null;
  if (typeof v === 'object' && typeof v.seconds === 'number') v = v.seconds * 1000; // Firestore Timestamp
  if (typeof v === 'number') {
    const d = new Date(v < 1e12 ? v * 1000 : v);
    return isNaN(d) ? null : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  const t = String(v).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  const d = new Date(t);
  return isNaN(d) ? null : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const looksLikeTx = (o) =>
  o && typeof o === 'object' && !Array.isArray(o) &&
  pick(o, ['amount', 'tutar', 'miktar', 'value', 'price', 'total']) !== undefined;
const findTxArray = (node, depth = 0) => {
  if (depth > 5 || node === null || typeof node !== 'object') return null;
  if (Array.isArray(node)) return node.some(looksLikeTx) ? node : null;
  let best = null;
  for (const v of Object.values(node)) {
    const r = Array.isArray(v) ? (v.some(looksLikeTx) ? v : null) : findTxArray(v, depth + 1);
    if (r && (!best || r.length > best.length)) best = r;
  }
  return best;
};
const findInitial = (node, depth = 0) => {
  if (depth > 3 || node === null || typeof node !== 'object' || Array.isArray(node)) return undefined;
  const v = pick(node, ['initialBalance', 'baslangicBakiye', 'başlangıçBakiyesi', 'baslangicBakiyesi', 'startBalance', 'openingBalance', 'startingBalance']);
  if (v !== undefined && !isNaN(toNumber(v))) return toNumber(v);
  for (const c of Object.values(node)) {
    const r = findInitial(c, depth + 1);
    if (r !== undefined) return r;
  }
  return undefined;
};
const cleanCat = (raw, type) => {
  const list = CATEGORIES[type].map((c) => c.name);
  const t = String(raw || '').replace(/[^\p{L}\p{N}/ ]/gu, '').trim().toLocaleLowerCase('tr');
  const hit = list.find((n) => n.toLocaleLowerCase('tr') === t) || ALL_CATEGORIES.find((c) => c.name.toLocaleLowerCase('tr') === t)?.name;
  if (hit && (list.includes(hit) || LEGACY_CATEGORIES[type].some((c) => c.name === hit))) return hit;
  if (type === 'gelir' && String(raw || '').trim()) return String(raw).trim(); // kişiye özel dal adı
  return type === 'gelir' ? 'Diğer Gelir' : 'Diğer';
};
const normalizeBackup = (parsed) => {
  const arr = findTxArray(parsed);
  if (!arr) return { list: [], initial: undefined };
  const stamp = Date.now();
  const list = arr
    .filter(looksLikeTx)
    .map((o, i) => {
      let amt = toNumber(pick(o, ['amount', 'tutar', 'miktar', 'value', 'price', 'total']));
      if (isNaN(amt) || amt === 0) return null;
      const rawType = String(pick(o, ['type', 'tip', 'tur', 'tür', 'kind', 'direction']) ?? '').toLocaleLowerCase('tr');
      let type;
      if (/gelir|income|in$|credit|\+/.test(rawType)) type = 'gelir';
      else if (/gider|expense|out$|debit|-/.test(rawType)) type = 'gider';
      else {
        const c = String(pick(o, ['category', 'kategori', 'cat']) ?? '');
        type = amt < 0 ? 'gider' : ALL_CATEGORIES.slice(CATEGORIES.gider.length).some((x) => c.includes(x.name)) ? 'gelir' : 'gider';
      }
      amt = Math.abs(amt);
      const date = toDateStr(pick(o, ['date', 'tarih', 'createdAt', 'created_at', 'timestamp', 'time']));
      if (!date) return null;
      return {
        id: String(pick(o, ['id', '_id']) ?? stamp + i),
        type,
        amount: amt,
        category: cleanCat(pick(o, ['category', 'kategori', 'cat']), type),
        date,
        description: String(pick(o, ['description', 'aciklama', 'açıklama', 'note', 'not', 'title', 'name', 'baslik']) ?? '').trim(),
        ...(type === 'gelir' && pick(o, ['from', 'kimden', 'sender', 'source', 'payer']) ? { from: String(pick(o, ['from', 'kimden', 'sender', 'source', 'payer'])).trim() } : {}),
        ...(type === 'gelir' && pick(o, ['personId']) ? { personId: String(pick(o, ['personId'])) } : {}),
      };
    })
    .filter(Boolean);
  const seen = new Set();
  list.forEach((t, i) => {
    while (seen.has(t.id)) t.id = `${t.id}_${i}`;
    seen.add(t.id);
  });
  return { list, initial: findInitial(parsed) };
};

/* ---------- Stil (Tailwind GEREKMEZ, tamamen bu dosyada) ---------- */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
*, *::before, *::after { box-sizing: border-box; }
@property --p { syntax: '<number>'; inherits: true; initial-value: 0.5; }
html, body { margin: 0; padding: 0; display: block; width: 100%; max-width: none; min-width: 0; background: #fff6fb; color-scheme: light; text-align: left; }
#root { max-width: none; width: 100%; margin: 0; padding: 0; text-align: left; }
button, input, select { font-family: inherit; }
button, select, a, input { -webkit-tap-highlight-color: transparent; }
button:focus-visible, select:focus-visible { outline: 3px solid rgba(155,92,255,.55); outline-offset: 3px; }

.hk { --ink: #1f1a4d; --mute: #6b6a93; position: relative; overflow: hidden; min-height: 100vh; color: var(--ink); font-family: 'Poppins', 'Segoe UI', system-ui, sans-serif; padding: 26px 18px 40px; --cyc: 8s; animation: hk-spin var(--cyc) steps(64, end) infinite alternate;
  --p: .5;
  --h1: calc(215 + 76 * var(--p)); --h2: calc(272 + 76 * var(--p)); --h3: calc(329 + 76 * var(--p)); --h4: calc(243 + 76 * var(--p)); --h5: calc(300 + 76 * var(--p));
  --c1: oklch(.76 .16 var(--h1)); --c2: oklch(.74 .18 var(--h2)); --c3: oklch(.74 .19 var(--h3)); --c4: oklch(.75 .17 var(--h4)); --c5: oklch(.74 .19 var(--h5));
  --d1: oklch(.66 .19 var(--h1)); --d2: oklch(.62 .22 var(--h2)); --d3: oklch(.64 .23 var(--h3));
  --b1: oklch(.93 .06 var(--h3)); --b2: oklch(.93 .05 var(--h1)); --b3: oklch(.93 .06 var(--h5)); --b4: oklch(.93 .06 var(--h2)); }
.hk-bg { position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;
  background:
    radial-gradient(900px 500px at 8% -5%, var(--b1) 0%, transparent 60%),
    radial-gradient(800px 500px at 100% 5%, var(--b2) 0%, transparent 55%),
    radial-gradient(900px 600px at 90% 100%, var(--b3) 0%, transparent 55%),
    radial-gradient(800px 600px at 0% 95%, var(--b4) 0%, transparent 55%),
    #fff7fb; }
.hk h1, .hk h2, .hk h3, .hk p { margin: 0; }
.hk p.hk-date { margin: 18px 0 10px 2px; }
.hk p.hk-dlg-msg { margin: 0 0 16px; }
.hk p.hk-sub { margin-top: 1px; }
.hk-blob { position: absolute; border-radius: 50%; filter: blur(70px); opacity: .55; pointer-events: none; z-index: 0; will-change: transform; animation: hk-drift 16s ease-in-out infinite alternate; }
.hk-blob.b1 { width: 340px; height: 340px; background: var(--c3); top: 12%; left: -90px; }
.hk-blob.b2 { width: 300px; height: 300px; background: var(--c1); top: 40%; right: -80px; animation-delay: -5s; }
.hk-blob.b3 { width: 280px; height: 280px; background: var(--c2); bottom: -80px; left: 30%; animation-delay: -9s; }
.hk-wrap { position: relative; z-index: 1; max-width: 1080px; margin: 0 auto; display: flex; flex-direction: column; gap: 22px; }

/* Üst bar */
.hk-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 12px 10px; }
.hk-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.hk-brand > div:last-child { min-width: 0; }
.hk-logo { width: 48px; height: 48px; border-radius: 16px; background: linear-gradient(135deg, var(--d1), var(--d2) 55%, var(--d3)); display: grid; place-items: center; font-size: 26px; font-weight: 800; color: #fff; box-shadow: 0 10px 24px rgba(255,77,141,.4); animation: hk-float 3.4s ease-in-out infinite; }
.hk-title { font-size: 28px; font-weight: 800; letter-spacing: -.01em; background: linear-gradient(90deg, var(--d1), var(--d2), var(--d3)); -webkit-background-clip: text; background-clip: text; color: transparent; -webkit-text-fill-color: transparent; }
.hk-sub { font-size: 12.5px; color: var(--mute); margin-top: 1px; }
.hk-chip { grid-column: 1 / -1; grid-row: 2; justify-self: start; display: inline-flex; align-items: center; gap: 8px; background: #fff; border-radius: 999px; padding: 6px 14px 6px 6px; font-size: 12px; font-weight: 600; color: var(--ink); box-shadow: 0 6px 18px rgba(80,60,160,.12); max-width: 100%; }
.hk-chip i { font-style: normal; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-size: 12px; font-weight: 700; background: linear-gradient(135deg, #3b7bff, #9b5cff); flex-shrink: 0; }
.hk-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hk-chip.err i { background: linear-gradient(135deg, #ff4d4d, #ff9a3d); }
.hk-chip.ok i { background: linear-gradient(135deg, var(--d1), var(--d2)); }

/* Bakiye alanı */
.hk-lang { grid-column: 2; grid-row: 1; justify-self: end; margin-top: 7px; flex-shrink: 0; white-space: nowrap; display: inline-flex; align-items: center; padding: 4px; gap: 2px; border: 0; border-radius: 999px; cursor: pointer; background: #fff; box-shadow: 0 6px 18px rgba(80,60,160,.14); transition: transform .2s, box-shadow .2s; }
.hk-lang:hover { transform: translateY(-2px); box-shadow: 0 10px 22px rgba(80,60,160,.2); }
.hk-lang b { font-size: 12px; font-weight: 700; padding: 6px 11px; border-radius: 999px; color: var(--mute); transition: background .25s, color .25s; }
.hk-lang b.on { color: #fff; background: linear-gradient(135deg, var(--d1), var(--d2) 55%, var(--d3)); }
.hk-hero { display: grid; grid-template-columns: 1.7fr 1fr; gap: 16px; }
.hk-balance { position: relative; overflow: hidden; border-radius: 30px; padding: 28px 30px; color: #fff; background: linear-gradient(120deg, var(--d1), var(--d2) 50%, var(--d3)); animation: hk-rise .7s cubic-bezier(.2,.8,.2,1) both; box-shadow: 0 24px 50px color-mix(in srgb, var(--d2) 40%, transparent); }
.hk-balance::before { content: ''; position: absolute; width: 260px; height: 260px; border-radius: 50%; right: -70px; top: -90px; background: rgba(255,255,255,.2); }
.hk-balance::after { content: ''; position: absolute; width: 180px; height: 180px; border-radius: 50%; right: 60px; bottom: -100px; background: rgba(255,230,120,.35); }
.hk-balance > * { position: relative; z-index: 1; }
.hk-balance .lbl { font-size: 13px; opacity: .92; font-weight: 500; }
.hk-balance .big { margin-top: 6px; font-size: 50px; line-height: 1.1; font-weight: 800; letter-spacing: -.02em; font-variant-numeric: tabular-nums; text-shadow: 0 4px 20px rgba(0,0,0,.18); }
.hk-balance .mini { margin-top: 18px; display: inline-flex; align-items: center; gap: 8px; background: rgba(255,255,255,.22); border: 1px solid rgba(255,255,255,.4); border-radius: 999px; padding: 6px 14px; font-size: 12px; font-weight: 600; backdrop-filter: blur(6px); }

.hk-side { display: grid; grid-template-rows: 1fr 1fr; gap: 16px; }
.hk-stat { position: relative; overflow: hidden; border-radius: 24px; padding: 18px 20px; color: #fff; display: flex; flex-direction: column; justify-content: center; animation: hk-rise .7s .1s cubic-bezier(.2,.8,.2,1) both; transition: transform .25s, box-shadow .25s; }
.hk-stat:hover { transform: translateY(-4px) scale(1.02); }
.hk-stat.in { background: linear-gradient(120deg, var(--d1), var(--d2) 50%, var(--d3)); box-shadow: 0 16px 34px color-mix(in srgb, var(--d2) 40%, transparent); }
.hk-stat.out { background: linear-gradient(120deg, var(--d1), var(--d2) 50%, var(--d3)); box-shadow: 0 16px 34px color-mix(in srgb, var(--d2) 40%, transparent); animation-delay: .2s; }
.hk-stat::after { content: ''; position: absolute; width: 110px; height: 110px; border-radius: 50%; right: -30px; top: -40px; background: rgba(255,255,255,.22); }
.hk-stat .lbl { font-size: 12px; font-weight: 500; opacity: .95; display: flex; align-items: center; gap: 6px; white-space: nowrap; }
.hk-stat .lbl svg { width: 15px; height: 15px; flex-shrink: 0; }
.hk-stat b { margin-top: 4px; font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; position: relative; z-index: 1; }

/* Aylık özet */
.hk-sumhead { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; gap: 10px; }
.hk .hk-sumhead h2 { display: flex; align-items: center; gap: 10px; font-size: 25px; font-weight: 800; letter-spacing: -.01em; color: #1f1a4d; -webkit-text-fill-color: #1f1a4d; opacity: 1; text-shadow: 0 2px 0 rgba(255,255,255,.9); }
.hk .hk-sumhead h2::before { content: ''; width: 8px; height: 28px; border-radius: 99px; background: linear-gradient(180deg, var(--c1), var(--c2), var(--c3)); }
.hk-select { background: #fff; color: var(--ink); border: 2px solid transparent; border-radius: 999px; padding: 9px 18px; font-size: 14px; font-weight: 600; cursor: pointer; outline: none; box-shadow: 0 6px 18px rgba(80,60,160,.14); background-image: linear-gradient(#fff, #fff), linear-gradient(90deg, var(--c1), var(--c2), var(--c3)); background-origin: border-box; background-clip: padding-box, border-box; transition: box-shadow .2s; }
.hk-select:focus { box-shadow: 0 0 0 4px rgba(155,92,255,.25); }
.hk-pick { position: relative; }
.hk-pick > button { display: flex; align-items: center; justify-content: space-between; gap: 10px; text-align: left; cursor: pointer; }
.hk-pick > button.hk-input { width: 100%; }
.hk-pick > button span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hk-pick > button svg { width: 18px; height: 18px; flex-shrink: 0; transition: transform .2s; }
.hk-pick.open > button svg { transform: rotate(180deg); }
.hk-pick.open > button.hk-input { border-color: #9b5cff; background: #fff; }
.hk-pick-list { margin-top: 6px; display: flex; flex-direction: column; gap: 2px; padding: 6px; max-height: 264px; overflow-y: auto; background: #fff; border: 2px solid #ece6ff; border-radius: 16px; box-shadow: 0 14px 30px rgba(80,60,160,.16); animation: hk-fade .15s both; }
.hk-pick:not(.inline) .hk-pick-list { position: absolute; top: 100%; right: 0; min-width: 100%; z-index: 30; }
.hk-pick-list button { border: 0; background: transparent; text-align: left; padding: 10px 12px; border-radius: 11px; font-size: 14px; font-weight: 500; color: var(--ink); cursor: pointer; white-space: nowrap; }
.hk-pick-sep { border: 0; border-top: 2px dashed #ece6ff; margin: 4px 8px; }
.hk-pick-list button:hover { background: #f7f4ff; }
.hk-pick-list button.on { background: #efe9ff; color: #5b3df0; font-weight: 700; }

.hk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.hk-panel { position: relative; overflow: hidden; border-radius: 26px; padding: 22px; min-height: 240px; display: flex; flex-direction: column; background: #fff; box-shadow: 0 14px 38px rgba(80,60,160,.13); animation: hk-rise .6s .15s cubic-bezier(.2,.8,.2,1) both; transition: transform .3s, box-shadow .3s; }
.hk-panel:hover { transform: translateY(-4px); box-shadow: 0 22px 48px rgba(80,60,160,.2); }
.hk-panel::before { content: ''; position: absolute; left: 24px; right: 24px; top: 0; height: 5px; border-radius: 0 0 6px 6px; background: linear-gradient(90deg, var(--c1), var(--c4), var(--c2), var(--c5), var(--c3)); }
.hk-panel h3 { font-size: 15px; font-weight: 700; margin-bottom: 14px; }
.hk-empty { font-size: 13px; color: var(--mute); }
.hk-stack { display: flex; height: 14px; border-radius: 999px; overflow: hidden; margin-bottom: 18px; background: #eee9ff; }
.hk-stack i { display: block; height: 100%; transition: flex .6s; }
.hk-cat { margin-bottom: 13px; }
.hk-cat-top { display: flex; justify-content: space-between; align-items: center; font-size: 14px; font-weight: 500; }
.hk-cat-top span:first-child { display: flex; align-items: center; gap: 8px; transition: transform .2s; }
.hk-cat-top span:first-child em { font-style: normal; width: 28px; height: 28px; border-radius: 9px; display: grid; place-items: center; font-size: 14px; background: var(--cs); }
.hk-cat-top span:last-child { font-weight: 700; color: var(--c); }
.hk-cat:hover .hk-cat-top span:first-child { transform: translateX(4px); }
.hk-bar { margin-top: 7px; height: 9px; border-radius: 999px; background: var(--cs); overflow: hidden; }
.hk-bar > i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--c), var(--c2)); transform-origin: left; animation: hk-grow .9s cubic-bezier(.2,.8,.2,1) both; }
.hk-chart { flex: 1; min-height: 160px; position: relative; }
.hk-chart-empty { position: absolute; inset: 0; display: grid; place-items: center; font-size: 13px; color: var(--mute); pointer-events: none; }

/* Kayıt listesi */
.hk-date { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; color: #fff; background: linear-gradient(90deg, var(--d1), var(--d3)); padding: 5px 14px; border-radius: 999px; margin: 18px 0 10px 2px; box-shadow: 0 8px 18px color-mix(in srgb, var(--d3) 35%, transparent); }
.hk-date small { font-weight: 500; opacity: .85; font-size: 11px; }
.hk-list { display: flex; flex-direction: column; gap: 10px; }
.hk-item { display: flex; align-items: center; justify-content: space-between; gap: 12px; background: #fff; border-radius: 20px; padding: 11px 14px 11px 12px; box-shadow: 0 8px 22px rgba(80,60,160,.1); position: relative; overflow: hidden; animation: hk-slide .45s cubic-bezier(.2,.8,.2,1) both; transition: transform .2s, box-shadow .2s; }
.hk-item::before { content: ''; position: absolute; left: 0; top: 14px; bottom: 14px; width: 4px; border-radius: 0 4px 4px 0; background: linear-gradient(180deg, var(--c), var(--c2)); }
.hk-item:nth-child(2) { animation-delay: .05s; } .hk-item:nth-child(3) { animation-delay: .1s; } .hk-item:nth-child(4) { animation-delay: .15s; } .hk-item:nth-child(n+5) { animation-delay: .2s; }
.hk-item:hover { transform: translateX(5px); box-shadow: 0 14px 30px rgba(80,60,160,.18); }
.hk-item-l { display: flex; align-items: center; gap: 12px; min-width: 0; padding-left: 6px; }
.hk-ico { width: 44px; height: 44px; border-radius: 15px; background: linear-gradient(135deg, var(--cs), var(--cs2)); display: grid; place-items: center; font-size: 20px; flex-shrink: 0; transition: transform .25s; }
.hk-item:hover .hk-ico { transform: scale(1.15) rotate(-8deg); }
.hk-item-t { min-width: 0; }
.hk-item-t b { display: block; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* Kişilerim */
.hk-people-add { display: inline-flex; align-items: center; gap: 6px; padding: 9px 16px; border: 0; border-radius: 999px; color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; background: linear-gradient(135deg, var(--d1), var(--d2)); box-shadow: 0 8px 18px rgba(80,60,160,.22); transition: transform .2s; }
.hk-people-add:hover { transform: translateY(-2px); }
.hk-people-add svg { width: 16px; height: 16px; }
.hk-people { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
.hk-person { background: #fff; border-radius: 22px; padding: 14px; box-shadow: 0 8px 22px rgba(80,60,160,.1); }
.hk-person-top { display: flex; align-items: center; gap: 12px; }
.hk-person-av { width: 44px; height: 44px; border-radius: 15px; flex-shrink: 0; display: grid; place-items: center; color: #fff; font-weight: 800; font-size: 18px; background: linear-gradient(135deg, var(--d1), var(--d3)); }
.hk-person-name { flex: 1; min-width: 0; }
.hk-person-name b { display: block; font-size: 15px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hk-person-name small { font-size: 12px; color: var(--mute); }
.hk-person-name small strong { color: var(--ink); white-space: nowrap; }
.hk-person-br { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.hk-person-br span { font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; color: var(--c); background: var(--cs); }
.hk-person-tog { width: 100%; margin-top: 10px; display: flex; align-items: center; justify-content: center; gap: 4px; border: 0; background: #f7f4ff; color: #5b3df0; font-size: 12px; font-weight: 700; padding: 7px; border-radius: 12px; cursor: pointer; }
.hk-person-tog svg { width: 15px; height: 15px; transition: transform .2s; }
.hk-person-tog.open svg { transform: rotate(180deg); }
.hk-person-recs { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; }
.hk-person-rec { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 13px; padding: 7px 10px; border-radius: 12px; background: #faf8ff; }
.hk-person-rec span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--mute); }
.hk-person-rec span em { font-style: normal; color: var(--ink); font-weight: 600; }
.hk-person-rec b { flex-shrink: 0; color: color-mix(in srgb, var(--d1) 70%, #000); }
.hk-people-empty { display: flex; align-items: center; gap: 14px; padding: 16px 18px; border-radius: 22px; background: rgba(255,255,255,.85); border: 2px dashed #d8cbff; font-size: 13px; color: var(--mute); line-height: 1.5; }
.hk-brow { display: flex; gap: 8px; align-items: center; }
.hk-brow .hk-input { flex: 1; min-width: 0; }
.hk-brow-x { flex-shrink: 0; width: 40px; height: 40px; border: 0; border-radius: 12px; background: #ffe9ee; color: #e11d48; display: grid; place-items: center; cursor: pointer; }
.hk-brow-x svg { width: 16px; height: 16px; }
.hk-brow-add { flex-shrink: 0; padding: 0 16px; height: 44px; border: 0; border-radius: 14px; color: #fff; font-weight: 700; font-size: 13px; cursor: pointer; background: linear-gradient(135deg, var(--d1), var(--d2)); }
.hk-quick { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12px; color: var(--mute); }
.hk-quick button { border: 0; padding: 5px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; cursor: pointer; background: #f1eeff; color: #5b3df0; }
.hk-item-tags { display: flex; flex-wrap: wrap; gap: 0 5px; }
.hk-item-t small.from { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #4b4a7a; background: #f1eeff; }
.hk-item-t small { display: inline-block; margin-top: 3px; font-size: 11px; font-weight: 600; color: var(--c); background: var(--cs); padding: 2px 9px; border-radius: 999px; }
.hk-item-r { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.hk-amt { font-size: 15px; font-weight: 800; font-variant-numeric: tabular-nums; padding: 5px 12px; border-radius: 999px; }
.hk-amt.out { color: color-mix(in srgb, var(--d3) 75%, #000); background: color-mix(in srgb, var(--d3) 14%, #fff); }
.hk-amt.in { color: color-mix(in srgb, var(--d1) 70%, #000); background: color-mix(in srgb, var(--d1) 14%, #fff); }
.hk-icon-btn { background: #f1eeff; border: 0; padding: 7px; border-radius: 10px; cursor: pointer; display: grid; place-items: center; color: #6d4aff; transition: background .15s, transform .15s, color .15s; }
.hk-icon-btn:hover { background: #6d4aff; color: #fff; transform: scale(1.12); }
.hk-icon-btn.del { background: #ffe9ee; color: #e11d48; }
.hk-icon-btn.del:hover { background: #e11d48; color: #fff; }
.hk-icon-btn svg { width: 15px; height: 15px; }
.hk-none { display: flex; flex-direction: column; align-items: center; gap: 8px; text-align: center; padding: 36px 18px; background: rgba(255,255,255,.9); border-radius: 28px; border: 2px dashed #d8cbff; }
.hk-none-ico { width: 74px; height: 74px; border-radius: 26px; display: grid; place-items: center; color: #fff; margin-bottom: 6px; background: linear-gradient(135deg, var(--d1), var(--d2) 55%, var(--d3)); box-shadow: 0 14px 30px rgba(255,77,141,.38); animation: hk-float 3.4s ease-in-out infinite; }
.hk-none-ico svg { width: 36px; height: 36px; }
.hk-none b { font-size: 18px; font-weight: 800; color: var(--ink); }
.hk-none p { font-size: 13px; color: var(--mute); max-width: 320px; line-height: 1.5; }
.hk-none button { margin-top: 8px; display: inline-flex; align-items: center; gap: 6px; padding: 10px 20px; border: 0; border-radius: 999px; color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; background: linear-gradient(135deg, var(--d2), var(--d3)); box-shadow: 0 10px 22px rgba(155,92,255,.35); transition: transform .2s, box-shadow .2s; }
.hk-none button:hover { transform: translateY(-3px) scale(1.04); box-shadow: 0 16px 28px rgba(155,92,255,.45); }
.hk-none button svg { width: 16px; height: 16px; }

/* Alt butonlar */
.hk-foot { display: flex; flex-wrap: wrap; gap: 10px; padding: 14px 0 130px; }
.hk-fbtn { display: inline-flex; align-items: center; gap: 8px; padding: 11px 18px; border-radius: 999px; border: 0; color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 10px 22px rgba(80,60,160,.22); transition: transform .2s, box-shadow .2s, filter .2s; }
.hk-fbtn:nth-of-type(1) { background: linear-gradient(135deg, var(--d1), var(--d2)); }
.hk-fbtn:nth-of-type(2) { background: linear-gradient(135deg, var(--d2), var(--d3)); }
.hk-fbtn:nth-of-type(3) { background: linear-gradient(135deg, var(--d3), var(--d1)); }
.hk-fbtn:nth-of-type(4) { background: linear-gradient(135deg, var(--d1), var(--d3)); }
.hk-fbtn:hover { transform: translateY(-3px) scale(1.04); filter: brightness(1.08); box-shadow: 0 16px 30px rgba(80,60,160,.3); }
.hk-fbtn svg { width: 16px; height: 16px; transition: transform .3s; }
.hk-fbtn:hover svg { transform: rotate(-15deg) scale(1.2); }
.hk-file { display: none; }
.hk-toast { position: fixed; left: 50%; bottom: calc(24px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); z-index: 70; display: flex; align-items: center; gap: 14px; width: min(420px, calc(100vw - 32px)); padding: 12px 12px 12px 18px; border-radius: 18px; background: #1f1a4d; color: #fff; font-size: 14px; font-weight: 600; box-shadow: 0 16px 36px rgba(31,26,77,.35); overflow: hidden; animation: hk-toast-in .25s cubic-bezier(.2,.8,.2,1) both; }
.hk-toast span { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.hk-toast span b, .hk-toast span small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hk-toast span small { font-size: 12px; font-weight: 500; opacity: .8; }
.hk-toast button { flex-shrink: 0; border: 0; border-radius: 12px; padding: 8px 14px; font-size: 13px; font-weight: 800; cursor: pointer; color: #1f1a4d; background: #ffd25e; }
.hk-toast::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: #ffd25e; transform-origin: left; animation: hk-toast-bar 6s linear both; }
.hk-toast.long::after { animation-duration: 12s; }

.hk-fab { position: fixed; right: 30px; bottom: calc(80px + env(safe-area-inset-bottom, 0px)); width: 62px; height: 62px; padding: 0; border-radius: 50%; border: 0; outline: 0; background: linear-gradient(135deg, var(--d1), var(--d2), var(--d3)) padding-box; background-clip: padding-box; color: #fff; display: grid; place-items: center; cursor: pointer; transition: transform .2s, box-shadow .2s, bottom .25s cubic-bezier(.2,.8,.2,1); z-index: 20; isolation: isolate; -webkit-appearance: none; appearance: none; overflow: visible; box-shadow: 0 12px 28px color-mix(in srgb, var(--d2) 45%, transparent); animation: hk-pulse 2.6s ease-out infinite; }
/* Geri al bildirimi açıkken buton bildirimin üstüne kayar */
.hk-fab.lift { bottom: calc(108px + env(safe-area-inset-bottom, 0px)); }
.hk-fab:hover { transform: scale(1.08); box-shadow: 0 16px 34px color-mix(in srgb, var(--d2) 55%, transparent); }
.hk-fab:active { transform: scale(.94); }
.hk-fab svg { width: 30px; height: 30px; transition: transform .3s; }
.hk-fab:hover svg { transform: rotate(90deg); }

/* Pencereler */
.hk-overlay { position: fixed; inset: 0; background: rgba(48,26,110,.45); backdrop-filter: blur(6px); display: grid; place-items: center; padding: 16px; z-index: 50; animation: hk-fade .2s both; }
.hk-overlay.top { z-index: 60; }
.hk-modal { position: relative; overflow: hidden; width: 100%; max-width: 400px; background: #fff; border-radius: 28px; padding: 28px 24px 24px; box-shadow: 0 30px 70px rgba(48,26,110,.4); animation: hk-pop .3s cubic-bezier(.2,1.2,.3,1) both; color: var(--ink); max-height: calc(100dvh - 32px); overflow-y: auto; }
.hk-modal::before { content: ''; position: absolute; top: 0; left: 26px; right: 26px; height: 6px; border-radius: 0 0 6px 6px; background: linear-gradient(90deg, var(--c1), var(--c4), var(--c2), var(--c5), var(--c3)); }
.hk-modal h3 { font-size: 19px; font-weight: 800; margin-bottom: 16px; }
.hk-choices { display: flex; flex-direction: column; gap: 8px; }
.hk-choices button { width: 100%; }
.hk-choices .hk-danger { border: 2px solid #ffd3dc; background: #fff5f7; color: #e0345a; font-weight: 700; border-radius: 14px; padding: 12px; font-size: 14px; cursor: pointer; }
.hk-dlg-msg { font-size: 14px; line-height: 1.55; margin: 0 0 16px; white-space: pre-line; font-weight: 500; }
.hk-form { display: flex; flex-direction: column; gap: 13px; }
.hk-two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.hk-type { padding: 12px; border-radius: 14px; border: 2px solid #ece6ff; background: #f7f4ff; color: var(--mute); font-size: 14px; font-weight: 700; cursor: pointer; transition: all .2s; }
.hk-type:hover { transform: translateY(-2px); }
.hk-type.on-out { background: linear-gradient(135deg, var(--d3), var(--d2)) border-box; border-color: transparent; color: #fff; box-shadow: 0 10px 20px color-mix(in srgb, var(--d3) 38%, transparent); }
.hk-type.on-in { background: linear-gradient(135deg, var(--d1), var(--d2)) border-box; border-color: transparent; color: #fff; box-shadow: 0 10px 20px color-mix(in srgb, var(--d1) 38%, transparent); }
.hk-label { display: block; }
.hk-label span { display: block; font-size: 12px; font-weight: 600; color: var(--mute); margin-bottom: 5px; }
.hk-input { width: 100%; background: #f7f4ff; border: 2px solid #ece6ff; border-radius: 14px; padding: 11px 14px; font-size: 14px; font-weight: 500; color: var(--ink); outline: none; color-scheme: light; transition: border-color .2s, box-shadow .2s, background .2s; }
.hk-input::placeholder { color: #aaa6d0; }
.hk-input:focus { border-color: #9b5cff; background: #fff; box-shadow: 0 0 0 4px rgba(155,92,255,.18); }
.hk-cancel, .hk-save { padding: 12px; border-radius: 14px; border: 0; font-size: 14px; font-weight: 700; cursor: pointer; transition: transform .15s, box-shadow .2s, background .2s; }
.hk-cancel { background: #f1eeff; color: #5b3df0; }
.hk-cancel:hover { background: #e6e0ff; }
.hk-save { color: #fff; background: linear-gradient(135deg, var(--d2), var(--d3)); box-shadow: 0 10px 22px rgba(155,92,255,.35); }
.hk-save:hover { transform: translateY(-2px); box-shadow: 0 14px 28px rgba(155,92,255,.45); }

@keyframes hk-rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
@keyframes hk-slide { from { opacity: 0; transform: translateX(-14px); } to { opacity: 1; transform: none; } }
@keyframes hk-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes hk-flow { 0%,100% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } }
@keyframes hk-float { 0%,100% { transform: translateY(0) rotate(0); } 50% { transform: translateY(-5px) rotate(-5deg); } }
@keyframes hk-drift { to { transform: translate(60px, 40px) scale(1.2); } }
@keyframes hk-pulse { 0% { box-shadow: 0 12px 28px color-mix(in srgb, var(--d2) 45%, transparent), 0 0 0 0 color-mix(in srgb, var(--d2) 40%, transparent); } 70%,100% { box-shadow: 0 12px 28px color-mix(in srgb, var(--d2) 45%, transparent), 0 0 0 16px color-mix(in srgb, var(--d2) 0%, transparent); } }
@keyframes hk-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes hk-toast-in { from { opacity: 0; transform: translate(-50%, 16px); } to { opacity: 1; transform: translate(-50%, 0); } }
@keyframes hk-toast-bar { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@keyframes hk-pop { from { opacity: 0; transform: scale(.9) translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes hk-spin { from { --p: 0; } to { --p: 1; } }
@media (max-width: 760px) {
  .hk { padding: 18px 14px 40px; }
  .hk-blob { filter: blur(44px); }
  .hk-blob.b3 { display: none; }
  .hk-foot { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; padding: 8px 0 130px; }
  .hk-fbtn { flex-direction: column; justify-content: center; align-items: center; gap: 5px; padding: 11px 4px; border-radius: 18px; font-size: 10.5px; font-weight: 700; line-height: 1.2; text-align: center; min-width: 0; }
  .hk-fbtn svg { width: 18px; height: 18px; flex-shrink: 0; }
  .hk-hero { grid-template-columns: 1fr; }
  .hk-side { grid-template-columns: 1fr 1fr; grid-template-rows: none; }
  .hk-grid { grid-template-columns: 1fr; }
  .hk-balance { padding: 24px 22px; }
  .hk-balance .big { font-size: 38px; }
  .hk-stat { padding: 16px 14px; }
  .hk-stat .lbl { font-size: 11.5px; gap: 5px; }
  .hk-stat b { font-size: 19px; }
  .hk-fab { right: 18px; bottom: calc(80px + env(safe-area-inset-bottom, 0px)); }
  .hk-fab.lift { bottom: calc(108px + env(safe-area-inset-bottom, 0px)); }
  .hk-icon-btn { padding: 9px; }
}
@media (prefers-reduced-motion: reduce) {
  .hk, .hk *, .hk::before, .hk::after, .hk *::before, .hk *::after { animation: none !important; transition: none !important; }
}
`;

/* Renk yardımcıları (hex + saydamlık) */
const soft = (hex) => `${hex}22`;
const soft2 = (hex) => `${hex}40`;
const lighter = (hex) => `${hex}b8`;
const catVars = (name) => {
  const c = colorOf(name);
  return { '--c': c, '--c2': lighter(c), '--cs': soft(c), '--cs2': soft2(c) };
};

/* Açılır liste: bir basışta açılır, tekrar basınca, seçim yapınca ya da dışarı basınca kapanır */
const Pick = ({ value, options, onChange, className = '', inline = false, label }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('click', outside, true); // capture: pencere tıklamayı durdursa da yakalanır
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const cur = options.find((o) => o.value === value);
  return (
    <div className={`hk-pick ${inline ? 'inline' : ''} ${open ? 'open' : ''}`} ref={ref}>
      <button type="button" className={className} aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}>
        <span>{cur ? cur.label : ''}</span>
        <ChevronDown />
      </button>
      {open && (
        <div className="hk-pick-list" role="listbox" aria-label={label}>
          {options.map((o) => [
            o.sep && <hr key={o.value + '-sep'} className="hk-pick-sep" />,
            <button
              type="button"
              role="option"
              aria-selected={o.value === value}
              key={o.value}
              className={o.value === value ? 'on' : ''}
              onClick={() => { setOpen(false); onChange(o.value); }}
            >
              {o.label}
            </button>,
          ])}
        </div>
      )}
    </div>
  );
};

/* Sayılar değişirken yumuşakça sayar */
const CountUp = ({ value, format }) => {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const a = from.current, b = value, t0 = performance.now();
    if (a === b) return;
    let raf;
    const step = (t) => {
      const p = Math.min((t - t0) / 800, 1);
      const cur = a + (b - a) * (1 - Math.pow(1 - p, 3));
      from.current = cur;
      setV(cur);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(v)}</>;
};

/* ---------- Uygulama ---------- */
export default function App() {
  const [lang, setLang] = useState(() => (localStorage.getItem('hk_lang') === 'en' ? 'en' : 'tr'));
  curLang = lang;
  const T = STR[lang];
  const [user, setUser] = useState(null);
  const [syncState, setSyncState] = useState('local'); // local | loading | synced | error
  const cloudReady = useRef(false);
  const lastRemote = useRef(null);
  const [transactions, setTransactions] = useState(() => readJSON('hk_transactions', []));
  const [initialBalance, setInitialBalance] = useState(() => parseFloat(localStorage.getItem('hk_initial_balance')) || 0);
  const [selectedMonth, setSelectedMonth] = useState(todayStr().slice(0, 7));

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [type, setType] = useState('gider');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES.gider[0].name);
  const [date, setDate] = useState(todayStr());
  const [description, setDescription] = useState('');
  const [personId, setPersonId] = useState('');
  const [people, setPeople] = useState(() => readJSON('hk_people', []));
  const [pEdit, setPEdit] = useState(null); // kişi düzenleme penceresi
  const [openPerson, setOpenPerson] = useState(null);
  const [undo, setUndo] = useState(null); // { item, index, key } son silinen kayıt
  const fileRef = useRef(null);
  const hoverIdx = useRef(null);
  const ptrY = useRef(-1); // grafikte imlecin/parmağın dikey konumu

  const [dlg, setDlg] = useState(null);
  const ask = (opts) => new Promise((resolve) => setDlg({ value: '', ...opts, resolve }));
  const closeDlg = (result) => {
    if (dlg) dlg.resolve(result);
    setDlg(null);
  };
  const uiAlert = (message) => ask({ kind: 'alert', message });
  const uiConfirm = (message) => ask({ kind: 'confirm', message });
  const uiPrompt = (message, value = '') => ask({ kind: 'prompt', message, value: String(value) });
  const uiChoice = (message, choices) => ask({ kind: 'choice', message, choices });

  useEffect(() => localStorage.setItem('hk_transactions', JSON.stringify(transactions)), [transactions]);
  useEffect(() => localStorage.setItem('hk_people', JSON.stringify(people)), [people]);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), undo.snapshot ? 12000 : 6000);
    return () => clearTimeout(t);
  }, [undo]);
  useEffect(() => {
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#ff7a1a'/><stop offset='.5' stop-color='#ff4d8d'/><stop offset='1' stop-color='#9b5cff'/></linearGradient></defs><rect width='64' height='64' rx='16' fill='url(#g)'/><text x='32' y='45' font-size='38' font-weight='800' text-anchor='middle' fill='#fff' font-family='Segoe UI,Arial,sans-serif'>₺</text><circle cx='51' cy='13' r='5' fill='#ffd25e'/></svg>";
    let link = document.querySelector("link[rel~='icon']");
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.type = 'image/svg+xml';
    link.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
    let meta = document.querySelector("meta[name='theme-color']");
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = '#ff4d8d';
    document.title = 'Hesap Kitap';
  }, []);
  useEffect(() => localStorage.setItem('hk_initial_balance', String(initialBalance)), [initialBalance]);
  // Tarayıcı otomatik çevirisini (Chrome "Çevir" vb.) kapat; sayfa dilini seçili dile ayarla
  useEffect(() => {
    localStorage.setItem('hk_lang', lang);
    const root = document.documentElement;
    root.lang = lang;
    root.setAttribute('translate', 'no');
    root.classList.add('notranslate');
    let m = document.querySelector("meta[name='google']");
    if (!m) { m = document.createElement('meta'); m.name = 'google'; document.head.appendChild(m); }
    m.content = 'notranslate';
    let c = document.querySelector("meta[http-equiv='Content-Language']");
    if (!c) { c = document.createElement('meta'); c.httpEquiv = 'Content-Language'; document.head.appendChild(c); }
    c.content = lang;
  }, [lang]);
  useEffect(() => {
    localStorage.removeItem('hk_user');
    const auth = getFirebaseAuth();
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => setUser(u ? { name: u.displayName, email: u.email, uid: u.uid } : null));
  }, []);

  // Bulut eşleme (Firestore)
  useEffect(() => {
    const db = getFirebaseDb();
    if (!user || !db) {
      cloudReady.current = false;
      lastRemote.current = null;
      setSyncState('local');
      return;
    }
    let first = true;
    setSyncState('loading');
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.metadata.hasPendingWrites) return;
        const data = snap.exists() ? snap.data() : null;
        const remoteList = Array.isArray(data?.transactions) ? data.transactions : [];
        const remoteBalance = typeof data?.initialBalance === 'number' ? data.initialBalance : null;
        const remotePeople = Array.isArray(data?.people) ? data.people : null;
        if (first) {
          first = false;
          const known = localStorage.getItem('hk_synced_uid') === user.uid;
          if (known && data) {
            setTransactions(remoteList);
            if (remotePeople) setPeople(remotePeople);
            lastRemote.current = JSON.stringify({ transactions: remoteList, initialBalance: remoteBalance ?? 0, people: remotePeople ?? [] });
          } else {
            setTransactions((local) => {
              const ids = new Set(remoteList.map((t) => t.id));
              return [...remoteList, ...local.filter((t) => !ids.has(t.id))];
            });
            if (remotePeople) {
              setPeople((local) => {
                const ids = new Set(remotePeople.map((x) => x.id));
                return [...remotePeople, ...local.filter((x) => !ids.has(x.id))];
              });
            }
            lastRemote.current = null;
          }
          localStorage.setItem('hk_synced_uid', user.uid);
          if (remoteBalance !== null) setInitialBalance(remoteBalance);
          cloudReady.current = true;
          setSyncState('synced');
          return;
        }
        const bal = remoteBalance ?? 0;
        const json = JSON.stringify({ transactions: remoteList, initialBalance: bal, people: remotePeople ?? [] });
        if (json === lastRemote.current) return;
        lastRemote.current = json;
        setTransactions(remoteList);
        setInitialBalance(bal);
        setPeople(remotePeople ?? []);
      },
      () => setSyncState('error')
    );
    return () => unsub();
  }, [user]);

  useEffect(() => {
    if (!user || !cloudReady.current) return;
    const db = getFirebaseDb();
    if (!db) return;
    const json = JSON.stringify({ transactions, initialBalance, people });
    if (json === lastRemote.current) return;
    lastRemote.current = json;
    setDoc(doc(db, 'users', user.uid), { transactions, initialBalance, people, updatedAt: Date.now() }).catch(() => setSyncState('error'));
  }, [transactions, initialBalance, people, user]);

  const sum = (list, t) => list.filter((x) => x.type === t).reduce((a, x) => a + parseFloat(x.amount), 0);
  const currentBalance = initialBalance + sum(transactions, 'gelir') - sum(transactions, 'gider');

  const monthOptions = useMemo(() => {
    const set = new Set(transactions.map((t) => t.date.slice(0, 7)));
    set.add(todayStr().slice(0, 7));
    set.add(selectedMonth);
    return [...set].sort().reverse();
  }, [transactions, selectedMonth]);

  const monthly = useMemo(() => transactions.filter((t) => t.date.startsWith(selectedMonth)), [transactions, selectedMonth]);
  const monthlyIncome = sum(monthly, 'gelir');
  const monthlyExpense = sum(monthly, 'gider');

  const categoryExpenses = useMemo(() => {
    const map = {};
    monthly.filter((t) => t.type === 'gider').forEach((t) => {
      map[t.category] = (map[t.category] || 0) + parseFloat(t.amount);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [monthly]);

  // Gökkuşağı renkli günlük çubuklar; üzerine gelinen gün parlar, diğerleri soluklaşır
  const barColor = (c) => {
    const hue = (340 - c.dataIndex * 4 + 360) % 360;
    const h = hoverIdx.current;
    if (h === null) return `hsl(${hue}, 88%, 60%)`;
    return c.dataIndex === h ? `hsl(${hue}, 95%, 52%)` : `hsla(${hue}, 88%, 60%, 0.3)`;
  };
  const barBorder = (c) => (hoverIdx.current !== null && c.dataIndex === hoverIdx.current ? '#1f1a4d' : 'rgba(0,0,0,0)');

  const chartData = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const days = new Date(y, m, 0).getDate();
    const totals = Array.from({ length: days }, (_, i) => {
      const d = `${selectedMonth}-${pad(i + 1)}`;
      return monthly.filter((t) => t.date === d && t.type === 'gider').reduce((a, t) => a + parseFloat(t.amount), 0);
    });
    return {
      labels: totals.map((_, i) => T.dayN(i + 1)),
      datasets: [
        {
          data: totals,
          backgroundColor: barColor,
          hoverBackgroundColor: barColor,
          borderColor: barBorder,
          hoverBorderColor: barBorder,
          borderWidth: 2,
          borderRadius: 6,
          barPercentage: 0.72,
          categoryPercentage: 1,
        },
      ],
    };
  }, [monthly, selectedMonth, lang]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 700, easing: 'easeOutQuart' },
    // Kaydırırken tetiklenmesin: sadece fare hareketi ve dokunup bırakma (tıklama) dinlenir
    events: ['mousemove', 'mouseout', 'click'],
    interaction: { mode: 'index', intersect: false },
    onHover: (e, els, chart) => {
      ptrY.current = e.y ?? -1;
      const el = els.length ? els[0] : null;
      // Sadece çubuğa yakınken (en fazla 26px yukarısına kadar) algıla
      const idx = el && ptrY.current >= el.element.y - 26 ? el.index : null;
      if (idx !== hoverIdx.current) {
        hoverIdx.current = idx;
        chart.update('none');
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        filter: (item) => ptrY.current >= item.element.y - 26,
        backgroundColor: '#1f1a4d',
        titleColor: '#ffd25e',
        bodyColor: '#fff',
        padding: 10,
        cornerRadius: 12,
        callbacks: {
          label: (c) => ` ${fmt(c.parsed.y)} ₺`,
          labelColor: () => ({ borderColor: '#fff', backgroundColor: '#ff4d8d' }),
        },
      },
    },
    scales: { x: { display: false }, y: { display: false, beginAtZero: true } },
  };

  const grouped = useMemo(() => {
    const sorted = [...monthly].sort((a, b) => (a.date === b.date ? String(b.id).localeCompare(String(a.id), undefined, { numeric: true }) : b.date.localeCompare(a.date)));
    const groups = [];
    sorted.forEach((t) => {
      const last = groups[groups.length - 1];
      if (last && last.date === t.date) last.items.push(t);
      else groups.push({ date: t.date, items: [t] });
    });
    return groups;
  }, [monthly]);

  /* ---------- Kişilerim ---------- */
  const personOf = (id) => people.find((x) => x.id === id);
  const senderName = (t) => (t.personId && personOf(t.personId)?.name) || t.from || '';
  const selPerson = type === 'gelir' ? personOf(personId) : null;
  const reasonOptions = (() => {
    // Kişinin dalları en üstte (en son eklenen en başta), altında diğer tüm gelir türleri
    const own = selPerson ? [...selPerson.branches].reverse().map((n) => ({ name: n, icon: iconOf(n, 'gelir'), own: true })) : [];
    const key = (n) => n.toLocaleLowerCase('tr');
    const ownKeys = new Set(own.map((c) => key(c.name)));
    let list = [...own, ...CATEGORIES[type].filter((c) => !ownKeys.has(key(c.name)))];
    if (category && !list.some((c) => c.name === category)) list = [...list, { name: category, icon: iconOf(category, type) }];
    return list;
  })();
  // Gelir formundan seçili kişiye yeni dal ekleyip hemen seçme
  const addBranchFromForm = async () => {
    if (!selPerson) return;
    const val = await uiPrompt(T.newBranchAsk(selPerson.name));
    const n = String(val ?? '').trim();
    if (!n) return;
    const existing = selPerson.branches.find((b) => b.toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'));
    if (!existing) setPeople((prev) => prev.map((x) => (x.id === selPerson.id ? { ...x, branches: [...x.branches, n] } : x)));
    setCategory(existing || n);
  };
  const firstReason = (p) => (p && p.branches.length ? p.branches[p.branches.length - 1] : CATEGORIES.gelir[0].name);

  const peopleStats = useMemo(() => people.map((p) => {
    const recs = transactions.filter((t) => t.type === 'gelir' && t.personId === p.id).sort((a, b) => b.date.localeCompare(a.date));
    const byBranch = {};
    recs.forEach((t) => { byBranch[t.category] = (byBranch[t.category] || 0) + parseFloat(t.amount); });
    return {
      p,
      recs,
      total: recs.reduce((a, t) => a + parseFloat(t.amount), 0),
      month: recs.filter((t) => t.date.startsWith(selectedMonth)).reduce((a, t) => a + parseFloat(t.amount), 0),
      byBranch,
    };
  }), [people, transactions, selectedMonth]);

  const openPersonEditor = (p, fromForm = false) => setPEdit({
    id: p?.id || null,
    name: p?.name || '',
    rows: (p?.branches || []).map((b) => ({ old: b, name: b })),
    add: '',
    fromForm,
  });
  const addBranch = (name) => {
    const n = String(name ?? pEdit.add).trim();
    if (!n) return;
    if (pEdit.rows.some((r) => r.name.trim().toLocaleLowerCase('tr') === n.toLocaleLowerCase('tr'))) { setPEdit({ ...pEdit, add: '' }); return; }
    setPEdit({ ...pEdit, rows: [...pEdit.rows, { old: null, name: n }], add: '' });
  };
  const savePerson = () => {
    const name = pEdit.name.trim();
    if (!name) { uiAlert(T.needName); return; }
    const pending = pEdit.add.trim();
    const rows = pending ? [...pEdit.rows, { old: null, name: pending }] : pEdit.rows;
    const seen = new Set();
    const branches = [];
    rows.forEach((r) => {
      const n = r.name.trim();
      const k = n.toLocaleLowerCase('tr');
      if (n && !seen.has(k)) { seen.add(k); branches.push(n); }
    });
    const id = pEdit.id || `p${newId()}`;
    if (pEdit.id) {
      const renames = {};
      rows.forEach((r) => { if (r.old && r.name.trim() && r.old !== r.name.trim()) renames[r.old] = r.name.trim(); });
      setPeople((prev) => prev.map((x) => (x.id === id ? { ...x, name, branches } : x)));
      setTransactions((prev) => prev.map((t) => (t.personId === id ? { ...t, from: name, category: renames[t.category] || t.category } : t)));
      if (personId === id && renames[category]) setCategory(renames[category]);
    } else {
      setPeople((prev) => [...prev, { id, name, branches }]);
    }
    if (pEdit.fromForm) {
      setPersonId(id);
      setCategory(branches[0] || CATEGORIES.gelir[0].name);
    }
    setPEdit(null);
  };
  const deletePerson = async (p) => {
    const recs = transactions.map((item, index) => ({ item, index })).filter(({ item }) => item.personId === p.id);
    const sumAmt = recs.reduce((a, { item }) => a + parseFloat(item.amount), 0);
    if (!(await uiConfirm(T.delPersonAsk(p.name, recs.length, fmt(sumAmt))))) return;
    const personIndex = people.findIndex((x) => x.id === p.id);
    setPeople((prev) => prev.filter((x) => x.id !== p.id));
    setTransactions((prev) => prev.filter((t) => t.personId !== p.id));
    if (personId === p.id) setPersonId('');
    if (openPerson === p.id) setOpenPerson(null);
    setPEdit(null);
    setUndo({
      key: newId(),
      title: T.personDeleted(p.name, recs.length),
      sub: recs.length ? `${fmt(sumAmt)} ₺` : '',
      records: recs,
      person: { p, index: personIndex === -1 ? people.length : personIndex },
    });
  };

  const openNew = () => {
    setEditingId(null);
    setType('gider');
    setCategory(CATEGORIES.gider[0].name);
    setAmount('');
    setDescription('');
    setPersonId('');
    setDate(todayStr());
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setAmount('');
    setDescription('');
    setPersonId('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) return;
    const entry = { id: editingId || newId(), type, amount: val, category, date, description: description.trim() };
    if (type === 'gelir' && selPerson) {
      entry.personId = selPerson.id;
      entry.from = selPerson.name;
    }
    setTransactions((prev) => (editingId ? prev.map((t) => (t.id === editingId ? entry : t)) : [entry, ...prev]));
    if (!date.startsWith(selectedMonth)) setSelectedMonth(date.slice(0, 7));
    closeModal();
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setType(item.type);
    setAmount(String(item.amount));
    setCategory(item.category);
    setDate(item.date);
    setDescription(item.description || '');
    setPersonId(item.personId && personOf(item.personId) ? item.personId : '');
    setIsModalOpen(true);
  };

  const handleDelete = async (item) => {
    const ok = await uiConfirm(T.delAsk(trDate(item.date), item.description || catLabel(item.category), fmt(item.amount)));
    if (!ok) return;
    const index = transactions.findIndex((t) => t.id === item.id);
    setTransactions((prev) => prev.filter((t) => t.id !== item.id));
    setUndo({
      key: newId(),
      title: T.deleted,
      sub: `${fmt(item.amount)} ₺ · ${item.description || catLabel(item.category)}`,
      records: [{ item, index: index === -1 ? 0 : index }],
    });
  };

  // Silinen kayıtları (ve silinen kişiyi) birkaç saniye içinde geri getirme
  const undoDelete = () => {
    if (!undo) return;
    if (undo.snapshot) {
      setTransactions(undo.snapshot.transactions);
      setPeople(undo.snapshot.people);
      setInitialBalance(undo.snapshot.initialBalance);
      setUndo(null);
      return;
    }
    const { records, person } = undo;
    setTransactions((prev) => {
      const next = [...prev];
      [...records].sort((a, b) => a.index - b.index).forEach(({ item, index }) => {
        if (!next.some((t) => t.id === item.id)) next.splice(Math.min(index, next.length), 0, item);
      });
      return next;
    });
    if (person) {
      setPeople((prev) => {
        if (prev.some((x) => x.id === person.p.id)) return prev;
        const next = [...prev];
        next.splice(Math.min(person.index, next.length), 0, person.p);
        return next;
      });
    }
    setUndo(null);
  };

  const exportBackup = () => {
    const blob = new Blob([JSON.stringify({ initialBalance, transactions, people }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hesap_kitap_yedek_${todayStr()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const text = String(evt.target.result).replace(/^\uFEFF/, '');
        const parsed = JSON.parse(text);
        const { list, initial } = normalizeBackup(parsed);
        if (list.length === 0) {
          const keys = Array.isArray(parsed) ? T.listWord : Object.keys(parsed || {}).join(', ');
          uiAlert(T.noReadable(keys || T.emptyWord));
          return;
        }
        const filePeople = Array.isArray(parsed?.people)
          ? parsed.people
            .filter((x) => x && x.id && x.name)
            .map((x) => ({ id: String(x.id), name: String(x.name), branches: Array.isArray(x.branches) ? x.branches.map(String) : [] }))
          : null;
        const mode = transactions.length > 0
          ? await uiChoice(T.importAsk(transactions.length, list.length), [
            { value: 'merge', label: `🔗 ${T.merge}`, cls: 'hk-save' },
            { value: 'replace', label: `♻️ ${T.replace}`, cls: 'hk-danger' },
          ])
          : 'replace';
        if (!mode) return;
        const before = { transactions, people, initialBalance };
        let added = list;
        if (mode === 'replace') {
          setTransactions(list);
          if (typeof initial === 'number') setInitialBalance(initial);
          if (filePeople) setPeople(filePeople);
        } else {
          // Kişiler: aynı id ya da aynı isim aynı kişi sayılır, dallar birleşir
          const lc = (x) => x.toLocaleLowerCase('tr');
          const nextPeople = people.map((x) => ({ ...x, branches: [...x.branches] }));
          const idMap = {};
          (filePeople || []).forEach((fp) => {
            const same = nextPeople.find((x) => x.id === fp.id) || nextPeople.find((x) => lc(x.name) === lc(fp.name));
            if (same) {
              idMap[fp.id] = same.id;
              fp.branches.forEach((b) => { if (!same.branches.some((y) => lc(y) === lc(b))) same.branches.push(b); });
            } else {
              idMap[fp.id] = fp.id;
              nextPeople.push(fp);
            }
          });
          // Kayıtlar: aynı id ya da tarih+tür+tutar+kategori+açıklama aynıysa tekrar eklenmez
          const sig = (t) => [t.date, t.type, parseFloat(t.amount), t.category, (t.description || '').trim()].join('|');
          const ids = new Set(transactions.map((t) => t.id));
          const sigs = new Set(transactions.map(sig));
          added = [];
          list.forEach((t) => {
            if (ids.has(t.id) || sigs.has(sig(t))) return;
            const r = t.personId && idMap[t.personId] ? { ...t, personId: idMap[t.personId] } : t;
            ids.add(r.id); sigs.add(sig(r)); added.push(r);
          });
          setTransactions([...transactions, ...added]);
          setPeople(nextPeople);
        }
        const months = [...new Set(added.map((t) => t.date.slice(0, 7)))].sort().reverse();
        if (months.length && !months.includes(selectedMonth)) setSelectedMonth(months[0]);
        setUndo({ key: newId(), icon: '📥', title: T.importDone, sub: T.importUndoSub(added.length), snapshot: before });
        uiAlert(mode === 'merge' ? T.merged(added.length, list.length - added.length) : T.imported(list.length));
      } catch {
        uiAlert(T.badFile);
      }
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleSetInitialBalance = async () => {
    const val = await uiPrompt(T.initPrompt, initialBalance);
    if (val === null) return;
    const raw = String(val).trim();
    const n = /^\d{1,3}(\.\d{3})+$/.test(raw) ? parseFloat(raw.replace(/\./g, '')) : toNumber(raw);
    if (!isNaN(n)) setInitialBalance(n);
  };

  const handleLogin = async () => {
    const auth = getFirebaseAuth();
    if (!auth) {
      uiAlert(T.fbMissing);
      return;
    }
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') return;
      if (err.code === 'auth/api-key-not-valid.-please-pass-a-valid-api-key.' || err.code === 'auth/invalid-api-key') uiAlert(T.badKey);
      else if (err.code === 'auth/operation-not-allowed') uiAlert(T.gOff);
      else if (err.code === 'auth/unauthorized-domain') uiAlert(T.badDomain);
      else if (err.code === 'auth/popup-blocked') uiAlert(T.popup);
      else uiAlert(T.loginFail(err.code || err.message));
    }
  };

  const handleLogout = async () => {
    const synced = syncState === 'synced' && cloudReady.current;
    const msg = synced ? T.outSynced : T.outUnsynced;
    if (!(await uiConfirm(msg))) return;
    localStorage.removeItem('hk_synced_uid');
    cloudReady.current = false;
    lastRemote.current = null;
    const auth = getFirebaseAuth();
    try {
      if (auth) await signOut(auth);
    } finally {
      setTransactions([]);
      setInitialBalance(0);
      setPeople([]);
      setUser(null);
    }
  };

  const initial = user ? (user.name || user.email || '?').trim().charAt(0).toUpperCase() : '';
  const chipClass = syncState === 'synced' ? 'ok' : syncState === 'error' ? 'err' : '';

  return (
    <div className="hk notranslate" translate="no" lang={lang}>
      <style>{CSS}</style>
      <div className="hk-bg">
        <span className="hk-blob b1" />
        <span className="hk-blob b2" />
        <span className="hk-blob b3" />
      </div>
      <div className="hk-wrap">
        <header className="hk-head">
          <div className="hk-brand">
            <span className="hk-logo">₺</span>
            <div>
              <h1 className="hk-title">Hesap Kitap</h1>
              <p className="hk-sub">{T.sub}</p>
            </div>
          </div>
          <button type="button" className="hk-lang" onClick={() => setLang(lang === 'tr' ? 'en' : 'tr')} aria-label={T.langBtn} title={T.langBtn}>
            <b className={lang === 'tr' ? 'on' : ''}>TR</b><b className={lang === 'en' ? 'on' : ''}>EN</b>
          </button>
          {user && (
            <div className={`hk-chip ${chipClass}`}>
              <i>{initial}</i>
              <span>
                {syncState === 'synced' && `✓ ${T.synced} • ${user.email}`}
                {syncState === 'loading' && `${T.syncing} • ${user.email}`}
                {syncState === 'error' && `⚠ ${T.syncErr} • ${user.email}`}
                {syncState === 'local' && user.email}
              </span>
            </div>
          )}
        </header>

        <section className="hk-hero">
          <div className="hk-balance">
            <p className="lbl">{T.balance}</p>
            <div className="big"><CountUp value={currentBalance} format={fmt2} /> ₺</div>
          </div>
          <div className="hk-side">
            <div className="hk-stat in">
              <p className="lbl"><TrendingUp /> {T.monthIn}</p>
              <b><CountUp value={monthlyIncome} format={fmt} /> ₺</b>
            </div>
            <div className="hk-stat out">
              <p className="lbl"><TrendingDown /> {T.monthOut}</p>
              <b><CountUp value={monthlyExpense} format={fmt} /> ₺</b>
            </div>
          </div>
        </section>

        <section>
          <div className="hk-sumhead">
            <h2>{T.summary}</h2>
            <Pick
              className="hk-select"
              label={T.summary}
              value={selectedMonth}
              onChange={setSelectedMonth}
              options={monthOptions.map((m) => ({ value: m, label: monthLabel(m) }))}
            />
          </div>

          <div className="hk-grid">
            <div className="hk-panel">
              <h3>{T.byCat}</h3>
              {categoryExpenses.length === 0 ? (
                <p className="hk-empty">{T.noSpend}</p>
              ) : (
                <>
                  <div className="hk-stack">
                    {categoryExpenses.map(([cat, val]) => (
                      <i key={cat} style={{ flex: val, background: colorOf(cat) }} title={catLabel(cat)} />
                    ))}
                  </div>
                  {categoryExpenses.map(([cat, val]) => (
                    <div className="hk-cat" key={cat} style={catVars(cat)}>
                      <div className="hk-cat-top">
                        <span><em>{iconOf(cat)}</em> {catLabel(cat)}</span>
                        <span>{fmt(val)} ₺</span>
                      </div>
                      <div className="hk-bar"><i style={{ width: `${Math.max((val / monthlyExpense) * 100, 1)}%` }} /></div>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="hk-panel">
              <h3>{T.daily}</h3>
              <div className="hk-chart">
                <Bar data={chartData} options={chartOptions} />
                {monthlyExpense === 0 && <p className="hk-chart-empty">{T.noSpend}</p>}
              </div>
            </div>
          </div>
        </section>

        <section>
          <div className="hk-sumhead">
            <h2>{T.people}</h2>
            <button type="button" className="hk-people-add" onClick={() => openPersonEditor(null)}><UserPlus /> {T.addPerson}</button>
          </div>
          {people.length === 0 ? (
            <div className="hk-people-empty">
              <span className="hk-person-av">👤</span>
              <span>{T.peopleEmpty}</span>
            </div>
          ) : (
            <div className="hk-people">
              {peopleStats.map(({ p, recs, total, month, byBranch }) => {
                const open = openPerson === p.id;
                return (
                  <div className="hk-person" key={p.id}>
                    <div className="hk-person-top">
                      <span className="hk-person-av">{p.name.trim().charAt(0).toLocaleUpperCase('tr')}</span>
                      <div className="hk-person-name">
                        <b>{p.name}</b>
                        <small>{T.thisMonth}: <strong>{fmt(month)} ₺</strong> · {T.total}: <strong>{fmt(total)} ₺</strong></small>
                      </div>
                      <button className="hk-icon-btn" onClick={() => openPersonEditor(p)} aria-label={T.edit}><Pencil /></button>
                      <button className="hk-icon-btn del" onClick={() => deletePerson(p)} aria-label={T.del}><Trash2 /></button>
                    </div>
                    {(p.branches.length > 0 || Object.keys(byBranch).length > 0) && (
                      <div className="hk-person-br">
                        {[...new Set([...p.branches, ...Object.keys(byBranch)])].map((b) => (
                          <span key={b} style={catVars(b)}>{iconOf(b, 'gelir')} {catLabel(b)}{byBranch[b] ? ` · ${fmt(byBranch[b])} ₺` : ''}</span>
                        ))}
                      </div>
                    )}
                    <button type="button" className={`hk-person-tog ${open ? 'open' : ''}`} onClick={() => setOpenPerson(open ? null : p.id)}>
                      {recs.length} {lang === 'en' ? 'records' : 'kayıt'} <ChevronDown />
                    </button>
                    {open && (
                      <div className="hk-person-recs">
                        {recs.length === 0 && <p className="hk-empty">{T.noPersonRec}</p>}
                        {recs.map((t) => (
                          <div className="hk-person-rec" key={t.id}>
                            <span>{trDate(t.date)} · <em>{catLabel(t.category)}</em>{t.description ? ` · ${t.description}` : ''}</span>
                            <b>+{fmt(t.amount)} ₺</b>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section>
          {grouped.length === 0 && (
            <div className="hk-none">
              <span className="hk-none-ico"><Wallet /></span>
              <b>{T.noRec}</b>
              <p>{T.startMonth(monthLabel(selectedMonth))}</p>
              <button type="button" onClick={openNew}><Plus /> {T.addFirst}</button>
            </div>
          )}
          {grouped.map((g) => (
            <div key={g.date}>
              <p className="hk-date">{trDate(g.date)} <small>{dayName(g.date)}</small></p>
              <div className="hk-list">
                {g.items.map((item) => {
                  const income = item.type === 'gelir';
                  return (
                    <div className="hk-item" key={item.id} style={catVars(item.category)}>
                      <div className="hk-item-l">
                        <span className="hk-ico">{iconOf(item.category, item.type)}</span>
                        <div className="hk-item-t">
                          <b>{item.description || catLabel(item.category)}</b>
                          <span className="hk-item-tags">
                            <small>{catLabel(item.category)}</small>
                            {income && senderName(item) && <small className="from">👤 {T.fromChip(senderName(item))}</small>}
                          </span>
                        </div>
                      </div>
                      <div className="hk-item-r">
                        <span className={`hk-amt ${income ? 'in' : 'out'}`}>{income ? '+' : '-'}{fmt(item.amount)} ₺</span>
                        <button className="hk-icon-btn" onClick={() => handleEdit(item)} aria-label={T.edit}><Pencil /></button>
                        <button className="hk-icon-btn del" onClick={() => handleDelete(item)} aria-label={T.del}><Trash2 /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <footer className="hk-foot">
          {user ? (
            <button className="hk-fbtn" onClick={handleLogout}><Cloud /> {T.logout}</button>
          ) : (
            <button className="hk-fbtn" onClick={handleLogin}><Cloud /> {T.login}</button>
          )}
          <button className="hk-fbtn" onClick={exportBackup}><Download /> {T.exp}</button>
          <button className="hk-fbtn" onClick={() => fileRef.current?.click()}><Upload /> {T.imp}</button>
          <input ref={fileRef} className="hk-file" type="file" accept=".json,application/json" onChange={importBackup} />
          <button className="hk-fbtn" onClick={handleSetInitialBalance}><CircleDot /> {T.initBal}</button>
        </footer>

        <button className={`hk-fab ${undo ? 'lift' : ''}`} onClick={openNew} aria-label={T.newRec}><Plus /></button>

        {undo && (
          <div className={`hk-toast ${undo.snapshot ? 'long' : ''}`} role="status" key={undo.key}>
            <span><b>{undo.icon || '🗑️'} {undo.title}</b>{undo.sub && <small>{undo.sub}</small>}</span>
            <button type="button" onClick={undoDelete}>{T.undo}</button>
          </div>
        )}

        {isModalOpen && (
          <div className="hk-overlay" onClick={closeModal}>
            <div className="hk-modal" onClick={(e) => e.stopPropagation()}>
              <h3>{editingId ? T.editRec : T.newRecT}</h3>
              <form className="hk-form" onSubmit={handleSubmit}>
                <div className="hk-two">
                  <button type="button" className={`hk-type ${type === 'gider' ? 'on-out' : ''}`} onClick={() => { setType('gider'); setPersonId(''); setCategory(CATEGORIES.gider[0].name); }}>{T.expense}</button>
                  <button type="button" className={`hk-type ${type === 'gelir' ? 'on-in' : ''}`} onClick={() => { setType('gelir'); setCategory(firstReason(personOf(personId))); }}>{T.income}</button>
                </div>

                <label className="hk-label">
                  <span>{T.amount}</span>
                  <input className="hk-input" type="number" inputMode="decimal" step="0.01" min="0" required autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
                </label>

                {type === 'gelir' && (
                  <div className="hk-label">
                    <span>{T.from}</span>
                    <Pick
                      inline
                      className="hk-input"
                      label={T.from}
                      value={personId}
                      onChange={(v) => {
                        if (v === '__new') { openPersonEditor(null, true); return; }
                        setPersonId(v);
                        setCategory(firstReason(personOf(v)));
                      }}
                      options={[
                        { value: '', label: T.noPerson },
                        ...people.map((x) => ({ value: x.id, label: `👤 ${x.name}` })),
                        { value: '__new', label: `➕ ${T.addPerson}…` },
                      ]}
                    />
                  </div>
                )}

                <div className="hk-label">
                  <span>{type === 'gelir' ? T.incomeCat : T.category}</span>
                  <Pick
                    inline
                    className="hk-input"
                    label={type === 'gelir' ? T.incomeCat : T.category}
                    value={category}
                    onChange={(v) => (v === '__newbranch' ? addBranchFromForm() : setCategory(v))}
                    options={[
                      ...reasonOptions.map((c, i) => ({ value: c.name, label: `${c.icon} ${catLabel(c.name)}`, sep: i > 0 && reasonOptions[i - 1].own && !c.own })),
                      ...(selPerson ? [{ value: '__newbranch', label: `➕ ${T.newBranch}…` }] : []),
                    ]}
                  />
                </div>

                <label className="hk-label">
                  <span>{T.date}</span>
                  <input className="hk-input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
                </label>

                <label className="hk-label">
                  <span>{T.desc}</span>
                  <input className="hk-input" type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder={T.optional} />
                </label>

                <div className="hk-two">
                  <button type="button" className="hk-cancel" onClick={closeModal}>{T.cancel}</button>
                  <button type="submit" className="hk-save">{T.save}</button>
                </div>
              </form>
            </div>
          </div>
        )}
        {pEdit && (
          <div className="hk-overlay top" onClick={() => setPEdit(null)}>
            <div className="hk-modal" onClick={(e) => e.stopPropagation()}>
              <h3>{pEdit.id ? T.editPerson : T.newPerson}</h3>
              <div className="hk-form">
                <label className="hk-label">
                  <span>{T.pName}</span>
                  <input className="hk-input" autoFocus value={pEdit.name} onChange={(e) => setPEdit({ ...pEdit, name: e.target.value })} placeholder={T.pNamePh} />
                </label>
                <div className="hk-label">
                  <span>{T.branches}</span>
                  <div className="hk-form" style={{ gap: 8 }}>
                    {pEdit.rows.map((r, i) => (
                      <div className="hk-brow" key={i}>
                        <input
                          className="hk-input"
                          value={r.name}
                          onChange={(e) => setPEdit({ ...pEdit, rows: pEdit.rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
                        />
                        <button type="button" className="hk-brow-x" aria-label={T.removeBranch} onClick={() => setPEdit({ ...pEdit, rows: pEdit.rows.filter((_, j) => j !== i) })}><X /></button>
                      </div>
                    ))}
                    <div className="hk-brow">
                      <input
                        className="hk-input"
                        value={pEdit.add}
                        placeholder={T.branchPh}
                        onChange={(e) => setPEdit({ ...pEdit, add: e.target.value })}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addBranch(); } }}
                      />
                      <button type="button" className="hk-brow-add" onClick={() => addBranch()}>{T.addBtn}</button>
                    </div>
                    <div className="hk-quick">
                      {T.quick}
                      {CATEGORIES.gelir.filter((c) => !pEdit.rows.some((r) => r.name.trim() === c.name)).map((c) => (
                        <button type="button" key={c.name} onClick={() => addBranch(c.name)}>{c.icon} {catLabel(c.name)}</button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="hk-two">
                  <button type="button" className="hk-cancel" onClick={() => setPEdit(null)}>{T.cancel}</button>
                  <button type="button" className="hk-save" onClick={savePerson}>{T.save}</button>
                </div>
              </div>
            </div>
          </div>
        )}
        {dlg && (
          <div className="hk-overlay top" onClick={() => closeDlg(dlg.kind === 'confirm' ? false : dlg.kind === 'prompt' || dlg.kind === 'choice' ? null : undefined)}>
            <div className="hk-modal" onClick={(e) => e.stopPropagation()}>
              <p className="hk-dlg-msg">{dlg.message}</p>
              {dlg.kind === 'prompt' && (
                <input
                  className="hk-input"
                  autoFocus
                  value={dlg.value}
                  onChange={(e) => setDlg({ ...dlg, value: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && closeDlg(dlg.value)}
                  style={{ marginBottom: 14 }}
                />
              )}
              {dlg.kind === 'choice' ? (
                <div className="hk-choices">
                  {dlg.choices.map((c, i) => (
                    <button key={c.value} className={c.cls || 'hk-cancel'} onClick={() => closeDlg(c.value)} autoFocus={i === 0}>{c.label}</button>
                  ))}
                  <button className="hk-cancel" onClick={() => closeDlg(null)}>{T.cancel}</button>
                </div>
              ) : dlg.kind === 'alert' ? (
                <button className="hk-save" style={{ width: '100%' }} onClick={() => closeDlg()} autoFocus>{T.ok}</button>
              ) : (
                <div className="hk-two">
                  <button className="hk-cancel" onClick={() => closeDlg(dlg.kind === 'confirm' ? false : null)}>{T.cancel}</button>
                  <button className="hk-save" onClick={() => closeDlg(dlg.kind === 'confirm' ? true : dlg.value)} autoFocus={dlg.kind === 'confirm'}>{T.ok}</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
