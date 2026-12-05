import "maplibre-gl/dist/maplibre-gl.css";
import "@carbon/styles/css/styles.css";
import "./globals.css";

export const metadata = {
  title: "CUNY Collective",
  description: "Individual knowledge. Collective intelligence.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}