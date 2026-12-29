import { useId } from 'react'

import { useGsapButton } from '../hooks/useGsapButton'

const INPUT_CLASS =
  'mt-1.5 min-h-11 w-full border border-ink/25 bg-surface-elevated px-3 py-2 text-sm text-ink placeholder:text-muted/60 transition-colors focus:border-primary focus-visible:outline-primary'

export default function AddressForm({
  value,
  onChange,
  onSubmit,
  onCancel,
  submitLabel = 'Save address',
  submitting = false,
  title,
  idPrefix,
}) {
  const generatedId = useId()
  const prefix = idPrefix || generatedId
  const submitRef = useGsapButton({ hoverScale: 1.015 })

  const update = (field) => (event) => {
    const nextValue = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    onChange({ ...value, [field]: nextValue })
  }

  return (
    <form
      onSubmit={onSubmit}
      className="border border-ink/15 bg-surface-elevated p-5 sm:p-6"
    >
      {title && (
        <h3 className="font-heading mb-5 text-base font-bold text-ink">
          {title}
        </h3>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${prefix}-name`} className="block text-sm font-semibold text-ink">
            Full name
          </label>
          <input
            id={`${prefix}-name`}
            name="name"
            type="text"
            required
            autoComplete="name"
            value={value.name}
            onChange={update('name')}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor={`${prefix}-phone`} className="block text-sm font-semibold text-ink">
            Phone
          </label>
          <input
            id={`${prefix}-phone`}
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            value={value.phone}
            onChange={update('phone')}
            className={INPUT_CLASS}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${prefix}-address`} className="block text-sm font-semibold text-ink">
            Street address
          </label>
          <textarea
            id={`${prefix}-address`}
            name="address"
            required
            rows="2"
            autoComplete="street-address"
            value={value.address}
            onChange={update('address')}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor={`${prefix}-city`} className="block text-sm font-semibold text-ink">
            City
          </label>
          <input
            id={`${prefix}-city`}
            name="city"
            type="text"
            required
            autoComplete="address-level2"
            value={value.city}
            onChange={update('city')}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor={`${prefix}-state`} className="block text-sm font-semibold text-ink">
            State
          </label>
          <input
            id={`${prefix}-state`}
            name="state"
            type="text"
            required
            autoComplete="address-level1"
            value={value.state}
            onChange={update('state')}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor={`${prefix}-pincode`} className="block text-sm font-semibold text-ink">
            Pincode
          </label>
          <input
            id={`${prefix}-pincode`}
            name="pincode"
            type="text"
            required
            inputMode="numeric"
            autoComplete="postal-code"
            value={value.pincode}
            onChange={update('pincode')}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor={`${prefix}-country`} className="block text-sm font-semibold text-ink">
            Country
          </label>
          <input
            id={`${prefix}-country`}
            name="country"
            type="text"
            required
            autoComplete="country-name"
            value={value.country}
            onChange={update('country')}
            className={INPUT_CLASS}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={`${prefix}-default`} className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-ink">
            <input
              id={`${prefix}-default`}
              name="is_default"
              type="checkbox"
              checked={Boolean(value.is_default)}
              onChange={update('is_default')}
              className="h-4 w-4 border border-ink/30"
            />
            Set as default delivery address
          </label>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          ref={submitRef}
          type="submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
          className="inline-flex min-h-11 items-center justify-center bg-atomic-tangerine-300 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-atomic-tangerine-200 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          {submitting ? 'Saving address...' : submitLabel}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="inline-flex min-h-11 items-center justify-center border border-ink/25 bg-surface-elevated px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
