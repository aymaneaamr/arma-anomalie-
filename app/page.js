"use client";

import { useState, useEffect } from "react";
import { db } from "../firebase";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
} from "firebase/firestore";
import * as XLSX from "xlsx";

const getTodayDate = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export default function Home() {
  const [camions, setCamions] = useState([]);
  const [editId, setEditId] = useState(null);
  const [filtreChauffeurAnomalie, setFiltreChauffeurAnomalie] = useState("TOUS");
  const [chargement, setChargement] = useState(true);
  const [importEnCours, setImportEnCours] = useState(false);

  const [formData, setFormData] = useState({
    camion: "",
    typeEngin: "14T",
    site: "",
    chauffeur: "",
    service: "",
    ref: "8",
    voyages: 1,
    tonnage: "",
    premierVoyage: getTodayDate(),
    statut: "Bien",
  });

  useEffect(() => {
    const q = query(collection(db, "camions"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setCamions(data);
      setChargement(false);
    });
    return () => unsubscribe();
  }, []);

  const handleTypeEnginChange = (nouveauType) => {
    setFormData((prev) => ({
      ...prev,
      typeEngin: nouveauType,
      ref: nouveauType === "14T" ? "8" : "11",
    }));
  };

  const verifierAnomalie = (typeEngin, tonnage) => {
    const t = parseFloat(tonnage);
    if (isNaN(t)) return { niveau: "Normal", message: "" };
    if (typeEngin === "14T") {
      if (t < 5) return { niveau: "GRAVE", message: "Anomalie Grave (< 5T pour 14T)" };
      if (t < 8) return { niveau: "ANOMALIE", message: "Anomalie (< 8T pour 14T)" };
    } else if (typeEngin === "18T") {
      if (t < 7) return { niveau: "GRAVE", message: "Anomalie Grave (< 7T pour 18T)" };
      if (t < 11) return { niveau: "ANOMALIE", message: "Anomalie (< 11T pour 18T)" };
    }
    return { niveau: "Normal", message: "Bien" };
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "Non renseignée";
    const parts = dateStr.split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    return dateStr;
  };

  // 📥 IMPORT EXCEL
  const handleImportExcel = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImportEnCours(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);

      // On cherche d'abord la feuille "Bilan Tonnage", sinon la 1ère feuille
      const sheetName = workbook.SheetNames.includes("Bilan Tonnage")
        ? "Bilan Tonnage"
        : workbook.SheetNames[0];

      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      // Trouver la ligne d'en-tête contenant "Camion" et "Tonnage"
      let headerRowIndex = -1;
      for (let i = 0; i < rows.length; i++) {
        const rowStr = rows[i].join(" ").toLowerCase();
        if (rowStr.includes("camion") && rowStr.includes("tonnage")) {
          headerRowIndex = i;
          break;
        }
      }
      if (headerRowIndex === -1) {
        alert("Impossible de trouver l'en-tête du tableau dans le fichier Excel.");
        setImportEnCours(false);
        return;
      }

      const headers = rows[headerRowIndex].map((h) => String(h || "").trim().toLowerCase());

      const colCamion = headers.findIndex((h) => h.includes("camion"));
      const colType = headers.findIndex((h) => h.includes("type"));
      const colSite = headers.findIndex((h) => h.includes("site"));
      const colChauffeur = headers.findIndex((h) => h.includes("chauffeur"));
      const colService = headers.findIndex((h) => h.includes("service"));
      const colRef = headers.findIndex((h) => h.includes("réf") || h.includes("ref"));
      const colVoyages = headers.findIndex((h) => h.includes("voyage"));
      const colTonnage = headers.findIndex((h) => h.includes("tonnage"));

      let compteur = 0;

      for (let i = headerRowIndex + 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || row.length === 0) continue;

        const nomCamion = colCamion !== -1 ? String(row[colCamion] || "").trim() : "";
        if (!nomCamion || nomCamion.toLowerCase() === "total") continue;

        const tonnageVal = colTonnage !== -1 ? parseFloat(String(row[colTonnage]).replace(",", ".")) : NaN;
        if (isNaN(tonnageVal)) continue;

        let typeEngin = colType !== -1 ? String(row[colType] || "").trim() : "";
        if (!typeEngin || (typeEngin !== "14T" && typeEngin !== "18T")) {
          // Si absent dans l'Excel, déduction automatique selon le tonnage
          typeEngin = tonnageVal >= 11 ? "18T" : "14T";
        }

        const chauffeur = colChauffeur !== -1 ? String(row[colChauffeur] || "").trim() : "";
        const site = colSite !== -1 ? String(row[colSite] || "").trim() : "";
        const service = colService !== -1 ? String(row[colService] || "").trim() : "";
        const ref = colRef !== -1 && row[colRef] ? String(row[colRef]).trim() : (typeEngin === "18T" ? "11" : "8");
        const voyages = colVoyages !== -1 && row[colVoyages] ? parseInt(row[colVoyages]) || 1 : 1;

        const evaluation = verifierAnomalie(typeEngin, tonnageVal);

        const enregistrement = {
          camion: nomCamion,
          typeEngin,
          site,
          chauffeur,
          service,
          ref,
          voyages,
          tonnage: tonnageVal,
          premierVoyage: getTodayDate(),
          statut: evaluation.niveau === "Normal" ? "Bien" : `⚠️ ${evaluation.niveau}`,
          niveauAlerte: evaluation.niveau,
          messageAlerte: evaluation.message,
          createdAt: new Date().toISOString(),
        };

        await addDoc(collection(db, "camions"), enregistrement);
        compteur++;
      }

      alert(`✅ ${compteur} ligne(s) importée(s) avec succès depuis Excel !`);
    } catch (err) {
      console.error(err);
      alert("Erreur lors de la lecture du fichier Excel : " + err.message);
    } finally {
      setImportEnCours(false);
      e.target.value = null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.camion || !formData.tonnage) return;
    const evaluation = verifierAnomalie(formData.typeEngin, formData.tonnage);
    const enregistrement = {
      ...formData,
      tonnage: parseFloat(formData.tonnage),
      voyages: parseInt(formData.voyages),
      statut: evaluation.niveau === "Normal" ? "Bien" : `⚠️ ${evaluation.niveau}`,
      niveauAlerte: evaluation.niveau,
      messageAlerte: evaluation.message,
      createdAt: new Date().toISOString(),
    };
    if (editId) {
      await updateDoc(doc(db, "camions", editId), enregistrement);
      setEditId(null);
    } else {
      await addDoc(collection(db, "camions"), enregistrement);
    }
    resetForm();
  };

  const resetForm = () => {
    setEditId(null);
    setFormData({
      camion: "",
      typeEngin: "14T",
      site: "",
      chauffeur: "",
      service: "",
      ref: "8",
      voyages: 1,
      tonnage: "",
      premierVoyage: getTodayDate(),
      statut: "Bien",
    });
  };

  const handleEdit = (c) => {
    setEditId(c.id);
    setFormData({
      camion: c.camion,
      typeEngin: c.typeEngin,
      site: c.site || "",
      chauffeur: c.chauffeur || "",
      service: c.service || "",
      ref: c.ref || (c.typeEngin === "14T" ? "8" : "11"),
      voyages: c.voyages || 1,
      tonnage: c.tonnage,
      premierVoyage: c.premierVoyage || getTodayDate(),
      statut: "Bien",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!confirm("Voulez-vous vraiment supprimer cet enregistrement ?")) return;
    await deleteDoc(doc(db, "camions", id));
    if (editId === id) resetForm();
  };

  const supprimerTout = async () => {
    if (!confirm("Voulez-vous vraiment effacer TOUTES les données pour tout le monde ?")) return;
    for (const c of camions) await deleteDoc(doc(db, "camions", c.id));
    resetForm();
  };

  const chauffeursDuTableau = Array.from(
    new Set(
      camions
        .map((c) => (c.chauffeur ? c.chauffeur.trim() : ""))
        .filter((nom) => nom !== "" && nom.toUpperCase() !== "N/A")
    )
  );

  const anomalies = camions.filter(
    (c) => c.niveauAlerte === "GRAVE" || c.niveauAlerte === "ANOMALIE"
  );

  const anomaliesFiltrees =
    filtreChauffeurAnomalie === "TOUS"
      ? anomalies
      : anomalies.filter(
          (a) => a.chauffeur && a.chauffeur.trim() === filtreChauffeurAnomalie
        );

  const totalTonnage = camions.reduce((acc, c) => acc + (c.tonnage || 0), 0);
  const totalVoyages = camions.reduce((acc, c) => acc + (c.voyages || 0), 0);

  if (chargement) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600 font-bold">
        Chargement des données...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      <header className="bg-[#0f172a] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🚛</span>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Gestion Tonnage</h1>
              <p className="text-xs text-slate-400">Collecte de déchets & suivi des camions</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Bouton Import Excel */}
            <label className={`cursor-pointer px-4 py-2 rounded-lg text-sm font-bold transition shadow flex items-center gap-2 ${
              importEnCours ? "bg-slate-600" : "bg-emerald-600 hover:bg-emerald-700"
            }`}>
              <span>📥 {importEnCours ? "Importation..." : "Importer Excel"}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportExcel}
                disabled={importEnCours}
                className="hidden"
              />
            </label>

            <button
              onClick={supprimerTout}
              className="bg-red-500/90 hover:bg-red-600 px-4 py-2 rounded-lg text-sm font-medium transition shadow"
            >
              🗑 Réinitialiser
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Enregistrements</p>
              <p className="text-2xl font-bold text-slate-800">{camions.length}</p>
            </div>
            <div className="bg-blue-100 text-blue-600 p-3 rounded-lg text-xl">📋</div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Tonnage total</p>
              <p className="text-2xl font-bold text-emerald-600">{totalTonnage.toFixed(2)} T</p>
            </div>
            <div className="bg-emerald-100 text-emerald-600 p-3 rounded-lg text-xl">⚖️</div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">Voyages totaux</p>
              <p className="text-2xl font-bold text-indigo-600">{totalVoyages}</p>
            </div>
            <div className="bg-indigo-100 text-indigo-600 p-3 rounded-lg text-xl">🛣️</div>
          </div>
          <div className="bg-white p-5 rounded-xl shadow-sm border border-red-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-red-400">Anomalies</p>
              <p className="text-2xl font-bold text-red-600">{anomalies.length}</p>
            </div>
            <div className="bg-red-100 text-red-600 p-3 rounded-lg text-xl">🚨</div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className={`bg-white p-6 rounded-xl shadow-sm border ${
            editId ? "border-blue-400 ring-2 ring-blue-100" : "border-slate-200"
          }`}
        >
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-slate-700 flex items-center gap-2">
              {editId ? "✏️ Modifier l'enregistrement" : "➕ Nouvelle entrée"}
            </h2>
            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-lg font-semibold"
              >
                Annuler
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Camion *</label>
              <input
                type="text"
                placeholder="ex: CAM-01"
                required
                value={formData.camion}
                onChange={(e) => setFormData({ ...formData, camion: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Type d'engin *</label>
              <select
                value={formData.typeEngin}
                onChange={(e) => handleTypeEnginChange(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-semibold"
              >
                <option value="14T">Camion 14T</option>
                <option value="18T">Camion 18T</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Site</label>
              <input
                type="text"
                placeholder="Site de collecte"
                value={formData.site}
                onChange={(e) => setFormData({ ...formData, site: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Chauffeur</label>
              <input
                type="text"
                placeholder="Nom du chauffeur"
                value={formData.chauffeur}
                onChange={(e) => setFormData({ ...formData, chauffeur: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Service</label>
              <input
                type="text"
                placeholder="Service"
                value={formData.service}
                onChange={(e) => setFormData({ ...formData, service: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Réf (T/voyage)</label>
              <input
                type="text"
                placeholder="Référence"
                value={formData.ref}
                onChange={(e) => setFormData({ ...formData, ref: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">Voyages</label>
              <input
                type="number"
                min="1"
                value={formData.voyages}
                onChange={(e) => setFormData({ ...formData, voyages: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-blue-600 mb-1">Tonnage réel (T) *</label>
              <input
                type="number"
                step="0.1"
                placeholder="ex: 12.5"
                required
                value={formData.tonnage}
                onChange={(e) => setFormData({ ...formData, tonnage: e.target.value })}
                className="w-full border-2 border-blue-500 rounded-lg p-2.5 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">1er voyage</label>
              <input
                type="date"
                value={formData.premierVoyage}
                onChange={(e) => setFormData({ ...formData, premierVoyage: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className={`w-full ${
                  editId ? "bg-emerald-600 hover:bg-emerald-700" : "bg-blue-600 hover:bg-blue-700"
                } text-white font-bold py-2.5 px-4 rounded-lg text-sm transition shadow-md`}
              >
                {editId ? "Mettre à jour" : "Enregistrer"}
              </button>
            </div>
          </div>
        </form>

        <div className="bg-red-50 border border-red-200 rounded-xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-4 pb-3 border-b border-red-200">
            <h2 className="text-red-700 font-bold text-lg flex items-center gap-2">
              🚨 Alertes Anomalies Détectées ({anomaliesFiltrees.length})
            </h2>
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-red-300 shadow-sm">
              <span className="text-xs font-bold text-red-700 uppercase">👤 Filtrer par chauffeur :</span>
              <select
                value={filtreChauffeurAnomalie}
                onChange={(e) => setFiltreChauffeurAnomalie(e.target.value)}
                className="bg-red-50 text-red-900 text-sm font-bold rounded px-2 py-1 cursor-pointer"
              >
                <option value="TOUS">-- Tous les chauffeurs ({chauffeursDuTableau.length}) --</option>
                {chauffeursDuTableau.map((nom, index) => (
                  <option key={index} value={nom}>
                    {nom}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {anomalies.length === 0 ? (
            <p className="text-sm text-slate-500 italic">Aucune anomalie détectée pour le moment.</p>
          ) : anomaliesFiltrees.length === 0 ? (
            <p className="text-sm text-emerald-700 font-semibold bg-emerald-50 p-3 rounded-lg border border-emerald-200">
              ✅ Aucune anomalie pour le chauffeur « {filtreChauffeurAnomalie} ».
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
              {anomaliesFiltrees.map((a) => (
                <div
                  key={a.id}
                  className={`p-4 rounded-lg border flex justify-between items-center shadow-sm ${
                    a.niveauAlerte === "GRAVE"
                      ? "bg-red-100 border-red-300 text-red-900"
                      : "bg-orange-100 border-orange-300 text-orange-900"
                  }`}
                >
                  <div>
                    <p className="font-bold text-sm">
                      {a.camion} ({a.typeEngin}) — {a.chauffeur || "N/A"}
                    </p>
                    <p className="text-xs font-medium mt-1">{a.messageAlerte}</p>
                    <p className="text-xs mt-1 opacity-90">
                      ⚖️ Mesuré : <strong>{a.tonnage} T</strong>
                    </p>
                    <p className="text-xs mt-0.5 opacity-90">
                      📅 Date : <strong>{formatDate(a.premierVoyage)}</strong>
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      a.niveauAlerte === "GRAVE"
                        ? "bg-red-600 text-white"
                        : "bg-orange-500 text-white"
                    }`}
                  >
                    {a.niveauAlerte}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-700">📊 Registre des tonnages</h2>
            <span className="text-xs text-slate-400">{camions.length} entrée(s)</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0f172a] text-slate-200 text-xs uppercase tracking-wider">
                  <th className="px-4 py-3">Camion</th>
                  <th className="px-4 py-3">Type d'engin</th>
                  <th className="px-4 py-3">Site</th>
                  <th className="px-4 py-3">Chauffeur</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Réf (T/voyage)</th>
                  <th className="px-4 py-3">Voyages</th>
                  <th className="px-4 py-3">Tonnage réel (T)</th>
                  <th className="px-4 py-3">1er voyage</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {camions.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="px-6 py-10 text-center text-slate-400">
                      Aucune donnée enregistrée pour le moment.
                    </td>
                  </tr>
                ) : (
                  camions.map((c) => (
                    <tr
                      key={c.id}
                      className={`transition ${
                        c.niveauAlerte === "GRAVE"
                          ? "bg-red-50 hover:bg-red-100"
                          : c.niveauAlerte === "ANOMALIE"
                          ? "bg-orange-50 hover:bg-orange-100"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="px-4 py-3 font-bold text-slate-800">{c.camion}</td>
                      <td className="px-4 py-3">{c.typeEngin}</td>
                      <td className="px-4 py-3">{c.site}</td>
                      <td className="px-4 py-3">{c.chauffeur}</td>
                      <td className="px-4 py-3">{c.service}</td>
                      <td className="px-4 py-3">{c.ref}</td>
                      <td className="px-4 py-3">{c.voyages}</td>
                      <td className="px-4 py-3 font-bold">{c.tonnage} T</td>
                      <td className="px-4 py-3">{formatDate(c.premierVoyage)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                            c.niveauAlerte === "GRAVE"
                              ? "bg-red-600 text-white"
                              : c.niveauAlerte === "ANOMALIE"
                              ? "bg-orange-500 text-white"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {c.niveauAlerte === "Normal" ? "Bien" : c.statut}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          onClick={() => handleEdit(c)}
                          className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-2.5 py-1 rounded-md text-xs font-bold transition"
                        >
                          ✏️ Modifier
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="bg-red-100 hover:bg-red-200 text-red-700 px-2.5 py-1 rounded-md text-xs font-bold transition"
                        >
                          🗑️ Supprimer
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
