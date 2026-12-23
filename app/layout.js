export const metadata = {
  title: "Gestion Tonnage - Collecte de Déchets",
  description: "Suivi du tonnage des camions de collecte de déchets",
  manifest: "/manifest.json",
  themeColor: "#0f172a",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Tonnage",
  },
  icons: {
    icon: "/icon-camion.png",
    apple: "/icon-camion.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icon-camion.png" />
        <meta name="theme-color" content="#0f172a" />
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-slate-100">{children}</body>
    </html>
  );
}

import RegisterSW from "./RegisterSW";
...
<body className="bg-slate-100">
  <RegisterSW />
  {children}
</body>
