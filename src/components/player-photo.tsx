import { useState } from "react";
import { UserRound } from "lucide-react";

export function PlayerPhoto({
  photo,
  name,
  className,
  loading = "lazy",
}: {
  photo?: string | null;
  name: string;
  className: string;
  loading?: "eager" | "lazy";
}) {
  const [failed, setFailed] = useState(false);
  const photoId = photo?.match(/^(\d+)(?:\.[a-z]+)?$/i)?.[1];
  const src = photoId
    ? `https://resources.premierleague.com/premierleague/photos/players/110x140/p${photoId}.png`
    : null;

  if (!src || failed) {
    return (
      <span className={`${className} player-photo-fallback`} role="img" aria-label={name}>
        <UserRound aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      className={className}
      src={src}
      alt={name}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
