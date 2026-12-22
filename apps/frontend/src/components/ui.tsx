/**
 * Shared interface components. Use these instead of new markup or new CSS, so
 * that every screen looks and behaves the same. Styles: ../styles.css.
 *
 *   <Button variant="secondary" onClick={...}>Cancel</Button>
 *   <Badge tone="success">ACTIVE</Badge>
 *   <Card title="Profile">...</Card>
 *   <Alert tone="danger">Unable to save.</Alert>
 *   <TextField label="Email" type="email" value={...} onChange={...} />
 *   <Dialog open={open} title="Discard changes?" onClose={close} actions={...}>...</Dialog>
 */
import { useId, useLayoutEffect, useRef } from "react";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes
} from "react";

function classes(...names: (string | undefined)[]): string {
  return names.filter(Boolean).join(" ");
}

/* Button ---------------------------------------------------------------- */

export type ButtonVariant = "primary" | "secondary" | "danger" | "success";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: main action of the screen; secondary: any other action;
   *  danger: removes or blocks something; success: positive confirmation. */
  variant?: ButtonVariant;
}

/** Does not submit a form unless type="submit" is given. */
export function Button({ variant = "primary", type = "button", className, ...rest }: ButtonProps) {
  return <button type={type} className={classes("button", `button-${variant}`, className)} {...rest} />;
}

/* Badge ----------------------------------------------------------------- */

/** Meaning of a colour, the same for Badge and Alert. */
export type Tone = "neutral" | "success" | "warning" | "danger" | "info";

/** Short state label. The text always says the state: colour is not enough. */
export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

/* Card ------------------------------------------------------------------ */

export interface CardProps {
  /** Rendered as a level-2 heading. */
  title?: string;
  className?: string;
  children: ReactNode;
}

export function Card({ title, className, children }: CardProps) {
  return (
    <div className={classes("card", className)}>
      {title ? <h2 className="card-title">{title}</h2> : null}
      {children}
    </div>
  );
}

/* Alert ----------------------------------------------------------------- */

/** Outcome of an operation, announced to assistive technology. Use tone
 *  "danger" for errors. */
export function Alert({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div className={`alert alert-${tone}`} role={tone === "danger" ? "alert" : "status"}>
      {children}
    </div>
  );
}

/* Form fields ----------------------------------------------------------- */

interface FieldProps {
  label: string;
  /** Help text under the control. */
  hint?: string;
  /** Validation message; also marks the control as invalid. */
  error?: string;
}

/** Label, hint and error of a control, linked to it by id. */
function useField({ label, hint, error }: FieldProps, givenId?: string) {
  const generated = useId();
  const id = givenId ?? generated;
  const note = error ?? hint;
  return {
    control: {
      id,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": note ? `${id}-note` : undefined
    },
    wrap: (control: ReactNode) => (
      <div className="field">
        <label htmlFor={id}>{label}</label>
        {control}
        {note ? <p id={`${id}-note`} className={error ? "field-error" : "field-hint"}>{note}</p> : null}
      </div>
    )
  };
}

export function TextField({ label, hint, error, id, ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const field = useField({ label, hint, error }, id);
  return field.wrap(<input {...rest} {...field.control} />);
}

/** Options are passed as <option> children. */
export function SelectField({ label, hint, error, id, ...rest }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const field = useField({ label, hint, error }, id);
  return field.wrap(<select {...rest} {...field.control} />);
}

export function TextAreaField({ label, hint, error, id, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const field = useField({ label, hint, error }, id);
  return field.wrap(<textarea rows={3} {...rest} {...field.control} />);
}

/* Dialog ---------------------------------------------------------------- */

export interface DialogProps {
  open: boolean;
  title: string;
  /** Called when the user presses Escape; also use it for the cancel button. */
  onClose: () => void;
  /** Buttons, in reading order: secondary first, main action last. */
  actions: ReactNode;
  children: ReactNode;
}

/** Modal dialog on the native <dialog>: focus stays inside while it is open
 *  and returns to the element that opened it. */
export function Dialog({ open, ...content }: DialogProps) {
  return open ? <OpenDialog {...content} /> : null;
}

/* Separate component: its cleanup runs before the element leaves the page, so
   that close() can give the focus back. */
function OpenDialog({ title, onClose, actions, children }: Omit<DialogProps, "open">) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // jsdom (component tests) has no showModal.
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => {
      if (typeof dialog.close === "function") dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={titleId} className="card-title">{title}</h2>
      <div className="dialog-body">{children}</div>
      <div className="form-actions">{actions}</div>
    </dialog>
  );
}
