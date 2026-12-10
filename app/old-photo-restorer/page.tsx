import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { getToolGuide } from "../../content/toolContent";
import { site } from "../../site.config";
import { RestoreAndEraseWorkbench } from "../_components/workbenches/RestoreAndEraseWorkbench";

const SLUG = "old-photo-restorer" as const;
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  const guide = getToolGuide(SLUG);
  return (
    <ToolPage site={site} slug={SLUG} steps={guide.steps} faqs={guide.faqs} about={guide.about}>
      <RestoreAndEraseWorkbench mode="restore" />
    </ToolPage>
  );
}
