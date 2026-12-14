import { renderToString } from "react-dom/server";
import { ClassicPage } from "./classic/ClassicPage";
import { parseRoute, routeMeta } from "./routes";

export function render(url: string) {
  const route = parseRoute(url);
  const html = renderToString(<ClassicPage route={route} nav={() => {}} />);
  return { html, meta: routeMeta(route) };
}

import { caseStudies } from "./content";
export const slugs = caseStudies.map((c) => c.slug);
