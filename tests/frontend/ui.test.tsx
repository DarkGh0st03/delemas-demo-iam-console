import React, { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  SelectField,
  TextAreaField,
  TextField
} from "../../apps/frontend/src/components/ui.js";

describe("Button", () => {
  it.each(["primary", "secondary", "danger", "success"] as const)("renders the %s variant", (variant) => {
    render(<Button variant={variant}>Continue</Button>);
    expect(screen.getByRole("button", { name: "Continue" })).toHaveClass("button", `button-${variant}`);
  });

  it("is primary by default and does not submit a form unless asked to", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button>Other</Button>
        <Button type="submit">Save</Button>
      </form>
    );
    expect(screen.getByRole("button", { name: "Other" })).toHaveClass("button-primary");
    fireEvent.click(screen.getByRole("button", { name: "Other" }));
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});

describe("Badge, Card and Alert", () => {
  it("shows the badge text with its tone, neutral by default", () => {
    render(<><Badge tone="success">Done</Badge><Badge>Draft</Badge></>);
    expect(screen.getByText("Done")).toHaveClass("badge-success");
    expect(screen.getByText("Draft")).toHaveClass("badge-neutral");
  });

  it("gives a titled card a heading", () => {
    render(<Card title="Profile">Content</Card>);
    expect(screen.getByRole("heading", { level: 2, name: "Profile" })).toBeInTheDocument();
  });

  it("announces errors as alerts and other outcomes as status messages", () => {
    render(<><Alert tone="danger">Not saved.</Alert><Alert tone="success">Saved.</Alert></>);
    expect(screen.getByRole("alert")).toHaveTextContent("Not saved.");
    expect(screen.getByRole("status")).toHaveTextContent("Saved.");
  });
});

describe("Form fields", () => {
  it("links each control to its label", () => {
    render(
      <>
        <TextField label="Email" type="email" defaultValue="a@example.test" />
        <SelectField label="Language" defaultValue="it"><option value="it">Italian</option></SelectField>
        <TextAreaField label="Notes" defaultValue="Text" />
      </>
    );
    expect(screen.getByLabelText("Email")).toHaveValue("a@example.test");
    expect(screen.getByLabelText("Language")).toHaveValue("it");
    expect(screen.getByLabelText("Notes")).toHaveValue("Text");
  });

  it("describes the control with its hint, or with the error when there is one", () => {
    const { rerender } = render(<TextField label="Email" hint="Work address" />);
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Work address");
    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-invalid");

    rerender(<TextField label="Email" hint="Work address" error="Enter an email address." />);
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Enter an email address.");
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });
});

describe("Dialog", () => {
  function Example() {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open</Button>
        <Dialog open={open} title="Discard changes?" onClose={close}
          actions={<Button variant="secondary" onClick={close}>Keep editing</Button>}>
          <p>Your changes will be lost.</p>
        </Dialog>
      </>
    );
  }

  it("opens with its title and closes from its actions", () => {
    render(<Example />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(screen.getByRole("dialog", { name: "Discard changes?" })).toHaveTextContent("Your changes will be lost.");
    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes when the browser cancels it (Escape)", () => {
    render(<Example />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
