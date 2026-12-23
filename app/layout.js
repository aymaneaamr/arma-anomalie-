export const metadata = {
  title: "Gestion Tonnage - Collecte de Déchets",
  description: "Suivi du tonnage des camions",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-slate-100">{children}</body>
    </html>
  );
}
