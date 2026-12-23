"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [camions, setCamions] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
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

    const nouvelEnregistrement = {
      ...formData,
      id: Date.now(),
      tonnage: parseFloat(formData.tonnage),
      voyages: parseInt(formData.voyages),
      statut:
        evaluation.niveau === "Normal"
          ? formData.statut
          : `⚠️ ${evaluation.niveau}`,
      niveauAlerte: evaluation.niveau,
      messageAlerte: evaluation.message,
    };

    const nouveauxCamions = [nouvelEnregistrement, ...camions];
    setCamions(nouveauxCamions);
    localStorage.setItem("camions_data", JSON.stringify(nouveauxCamions));

    if (evaluation.niveau !== "Normal") {
      const nouvellesAnomalies = [nouvelEnregistrement, ...anomalies];
      setAnomalies(nouvellesAnomalies);
      localStorage.setItem("anomalies_data", JSON.stringify(nouvellesAnomalies));
    }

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

  const supprimerTout = () => {
    if (confirm("Voulez-vous vraiment effacer toutes les données ?")) {
      setCamions([]);
      setAnomalies([]);
      localStorage.clear();
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center bg-[#102347] text-white p-4 rounded-lg shadow">
          <h1 className="text-xl font-bold">
            🚛 Gestion Tonnage - Collecte de Déchets
          </h1>
          <button
            onClick={supprimerTout}
            className="bg-red-600 hover:bg-red-700 px-3 py-1 rounded text-sm"
          >
            Réinitialiser
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-lg shadow grid grid-cols-1 md:grid-cols-5 gap-4"
        >
          <input
            type="text"
            placeholder="Camion (ex: CAM-01)"
            required
            value={formData.camion}
            onChange={(e) => setFormData({ ...formData, camion: e.target.value })}
            className="border p-2 rounded"
          />
          <select
            value={formData.typeEngin}
            onChange={(e) => setFormData({ ...formData, typeEngin: e.target.value })}
            className="border p-2 rounded font-semibold"
          >
            <option value="14T">Camion 14T</option>
            <option value="18T">Camion 18T</option>
          </select>
          <input
            type="text"
            placeholder="Site"
            value={formData.site}
            onChange={(e) => setFormData({ ...formData, site: e.target.value })}
            className="border p-2 rounded"
          />
          <input
            type="text"
            placeholder="Chauffeur"
            value={formData.chauffeur}
            onChange={(e) => setFormData({ ...formData, chauffeur: e.target.value })}
            className="border p-2 rounded"
          />
          <input
            type="text"
            placeholder="Service"
            value={formData.service}
            onChange={(e) => setFormData({ ...formData, service: e.target.value })}
            className="border p-2 rounded"
          />
          <input
            type="text"
            placeholder="Réf (T/voyage)"
            value={formData.ref}
            onChange={(e) => setFormData({ ...formData, ref: e.target.value })}
            className="border p-2 rounded"
          />
          <input
            type="number"
            placeholder="Voyages"
            min="1"
            value={formData.voyages}
            onChange={(e) => setFormData({ ...formData, voyages: e.target.value })}
            className="border p-2 rounded"
          />
          <input
            type="number"
            step="0.1"
            placeholder="Tonnage réel (T)"
            required
            value={formData.tonnage}
            onChange={(e) => setFormData({ ...formData, tonnage: e.target.value })}
            className="border-2 border-blue-500 p-2 rounded font-bold"
          />
          <input
            type="date"
            value={formData.premierVoyage}
            onChange={(e) =>
              setFormData({ ...formData, premierVoyage: e.target.value })
            }
            className="border p-2 rounded"
          />
          <button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold p-2 rounded transition"
          >
            + Enregistrer
          </button>
        </form>

        {anomalies.length > 0 && (
          <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded shadow">
            <h2 className="text-red-800 font-bold text-lg mb-2">
              🚨 Alertes Anomalies Détectées ({anomalies.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto">
              {anomalies.map((a) => (
                <div
                  key={a.id}
                  className={`p-3 rounded border flex justify-between items-center ${
                    a.niveauAlerte === "GRAVE"
                      ? "bg-red-100 border-red-400 text-red-900"
                      : "bg-orange-100 border-orange-400 text-orange-900"
                  }`}
                >
                  <div>
                    <span className="font-bold">
                      {a.camion} ({a.typeEngin})
                    </span>{" "}
                    - Chauffeur: {a.chauffeur || "N/A"}
                    <p className="text-sm font-semibold">
                      {a.messageAlerte} (Mesuré: {a.tonnage}T)
                    </p>
                  </div>
                  <span className="px-2 py-1 rounded text-xs font-bold bg-white">
                    {a.niveauAlerte}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#102347] text-white text-sm uppercase">
                <th className="p-3">Camion</th>
                <th className="p-3">Type d'engin</th>
                <th className="p-3">Site</th>
                <th className="p-3">Chauffeur</th>
                <th className="p-3">Service</th>
                <th className="p-3">Réf (T/voyage)</th>
                <th className="p-3">Voyages</th>
                <th className="p-3">Tonnage réel (T)</th>
                <th className="p-3">1er voyage</th>
                <th className="p-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {camions.length === 0 ? (
                <tr>
                  <td colSpan="10" className="p-6 text-center text-gray-500">
                    Aucune donnée enregistrée.
                  </td>
                </tr>
              ) : (
                camions.map((c) => (
                  <tr
                    key={c.id}
                    className={
                      c.niveauAlerte === "GRAVE"
                        ? "bg-red-100"
                        : c.niveauAlerte === "ANOMALIE"
                        ? "bg-orange-100"
                        : "hover:bg-gray-50"
                    }
                  >
                    <td className="p-3 font-bold">{c.camion}</td>
                    <td className="p-3">{c.typeEngin}</td>
                    <td className="p-3">{c.site}</td>
                    <td className="p-3">{c.chauffeur}</td>
                    <td className="p-3">{c.service}</td>
                    <td className="p-3">{c.ref}</td>
                    <td className="p-3">{c.voyages}</td>
                    <td className="p-3 font-bold">{c.tonnage} T</td>
                    <td className="p-3">{c.premierVoyage}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-bold ${
                          c.niveauAlerte === "GRAVE"
                            ? "bg-red-600 text-white"
                            : c.niveauAlerte === "ANOMALIE"
                            ? "bg-orange-500 text-white"
                            : "bg-green-200 text-green-800"
                        }`}
                      >
                        {c.statut}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
