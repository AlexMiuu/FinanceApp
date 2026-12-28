import { useState } from "react"
import { CATEGORY_KEYS, CATEGORY_LABEL, type CategoryKey } from "@/domain"
import { activeFilterCount, emptyFilters, type Filters } from "@/app/activityFilters"
import { Sheet } from "@/ui/Sheet"
import { Button, IconButton } from "@/ui/Button"
import { Chip, Choices } from "@/ui/Chip"
import { Overline } from "@/ui/Field"
import { CloseIcon } from "@/ui/icons"

type Props = {
  onClose: () => void
  filters: Filters
  onApply: (next: Filters) => void
  /** How many expenses a set of filters matches: the button counts the draft being edited. */
  countFor: (draft: Filters) => number
}

/** Every filter Activity has, behind one button. */
export function FilterSheet({ open, ...props }: Props & { open: boolean }) {
  return (
    <Sheet open={open} onClose={props.onClose} labelledBy="filter-title">
      {/* Mounted only while open, so it always starts from what is applied. */}
      <FilterForm {...props} />
    </Sheet>
  )
}

function FilterForm({ onClose, filters, onApply, countFor }: Props) {
  const [draft, setDraft] = useState<Filters>(filters)
  const matches = countFor(draft)

  const toggle = (key: CategoryKey) =>
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.includes(key)
        ? prev.categories.filter((k) => k !== key)
        : [...prev.categories, key],
    }))

  return (
    <div className="flex flex-col gap-ar-5 px-ar-4 pt-ar-4">
      <header className="flex items-center justify-between gap-ar-3">
        <h2 id="filter-title" className="font-display text-empty-heading font-extrabold uppercase">
          Filter
        </h2>
        <IconButton label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </header>

      <div className="flex flex-col gap-ar-2">
        <Overline id="filter-categories">Categories</Overline>
        <ul aria-labelledby="filter-categories" className="flex flex-wrap gap-ar-2">
          {CATEGORY_KEYS.map((key) => (
            <li key={key}>
              <Chip pressed={draft.categories.includes(key)} onClick={() => toggle(key)}>
                {CATEGORY_LABEL[key]}
              </Chip>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-ar-2">
        <Overline>Source</Overline>
        <Choices
          label="Source"
          value={draft.source}
          onChange={(source) => setDraft({ ...draft, source })}
          options={[
            { value: "all", label: "Everything" },
            { value: "typed", label: "Typed by you" },
            { value: "statement", label: "From a statement" },
          ]}
        />
      </div>

      <div className="flex flex-col gap-ar-2">
        <Overline>Days</Overline>
        <Choices
          label="Days"
          value={draft.overOnly ? "over" : "all"}
          onChange={(v) => setDraft({ ...draft, overOnly: v === "over" })}
          options={[
            { value: "all", label: "All days" },
            { value: "over", label: "Only days over the limit" },
          ]}
        />
      </div>

      <div className="flex flex-col gap-ar-2">
        <Overline>Sort</Overline>
        <Choices
          label="Sort"
          value={draft.sort}
          onChange={(sort) => setDraft({ ...draft, sort })}
          options={[
            { value: "newest", label: "Newest first" },
            { value: "largest", label: "Largest first" },
          ]}
        />
      </div>

      <div className="sticky bottom-0 flex flex-col gap-ar-2 bg-card py-ar-4">
        {matches > 0 ? (
          <Button
            full
            onClick={() => {
              onApply(draft)
              onClose()
            }}
          >
            Show {matches} {matches === 1 ? "expense" : "expenses"}
          </Button>
        ) : (
          <Button full inactive>
            Nothing matches
          </Button>
        )}
        {activeFilterCount(draft) > 0 && (
          <Button variant="secondary" full onClick={() => setDraft(emptyFilters)}>
            Clear all
          </Button>
        )}
      </div>
    </div>
  )
}
