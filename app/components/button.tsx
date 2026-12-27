import type { ReactNode } from "react";
import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
} from "react-aria-components";
import { Link, type LinkProps } from "react-router";
import "./button.css";

type Variant = "primary" | "secondary";

const classNames: Record<Variant, string> = {
  primary: "button",
  secondary: "button button-secondary",
};

export type ButtonProps = Omit<AriaButtonProps, "className" | "children"> & {
  variant?: Variant;
  children: ReactNode;
};

export function Button({ variant = "primary", ...props }: ButtonProps) {
  return <AriaButton {...props} className={classNames[variant]} />;
}

type ButtonLinkProps = Omit<LinkProps, "className"> & { variant?: Variant };

export function ButtonLink({ variant = "primary", ...props }: ButtonLinkProps) {
  return <Link {...props} className={classNames[variant]} />;
}
