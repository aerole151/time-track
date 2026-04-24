export function Button({ children, variant = "primary", block = false, ...props }) {
  return (
    <button className={`button button--${variant} ${block ? "button--block" : ""}`} {...props}>
      {children}
    </button>
  );
}

