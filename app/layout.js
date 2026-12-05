import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";

export const metadata = {
  title: "HomeENV",
  description: "Find an NYC address on the map.",
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
