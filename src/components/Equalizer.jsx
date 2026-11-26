// Petit égaliseur animé (transform uniquement, donc peu coûteux)
export default function Equalizer({ playing }) {
  return (
    <span className={`eq ${playing ? '' : 'paused'}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
