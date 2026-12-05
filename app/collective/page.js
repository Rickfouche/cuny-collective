"use client";

import CollectiveApp from "../../components/collective/CollectiveApp";
import { cunyCampuses } from "../../lib/cuny-campuses";

export default function CollectivePage() {
    return <CollectiveApp campuses={cunyCampuses} />;
}
