import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/player-photo/$photoId")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const photoId = new URL(request.url).pathname.match(
          /^\/api\/player-photo\/(\d+)$/,
        )?.[1];
        if (!photoId) return new Response("Invalid player photo", { status: 400 });

        const response = await fetch(
          `https://resources.premierleague.com/premierleague/photos/players/110x140/p${photoId}.png`,
          { cache: "force-cache" },
        );
        if (!response.ok || !response.body) {
          return new Response("Player photo not found", { status: 404 });
        }

        return new Response(response.body, {
          headers: {
            "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
            "Content-Type": "image/png",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
