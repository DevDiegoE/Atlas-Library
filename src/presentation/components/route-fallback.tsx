export function RouteFallback() {
  return (
    <section className="route-fallback" role="status" aria-live="polite">
      <div className="route-fallback__card">
        <strong>Loading library view...</strong>
        <p>Preparing the next section of Atlas Library.</p>
      </div>
    </section>
  )
}
