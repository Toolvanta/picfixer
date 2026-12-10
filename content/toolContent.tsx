import Link from "next/link";
import type { Step } from "#shared/ui";
import { site } from "../site.config";

export type ToolGuide = {
  steps: Step[];
  faqs: { q: string; a: string }[];
  about: React.ReactNode;
};

type GuideSpec = {
  steps: Step[];
  faqs: { q: string; a: string }[];
  whenToUse: string;
  howItWorks: string;
  workflowNotes: string;
  formatsAndPrivacy: string;
  limits: string;
  blogSlug: string;
  blogTitle: string;
};

const TOOL_SPECS: Record<string, GuideSpec> = {
  "": {
    steps: [
      { title: "Drop a portrait, product or pet photo", text: "Choose any JPG, PNG or WebP image from your device or paste directly with Ctrl+V. Nothing uploads to a server." },
      { title: "Run automatic subject isolation", text: "Photo Magic loads the local cutout engine on first file drop and removes busy backdrops cleanly in seconds." },
      { title: "Refine fine edges with keep/erase brush", text: "Check the subject against a transparency checkerboard or drag the violet wand divider across before and after." },
      { title: "Export transparent PNG, colour backdrop or ZIP", text: "Download crisp cutout PNGs with transparent edges or pick white, peach or custom studio backdrop colours." },
    ],
    whenToUse:
      "Prepare clean e-commerce product shots, resume headshots, podcast cover portraits, sticker graphics and transparent overlays for presentation slides without monthly subscriptions, watermarks or cloud wait queues.",
    howItWorks:
      "When you drop your first photo, the client segmentation worker evaluates subject foreground probability per pixel, refines hair and shoulder alpha feathering, and keeps original pixels sharply masked inside your browser tab.",
    workflowNotes:
      "Switching the studio backdrop preview between checkerboard transparency, crisp white, dark slate `#141022` and soft peach helps you catch faint halo fringes immediately. If any garment edge looks soft, step back in one brush pass before exporting the full resolution PNG.",
    formatsAndPrivacy:
      "Accepted inputs cover JPG, PNG and WebP directly from phone galleries, camera imports or Ctrl+V clipboard pastes. Because model weights cache inside your browser storage after the first run, family portraits, ID headshots and unreleased product photos never cross a remote API.",
    limits:
      "High-contrast subjects against uncluttered backgrounds separate fastest. Very large camera files (over 12 MP) automatically scale safely on phones to prevent tab memory exhaustion while preserving crisp edge quality.",
    blogSlug: "turn-photo-into-colouring-page",
    blogTitle: "Turn a family photo into a colouring page your kids will actually use",
    faqs: [
      { q: "Are my portraits sent to any server for background removal?", a: "No. Both the cutout engine and image decoding execute inside your browser tab after initial model caching." },
      { q: "Does output preserve genuine alpha transparency?", a: "Yes. Exporting as PNG writes a true 32-bit RGBA image with clean feathered transparency over any background." },
      { q: "Why does the model only load when I drop an image?", a: "Lazy loading keeps initial page weight small so the site opens rapidly on mobile networks until you actually process a photo." },
      { q: "Can I refine missed strands or stray pixels?", a: "Yes. Switch between Keep and Erase brushes in the refinement strip to touch up fine edges before exporting." },
    ],
  },
  "background-blur-and-replace": {
    steps: [
      { title: "Drop your portrait or product photo", text: "Upload or paste a JPG, PNG or WebP picture into the left split panel." },
      { title: "Choose bokeh blur or backdrop replacement", text: "Dial DSLR-style background blur intensity or swap in solid studio tones, gradients or a custom scene image." },
      { title: "Preview with the draggable wand wipe", text: "Compare natural sharp focus on your subject against the softened backdrop side by side." },
      { title: "Save clean PNG or JPG locally", text: "Download the finished portrait with full privacy and zero watermarks." },
    ],
    whenToUse:
      "Soften messy living-room clutter behind video-call profile photos, isolate handmade crafts on clean studio tones for marketplaces, or match corporate headshot backgrounds across remote team profiles.",
    howItWorks:
      "This workspace reuses the Photo Magic subject foreground mask engine, applying multi-pass Gaussian blur strictly to background alpha regions or compositing crisp studio gradients underneath the subject.",
    workflowNotes:
      "A gentle blur radius of 8 to 14 pixels usually mimics a realistic 50mm f/2.0 lens without creating harsh artificial halos around shoulders. When replacing a background for print thumbnails or social banners, add subtle edge feathering so the subject settles naturally.",
    formatsAndPrivacy:
      "All foreground compositing happens inside an offscreen canvas buffer in your own device memory. Export lighter JPG files when posting filled portraits online or lossless PNG when layering further inside design software.",
    limits:
      "Portrait shots with clear lighting separation between subject and backdrop yield the smoothest bokeh transitions. Extreme backlit hair wisps benefit from adjusting edge softness slightly lower before downloading.",
    blogSlug: "turn-photo-into-colouring-page",
    blogTitle: "Turn a family photo into a colouring page your kids will actually use",
    faqs: [
      { q: "Is this true background blur instead of radial vignette blur?", a: "Yes. Foreground subject pixels stay sharp inside the segmentation mask while surrounding backdrop pixels receive depth blur." },
      { q: "Can I upload my own office or studio backdrop?", a: "Yes. Select Custom Image in the center strip to composite your subject over any local backdrop photo." },
      { q: "Which output format should I pick after replacing a background?", a: "Pick JPG for smaller social uploads with filled backdrops, or PNG if you want lossless studio quality." },
      { q: "Does it work on smartphones offline after first load?", a: "Yes. Once page assets and local weights are cached in your browser, edits run completely offline." },
    ],
  },
  "ai-upscaler": {
    steps: [
      { title: "Drop a small or soft image", text: "Select thumbnails, vintage digital scans, UI crops or compressed social images you want enlarged." },
      { title: "Pick 2x or 4x enlargement scale", text: "Choose 2x for balanced speed and clarity or 4x for wall print preparation, plus crisp detail weight." },
      { title: "Inspect edges at zoomed comparison", text: "Slide the wand wipe to confirm sharper contours without blocky upscaling rings." },
      { title: "Export enlarged high-resolution PNG", text: "Save the upscaled result and verify print DPI sizes right inside Photo Print Size Chooser." },
    ],
    whenToUse:
      "Rescue tiny web graphics, enlarge cropped smartphone snapshots before framing, prepare low-resolution logo scans for screenprinting, or check how far 640px photos can cleanly scale for 4x6 prints.",
    howItWorks:
      "Images split into overlapping memory-safe tiles, pass through edge-directed super-resolution sharpening and detail restoration, and blend seamlessly along tile overlaps to avoid out-of-memory browser crashes.",
    workflowNotes:
      "Check compressed social images first: heavy JPEG ringing blocks often look cleaner if you start at 2x magnification with moderate edge detail before judging whether 4x helps for larger prints.",
    formatsAndPrivacy:
      "Works locally with JPG, PNG and WebP files without queuing personal snapshots on external GPU servers. Outputs export as uncompressed 24-bit PNGs so zero new JPEG compression artifacts are introduced.",
    limits:
      "Upscaling reconstructs plausible edges from existing pixels rather than inventing unreadable license plates or distant tiny text. Expect slower runtimes on 4x upscales of photos wider than 1500 px on older phones.",
    blogSlug: "turn-photo-into-colouring-page",
    blogTitle: "Turn a family photo into a colouring page your kids will actually use",
    faqs: [
      { q: "Why does tiling happen automatically?", a: "Processing overlapping tiles prevents 4x upscaled buffers from exceeding browser canvas limits on mid-range phones." },
      { q: "When should I pick 2x instead of 4x?", a: "If your source image is already 1200 px wide, 2x reaches 2400 px for crisp 4x6 prints much faster than 4x." },
      { q: "Can I check print sharpness afterward?", a: "Yes. Drop the exported PNG into our Photo Print Size Chooser to verify exact DPI ratings." },
      { q: "Does upscaling fix severe motion blur?", a: "Mild softness sharpens nicely, while extreme motion streaks still remain partially blurred." },
    ],
  },
  "auto-face-blur": {
    steps: [
      { title: "Add event, school or street photos", text: "Drop single shots or multiple pictures into the browser workbench without uploading faces online." },
      { title: "Detect all visible faces locally", text: "The on-device face locator scans eye/face contours entirely inside your device memory." },
      { title: "Click individual faces to include or exclude", text: "Toggle any detected box off to keep friends visible while pixelating or blacking out bystanders." },
      { title: "Download redacted images or ZIP batch", text: "Export flattened PNGs/JPGs whose obscured face regions cannot be un-blurred." },
    ],
    whenToUse:
      "Anonymize school field-trip pictures before sharing in parent groups, comply with GDPR street-photography norms before publishing blog photos, or mask minors in community sports recaps.",
    howItWorks:
      "On-device face detection locates face rectangles locally (using built-in browser face detection when available and local skin/landmark geometry fallback), then writes solid blocks or oversized mosaic averaging directly over the RGBA pixels on export.",
    workflowNotes:
      "Always inspect crowded event shots once before hitting download. Clicking any box toggles its mask off or on, and you can finish missed background bystanders in one swipe inside Blur, Pixelate and Redact.",
    formatsAndPrivacy:
      "Every step happens in-browser with zero image transmission. Exporting flattened canvas PNGs or JPGs destroys both the obscured face pixels and original GPS camera tags simultaneously.",
    limits:
      "Very small background faces under 24 px wide or steep side profiles may need one quick manual click in Blur, Pixelate and Redact for full coverage.",
    blogSlug: "remove-location-from-photos-before-sharing",
    blogTitle: "Remove the location from your photos before you post them",
    faqs: [
      { q: "Are faces ever sent to a cloud vision API?", a: "Never. Detection and pixel redaction both execute locally inside your browser." },
      { q: "Is mosaic pixelation safer than light Gaussian blur?", a: "Solid black boxes are completely irreversible. Large block pixelation is far safer than gentle blur for sensitive publishing." },
      { q: "Can I keep one person's face unblurred?", a: "Yes. Click any box overlay on the input canvas to toggle that specific face exception." },
      { q: "Does exporting also clear GPS tags?", a: "Canvas re-encoding drops EXIF headers by default; pair with GPS Location Remover if sharing original files separately." },
    ],
  },
  "screenshot-auto-redact": {
    steps: [
      { title: "Drop a screenshot containing personal info", text: "Works with chat threads, bank receipts, support tickets, delivery notices and bug screenshots." },
      { title: "Scan text regions automatically in browser", text: "Local pattern recognition locates email addresses, phone numbers, card digits and national IDs like CNIC or Aadhaar." },
      { title: "Review flagged boxes before blacking out", text: "Toggle false positives off or add extra boxes before flattening pixels permanently." },
      { title: "Export safely blackened PNG", text: "Download clean redacted screenshots whose covered pixel bytes contain pure black (#000000)." },
    ],
    whenToUse:
      "Clean up customer support bug reports, redact order confirmations before posting product reviews, or scrub phone numbers and national ID strings from tutorial screenshots.",
    howItWorks:
      "On-device text analysis runs inside your browser (pairing browser TextDetector / structured line contrast scanning or pasted clipboard audit text with regular-expression classifiers) to match emails, phones, card sequences, 12-digit IDs and Pakistan CNIC numbers (#####-#######-#).",
    workflowNotes:
      "Solid black RGB(0,0,0) rectangles are pre-selected because stylized fonts inside receipts or chats remain dangerously readable behind shallow gaussian blur filters. Use the box list or manual draw pass to catch usernames or avatars before downloading.",
    formatsAndPrivacy:
      "Works natively on PNG, JPG and WebP captures copied straight from Windows Snipping Tool or macOS Screenshots via Ctrl+V paste without writing temporary server copies.",
    limits:
      "Low-resolution compressed chat screenshots or rotated handwritten scans may hide small characters from automatic text boxes; always verify visually before posting publicly.",
    blogSlug: "remove-location-from-photos-before-sharing",
    blogTitle: "Remove the location from your photos before you post them",
    faqs: [
      { q: "Does screenshot text recognition work offline after loading?", a: "Yes. Once loaded in your browser session, screenshots and matched text regions never leave your device." },
      { q: "Why does Solid Black default instead of Blur?", a: "Blurred digits can sometimes be inferred or reconstructed; solid black RGB(0,0,0) leaves zero underlying pixel entropy." },
      { q: "Which local ID patterns are scanned?", a: "Standard email addresses, international phone numbers, 13-19 digit card numbers, 12-digit Aadhaar-style IDs and CNIC #####-#######-# patterns." },
      { q: "Can I adjust boxes if an order total got flagged?", a: "Yes. Click any detected box toggle in the review panel to uncheck safe text prior to export." },
    ],
  },
};

function defaultGuideFor(slug: string, name: string, intro: string): GuideSpec {
  const isPrivacy = [
    "exif-viewer-remover",
    "remove-gps-from-photos",
    "image-metadata-editor",
    "photo-date-fixer",
    "blur-pixelate-redact",
    "hide-text-in-image",
  ].includes(slug);

  const isCraft = [
    "photo-to-colouring-page",
    "photo-to-line-art",
    "photo-to-stencil",
    "cross-stitch-pattern",
    "diamond-painting-grid",
    "photo-print-size-chooser",
  ].includes(slug);

  const isOptics = [
    "depth-of-field-calculator",
    "exposure-triangle-simulator",
    "golden-hour-calculator",
    "focal-length-equivalent",
  ].includes(slug);

  const isCompare = [
    "image-similarity-compare",
    "pixel-peeper",
    "image-difference-highlighter",
  ].includes(slug);

  const blogSlug = isPrivacy
    ? "remove-location-from-photos-before-sharing"
    : "turn-photo-into-colouring-page";
  const blogTitle = isPrivacy
    ? "Remove the location from your photos before you post them"
    : "Turn a family photo into a colouring page your kids will actually use";

  if (isOptics) {
    return {
      steps: [
        { title: "Select camera sensor or coordinates", text: "Pick your camera format or shoot coordinates directly in the left panel." },
        { title: "Adjust optical or date sliders", text: "Fine-tune focal length, f-stop aperture, shutter speed or shoot date in the center strip." },
        { title: "Inspect instant calculated values", text: "View real thin-lens optics, EV exposure balance or solar light windows on the right panel." },
        { title: "Apply settings directly to your shoot", text: "Use the calculated limits immediately on location with offline accuracy and keyboard accessibility." },
      ],
      whenToUse: `${intro} Useful when planning landscape hyperfocal framing, matching lens perspectives across camera upgrades, or scheduling outdoor portrait shoots during soft golden hour light.`,
      howItWorks:
        "All optical equations (hyperfocal thin-lens formulas, crop-factor trigonometry, EV stop logs and NOAA solar astronomical equations) execute instantly inside browser JavaScript with zero server round trips.",
      workflowNotes:
        "Bookmarking this calculator before field shoots lets you double-check lens magnification or twilight timing even when mobile reception disappears. Values use tabular digits so numbers never jump horizontally as you slide controls.",
      formatsAndPrivacy:
        "Optical tools process purely numeric camera parameters. When Golden Hour uses optional browser GPS coordinates on a button click, your location stays transient in memory and is never persisted to disk or remote logs.",
      limits:
        "Optical circle-of-confusion thresholds assume standard 8x10 inch prints viewed at arm's length. For heavy cropping or billboard prints, step down one full f-stop for safety.",
      blogSlug,
      blogTitle,
      faqs: [
        { q: `Does ${name} store my GPS location or camera setup?`, a: "No. Coordinates and lens inputs stay strictly in your current browser session." },
        { q: "Are crop factors calculated diagonally or horizontally?", a: "Standard photography crop factors use diagonal sensor ratios relative to a 36x24mm full-frame reference." },
        { q: "Does Golden Hour use my device timezone?", a: "Yes. Browser Intl date formatting prints sunrise, golden hour and blue hour windows in your local device clock." },
        { q: "Can I verify actual image pixel sharpness afterward?", a: "Yes. Open our Photo Print Size Chooser or Pixel Peeper to inspect real exported photos at up to 800% zoom." },
      ],
    };
  }

  return {
    steps: [
      { title: "Drop your photo or load a sample", text: "Drag and drop JPG, PNG or WebP images, paste with Ctrl+V, or click the sample button to preview immediately." },
      { title: "Tune settings in the center strip", text: `Adjust ${name.toLowerCase()} presets using keyboard-accessible sliders and dropdowns.` },
      { title: "Compare Before and After with the wand wipe", text: "Drag the violet wand handle across the result panel to inspect details before saving." },
      { title: "Download clean PNG, SVG or ZIP output", text: "Export high-resolution files directly to your device with zero watermarks or uploads." },
    ],
    whenToUse: isPrivacy
      ? `${intro} Essential before sending original camera photos on messaging apps, forums, classified marketplaces, or work ticketing systems where hidden tags or visible text leak private data.`
      : isCraft
        ? `${intro} Built for parents making home activity sheets, Cricut and Silhouette vinyl crafters, cross-stitch makers and anyone framing family prints at local copy shops.`
        : isCompare
          ? `${intro} Ideal for QA UI visual regression checks, inspecting WebP vs JPG compression clarity side by side, or confirming subtle retouches before client delivery.`
          : `${intro} Great for social posts, thumbnails, nostalgic camera prints, clean memes and creative vector or raster textures.`,
    howItWorks: isPrivacy
      ? "Browser byte arrays inspect and modify JPEG APP1/APP13 or PNG chunks directly without decompressing image pixels, keeping lossless visual clarity while wiping sensitive headers or overwriting redaction boxes cleanly."
      : "Typed pixel arrays process inside HTML5 Canvas buffers on your own device without ever transmitting bytes across the internet, pairing responsive split-panel previews with deterministic vector SVG or lossless PNG output.",
    workflowNotes: isPrivacy
      ? "Before sharing any edited privacy file, re-open the exported result here or inspect the side-by-side summary table to confirm GPS coordinates, artist names or solid black pixel overrides took effect cleanly."
      : isCraft
        ? "Clean lighting and high contrast between subject and wall yield the neatest printable patterns, sturdy stencil bridges and readable stitch legends. Use our Background Remover first if the original room is cluttered."
        : "Drag the purple wand knob across the result preview or press Left/Right arrow keys while focused to compare exact tone, alignment and pixel fidelity before clicking download.",
    formatsAndPrivacy:
      "Accepts standard browser images (JPG, PNG, WebP) and clipboard screenshots (Ctrl+V). Recent slider choices save locally in browser storage via safeStorage and can be cleared anytime from your browser settings or our cookie page.",
    limits: isCraft
      ? "Crisp high-contrast photos produce cleaner outlines, stencil bridges and embroidery symbols than dark, noisy night snapshots. Try brightening backlit portraits before generating craft charts."
      : "Browser memory handles typical phone photos cleanly up to ~16 megapixels. For huge multi-file batches on phones, split into groups of 15-25 files for snappy responsiveness.",
    blogSlug,
    blogTitle,
    faqs: [
      { q: `Is ${name} free without daily caps or watermarks?`, a: "Yes. Every tool on Photo Magic is free, unlimited and exports completely clean files with no watermark." },
      { q: "Do my images stay on my device?", a: "Yes. Processing runs locally in HTML5 Canvas, WebCrypto and typed arrays inside your browser tab." },
      { q: "What formats are supported?", a: "Drop JPG, PNG or WebP images directly from desktop or mobile. Header-editing EXIF tools work losslessly on JPEG files." },
      { q: "Which browser works best?", a: "Any modern Chrome, Edge, Safari or Firefox release on desktop, iPhone or Android supports all tools seamlessly." },
    ],
  };
}

export function getToolGuide(slug: string): ToolGuide {
  const tool = site.tools.find((t) => t.slug === slug) ?? site.tools[0];
  const spec = TOOL_SPECS[slug] ?? defaultGuideFor(slug, tool.name, tool.intro ?? tool.description);
  const relatedList = (tool.related ?? [])
    .map((s) => site.tools.find((t) => t.slug === s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return {
    steps: spec.steps,
    faqs: spec.faqs,
    about: (
      <div style={{ display: "grid", gap: "1rem" }}>
        <h3>Why and when to use {tool.name}</h3>
        <p>{spec.whenToUse}</p>
        <h3>How local browser processing works</h3>
        <p>{spec.howItWorks}</p>
        <h3>Workflow notes for cleaner results</h3>
        <p>{spec.workflowNotes}</p>
        <h3>Supported formats and device privacy</h3>
        <p>{spec.formatsAndPrivacy}</p>
        <h3>Practical tips and limits</h3>
        <p>{spec.limits}</p>
        <h3>Helpful guides and related tools</h3>
        <p>
          Read our practical walkthrough:{" "}
          <Link href={`/blog/${spec.blogSlug}/`}>{spec.blogTitle}</Link>. Need file compression, format conversion or passport grids instead? Visit our sister site{" "}
          <a href="https://imgshrink.netlify.app/" target="_blank" rel="noopener">
            Image Studio
          </a>{" "}
          or explore related Photo Magic tools below:
        </p>
        {relatedList.length > 0 && (
          <ul>
            {relatedList.map((rel) => (
              <li key={rel.slug}>
                <Link href={rel.slug ? `/${rel.slug}/` : "/"}>{rel.name}</Link>: {rel.description}
              </li>
            ))}
          </ul>
        )}
      </div>
    ),
  };
}
