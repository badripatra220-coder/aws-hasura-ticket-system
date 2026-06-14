export function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return <div className="center-state" role="status"><span className="spinner" />{label}</div>;
}
