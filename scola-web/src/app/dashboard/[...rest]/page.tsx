import { ComingSoon } from "@/components/shared/ComingSoon";

function titleFromSlug(rest: string[]): string {
  const last = rest[rest.length - 1] ?? "";
  return last
    .split("-")
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" ") || "Coming soon";
}

export default function CatchAllPage({ params }: { params: { rest: string[] } }) {
  return (
    <ComingSoon
      title={titleFromSlug(params.rest)}
      subtitle="This page isn’t built yet — only the role overviews and settings are wired up in this scaffold."
    />
  );
}
