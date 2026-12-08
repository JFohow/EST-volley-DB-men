import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/women")({
  head: () => ({
    meta: [
      { title: "Estonian Women's National Volleyball Team Statistical Database" },
      {
        name: "description",
        content:
          "Statistical database of the Estonian women's national volleyball team (in progress).",
      },
    ],
  }),
  component: () => <Outlet />,
});
