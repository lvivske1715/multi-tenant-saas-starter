import { SearchField } from "@/components/search-field";
import { Select } from "@/components/ui/select";
import { AUDIT_AREAS } from "@/lib/audit";

const DATE_OPTIONS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "all", label: "All time" },
] as const;

export function AuditFilters({
  term,
  area,
  person,
  date,
  people,
}: {
  term: string;
  area: string;
  person: string;
  date: string;
  people: readonly { value: string; label: string }[];
}) {
  return (
    <form method="get" className="flex flex-wrap gap-2">
      <SearchField
        label="Search the audit log"
        placeholder="Search by person, email or target"
        defaultValue={term}
      />
      <Select
        name="area"
        label="Area"
        defaultValue={area}
        options={[
          { value: "all", label: "All" },
          ...AUDIT_AREAS.map(({ id, label }) => ({ value: id, label })),
        ]}
      />
      <Select
        name="person"
        label="Person"
        defaultValue={person}
        options={[{ value: "all", label: "Anyone" }, ...people]}
      />
      <Select name="date" label="Date" defaultValue={date} options={DATE_OPTIONS} />
      <button type="submit" className="sr-only">
        Apply filters
      </button>
    </form>
  );
}
