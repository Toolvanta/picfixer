import type { SiteConfig } from "#shared/seo";

// Project #2 - Photo Magic (https://picfixer.netlify.app) - local: http://localhost:4003
// Set ready: true once a tool is built and tested; only ready tools go in navigation and sitemap.
export const site: SiteConfig = {
  name: "Photo Magic",
  tagline: "Smart photo fixes, fun effects and privacy scrubbing.",
  description:
    "Remove photo backgrounds, blur faces, strip EXIF and turn pictures into sketches or pixel art. Free, private and processed in your browser, never uploaded.",
  url: "https://picfixer.netlify.app",
  layout: "split",
  analytics: { gaId: "" },
  theme: { accent: "#8B5CF6", accent2: "#B4482C" },
  i18n: {
    defaultLocale: "en",
    locales: ["en", "es", "pt", "hi", "ur", "id", "fr", "de", "ar", "ru", "zh"],
  },
  extendedPages: {
    about: true,
    contact: true,
    blog: true,
    legal: true,
    sponsors: true,
    disclaimer: true,
    lastUpdated: "2026-12-06",
    localStorageKeys: [
      { key: "picfixer:exif:settings", purpose: "Remembers selected EXIF/XMP preservation rules and batch naming options." },
      { key: "picfixer:redact:settings", purpose: "Remembers default redaction mode (solid black, blur, pixelate) and brush size." },
      { key: "picfixer:effects:settings", purpose: "Remembers sketch, cartoon, colouring page, halftone and line art sliders." },
      { key: "picfixer:pixelart:settings", purpose: "Remembers pixel block size, preset palette and dithering toggle." },
      { key: "picfixer:ascii:settings", purpose: "Remembers ASCII character ramp, width and invert polarity." },
      { key: "picfixer:craft:settings", purpose: "Remembers paper size (A4 or US Letter), stitch/drill count and DPI preferences." },
      { key: "picfixer:camera:settings", purpose: "Remembers preferred sensor size, distance unit and locale formatting." },
      { key: "picfixer:locale", purpose: "Remembers dismissed language banner or chosen UI language." },
      {
        key: "CacheStorage / IndexedDB (onnxruntime / segmentation / ocr)",
        purpose: "Optionally caches downloaded on-device AI model files locally inside your browser so you do not re-download them.",
      },
    ],
  },
  navGroups: [
    {
      label: "AI Fixes",
      slugs: ["", "background-blur-and-replace", "ai-upscaler", "old-photo-restorer", "object-eraser"],
    },
    {
      label: "Privacy",
      slugs: [
        "exif-viewer-remover",
        "remove-gps-from-photos",
        "image-metadata-editor",
        "photo-date-fixer",
        "auto-face-blur",
        "blur-pixelate-redact",
        "screenshot-auto-redact",
        "hide-text-in-image",
      ],
    },
    {
      label: "Fun Effects",
      slugs: [
        "photo-to-sketch-cartoon",
        "meme-maker",
        "image-to-ascii",
        "photo-to-pixel-art",
        "emoji-mosaic",
        "halftone-generator",
        "mirror-image-symmetry",
        "photo-date-stamp",
      ],
    },
    {
      label: "Craft & Print",
      slugs: [
        "photo-to-colouring-page",
        "photo-to-line-art",
        "photo-to-stencil",
        "cross-stitch-pattern",
        "diamond-painting-grid",
        "photo-print-size-chooser",
      ],
    },
    {
      label: "Compare",
      slugs: ["image-similarity-compare", "pixel-peeper", "image-difference-highlighter"],
    },
    {
      label: "Camera Maths",
      slugs: [
        "depth-of-field-calculator",
        "exposure-triangle-simulator",
        "golden-hour-calculator",
        "focal-length-equivalent",
      ],
    },
  ],
  tools: [
    // Group 1: AI Fixes (5 tools)
    {
      slug: "",
      name: "Background Remover",
      h1: "Remove Background from Photo Free in Your Browser",
      description:
        "Cut subjects cleanly out of portraits and product photos in your browser. Refine edges with a brush and export transparent PNGs or ZIP batches privately.",
      intro:
        "Remove messy backgrounds on your own device with a split preview and draggable wand wipe. Keep transparent edges or place subjects on a clean studio backdrop.",
      keywords: ["remove background from photo", "free background remover", "transparent png maker", "browser cutout tool"],
      related: ["background-blur-and-replace", "object-eraser", "photo-to-colouring-page", "blur-pixelate-redact"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "background-blur-and-replace",
      name: "Background Blur & Replace",
      h1: "Background Blur and Replace - Portrait Mode Online",
      description:
        "Blur distracting photo backgrounds like DSLR bokeh or replace them with solid colours, gradients or custom scenes locally in your browser without uploads.",
      intro:
        "Separate subject and backdrop on-device, dial smooth portrait depth blur, or swap in a solid studio colour, soft gradient or custom background photo.",
      keywords: ["blur photo background", "replace photo background", "portrait bokeh effect", "backdrop changer"],
      related: ["", "old-photo-restorer", "blur-pixelate-redact", "depth-of-field-calculator"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "ai-upscaler",
      name: "AI Upscaler",
      h1: "AI Image Upscaler 2x and 4x in Browser",
      description:
        "Enlarge low-resolution photos 2x or 4x in your browser with sharp tiled super-resolution processing, before-and-after wipe slider and complete local privacy.",
      intro:
        "Boost small portraits, thumbnails and old snapshots 2x or 4x cleanly using tiled client-side upscaling inside a Web Worker with zero cloud queues.",
      keywords: ["ai image upscaler", "enlarge photo 4x free", "browser super resolution", "upscale small image"],
      related: ["old-photo-restorer", "pixel-peeper", "photo-print-size-chooser", ""],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "old-photo-restorer",
      name: "Old Photo Restorer",
      h1: "Old Photo Restorer - Fix Scratches and Faded Prints",
      description:
        "Repair faded vintage prints, restore colour contrast, balance warm yellow casts and paint over scratches and dust spots locally right in your browser.",
      intro:
        "Recover dynamic range in washed-out scans, neutralise yellowed paper casts with auto-levels, and brush away creases or tears using local patch repair.",
      keywords: ["old photo restorer", "fix scratched photo", "restore faded family photo", "repair vintage picture"],
      related: ["object-eraser", "ai-upscaler", "photo-print-size-chooser", "photo-to-sketch-cartoon"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "object-eraser",
      name: "Image Object Eraser",
      h1: "Image Object Eraser - Remove Unwanted Items Cleanly",
      description:
        "Paint over stray objects, photobombers, wires or blemishes in any photo and fill the masked zone cleanly from surrounding pixels inside your browser.",
      intro:
        "Mask unwanted distractions with an adjustable brush and let our multi-pass texture inpainting worker fill the region seamlessly from surrounding pixels.",
      keywords: ["image object eraser", "remove object from photo", "photo blemish remover", "inpaint brush online"],
      related: ["old-photo-restorer", "blur-pixelate-redact", "", "background-blur-and-replace"],
      lastModified: "2026-12-06",
      ready: false,
    },

    // Group 2: Privacy (8 tools)
    {
      slug: "exif-viewer-remover",
      name: "EXIF Viewer & Remover",
      h1: "EXIF Metadata Viewer and Privacy Remover",
      description:
        "Inspect hidden EXIF, XMP and IPTC camera tags plus GPS coordinates on a map-free list, then strip all metadata losslessly without re-encoding pixels.",
      intro:
        "Check exactly what your phone or camera stored inside a photo before sharing, highlight sensitive fields like GPS or serials, and wipe JPEG metadata losslessly.",
      keywords: ["exif viewer remover", "strip photo metadata", "check image gps online", "remove exif free"],
      related: ["remove-gps-from-photos", "image-metadata-editor", "photo-date-fixer", "blur-pixelate-redact"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "remove-gps-from-photos",
      name: "GPS Location Remover Batch",
      h1: "Remove GPS Location from Photos in Batch",
      description:
        "Strip exact latitude, longitude and altitude GPS tags from dozens of JPG photos at once while keeping camera, date and orientation tags safely intact.",
      intro:
        "Drop a whole folder of phone pictures to erase embedded GPS location tags without touching image pixels or re-compressing, then download one tidy ZIP.",
      keywords: ["remove gps from photos", "strip photo location batch", "delete exif gps online", "privacy gps scrubber"],
      related: ["exif-viewer-remover", "image-metadata-editor", "photo-date-fixer", "blur-pixelate-redact"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "image-metadata-editor",
      name: "Image Metadata Editor",
      h1: "Edit Image EXIF Metadata Without Re-encoding",
      description:
        "Update Date Taken, photographer artist name, copyright notice, camera model and description directly inside JPG EXIF tags locally with zero quality loss.",
      intro:
        "Correct missing credits, copyright notices, camera labels or capture timestamps inside JPEG headers in your browser while leaving pixel data untouched.",
      keywords: ["edit exif metadata", "change photo copyright", "jpeg exif editor online", "edit date taken"],
      related: ["exif-viewer-remover", "photo-date-fixer", "remove-gps-from-photos", "photo-date-stamp"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "photo-date-fixer",
      name: "Photo Date Fixer for Albums",
      h1: "Fix and Shift Photo Dates in Batch for Albums",
      description:
        "Parse capture dates from filenames like IMG_20240312 or shift all EXIF timestamps by hours and days across a batch so travel albums sort properly.",
      intro:
        "Restore sorted chronological albums after wrong camera clock settings or chat exports by shifting timestamps or reading dates straight from filenames.",
      keywords: ["fix photo date exif", "shift camera timestamps", "batch exif date editor", "album date fixer"],
      related: ["image-metadata-editor", "exif-viewer-remover", "photo-date-stamp", "remove-gps-from-photos"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "auto-face-blur",
      name: "Auto Face Blur",
      h1: "Automatic Face Blur for Group and Event Photos",
      description:
        "Detect faces automatically in group or classroom photos, pixelate or black out every face with irreversible pixels, and click individual faces to keep clear.",
      intro:
        "Protect privacy in school, event and street snapshots in seconds. Every detected face gets blurred or redacted locally, with click-to-toggle exceptions.",
      keywords: ["auto face blur", "blur faces in photo free", "anonymize event photos", "pixelate faces batch"],
      related: ["blur-pixelate-redact", "screenshot-auto-redact", "remove-gps-from-photos", "background-blur-and-replace"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "blur-pixelate-redact",
      name: "Blur, Pixelate and Redact",
      h1: "Blur, Pixelate or Black Out Sensitive Photo Areas",
      description:
        "Draw solid black redaction boxes, mosaic pixelation or smooth blur over ID numbers, faces and plates directly in your browser with irreversible pixel export.",
      intro:
        "Drag boxes or paint brush masks across confidential regions. Solid black redaction is the default for documents so obscured text cannot be recovered.",
      keywords: ["redact image free", "black out photo text", "pixelate image online", "blur sensitive photo"],
      related: ["screenshot-auto-redact", "auto-face-blur", "exif-viewer-remover", "hide-text-in-image"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "screenshot-auto-redact",
      name: "Screenshot Auto-Redact",
      h1: "Screenshot Auto-Redact - Emails, Phones and IDs",
      description:
        "Scan screenshots locally in your browser to find email addresses, phone numbers, card digits and national ID numbers, review boxes and black them out.",
      intro:
        "Keep support chats, bank receipts and bug reports safe before posting. On-device text detection flags personal identifiers so you can redact them cleanly.",
      keywords: ["screenshot auto redact", "hide email in screenshot", "redact phone numbers", "blur sensitive screenshot"],
      related: ["blur-pixelate-redact", "auto-face-blur", "hide-text-in-image", "exif-viewer-remover"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "hide-text-in-image",
      name: "Hide Text in Image",
      h1: "Hide Secret Text Inside a PNG Image (Steganography)",
      description:
        "Embed hidden notes inside lossless PNG pixels using LSB steganography with optional AES-GCM password encryption locally in your browser, plus instant decode.",
      intro:
        "Tuck a private message or verification hash into pixel least-significant bits with optional WebCrypto password locking, and extract messages cleanly from PNGs.",
      keywords: ["hide text in image", "lsb steganography online", "encrypt secret message png", "image steganography"],
      related: ["exif-viewer-remover", "blur-pixelate-redact", "image-similarity-compare", "image-difference-highlighter"],
      lastModified: "2026-12-06",
      ready: false,
    },

    // Group 3: Fun Effects (8 tools)
    {
      slug: "photo-to-sketch-cartoon",
      name: "Photo to Sketch and Cartoon",
      h1: "Photo to Pencil Sketch and Cartoon Converter",
      description:
        "Transform any portrait or landscape into a graphite pencil sketch or cel-shaded cartoon illustration in your browser with edge and tone controls.",
      intro:
        "Switch between dodge-blended charcoal pencil strokes and flat-shaded comic cartoon outlines, complete with a split wand comparison slider.",
      keywords: ["photo to pencil sketch", "cartoonizer online free", "photo sketch effect", "turn picture into cartoon"],
      related: ["photo-to-colouring-page", "photo-to-line-art", "halftone-generator", "photo-to-pixel-art"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "meme-maker",
      name: "Meme Maker",
      h1: "Free Meme Maker With Custom Captions and No Watermark",
      description:
        "Create classic top-and-bottom memes or multi-box social captions with outlined typography, clean built-in templates and instant PNG/JPG export, watermark-free.",
      intro:
        "Upload any picture or pick a clean blank starter canvas, layer bold outlined top/bottom or free-position captions, and save crisp memes locally.",
      keywords: ["free meme maker", "add meme text online", "no watermark meme generator", "caption photo online"],
      related: ["emoji-mosaic", "photo-to-pixel-art", "mirror-image-symmetry", "photo-date-stamp"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "image-to-ascii",
      name: "Image to ASCII",
      h1: "Image to ASCII Art Converter - Text and PNG",
      description:
        "Turn photos and logos into crisp monospace ASCII text art, detailed Unicode block art or coloured HTML characters with one-click copy and PNG export.",
      intro:
        "Map image brightness onto classic ASCII, shaded Unicode blocks or minimal binary ramps, tune column width and contrast, and copy text or export PNG.",
      keywords: ["image to ascii", "ascii art generator", "photo to text art", "ansi block art maker"],
      related: ["photo-to-pixel-art", "emoji-mosaic", "halftone-generator", "photo-to-sketch-cartoon"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "photo-to-pixel-art",
      name: "Photo to Pixel Art",
      h1: "Photo to Pixel Art Converter - Retro Palettes",
      description:
        "Convert photos into clean retro pixel art with adjustable block size, Game Boy or PICO-8 colour palettes, optional dithering and crisp integer upscaling.",
      intro:
        "Downsample and quantise images into crisp 8-bit or 16-bit sprites using ordered Bayer or Floyd-Steinberg dithering with classic console palettes.",
      keywords: ["photo to pixel art", "8 bit pixel generator", "pixel art converter", "pico 8 palette converter"],
      related: ["cross-stitch-pattern", "diamond-painting-grid", "emoji-mosaic", "image-to-ascii"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "emoji-mosaic",
      name: "Emoji Mosaic",
      h1: "Turn Any Photo Into an Emoji Mosaic Art Grid",
      description:
        "Rebuild your portraits and icons out of nearest-colour Unicode emojis in your browser. Adjust tile resolution, copy the emoji grid text or download a PNG poster.",
      intro:
        "Match every cell in an image to the closest vibrant emoji tone, inspect the copyable chat-ready text mosaic, or render a high-resolution poster.",
      keywords: ["emoji mosaic generator", "photo to emoji art", "emoji picture maker", "text emoji mosaic"],
      related: ["photo-to-pixel-art", "image-to-ascii", "meme-maker", "halftone-generator"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "halftone-generator",
      name: "Image to Dot Matrix and Halftone",
      h1: "Halftone and Dot Matrix Screen Generator (SVG & PNG)",
      description:
        "Turn photos into retro print halftone dots, line screens or 4-plate CMYK separations in your browser with editable dot spacing, screen angle, SVG and PNG.",
      intro:
        "Simulate risograph, screenprint and newspaper dots by tuning pitch, angle and dot geometry, with crisp vector SVG or print-ready PNG output.",
      keywords: ["halftone generator", "image to dot matrix", "cmyk halftone svg", "screenprint dots online"],
      related: ["photo-to-stencil", "photo-to-sketch-cartoon", "photo-to-line-art", "image-to-ascii"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "mirror-image-symmetry",
      name: "Image Mirror and Symmetry Maker",
      h1: "Mirror Image and Kaleidoscope Symmetry Maker",
      description:
        "Create seamless left-right mirror doubles, 4-way quad reflections or radial kaleidoscope mandalas from any photo with a live draggable symmetry axis.",
      intro:
        "Split photos vertically, horizontally, four ways or across 6-to-12 radial slices and slide the mirror line smoothly until composition locks into balance.",
      keywords: ["mirror image maker", "photo symmetry generator", "kaleidoscope picture tool", "4 way mirror photo"],
      related: ["meme-maker", "halftone-generator", "photo-to-sketch-cartoon", "photo-to-pixel-art"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "photo-date-stamp",
      name: "Photo Date Stamp Adder",
      h1: "Add Retro LCD or Clean Date Stamps to Photos",
      description:
        "Read EXIF capture dates automatically and stamp a classic 90s glowing orange digital date or clean minimalist caption across single photos or ZIP batches.",
      intro:
        "Bring back disposable camera nostalgia or organise event albums cleanly using your photo's real EXIF DateTimeOriginal or a custom date override.",
      keywords: ["photo date stamp", "90s orange date stamp", "add exif date to photo", "batch timestamp photo"],
      related: ["photo-date-fixer", "image-metadata-editor", "meme-maker", "exif-viewer-remover"],
      lastModified: "2026-12-06",
      ready: false,
    },

    // Group 4: Craft & Print (6 tools)
    {
      slug: "photo-to-colouring-page",
      name: "Photo to Colouring Page",
      h1: "Turn Any Photo Into a Printable Colouring Page",
      description:
        "Convert family portraits, pets and scenery into clean black outlines on bright white paper sized for A4 or US Letter printing at 300 DPI in your browser.",
      intro:
        "Extract clean inkable contours while suppressing noisy shading, dial stroke thickness for young kids or intricate adult pages, and export print-ready PNGs.",
      keywords: ["photo to colouring page", "turn photo into coloring sheet", "printable line drawing", "a4 coloring page maker"],
      related: ["photo-to-line-art", "photo-to-sketch-cartoon", "photo-to-stencil", ""],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "photo-to-line-art",
      name: "Image to Line Art",
      h1: "Photo to Vector Line Art Converter (SVG & PNG)",
      description:
        "Trace photographs into smooth minimalist vector strokes on transparent or paper backgrounds with adjustable stroke width and clean SVG or PNG downloads.",
      intro:
        "Turn clear portraits, botanicals and objects into crisp SVG polylines with tunable smoothing and threshold controls ready for laser engraving or print.",
      keywords: ["photo to line art", "image to svg line drawing", "minimalist contour tracer", "continuous line art"],
      related: ["photo-to-colouring-page", "photo-to-stencil", "halftone-generator", "photo-to-sketch-cartoon"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "photo-to-stencil",
      name: "Image to Stencil and Cutout",
      h1: "Photo to Stencil Cutout Generator with Bridges (SVG)",
      description:
        "Convert photos into single or two-layer craft stencils with small-island cleanup and structural bridges so floating centres hold together when cut as SVG.",
      intro:
        "Prepare clean high-contrast cutout stencils for Cricut, Silhouette or spray painting, removing tiny speckles and bridging enclosed inner islands cleanly.",
      keywords: ["photo to stencil", "svg stencil maker", "cricut cutout converter", "stencil bridge generator"],
      related: ["photo-to-line-art", "photo-to-colouring-page", "halftone-generator", "cross-stitch-pattern"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "cross-stitch-pattern",
      name: "Image to Cross-Stitch Pattern",
      h1: "Turn a Photo Into a Printable Cross-Stitch Pattern",
      description:
        "Quantise any picture into an embroidery grid with up to 36 cotton floss colours, clear pattern symbols, stitch counts per shade and printable chart sheets.",
      intro:
        "Choose stitch width and Aida fabric count, preview every thread shade in a clean palette table with total stitch counts, and export printable grid charts.",
      keywords: ["photo to cross stitch pattern", "embroidery chart maker", "stitch count palette generator", "needlework grid"],
      related: ["diamond-painting-grid", "photo-to-pixel-art", "photo-print-size-chooser", "photo-to-colouring-page"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "diamond-painting-grid",
      name: "Image to Diamond Painting Grid",
      h1: "Image to Diamond Painting Chart and Drill Legend",
      description:
        "Generate custom diamond painting grids sized in cm with round or square drill symbols, per-colour bag counts plus 10% spare margin and printable guides.",
      intro:
        "Map any photo onto a 2.5 mm square or 2.8 mm round drill canvas in centimetres, complete with crisp symbol chart and drill count tally.",
      keywords: ["diamond painting pattern maker", "photo to diamond drill chart", "custom canvas grid cm", "drill count calculator"],
      related: ["cross-stitch-pattern", "photo-to-pixel-art", "photo-print-size-chooser", "halftone-generator"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "photo-print-size-chooser",
      name: "Photo Print Size Chooser",
      h1: "Photo Print Size and DPI Sharpness Checker",
      description:
        "Drop a photo or enter pixel dimensions to see which print sizes from 4x6 to A2 stay sharp, acceptable or soft at 300, 240 and 150 DPI in cm and inches.",
      intro:
        "Avoid blurry wall prints before ordering. Inspect exact pixel density ratings across common frame ratios and view print sizes in cm or inches.",
      keywords: ["photo print size calculator", "check image dpi for printing", "will photo print blurry", "print sharpness chart"],
      related: ["ai-upscaler", "old-photo-restorer", "pixel-peeper", "cross-stitch-pattern"],
      lastModified: "2026-12-06",
      ready: false,
    },

    // Group 5: Compare (3 tools)
    {
      slug: "image-similarity-compare",
      name: "Image Similarity Compare",
      h1: "Compare Two Images - SSIM, Hash Score and Heatmap",
      description:
        "Measure visual similarity between two photos locally with perceptual dHash, structural SSIM score, RMS pixel delta and an interactive colour diff heatmap.",
      intro:
        "Compare original and edited exports or near-duplicate shots side by side in your browser with objective SSIM scores, Hamming distance and difference maps.",
      keywords: ["compare two images", "image ssim calculator", "visual difference heatmap", "perceptual hash compare"],
      related: ["image-difference-highlighter", "pixel-peeper", "hide-text-in-image", "ai-upscaler"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "pixel-peeper",
      name: "Image Pixel Peeper",
      h1: "Pixel Peeper - Synced 800% Zoom and RGB Inspector",
      description:
        "Compare sharpness, noise or compression artefacts across two images with synchronised pan, up to 800% nearest-neighbour zoom and live pixel RGB readouts.",
      intro:
        "Lock pan and magnification between two exports, step up to 800% pixel-grid zoom, and inspect exact RGBA/Hex values under your pointer.",
      keywords: ["pixel peeper online", "compare image sharpness 800 zoom", "synced image zoom compare", "rgb pixel inspector"],
      related: ["image-similarity-compare", "image-difference-highlighter", "ai-upscaler", "photo-print-size-chooser"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "image-difference-highlighter",
      name: "Image Difference Highlighter",
      h1: "Highlight Exact Pixel Changes Between Screenshots",
      description:
        "Pinpoint UI regressions, subtle edits or altered pixels between two screenshots with configurable sensitivity, red bounding masks and changed region counts.",
      intro:
        "Drop before and after screenshots to isolate every altered region with connected bounding boxes, exact changed pixel percentage and downloadable diff overlays.",
      keywords: ["screenshot diff tool", "highlight image differences", "pixel change finder", "ui visual diff"],
      related: ["image-similarity-compare", "pixel-peeper", "screenshot-auto-redact", "hide-text-in-image"],
      lastModified: "2026-12-06",
      ready: false,
    },

    // Group 6: Camera Maths (4 tools)
    {
      slug: "depth-of-field-calculator",
      name: "Depth of Field Calculator",
      h1: "Depth of Field and Hyperfocal Distance Calculator",
      description:
        "Calculate near sharp limit, far sharp limit, total depth of field and hyperfocal distance for any camera sensor, focal length, aperture and subject distance.",
      intro:
        "Plan razor-sharp landscapes or creamy portrait separation using accurate thin-lens optics across phone, Micro Four Thirds, APS-C and full-frame sensors.",
      keywords: ["depth of field calculator", "hyperfocal distance calculator", "bokeh dof math", "circle of confusion"],
      related: ["focal-length-equivalent", "exposure-triangle-simulator", "background-blur-and-replace", "golden-hour-calculator"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "exposure-triangle-simulator",
      name: "Exposure Triangle Simulator",
      h1: "Interactive Exposure Triangle Simulator (ISO, Shutter, f-Stop)",
      description:
        "Adjust aperture, shutter speed and ISO interactively in your browser to see live EV metering, background blur depth, motion blur trails and grain noise.",
      intro:
        "Master manual camera exposure without wasting shots. Balance light stop changes across f-stop, shutter duration and ISO on an instant live scene canvas.",
      keywords: ["exposure triangle simulator", "manual camera simulator", "ev exposure calculator", "iso shutter aperture"],
      related: ["depth-of-field-calculator", "focal-length-equivalent", "golden-hour-calculator", "photo-print-size-chooser"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "golden-hour-calculator",
      name: "Golden Hour and Sunrise Time Calculator",
      h1: "Golden Hour, Blue Hour and Sun Position Calculator",
      description:
        "Compute exact sunrise, sunset, golden hour, blue hour and solar noon windows for any latitude, longitude and date in your browser using solar astronomy math.",
      intro:
        "Plan portrait shoots and landscapes anywhere on Earth with solar zenith elevation charts and optional one-click location lookup that is never stored.",
      keywords: ["golden hour calculator", "blue hour time finder", "sunrise sunset solar angle", "photography light planner"],
      related: ["exposure-triangle-simulator", "depth-of-field-calculator", "focal-length-equivalent", "photo-date-stamp"],
      lastModified: "2026-12-06",
      ready: false,
    },
    {
      slug: "focal-length-equivalent",
      name: "Camera Focal Length Equivalent",
      h1: "35mm Focal Length Equivalent and Crop Factor Calculator",
      description:
        "Convert lens focal length and aperture across smartphone sensors, Micro Four Thirds, APS-C, full frame and medium format with horizontal and diagonal AoV.",
      intro:
        "Match framing and depth of field accurately across any two camera bodies in both directions, complete with angle-of-view degrees and crop multipliers.",
      keywords: ["focal length equivalent calculator", "crop factor converter", "full frame equivalent", "camera field of view"],
      related: ["depth-of-field-calculator", "exposure-triangle-simulator", "golden-hour-calculator", "photo-print-size-chooser"],
      lastModified: "2026-12-06",
      ready: false,
    },
  ],
};
