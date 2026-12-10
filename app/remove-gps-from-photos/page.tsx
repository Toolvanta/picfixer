import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { getToolGuide } from "../../content/toolContent";
import { site } from "../../site.config";
import { ExifPrivacyWorkbench } from "../_components/workbenches/ExifPrivacyWorkbench";

const SLUG = "remove-gps-from-photos" as const;
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  const guide = getToolGuide(SLUG);
  return (
    <ToolPage site={site} slug={SLUG} steps={guide.steps} faqs={guide.faqs} about={guide.about}>
      <ExifPrivacyWorkbench slug={SLUG} />
    </ToolPage>
  );
}
