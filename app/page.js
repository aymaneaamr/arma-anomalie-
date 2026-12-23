"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [camions, setCamions] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [editId, setEditId] = useState(null); // ID de l'élément en cours de modification
  const [filtreChauffeurAnomalie, setFiltreChauffeurAnomalie] = useState("TOUS");

  const [formData, setFormData] = useState({
    camion: "",
    typeEngin: "14T",
    site: "",
    chauffeur: "",
    service: "",
    ref: "",
    voyages: 1,
    tonnage: "",
    premierVoyage: "",
    statut: "En cours",
  });

  useEffect(() => {
    const savedCamions = localStorage.getItem("camions_data");
    const savedAnomalies = localStorage.getItem("anomalies_data");
    if (savedCamions) setCamions(JSON.parse(savedCamions));
    if (savedAnomalies) setAnomalies(JSON.parse(savedAnomalies));
  }, []);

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
    return { niveau: "Normal", message: "Conforme" };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.camion || !formData.tonnage) return;

    const evaluation = verifierAnomalie(formData.typeEngin, formData.tonnage);

    const enregistrement = {
      ...formData,
      id: editId ? editId : Date.now(),
      tonnage: parseFloat(formData.tonnage),
      voyages: parseInt(formData.voyages),
      statut:
        evaluation.niveau === "Normal"
          ? formData.statut === "En cours" || formData.statut === "Terminé"
            ? formData.statut
            : "En cours"
          : `⚠️ ${evaluation.niveau}`,
      niveauAlerte: evaluation.niveau,
      messageAlerte: evaluation.message,
    };

    let nouveauxCamions;
    if (editId) {
      // Mode modification
      nouveauxCamions = camions.map((c) => (c.id === editId ? enregistrement : c));
      setEditId(null);
    } else {
      // Mode ajout
      nouveauxCamions = [enregistrement, ...camions];
    }

    setCamions(nouveauxCamions);
    localStorage.setItem("camions_data", JSON.stringify(nouveauxCamions));

    // Recalculer la liste des anomalies à partir de tous les camions
    const listeAnomalies = nouveauxCamions.filter(
      (c) => c.niveauAlerte === "GRAVE" || c.niveauAlerte === "ANOMALIE"
    );
    setAnomalies(listeAnomalies);
    localStorage.setItem("anomalies_data", JSON.stringify(listeAnomalies));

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
      ref: "",
      voyages: 1,
      tonnage: "",
      premierVoyage: "",
      statut: "En cours",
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
      ref: c.ref || "",
      voyages: c.voyages || 1,
      tonnage: c.tonnage,
      premierVoyage: c.premierVoyage || "",
      statut: c.niveauAlerte === "Normal" ? c.statut : "En cours",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id) => {
    if (!confirm("Voulez-vous vraiment supprimer cet enregistrement ?")) return;
    const nouveauxCamions = camions.filter((c) => c.id !== id);
    setCamions(nouveauxCamions);
    localStorage.setItem("camions_data", JSON.stringify(nouveauxCamions));

    const listeAnomalies = nouveauxCamions.filter(
      (c) => c.niveauAlerte === "GRAVE" || c.niveauAlerte === "ANOMALIE"
    );
    setAnomalies(listeAnomalies);
    localStorage.setItem("anomalies_data", JSON.stringify(listeAnomalies));

    if (editId === id) resetForm();
  };

  const supprimerTout = () => {
    if (confirm("Voulez-vous vraiment effacer toutes les données ?")) {
      setCamions([]);
      setAnomalies([]);
      resetForm();
      localStorage.clear();
    }
  };

  // Liste unique des chauffeurs ayant des anomalies
  const chauffeursAnomalies = Array.from(
    new Set(anomalies.map((a) => (a.chauffeur && a.chauffeur.trim() !== "" ? a.chauffeur : "N/A")))
  );

  // Filtrer les anomalies par chauffeur sélectionné
  const anomaliesFiltrees =
    filtreChauffeurAnomalie === "TOUS"
      ? anomalies
      : anomalies.filter((a) =>
          filtreChauffeurAnomalie === "N/A"
            ? !a.chauffeur || a.chauffeur.trim() === ""
            : a.chauffeur === filtreChauffeurAnomalie
        );

  const totalTonnage = camions.reduce((acc, c) => acc + (c.tonnage || 0), 0);
  const totalVoyages = camions.reduce((acc, c) => acc + (c.voyages || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      {/* Barre de navigation */}
      <header className="bg-[#0f172a] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="text-3xl">🚛</span>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Gestion Tonnage
              </h1>
              <p className="text-xs text-slate-400">
                Collecte de déchets & suivi des camions
              </p>
            </div>
          </div>
          <button
            onClick={supprimerTout}
            className="bg-red-500/90 hover:bg-red-600 px-4 py-2 rounded-lg text-sm font-medium transition shadow"
          >
            🗑 Réinitialiser
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        {/* Cartes de statistiques */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">
                Enregistrements
              </p>
              <p className="text-2xl font-bold text-slate-800">{camions.length}</p>
            </div>
            <div className="bg-blue-100 text-blue-600 p-3 rounded-lg text-xl">📋</div>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">
                Tonnage total
              </p>
              <p className="text-2xl font-bold text-emerald-600">
                {totalTonnage.toFixed(1)} T
              </p>
            </div>
            <div className="bg-emerald-100 text-emerald-600 p-3 rounded-lg text-xl">⚖️</div>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-slate-400">
                Voyages totaux
              </p>
              <p className="text-2xl font-bold text-indigo-600">{totalVoyages}</p>
            </div>
            <div className="bg-indigo-100 text-indigo-600 p-3 rounded-lg text-xl">🛣️</div>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm border border-red-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-red-400">
                Anomalies
              </p>
              <p className="text-2xl font-bold text-red-600">{anomalies.length}</p>
            </div>
            <div className="bg-red-100 text-red-600 p-3 rounded-lg text-xl">🚨</div>
          </div>
        </div>

        {/* Formulaire de saisie / modification */}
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
                Annuler la modification
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Camion *
              </label>
              <input
                type="text"
                placeholder="ex: CAM-01"
                required
                value={formData.camion}
                onChange={(e) => setFormData({ ...formData, camion: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Type d'engin *
              </label>
              <select
                value={formData.typeEngin}
                onChange={(e) =>
                  setFormData({ ...formData, typeEngin: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm font-semibold focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                <option value="14T">Camion 14T</option>
                <option value="18T">Camion 18T</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Site
              </label>
              <input
                type="text"
                placeholder="Site de collecte"
                value={formData.site}
                onChange={(e) => setFormData({ ...formData, site: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Chauffeur
              </label>
              <input
                type="text"
                placeholder="Nom du chauffeur"
                value={formData.chauffeur}
                onChange={(e) =>
                  setFormData({ ...formData, chauffeur: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Service
              </label>
              <input
                type="text"
                placeholder="Service"
                value={formData.service}
                onChange={(e) =>
                  setFormData({ ...formData, service: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Réf (T/voyage)
              </label>
              <input
                type="text"
                placeholder="Référence"
                value={formData.ref}
                onChange={(e) => setFormData({ ...formData, ref: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Voyages
              </label>
              <input
                type="number"
                min="1"
                value={formData.voyages}
                onChange={(e) =>
                  setFormData({ ...formData, voyages: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-blue-600 mb-1">
                Tonnage réel (T) *
              </label>
              <input
                type="number"
                step="0.1"
                placeholder="ex: 12.5"
                required
                value={formData.tonnage}
                onChange={(e) =>
                  setFormData({ ...formData, tonnage: e.target.value })
                }
                className="w-full border-2 border-blue-500 rounded-lg p-2.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                1er voyage
              </label>
              <input
                type="date"
                value={formData.premierVoyage}
                onChange={(e) =>
                  setFormData({ ...formData, premierVoyage: e.target.value })
                }
                className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                className={`w-full ${
                  editId
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-blue-600 hover:bg-blue-700"
                } text-white font-bold py-2.5 px-4 rounded-lg text-sm transition shadow-md`}
              >
                {editId ? "Mettre à jour" : "Enregistrer"}
              </button>
            </div>
          </div>
        </form>

        {/* Alertes Anomalies avec filtre par chauffeur */}
        {anomalies.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4">
              <h2 className="text-red-700 font-bold text-lg flex items-center gap-2">
                🚨 Alertes Anomalies ({anomaliesFiltrees.length} / {anomalies.length})
              </h2>

              {/* Filtre chauffeur */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-red-800">
                  Filtrer par chauffeur :
                </label>
                <select
                  value={filtreChauffeurAnomalie}
                  onChange={(e) => setFiltreChauffeurAnomalie(e.target.value)}
                  className="border border-red-300 bg-white text-red-900 text-sm rounded-lg px-3 py-1.5 font-semibold focus:outline-none focus:ring-2 focus:ring-red-400"
                >
                  <option value="TOUS">Tous les chauffeurs</option>
                  {chauffeursAnomalies.map((ch, idx) => (
                    <option key={idx} value={ch}>
                      {ch}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {anomaliesFiltrees.length === 0 ? (
              <p className="text-sm text-red-600 italic">
                Aucune anomalie pour ce chauffeur.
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
                      <p className="text-xs mt-0.5 opacity-80">
                        Mesuré : <strong>{a.tonnage} T</strong>
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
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
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tableau principal */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-700">
              📊 Registre des tonnages
            </h2>
            <span className="text-xs text-slate-400">
              {camions.length} entrée(s)
            </span>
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
                      <td className="px-4 py-3">{c.premierVoyage}</td>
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
                          {c.statut}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          onClick={() => handleEdit(c)}
                          className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-2.5 py-1 rounded-md text-xs font-bold transition"
                          title="Modifier"
                        >
                          ✏️ Modifier
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="bg-red-100 hover:bg-red-200 text-red-700 px-2.5 py-1 rounded-md text-xs font-bold transition"
                          title="Supprimer"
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
