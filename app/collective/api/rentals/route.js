import { NextResponse } from "next/server";

export async function GET() {
    const apiKey = process.env.RENTCAST_API_KEY?.trim();

    if (!apiKey) {
        return NextResponse.json(
            { error: "Set RENTCAST_API_KEY in the project root .env.local file." },
            { status: 500 }
        );
    }

    const url = new URL("https://api.rentcast.io/v1/listings/rental/long-term");
    url.search = new URLSearchParams({
        latitude: "40.717367",
        longitude: "-74.012178",
        radius: "2",
        status: "Active",
        limit: "30",
    }).toString();

    try {
        const response = await fetch(url, {
            headers: { "X-Api-Key": apiKey },
            next: { revalidate: 3600 },
            signal: AbortSignal.timeout(10000),
        });

        if (response.status === 401) {
            return NextResponse.json(
                { error: "RentCast rejected the key. Check RENTCAST_API_KEY in .env.local and restart Next.js." },
                { status: 502 }
            );
        }

        if (!response.ok) {
            return NextResponse.json(
                { error: `RentCast returned HTTP ${response.status}.` },
                { status: 502 }
            );
        }

        const listings = await response.json();

        if (!Array.isArray(listings)) {
            return NextResponse.json(
                { error: "RentCast returned an unexpected response." },
                { status: 502 }
            );
        }

        return NextResponse.json({ count: listings.length, listings });
    } catch {
        return NextResponse.json(
            { error: "HomeENV could not load rentals from RentCast." },
            { status: 502 }
        );
    }
}