import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { getToolGuide } from "../../content/toolContent";
import { site } from "../../site.config";
import { OpticsAndPrintWorkbench } from "../_components/workbenches/CompareAndOpticsWorkbench";

const SLUG = "exposure-triangle-simulator" as const;
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  const guide = getToolGuide(SLUG);
  return (
    <ToolPage site={site} slug={SLUG} steps={guide.steps} faqs={guide.faqs} about={guide.about}>
      <OpticsAndPrintWorkbench slug={SLUG} />
    </ToolPage>
  );
}
