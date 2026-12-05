export default function LoadingMessage({ children = 'Chargement…' }) {
  return <p className="state-message" role="status">{children}</p>;
}
