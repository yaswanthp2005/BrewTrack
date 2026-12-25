import type { ComponentProps, ReactNode } from 'react'

import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type FormFieldProps = {
  id: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function FormField({
  id,
  label,
  hint,
  error,
  required,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span className="text-destructive ml-0.5" aria-hidden>
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error ? (
        <p className="text-destructive text-xs" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-muted-foreground text-xs">{hint}</p>
      ) : null}
    </div>
  )
}

type FormInputProps = Omit<FormFieldProps, 'children'> &
  ComponentProps<'input'> & {
    inputClassName?: string
  }

const fieldControlClassName =
  'border-input bg-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-2'

type FormSelectFieldProps = Omit<FormFieldProps, 'children'> &
  ComponentProps<'select'> & {
    options: { value: string; label: string }[]
    placeholder?: string
    selectClassName?: string
  }

export function FormSelectField({
  id,
  label,
  hint,
  error,
  required,
  className,
  options,
  placeholder,
  selectClassName,
  ...selectProps
}: FormSelectFieldProps) {
  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <select
        id={id}
        aria-invalid={Boolean(error)}
        className={cn('h-9', fieldControlClassName, selectClassName)}
        {...selectProps}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FormField>
  )
}

type FormTextareaFieldProps = Omit<FormFieldProps, 'children'> &
  ComponentProps<'textarea'> & {
    textareaClassName?: string
  }

export function FormTextareaField({
  id,
  label,
  hint,
  error,
  required,
  className,
  textareaClassName,
  ...textareaProps
}: FormTextareaFieldProps) {
  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        className={cn(
          'min-h-24 py-2',
          fieldControlClassName,
          textareaClassName,
        )}
        {...textareaProps}
      />
    </FormField>
  )
}

export function FormTextField({
  id,
  label,
  hint,
  error,
  required,
  className,
  inputClassName,
  ...inputProps
}: FormInputProps) {
  return (
    <FormField
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      className={className}
    >
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={cn('h-9', fieldControlClassName, inputClassName)}
        {...inputProps}
      />
    </FormField>
  )
}