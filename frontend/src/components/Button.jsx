function variantClass(variant) {
  switch (variant) {
    case "secondary":
      return "btn-secondary";
    case "outline":
    case "ghost":
      return "btn-outline";
    case "success":
      return "btn-success";
    case "danger":
      return "btn-danger";
    case "primary":
    default:
      return "btn-primary";
  }
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  fullWidth = false,
  leftIcon,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      className={`btn ${variantClass(variant)} ${size === "sm" ? "btn-sm" : ""} ${fullWidth ? "btn-full" : ""} ${className}`.trim()}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="spinner" aria-hidden="true" /> : leftIcon}
      <span>{children}</span>
    </button>
  );
}
