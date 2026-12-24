import { SearchList } from "../components/SearchList";
import { findCustomers } from "../workshop-store";

export function CustomersPage() {
  return (
    <SearchList
      title="Stranke"
      base="/stranke"
      newLabel="Nova stranka"
      searchLabel="Išči po imenu, telefonu, kraju ali davčni številki"
      empty="Strank še ni."
      find={findCustomers}
    >
      {(customer) => (
        <>
          <span className="min-w-0 flex-1 basis-60 wrap-break-word">
            <span className="font-medium">{customer.name}</span>
            {customer.type === "podjetje" ? (
              <span className="ml-2 inline-block rounded-full bg-line px-2.5 text-sm">
                Pravna oseba
              </span>
            ) : null}
          </span>
          <span className="text-muted">
            {[customer.phone, customer.town].filter(Boolean).join(" · ")}
          </span>
        </>
      )}
    </SearchList>
  );
}
