export function EmptyState({ icon: Icon, title, description, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-12 text-center">
      {Icon ? (
        <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent">
          <Icon className="h-5 w-5" />
        </span>
      ) : null}
      <p className="mt-3 text-[14px] font-semibold text-foreground">{title}</p>
      {description ? <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">{description}</p> : null}
      {children ? <div className="mt-4">{children}</div> : null}
    </div>
  );
}