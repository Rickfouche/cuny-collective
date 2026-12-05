"use client";

import { useEffect, useRef, useState } from "react";
import { Map as MapLibreMap, Marker, NavigationControl } from "maplibre-gl";

const basemap = "https://tiles.openfreemap.org/styles/liberty";

const schools = [
    {
        id: "bmcc",
        name: "Borough of Manhattan Community College (BMCC)",
        coordinates: [-74.0118, 40.717],
    },
];

export default function HomePage() {
    const container = useRef(null);
    const map = useRef(null);
    const marker = useRef(null);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [selected, setSelected] = useState("");
    const [status, setStatus] = useState("");
    const [busy, setBusy] = useState(false);
    const [mapError, setMapError] = useState("");

    useEffect(() => {
        let instance;
        const schoolMarkers = [];

        try {
            instance = new MapLibreMap({
                container: container.current,
                style: basemap,
                center: [-73.978, 40.733],
                zoom: 11,
            });

            instance.addControl(new NavigationControl(), "top-right");
            instance.on("error", () =>
                setMapError("Some map data couldn’t load. Check your connection.")
            );
            map.current = instance;

            for (const school of schools) {
                const icon = document.createElement("span");
                icon.textContent = "🏫";
                icon.setAttribute("role", "img");
                icon.setAttribute("aria-label", school.name);
                icon.title = school.name;
                icon.style.fontSize = "24px";

                const schoolMarker = new Marker({ element: icon });
                schoolMarkers.push(schoolMarker);
                schoolMarker.setLngLat(school.coordinates).addTo(instance);
            }
        } catch {
            setMapError("The map couldn’t start in this browser.");
        }

        return () => {
            marker.current?.remove();
            marker.current = null;
            schoolMarkers.forEach((schoolMarker) => schoolMarker.remove());
            instance?.remove();
            map.current = null;
        };
    }, []);

    function selectSchool(event) {
        const school = schools.find(({ id }) => id === event.target.value);
        if (!school) return;
        map.current?.flyTo({ center: school.coordinates, zoom: 15 });
    }

    async function search(event) {
        event.preventDefault();
        const address = query.trim();
        if (busy || !address) return;

        setBusy(true);
        setResults([]);
        setStatus("Searching NYC addresses…");

        try {
            const endpoint = new URL("https://geosearch.planninglabs.nyc/v2/search");
            endpoint.searchParams.set("text", address);
            endpoint.searchParams.set("size", "5");

            const response = await fetch(endpoint, {
                signal: AbortSignal.timeout(12000),
            });
            if (!response.ok) throw new Error("Address lookup failed");

            const { features } = await response.json();
            const matches = features.filter(
                ({ geometry, properties }) =>
                    geometry?.type === "Point" &&
                    geometry.coordinates.slice(0, 2).length === 2 &&
                    geometry.coordinates.slice(0, 2).every(Number.isFinite) &&
                    properties?.label
            );

            setResults(matches);
            setStatus(
                matches.length
                    ? "Choose an address to show it on the map."
                    : "No matches. Try adding the borough or ZIP code."
            );
        } catch {
            setStatus("Address search is unavailable right now. Try again.");
        } finally {
            setBusy(false);
        }
    }

    function showAddress(feature) {
        const label = feature.properties.label;
        const point = feature.geometry.coordinates.slice(0, 2);

        setSelected(label);
        setResults([]);
        setStatus(
            map.current ? "" : "Address found. The map is currently unavailable."
        );
        if (!map.current) return;

        marker.current ??= new Marker({ color: "#126a59" });
        marker.current.setLngLat(point).addTo(map.current);
        map.current.flyTo({ center: point, zoom: 16 });
    }

    return (
        <main>
            <header>
                <span className="brand-mark" aria-hidden="true" />
                <h1>HomeENV</h1>
            </header>

            <section className="finder" aria-label="Address finder">
                <div style={{ marginBottom: 16 }}>
                    <label htmlFor="school">Choose a CUNY school</label>
                    <select
                        id="school"
                        defaultValue=""
                        onChange={selectSchool}
                        style={{ maxWidth: "100%", font: "inherit", padding: 8 }}
                    >
                        <option value="" disabled>
                            Select a school
                        </option>
                        {schools.map(({ id, name }) => (
                            <option key={id} value={id}>
                                {name}
                            </option>
                        ))}
                    </select>
                </div>

                <form role="search" onSubmit={search}>
                    <label htmlFor="address">Find an NYC address</label>
                    <div className="search-row">
                        <input
                            id="address"
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="199 Chambers St, Manhattan"
                            autoComplete="off"
                            required
                        />
                        <button disabled={busy} type="submit">
                            Search
                        </button>
                    </div>
                </form>

                <div aria-live="polite">
                    {status && <p className="status">{status}</p>}
                    {results.length > 0 && (
                        <ul className="results" aria-label="Address matches">
                            {results.map((feature, index) => (
                                <li key={feature.properties.gid ?? index}>
                                    <button type="button" onClick={() => showAddress(feature)}>
                                        {feature.properties.label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {selected && <p className="status">Selected: {selected}</p>}
                </div>

                <div className="map-frame">
                    <div
                        ref={container}
                        className="map"
                        aria-label="Map of New York City"
                    />
                </div>

                {mapError && (
                    <p className="status" role="status">
                        {mapError}
                    </p>
                )}
            </section>
        </main>
    );
}