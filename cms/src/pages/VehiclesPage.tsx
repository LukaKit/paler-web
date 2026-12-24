import { Link } from "react-router";

import { useAuth } from "../auth";
import { SearchList } from "../components/SearchList";
import { type VehicleRow, findVehicles } from "../workshop-store";

export function VehiclesPage() {
  const { session } = useAuth();
  const admin = session.state === "signedIn" && session.roles.includes("admin");
  return (
    <>
      <SearchList
        title="Vozila"
        base="/vozila"
        newLabel="Novo vozilo"
        searchLabel="Išči po registrski številki, znamki, modelu ali VIN"
        empty="Vozil še ni."
        find={findVehicles}
      >
        {(vehicle) => (
          <>
            <VehicleSummary vehicle={vehicle} />
            <span className="text-muted">{vehicle.owner}</span>
          </>
        )}
      </SearchList>
      {admin ? (
        <Link to="/vozila/sifrant" className="mt-6 inline-flex min-h-12 items-center underline">
          Šifrant znamk in modelov
        </Link>
      ) : null}
    </>
  );
}

export function VehicleSummary({ vehicle }: { vehicle: VehicleRow }) {
  return (
    <span className="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-x-4 wrap-break-word">
      <span className="min-w-28 font-bold">{vehicle.plate}</span>
      <span>{vehicle.description}</span>
    </span>
  );
}
