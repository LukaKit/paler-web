import { SearchList } from "../components/SearchList";
import { type VehicleRow, findVehicles } from "../workshop-store";

export function VehiclesPage() {
  return (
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
