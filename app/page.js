"use client";

import { useEffect, useRef, useState } from "react";
import {
    LngLatBounds,
    Map as MapLibreMap,
    Marker,
    NavigationControl,
    Popup,
} from "maplibre-gl";

const basemap = "https://tiles.openfreemap.org/styles/liberty";

const schools = [
    { id: "baruch", name: "Baruch College", coordinates: [-73.984252, 40.740977] },
    { id: "bmcc", name: "Borough of Manhattan Community College (BMCC)", coordinates: [-74.012178, 40.717367] },
    { id: "bronx", name: "Bronx Community College", coordinates: [-73.910127, 40.856673] },
    { id: "brooklyn", name: "Brooklyn College", coordinates: [-73.955545, 40.630276] },
    { id: "ccny", name: "The City College of New York", coordinates: [-73.949518, 40.819548] },
    { id: "staten-island", name: "College of Staten Island", coordinates: [-74.153563, 40.608648] },
    { id: "journalism", name: "Craig Newmark Graduate School of Journalism", coordinates: [-73.988846, 40.755343] },
    { id: "graduate-center", name: "CUNY Graduate Center", coordinates: [-73.984205, 40.748724] },
    { id: "public-health", name: "CUNY Graduate School of Public Health and Health Policy", coordinates: [-73.9442, 40.80771] },
    { id: "labor", name: "CUNY School of Labor and Urban Studies", coordinates: [-73.98184, 40.75541] },
    { id: "law", name: "CUNY School of Law", coordinates: [-73.943676, 40.747639] },
    { id: "professional-studies", name: "CUNY School of Professional Studies", coordinates: [-73.989723, 40.748151] },
    { id: "guttman", name: "Guttman Community College", coordinates: [-73.984133, 40.752846] },
    { id: "hostos", name: "Hostos Community College", coordinates: [-73.926862, 40.817828] },
    { id: "hunter", name: "Hunter College", coordinates: [-73.964915, 40.768731] },
    { id: "john-jay", name: "John Jay College of Criminal Justice", coordinates: [-73.986469, 40.769939] },
    { id: "kingsborough", name: "Kingsborough Community College", coordinates: [-73.934465, 40.578349] },
    { id: "laguardia", name: "LaGuardia Community College", coordinates: [-73.935154, 40.743951] },
    { id: "lehman", name: "Lehman College", coordinates: [-73.889361, 40.873442] },
    { id: "macaulay", name: "Macaulay Honors College", coordinates: [-73.9802, 40.77384] },
    { id: "medgar-evers", name: "Medgar Evers College", coordinates: [-73.957349, 40.66624] },
    { id: "city-tech", name: "New York City College of Technology (City Tech)", coordinates: [-73.987882, 40.695507] },
    { id: "queens", name: "Queens College", coordinates: [-73.820035, 40.736316] },
    { id: "queensborough", name: "Queensborough Community College", coordinates: [-73.75755, 40.75615] },
    { id: "york", name: "York College", coordinates: [-73.795776, 40.702821] },
];

const bmcc = schools.find((school) => school.id === "bmcc");

const dollars = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
});

function bedroomLabel(bedrooms) {
    if (bedrooms === 0) return "Studio";
    if (Number.isFinite(bedrooms)) {
        return bedrooms === 1 ? "1 bed" : `${bedrooms} beds`;
    }
    return "Beds unavailable";
}

function groupRentals(listings) {
    const groups = new Map();

    for (const listing of listings) {
        const { latitude, longitude, price } = listing;

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            Math.abs(latitude) > 90 ||
            Math.abs(longitude) > 180 ||
            !Number.isFinite(price) ||
            price <= 0
        ) {
            continue;
        }

        const key = `${longitude.toFixed(5)},${latitude.toFixed(5)}`;

        if (!groups.has(key)) {
            groups.set(key, {
                key,
                coordinates: [longitude, latitude],
                address: listing.addressLine1 || listing.formattedAddress || "Rental location",
                units: [],
            });
        }

        groups.get(key).units.push(listing);
    }

    return Array.from(groups.values(), (group) => {
        group.units.sort((a, b) => a.price - b.price);
        return group;
    });
}

export default function HomePage() {
    const container = useRef(null);
    const map = useRef(null);
    const addressMarker = useRef(null);

    const [schoolId, setSchoolId] = useState("");
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [status, setStatus] = useState("");
    const [busy, setBusy] = useState(false);
    const [mapError, setMapError] = useState("");

    const [rentalGroups, setRentalGroups] = useState(null);
    const [showRentals, setShowRentals] = useState(false);
    const [rentalsBusy, setRentalsBusy] = useState(false);
    const [rentalsError, setRentalsError] = useState("");
    const [selectedProperty, setSelectedProperty] = useState(null);

    const rentalsVisible = schoolId === "bmcc" && showRentals;

    function selectSchool(school, instance) {
        setSchoolId(school.id);
        setShowRentals(false);
        setSelectedProperty(null);
        setRentalsError("");
        instance?.flyTo({ center: school.coordinates, zoom: 15 });
    }

    useEffect(() => {
        let instance;
        const schoolMarkers = [];

        try {
            instance = new MapLibreMap({
                container: container.current,
                style: basemap,
                bounds: [[-74.153563, 40.578349], [-73.75755, 40.873442]],
                fitBoundsOptions: { padding: 28 },
            });

            instance.addControl(new NavigationControl(), "top-right");
            instance.on("error", () =>
                setMapError("Some map data could not load. Check your connection.")
            );
            map.current = instance;

            for (const school of schools) {
                const icon = document.createElement("button");
                icon.type = "button";
                icon.className = "homeenv-school-pin";
                icon.textContent = "\u{1F3EB}";
                icon.title = school.name;
                icon.setAttribute("aria-label", `Center map on ${school.name}`);

                icon.addEventListener("click", (event) => {
                    event.stopPropagation();
                    selectSchool(school, instance);
                });

                const marker = new Marker({ element: icon });
                marker.setLngLat(school.coordinates).addTo(instance);
                schoolMarkers.push(marker);
            }
        } catch {
            setMapError("The map could not start in this browser.");
        }

        return () => {
            addressMarker.current?.remove();
            addressMarker.current = null;
            schoolMarkers.forEach((marker) => marker.remove());
            instance?.remove();
            map.current = null;
        };
    }, []);

    useEffect(() => {
        const instance = map.current;
        if (!instance || !rentalsVisible || !rentalGroups?.length) return;

        const bounds = new LngLatBounds(bmcc.coordinates, bmcc.coordinates);
        const preview = new Popup({
            closeButton: false,
            closeOnClick: false,
            offset: 22,
        });

        const markers = rentalGroups.map((group) => {
            const lowest = group.units[0];
            const price = dollars.format(lowest.price);
            const multiple = group.units.length > 1;

            const button = document.createElement("button");
            button.type = "button";
            button.className = "homeenv-rent-pin";
            button.textContent = multiple ? `From ${price}` : price;
            button.setAttribute(
                "aria-label",
                `${group.address}, ${multiple ? "from " : ""}${price} per month`
            );

            function showPreview() {
                const summary = multiple
                    ? `${group.units.length} rentals from ${price}/mo`
                    : `${price}/mo - ${bedroomLabel(lowest.bedrooms)}`;

                preview.setLngLat(group.coordinates).setText(summary).addTo(instance);
            }

            function hidePreview() {
                preview.remove();
            }

            button.addEventListener("mouseenter", showPreview);
            button.addEventListener("mouseleave", hidePreview);
            button.addEventListener("focus", showPreview);
            button.addEventListener("blur", hidePreview);
            button.addEventListener("click", (event) => {
                event.stopPropagation();
                hidePreview();
                setSelectedProperty(group);
            });

            bounds.extend(group.coordinates);
            return new Marker({ element: button })
                .setLngLat(group.coordinates)
                .addTo(instance);
        });

        instance.fitBounds(bounds, { padding: 45, maxZoom: 15, duration: 650 });

        return () => {
            preview.remove();
            markers.forEach((marker) => marker.remove());
        };
    }, [rentalGroups, rentalsVisible]);

    async function loadRentals() {
        if (rentalsBusy || schoolId !== "bmcc") return;

        setRentalsError("");
        setShowRentals(true);

        if (rentalGroups !== null) return;

        setRentalsBusy(true);

        try {
            const response = await fetch("/api/rentals");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Could not load rentals.");
            }

            if (!Array.isArray(data.listings)) {
                throw new Error("HomeENV received an unexpected rentals response.");
            }

            setRentalGroups(groupRentals(data.listings));
        } catch (error) {
            setRentalsError(error.message || "Could not load rentals.");
        } finally {
            setRentalsBusy(false);
        }
    }

    function changeSchool(event) {
        const school = schools.find(({ id }) => id === event.target.value);
        if (school) selectSchool(school, map.current);
    }

    async function search(event) {
        event.preventDefault();
        const address = query.trim();
        if (busy || !address) return;

        setBusy(true);
        setResults([]);
        setStatus("Searching NYC addresses...");

        try {
            const endpoint = new URL("https://geosearch.planninglabs.nyc/v2/search");
            endpoint.searchParams.set("text", address);
            endpoint.searchParams.set("size", "5");

            const response = await fetch(endpoint, {
                signal: AbortSignal.timeout(12000),
            });

            if (!response.ok) throw new Error("Address lookup failed");

            const { features } = await response.json();
            const matches = features.filter(({ geometry, properties }) => {
                const point = geometry?.coordinates;
                return (
                    geometry?.type === "Point" &&
                    Array.isArray(point) &&
                    Number.isFinite(point[0]) &&
                    Number.isFinite(point[1]) &&
                    properties?.label
                );
            });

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
        const point = feature.geometry.coordinates.slice(0, 2);
        setSelectedAddress(feature.properties.label);
        setResults([]);
        setStatus(map.current ? "" : "Address found. The map is currently unavailable.");
        if (!map.current) return;

        addressMarker.current ??= new Marker({ color: "#126a59" });
        addressMarker.current.setLngLat(point).addTo(map.current);
        map.current.flyTo({ center: point, zoom: 16 });
    }

    const rentalCount = rentalGroups?.reduce(
        (count, group) => count + group.units.length,
        0
    );

    return (
        <main>
            <header>
                <span className="brand-mark" aria-hidden="true" />
                <h1>HomeENV</h1>
            </header>

            <section className="finder" aria-label="NYC school and address finder">
                <div className="homeenv-campus-controls">
                    <div>
                        <label htmlFor="school">Choose a CUNY school</label>
                        <select id="school" value={schoolId} onChange={changeSchool}>
                            <option value="" disabled>Select a school</option>
                            {schools.map(({ id, name }) => (
                                <option key={id} value={id}>{name}</option>
                            ))}
                        </select>
                    </div>

                    {schoolId === "bmcc" && (
                        <button
                            className="homeenv-load-rentals"
                            type="button"
                            onClick={loadRentals}
                            disabled={rentalsBusy || (rentalsVisible && rentalGroups !== null)}
                        >
                            {rentalsBusy ? "Loading rentals..." : "Show rentals near BMCC"}
                        </button>
                    )}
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
                        <button disabled={busy} type="submit">Search</button>
                    </div>
                </form>

                <div aria-live="polite">
                    {status && <p className="status">{status}</p>}

                    {results.length > 0 && (
                        <ul className="results" aria-label="Address matches">
                            {results.map((feature, index) => (
                                <li key={index}>
                                    <button type="button" onClick={() => showAddress(feature)}>
                                        {feature.properties.label}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}

                    {selectedAddress && (
                        <p className="status">Address pin: {selectedAddress}</p>
                    )}

                    {rentalsVisible && rentalsError && (
                        <p className="status">{rentalsError}</p>
                    )}

                    {rentalsVisible && rentalGroups !== null && (
                        <p className="status">
                            {rentalCount > 0
                                ? `${rentalCount} rentals at ${rentalGroups.length} map locations within 2 miles of BMCC.`
                                : "No mappable rentals were returned near BMCC."}
                        </p>
                    )}
                </div>

                <div className="homeenv-map-layout">
                    <div className="map-frame">
                        <div ref={container} className="map" aria-label="Map of New York City" />
                    </div>

                    <aside className="homeenv-property-card" aria-label="Rental details">
                        {selectedProperty ? (
                            <>
                                <h2>{selectedProperty.address}</h2>
                                <p>
                                    {selectedProperty.units.length === 1
                                        ? "1 rental"
                                        : `${selectedProperty.units.length} rentals at this location`}
                                </p>
                                <ul>
                                    {selectedProperty.units.map((unit) => (
                                        <li key={unit.id || unit.formattedAddress}>
                                            <strong>{dollars.format(unit.price)} / month</strong>
                                            <div>{unit.formattedAddress || selectedProperty.address}</div>
                                            <div>
                                                {[
                                                    bedroomLabel(unit.bedrooms),
                                                    Number.isFinite(unit.bathrooms) && `${unit.bathrooms} bath`,
                                                    Number.isFinite(unit.squareFootage) && `${unit.squareFootage.toLocaleString("en-US")} sq ft`,
                                                    unit.propertyType,
                                                ].filter(Boolean).join(" / ")}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                <small>Source: RentCast</small>
                            </>
                        ) : (
                            <>
                                <h2>Rental details</h2>
                                <p>Choose BMCC, load rentals, and select a price pin to see the units here.</p>
                            </>
                        )}
                    </aside>
                </div>

                {mapError && <p className="status" role="status">{mapError}</p>}
            </section>

            <style>{`
        .homeenv-campus-controls {
          display: flex;
          flex-wrap: wrap;
          align-items: end;
          gap: 10px;
          margin-bottom: 16px;
        }

        .homeenv-campus-controls select {
          max-width: 100%;
          padding: 8px;
          font: inherit;
        }

        .homeenv-load-rentals,
        .homeenv-rent-pin {
          border: 1px solid #126a59;
          background: #126a59;
          color: #fff;
          font-weight: 700;
        }

        .homeenv-load-rentals { padding: 8px 12px; }

        .homeenv-map-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(220px, 285px);
          gap: 16px;
          margin-top: 16px;
        }

        .homeenv-map-layout .map-frame { margin-top: 0; }

        .homeenv-school-pin {
          width: 28px;
          height: 28px;
          padding: 0;
          border: 1px solid #a7b8ae;
          border-radius: 50%;
          background: #fff;
          font-size: 16px;
        }

        .homeenv-rent-pin {
          z-index: 1;
          padding: 4px 7px;
          border-radius: 14px;
          font-size: 12px;
          white-space: nowrap;
        }

        .homeenv-rent-pin:hover,
        .homeenv-rent-pin:focus-visible { z-index: 2; }

        .homeenv-map-layout .maplibregl-popup {
          z-index: 3;
          pointer-events: none;
        }

        .homeenv-property-card {
          max-height: clamp(290px, 60dvh, 620px);
          overflow: auto;
          padding: 16px;
          border: 1px solid #dce5de;
          border-radius: 13px;
          background: #f5f7f4;
        }

        .homeenv-property-card h2 { margin: 0; font-size: 1.15rem; }
        .homeenv-property-card ul { list-style: none; padding: 0; }
        .homeenv-property-card li { padding: 10px 0; border-top: 1px solid #dce5de; }

        @media (max-width: 720px) {
          .homeenv-map-layout { grid-template-columns: minmax(0, 1fr); }
          .homeenv-property-card { max-height: none; }
        }
      `}</style>
        </main>
    );
}