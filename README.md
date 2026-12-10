# Photo Magic (picfixer.netlify.app)

Photo Magic is a free, browser-only photo fixing site: background removal, privacy scrubbing (EXIF, GPS, faces, screenshots), fun effects, craft patterns, image comparison and camera maths, all processed on the visitor's own device. It is for people who want to clean up or play with a photo before they share or print it, and who do not want to upload family pictures to a stranger's server. This README is the build prompt: an AI agent handed only this file must be able to finish the project to a high standard.

## 1. Project at a glance

| Item | Value |
|---|---|
| Folder | `.` (repo root) (renamed from `photo-brain`; absorbed `photo-fun` and `image-privacy`) |
| Live URL | https://picfixer.netlify.app |
| Category | A. Image |
| Sister projects | imgshrink (Image Studio), gifdesk (Collage, GIF & Mockup Desk), pixelkit (Image Tools) |
| Local dev | http://localhost:4003 (`npm run dev`, script `next dev -p 4003`) |
| Tools ready | 34 of 34 marked `ready: true` in `site.config.ts` (checked 10 Dec 2026). All have a page, a workbench component and a guide in `content/toolContent.tsx`; the upgrades in section 3 are still open |
| Main audiences | **Sharers:** people posting profile pictures, product shots or family photos who want a clean cutout or a blurred background. **Privacy-minded parents and workers:** people stripping GPS before posting a child's school photo, blurring classmates' faces, or blacking out a CNIC number or phone number in a support-chat screenshot. **Crafters and parents:** people turning a pet photo into a colouring page, a stencil for a Cricut, a cross-stitch chart or a diamond painting canvas. **Hobby photographers and students:** people checking depth of field, crop factor, golden hour times in Lahore or Lisbon, or whether a 12 MP photo will print sharp at A3. **Developers and designers:** people diffing two screenshots or pixel-peeping two exports |
| One-line promise | Fix, protect or transform a photo in one click, and see the before and after side by side, without the photo leaving your device |

## 2. Prompt for the AI agent

You are building Photo Magic, a free photo fixing and effects site at picfixer.netlify.app. It has 34 tools in six groups: AI Fixes, Privacy, Fun Effects, Craft & Print, Compare and Camera Maths. Every tool already has a working first version. Your job is to take each one to best in class and to ship the site in 11 languages with strong SEO.

The users are ordinary people with a photo and a small job: cut out a subject for a marketplace listing, remove GPS before posting, black out an ID number in a screenshot, turn a birthday photo into a colouring sheet, or check whether a picture will print sharp. They want a good result from one click, then a few clear controls to fine-tune it. Many are on a mid-range Android phone on mobile data.

The standard to beat is the ad-heavy, upload-first online photo editor: the kind that asks for sign-up before download, stamps a watermark, caps resolution unless you pay, and sends every photo to a server. Beat it on privacy (nothing is uploaded), on honesty (no fake "AI" claims, results shown before and after), on output quality (full-resolution export) and on speed.

Hard constraints:

- Browser only. No server, no uploads, no database, no paid API. Models and OCR data may be downloaded as static files and cached, but the photo itself never leaves the device.
- Next.js static export (`output: "export"`, `trailingSlash: true`). Page shells and all crawlable text render at build time; the tool UI is a client island.
- English at the root plus 10 locales (es, pt, fr, de, ru, ar, ur, hi, id, zh), with RTL for Arabic and Urdu.
- The visual identity in section 5: Sora and Manrope only, the violet and peach tokens, the `split` layout and the wand divider.
- The technical SEO in section 7 and the on-page SEO in section 8.
- The quality bar in section 9: no dashes, no stock phrases, no invented facts, typed pure functions with tests.

Order of work:

1. Fix the accuracy problems listed under "Known gaps" in section 3 (processing caps, Worker claims, banned words in copy).
2. Move heavy work into Web Workers and export at full resolution.
3. Self-host model and OCR files and tighten the CSP.
4. Build the upgrades tool by tool in the build order at the end of section 3.
5. Apply the identity and the logo files.
6. Add the `[locale]` routing and messages, then translate in the rollout order in section 6.
7. Finish SEO, legal pages, Lighthouse and the definition of done.

Work in small, tested steps. When a fact is uncertain (an app's metadata behaviour, a sensor size, a print standard), verify it from a primary source or leave it out.

## 3. Tools and features

| # | Tool | Route | Status | Priority |
|---|---|---|---|---|
| 1 | Background Remover | `/` | Finished | P1 |
| 2 | Background Blur & Replace | `/background-blur-and-replace/` | Finished | P1 |
| 3 | AI Upscaler | `/ai-upscaler/` | Finished | P1 |
| 4 | Old Photo Restorer | `/old-photo-restorer/` | Finished | P2 |
| 5 | Image Object Eraser | `/object-eraser/` | Finished | P1 |
| 6 | EXIF Viewer & Remover | `/exif-viewer-remover/` | Finished | P1 |
| 7 | GPS Location Remover Batch | `/remove-gps-from-photos/` | Finished | P1 |
| 8 | Image Metadata Editor | `/image-metadata-editor/` | Finished | P3 |
| 9 | Photo Date Fixer for Albums | `/photo-date-fixer/` | Finished | P3 |
| 10 | Auto Face Blur | `/auto-face-blur/` | Finished | P2 |
| 11 | Blur, Pixelate and Redact | `/blur-pixelate-redact/` | Finished | P1 |
| 12 | Screenshot Auto-Redact | `/screenshot-auto-redact/` | Finished | P2 |
| 13 | Hide Text in Image | `/hide-text-in-image/` | Finished | P3 |
| 14 | Photo to Sketch and Cartoon | `/photo-to-sketch-cartoon/` | Finished | P2 |
| 15 | Meme Maker | `/meme-maker/` | Finished | P1 |
| 16 | Image to ASCII | `/image-to-ascii/` | Finished | P3 |
| 17 | Photo to Pixel Art | `/photo-to-pixel-art/` | Finished | P2 |
| 18 | Emoji Mosaic | `/emoji-mosaic/` | Finished | P3 |
| 19 | Image to Dot Matrix and Halftone | `/halftone-generator/` | Finished | P3 |
| 20 | Image Mirror and Symmetry Maker | `/mirror-image-symmetry/` | Finished | P3 |
| 21 | Photo Date Stamp Adder | `/photo-date-stamp/` | Finished | P3 |
| 22 | Photo to Colouring Page | `/photo-to-colouring-page/` | Finished | P2 |
| 23 | Image to Line Art | `/photo-to-line-art/` | Finished | P2 |
| 24 | Image to Stencil and Cutout | `/photo-to-stencil/` | Finished | P2 |
| 25 | Image to Cross-Stitch Pattern | `/cross-stitch-pattern/` | Finished | P2 |
| 26 | Image to Diamond Painting Grid | `/diamond-painting-grid/` | Finished | P3 |
| 27 | Photo Print Size Chooser | `/photo-print-size-chooser/` | Finished | P2 |
| 28 | Image Similarity Compare | `/image-similarity-compare/` | Finished | P3 |
| 29 | Image Pixel Peeper | `/pixel-peeper/` | Finished | P3 |
| 30 | Image Difference Highlighter | `/image-difference-highlighter/` | Finished | P2 |
| 31 | Depth of Field Calculator | `/depth-of-field-calculator/` | Finished | P2 |
| 32 | Exposure Triangle Simulator | `/exposure-triangle-simulator/` | Finished | P3 |
| 33 | Golden Hour and Sunrise Time Calculator | `/golden-hour-calculator/` | Finished | P3 |
| 34 | Camera Focal Length Equivalent | `/focal-length-equivalent/` | Finished | P3 |

### How the code is organised (so upgrades land in the right place)

| Workbench (`app/_components/workbenches/`) | Engine (`lib/`) | Tools |
|---|---|---|
| `AiVisionWorkbench.tsx` | `lib/ai/aiEngines.ts` | Background Remover, Blur & Replace, AI Upscaler, Auto Face Blur, Screenshot Auto-Redact |
| `RestoreAndEraseWorkbench.tsx` | `lib/restore/inpaint.ts` | Old Photo Restorer, Object Eraser |
| `ExifPrivacyWorkbench.tsx` | `lib/exif/exifEngine.ts` | EXIF Viewer & Remover, GPS Remover, Metadata Editor, Photo Date Fixer |
| `RedactionAndStegoWorkbench.tsx` | `lib/privacy/redact.ts`, `lib/privacy/stego.ts` | Blur, Pixelate and Redact; Hide Text in Image |
| `FunEffectsWorkbench.tsx` | `lib/effects/sketchAndArt.ts`, `lib/effects/craftAndGrid.ts` | Sketch and Cartoon, Meme Maker, ASCII, Pixel Art, Emoji Mosaic, Halftone, Mirror, Date Stamp |
| `CraftPrintWorkbench.tsx` | the same effects engines | Colouring Page, Line Art, Stencil, Cross-Stitch, Diamond Painting |
| `CompareAndOpticsWorkbench.tsx` | `lib/compare/compareEngine.ts`, `lib/optics/cameraMath.ts` | the three Compare tools, Print Size Chooser and the four Camera Maths tools |

Shared pieces: `SplitWandCompare.tsx` (the draggable wand wipe between before and after), `lib/browserCanvas.ts` (decode to capped RGBA, PNG/JPG blobs, ZIP download, output file names, a generated sample portrait, document and landscape for one-click demos), and `content/toolContent.tsx` (steps, FAQs and "about" text per tool). Unit tests exist for every engine: `aiEngines`, `compareEngine`, `effects`, `exifEngine`, `cameraMath`, `redact`, `stego` and `inpaint`.

### Known gaps across all tools (fix first)

1. **Processing caps.** `decodeImageFile` caps the working copy: 1200 px long edge for the AI, restore, craft and redaction tools, 900 px input for the upscaler, 1600 px for fun effects, 1100 px for compare. Exports are therefore smaller than the original photo. Process a preview at the cap, then re-run the same pipeline at full resolution (tiled where needed) for the download.
2. **No Web Workers.** Nothing in `app/` or `lib/` creates a Worker. The upscaler and object eraser intros say they run in a Worker; either move the work into a Worker (preferred) or fix the copy.
3. **Third-party file downloads.** `@imgly/background-removal` and `tesseract.js` (both in `package.json`) fetch model and language data on first use from their default hosts. Self-host the files under `/models/` and `/ocr/`, so the CSP can stay `self` only and the privacy policy stays exact.
4. **"AI" honesty.** The AI Upscaler is a tiled Lanczos3 resampler with halo-free edge sharpening, not a neural model. Auto Face Blur uses the browser `FaceDetector` API where it exists, and a YCbCr skin-tone detector otherwise. Say so plainly on the pages, or add a real model (owner approval needed for any new dependency).
5. **Banned words in copy.** `site.config.ts` and `content/toolContent.tsx` each contain a stock phrase from the banned list (for example "seamlessly" in the Object Eraser intro). Rewrite them.
6. **Emoji Mosaic description** is 161 characters; trim to 160 or fewer (section 8 has the new text).
7. **No `[locale]` routes or `messages/` folder** yet (section 6).

### 1. Background Remover (`/`)

Existing features:

- One click on "Run Magic Cutout" segments the subject with `@imgly/background-removal`, loaded by dynamic import only after the click, with a progress line ("Preparing on-device model ... %").
- Offline fallback: if the model cannot load, a border-flood matte (`fallbackBorderMatte`) still produces a cutout, and the status line says so.
- Backdrop modes: transparent PNG cutout, solid studio colour, portrait depth blur, custom backdrop image.
- Edge refine brush with "Keep subject" and "Erase backdrop" modes painted on the input image.
- Split view with the wand wipe; a generated sample portrait for a first-time visitor.
- Batch mode: several files processed in turn and downloaded as one ZIP.

Upgrades:

- Full-resolution export: run the model at its input size, then upsample the alpha matte to the original pixel size with guided edge refinement.
- Hair and fur edge mode: matte feathering control (0 to 8 px) and a decontaminate-colour option that removes the old background tint from edge pixels.
- Shadow option: soft drop shadow or contact shadow under the subject for product shots on white.
- Output presets: "Marketplace white 1:1" (subject centred with 8% margin), "Passport white", "Sticker" (white outline 6 to 20 px).
- Undo and redo for brush strokes (at least 20 steps).
- Show the model download size before the first run and a "model cached" badge after.

### 2. Background Blur & Replace (`/background-blur-and-replace/`)

Existing features:

- Reuses the cutout matte; backdrop modes for portrait DSLR-style depth blur, solid colour, and custom backdrop image (decoded locally).
- Split wand comparison; edge brush shared with the Background Remover.

Upgrades:

- Blur strength slider (0 to 40 px) with a graduated "depth" option that blurs the lower edge less, so feet do not float.
- Two-stop gradient backdrops with angle, and a small set of plain studio colours (white, light grey, soft peach, slate).
- Light wrap (1 to 10 px) so a replaced background tints the subject edge and the composite looks less pasted.
- Subject position: drag and scale the subject over a custom backdrop.
- Full-resolution export and JPG quality control for backdrops without transparency.

### 3. AI Upscaler (`/ai-upscaler/`)

Existing features:

- 2x ("2x Super-Resolution") and 4x ("4x High Detail Print") enlargement with `tiledUpscaleRgba`: overlapping tiles, Lanczos3 kernel, directional unsharp sharpening without halos, so a 4x job does not exhaust canvas memory on a phone.
- Input capped at 900 px long edge; split wand comparison; PNG export.

Upgrades:

- Rename or relabel honestly (see Known gaps), or add an optional small super-resolution model loaded on demand, with the classic engine as the default.
- Accept full-size input and process in a Worker with a per-tile progress bar and Cancel.
- Warn before jobs over about 40 MP of output and estimate the time on the current device.
- Denoise-before-upscale toggle for JPEG-blocky sources, and a "face detail" strength slider.
- Link the result straight into the Photo Print Size Chooser with the new pixel size filled in.

### 4. Old Photo Restorer (`/old-photo-restorer/`)

Existing features:

- "Restore Photo": `autoLevelsAndFadeFix` stretches each RGB channel between low and high percentiles and balances a yellow paper cast.
- "Paint Scratches" brush mask, then onion-peel exemplar inpainting (`inpaintMask`) over the scratches; split wand comparison.

Upgrades:

- Separate sliders for fade fix strength, cast correction and contrast, with "auto" as the default.
- Automatic dust and thin-scratch detection that proposes a mask the user can accept or edit.
- Grayscale-to-sepia and neutral black-and-white output options for prints that were never colour.
- Before saving, a 100% crop preview of the repaired area so soft patches are visible.
- Undo per brush stroke and a "show mask" toggle.

### 5. Image Object Eraser (`/object-eraser/`)

Existing features:

- "Brush Object" mask, "Erase Masked Area" fills from surrounding pixels with the shared onion-peel inpainting engine (bounded patch search for phone speed).
- Split wand comparison and PNG export.

Upgrades:

- Run inpainting in a Worker with progress, and process a crop around the mask at full resolution, so the rest of the photo is untouched and sharp.
- Brush size slider (4 to 120 px), lasso mask, and a "grow mask by 4 px" button for wires and thin poles.
- Multiple passes with undo between them; compare against the original with the wand.
- Line-aware fill for straight edges such as horizons and walls.

### 6. EXIF Viewer & Remover (`/exif-viewer-remover/`)

Existing features:

- Pure TypeScript parser for EXIF, IPTC and XMP in JPEG, PNG and WebP (`parseImageMetadata`), with a format check by magic bytes.
- Sensitivity levels per tag (high: GPS, serial numbers, owner names; medium; none) highlighted in the list. GPS shown as numbers, with no map request.
- "Strip all metadata (EXIF, XMP, IPTC, GPS)" or "Strip GPS location only" presets; JPEG segments removed without touching the compressed image data; PNG text and EXIF chunks removed with CRCs intact.
- Multi-file drop, paste with Ctrl+V, per-file download and ZIP; a generated sample EXIF JPEG.

Upgrades:

- Per-tag checkboxes: keep orientation and colour profile by default, so stripped photos do not turn sideways or shift colour.
- WebP metadata stripping (currently read-only) and HEIC read support.
- A "what this photo reveals" summary line in plain words: "Taken on 12 March 2024 at 14:30 with a Samsung phone, location stored to about 5 metres."
- Export the tag list as CSV or JSON.
- After stripping, re-parse the output and show the proof that the fields are gone.

### 7. GPS Location Remover Batch (`/remove-gps-from-photos/`)

Existing features:

- Batch-first drop zone with the "Strip GPS location only (keep camera & date)" preset: the GPS IFD pointer is zeroed inside the TIFF block so all other tags survive.
- Status per file ("GPS tags scrubbed losslessly"), ZIP download.

Upgrades:

- A count before and after: "23 of 40 photos had a location; 0 do now."
- Folder drop (`webkitdirectory`) with the folder structure kept inside the ZIP.
- Optional "also remove maker notes" (some cameras store location-like data there) with an honest note that maker notes vary by brand.
- Progress and Cancel for 200 or more photos, processed in a Worker.

### 8. Image Metadata Editor (`/image-metadata-editor/`)

Existing features:

- Edit Date Taken (`YYYY:MM:DD HH:MM:SS`), Photographer / Artist, Copyright, Camera Make and Camera Model; the engine also supports Software, Image Description and Orientation.
- "Write EXIF Tags" builds a fresh APP1 segment and inserts or replaces it without re-encoding the JPEG.

Upgrades:

- Expose Image Description, Orientation and Software in the UI, with validation of the date format as the user types.
- Copyright templates ("© {year} {name}") saved in `localStorage`.
- Apply the same author and copyright to a whole batch.
- IPTC and XMP creator fields, so stock sites and Lightroom read the credit too.

### 9. Photo Date Fixer for Albums (`/photo-date-fixer/`)

Existing features:

- Timestamp source: read the date from the file name (`IMG_20240312_143022.jpg`, `2024-03-12`), shift existing EXIF dates by days and hours, or apply one fixed date to the whole batch.
- "Fix Batch Dates" writes JPEG EXIF without re-encoding; non-JPEG files get a clear message ("Timestamp injection requires JPEG files.").

Upgrades:

- A preview table with old date, new date and source per file before anything is written.
- More file name patterns: WhatsApp (`IMG-20240312-WA0007.jpg`), screenshots (`Screenshot_20240312-143022`), Pixel (`PXL_20240312_143022123`).
- Time zone shift helper: "camera was on UK time, trip was in Dubai" computes the offset.
- Also update the file's last-modified date inside the ZIP so Windows Explorer sorts correctly.

### 10. Auto Face Blur (`/auto-face-blur/`)

Existing features:

- "Detect & Blur Faces": uses the browser `FaceDetector` API where available, and the pure TypeScript skin-chroma detector (`detectSkinFaceCandidates`) otherwise.
- Redaction styles: solid black box (safest), mosaic pixelate, heavy blur; status while scanning.

Upgrades:

- A real on-device face detection model, loaded on demand and self-hosted (owner approval), because the skin-tone fallback misses faces in shadow and flags hands.
- Tap a detected face to exclude it (the planned "keep the birthday child clear" case), and draw a box to add a missed face.
- Shape option: ellipse or rectangle, with padding 0 to 40%.
- Batch mode with a per-photo review step before the ZIP.
- Full-resolution output so blurred group photos still print well.

### 11. Blur, Pixelate and Redact (`/blur-pixelate-redact/`)

Existing features:

- Draw a rectangle (drag) or a freehand brush; method: solid black box (irreversible, the default), mosaic pixelate, heavy blur.
- `applyRedactionRegions` writes the result into new pixels, so the original content under a solid box is gone from the export.

Upgrades:

- Colour choice for solid boxes (black, white, brand-neutral grey) and a "label" option ("REDACTED").
- Pixelate block size slider (8 to 48 px) and a warning that small blocks over text may still be readable.
- Move and resize boxes after drawing, with a list of regions and delete buttons.
- Strip metadata on export by default, with a note in the result panel.
- Batch: apply the same boxes to many screenshots of the same size.

### 12. Screenshot Auto-Redact (`/screenshot-auto-redact/`)

Existing features:

- OCR with `tesseract.js` (English), loaded only on first run ("Loading local OCR scanner on first run...").
- `findSensitiveTextPatterns` flags emails, phone numbers, card-like numbers, Pakistani CNIC (`#####-#######-#`) and Aadhaar-style 12-digit numbers; boxes are redacted in the chosen style; a generated sample receipt for testing.

Upgrades:

- Review step: list every match with a checkbox and its box on the image before redacting.
- Extra patterns: IBAN (including `PK` IBANs), Pakistani mobile numbers (`03xx-xxxxxxx` and `+92`), Indian PAN, email-like handles, and a custom regex or word list.
- OCR languages on demand (Urdu, Arabic, Hindi) with the language data self-hosted.
- Card numbers validated with the Luhn check to cut false positives.
- Show OCR confidence and let the user add manual boxes in the same view.

### 13. Hide Text in Image (`/hide-text-in-image/`)

Existing features:

- LSB steganography in the RGB channels of a PNG; alpha is left untouched so premultiplication does not destroy bits.
- Capacity shown from image size (`stegoCapacityBytes`); UTF-8 message; optional AES-GCM password through WebCrypto.
- "Embed & Build PNG" and "Reveal Message from PNG", with clear errors when no message is found.

Upgrades:

- A bold warning before download: saving as JPG, sending through chat apps or social networks re-encodes the image and destroys the message.
- Capacity meter that fills as the user types.
- Hide a small file (up to the capacity) as well as text.
- Key derivation shown honestly (PBKDF2 parameters) in the "how it works" section, and a self-test that reveals the message right after embedding.

### 14. Photo to Sketch and Cartoon (`/photo-to-sketch-cartoon/`)

Existing features:

- Styles: graphite pencil sketch (dodge blend, optional warm cream paper tint) and cel-shaded cartoon (edge-preserving quantise with ink outlines).
- Split wand comparison; PNG export.

Upgrades:

- Sliders for line darkness, smoothing and colour levels (4 to 12), with three presets: "Soft pencil", "Comic", "Children's book".
- Coloured pencil style that keeps a faded version of the original colours.
- Full-resolution export and a print-ready A4 option.
- Batch apply for a set of portraits.

### 15. Meme Maker (`/meme-maker/`)

Existing features:

- Top, optional middle and bottom captions in outlined Impact-style type (Arial Black fallback), text colour choice.
- Blank starter canvases ("2-panel blank" and a studio blank) generated in the browser, so there are no licensed templates to worry about.
- PNG or JPG export with no watermark.

Upgrades:

- Free-position text boxes: drag, resize, rotate, with font size auto-fit to the box width.
- RTL caption support for Urdu and Arabic with correct shaping, and Devanagari for Hindi, using the per-locale fonts.
- Panel layouts: 2 vertical, 2 horizontal, 4 grid, with a photo per panel.
- Caption outline width and shadow controls; uppercase toggle.
- Export at 1080 x 1080 and 1080 x 1350 presets.

### 16. Image to ASCII (`/image-to-ascii/`)

Existing features:

- Character ramps: classic ASCII (`. : # @`), detailed 70-character shading, Unicode shaded blocks, binary 0/1.
- Column width and contrast controls; "Copy text", "Copy colour HTML" and PNG export.

Upgrades:

- Invert toggle for light and dark backgrounds, and a live preview in both.
- Custom ramp input.
- Braille-dot mode for very high detail in chat apps.
- Download as `.txt` and `.html`.

### 17. Photo to Pixel Art (`/photo-to-pixel-art/`)

Existing features:

- Block size control; palettes: Game Boy (4 greens), PICO-8 (16 colours), Classic 8-bit Console, Sweetie 16, 1-bit Monochrome.
- Ordered Bayer and Floyd-Steinberg dithering; crisp integer (nearest-neighbour) upscaling on export.

Upgrades:

- "Auto palette" with a colour count slider (2 to 32) from the photo itself.
- Outline option (1 px dark outline around shapes) for sprite looks.
- Export the palette as `.hex` and `.gpl` and the sprite at 1x for game use.
- Grid overlay in the preview to count pixels.

### 18. Emoji Mosaic (`/emoji-mosaic/`)

Existing features:

- Each cell matched to the nearest-colour emoji; tile resolution control.
- Copy the emoji grid as text for chats, or download a PNG poster rendered with the system emoji font.

Upgrades:

- Preview warning that emoji look different on Apple, Android and Windows, with a toggle to preview the Windows and Apple renderings where available.
- Character limit indicator for WhatsApp and X before copying.
- Emoji subset filters (hearts only, food only, faces only).
- Background fill option for transparent PNG input.

### 19. Image to Dot Matrix and Halftone (`/halftone-generator/`)

Existing features:

- Dot geometry: round dots, square grid, linear screen; colour separation: monochrome black ink or 4-plate CMYK print screen.
- Dot spacing and screen angle; SVG (vector) and PNG output.

Upgrades:

- Per-plate angles for CMYK with the traditional defaults shown, and per-plate SVG export for screen printing.
- Physical size input (cm or inches) and lines per inch, so the SVG prints at the intended size.
- Risograph two-colour mode with a colour picker per ink.
- Dot gain compensation slider.

### 20. Image Mirror and Symmetry Maker (`/mirror-image-symmetry/`)

Existing features:

- Modes: mirror left to right, right to left, top to bottom, bottom to top, 4-way quad mirror, radial kaleidoscope (6 to 12 slices).
- Draggable mirror axis with live preview.

Upgrades:

- Keyboard control of the axis (arrow keys, Shift for 10 px steps).
- Slice count and rotation sliders for the kaleidoscope, and a centre point picker.
- Square crop and 1080 px export for profile pictures.
- Animated preview export handed off to gifdesk (link, not code).

### 21. Photo Date Stamp Adder (`/photo-date-stamp/`)

Existing features:

- Reads EXIF `DateTimeOriginal` automatically, with an optional override date.
- Stamp styles: 90s retro orange LCD and minimal dark pill badge; date formats `'26 12 06` (classic camera), `2026-12-06`, `06.12.2026`.
- Batch of many photos, ZIP download (`photo-date-stamps.zip`).

Upgrades:

- Corner choice and margin, and size relative to the photo's short side.
- Time and location-free caption text (for example "Murree trip") next to the date.
- Use file name dates (from the Date Fixer engine) when EXIF is missing, and list files that had no date.
- Keep original EXIF in the stamped output (copy the APP1 segment).

### 22. Photo to Colouring Page (`/photo-to-colouring-page/`)

Existing features:

- `toColouringPage`: clean black outlines on white with line thickness and despeckle; shading is suppressed.
- Printable page size: A4 (21 x 29.7 cm), US Letter (8.5 x 11 in), or match the original aspect; PNG at print resolution.

Upgrades:

- Detail slider labelled by audience: "Ages 3 to 5 (bold, few lines)", "Ages 6 to 10", "Adults (fine detail)".
- Remove background first (one checkbox that runs the cutout), since busy backgrounds are the main cause of messy pages.
- PDF export with a page margin and an optional name line at the bottom.
- A 2-up and 4-up mini-page layout for party packs.

### 23. Image to Line Art (`/photo-to-line-art/`)

Existing features:

- `traceLineArtSvg` traces polylines simplified with Ramer-Douglas-Peucker; smoothing and threshold controls; stroke width.
- SVG on a transparent or paper background, plus a matching PNG.

Upgrades:

- Minimum path length filter to drop tiny strokes; path count and SVG size shown.
- Single-line ("continuous line") stylised mode as a separate option.
- Stroke colour and round or square caps.
- Laser-engraving export: hairline strokes in pure black, with millimetre sizing.

### 24. Image to Stencil and Cutout (`/photo-to-stencil/`)

Existing features:

- 1 layer (classic cutout) or 2 layers (highlight and shadow); threshold; small island removal; automatic bridges across enclosed white areas so floating centres hold when cut.
- SVG output for cutting machines and PNG preview.

Upgrades:

- Bridge width (1 to 6 mm at output size) and a toggle to review bridges in a highlight colour.
- Physical size in cm with a check for parts too thin to cut (warn under 1.5 mm).
- Per-layer SVG files plus registration marks for the 2-layer stencil.
- Invert for spray-paint versus vinyl use.

### 25. Image to Cross-Stitch Pattern (`/cross-stitch-pattern/`)

Existing features:

- Quantises to up to 36 colours from an open, original thread palette (codes `T01` and up with plain names, not a brand's numbering).
- Aida fabric count: 11-count (~2.3 mm), 14-count (~1.8 mm), 18-count (~1.4 mm); symbol grid; legend with stitch count per shade.
- Printable chart sheets in A4 or Letter.

Upgrades:

- Finished size in cm and inches from stitches and fabric count, shown before export.
- Multi-page chart with overlap rows and page numbers, a 10-stitch bold grid and centre arrows.
- Confetti cleanup (merge isolated single stitches) with a strength slider.
- Brand thread mapping only if the owner confirms a licence-free colour list; otherwise keep the open palette.
- Skein estimate per colour with the assumptions written next to it.

### 26. Image to Diamond Painting Grid (`/diamond-painting-grid/`)

Existing features:

- Drill gauge: 2.5 mm square or 2.8 mm round; canvas size in cm; symbol chart.
- Legend with drill count per colour and a 10% spare margin.

Upgrades:

- Canvas presets (30 x 40 cm, 40 x 50 cm, 50 x 65 cm) and a custom size.
- Colour limit slider and a merge of near-identical colours.
- Multi-page print with page grid labels (A1, A2 ...).
- Bag count rounded to the user's pack size (for example 200 drills per bag).

### 27. Photo Print Size Chooser (`/photo-print-size-chooser/`)

Existing features:

- Drop a photo (read up to 8000 px) or type width and height in pixels.
- Ratings for 4 x 6 in up to a 24 x 36 in poster, including A4, A3 and A2, at 300, 240 and 150 DPI; sizes in cm or inches.

Upgrades:

- Crop warning: show how much of the photo is cut off for each print ratio.
- Viewing distance note (a wall print seen from 2 metres needs fewer DPI), with the rule stated as a guideline.
- Pakistani print shop sizes (passport, 3R, 4R, 5R, 8R) with cm values verified before launch.
- Link to Image Studio's Photo Print Layout and to the AI Upscaler when a size is "soft".

### 28. Image Similarity Compare (`/image-similarity-compare/`)

Existing features:

- dHash visual similarity with Hamming distance, structural SSIM score, RMS pixel delta.
- Colour difference heatmap, shown against the original with the wand wipe.

Upgrades:

- Auto-align images of different sizes (scale to match) and report it.
- Plain-language verdict ("Same photo, re-saved", "Edited", "Different photos") with the thresholds documented.
- Export the metrics as JSON and the heatmap as PNG.
- Batch: one reference against many candidates.

### 29. Image Pixel Peeper (`/pixel-peeper/`)

Existing features:

- Image A and Image B side by side with synchronised pan, nearest-neighbour zoom up to 800%, live RGB and hex readout under the pointer.

Upgrades:

- Toggle (flicker) mode with the space bar, and a loupe that follows the pointer.
- Zoom to 1600% with a pixel grid above 800%.
- Keyboard pan and zoom; touch pinch zoom on phones.
- Sample average over 3 x 3 and 5 x 5 areas.

### 30. Image Difference Highlighter (`/image-difference-highlighter/`)

Existing features:

- Exact pixel diff with sensitivity control, red overlay of changed areas, connected bounding boxes, changed region count and changed pixel percentage.
- Downloadable diff overlay.

Upgrades:

- Ignore regions (draw boxes over clocks and dynamic content).
- Anti-aliasing tolerance for font rendering differences.
- Side-by-side, overlay and onion-skin views.
- Region list with coordinates, copyable for bug reports.

### 31. Depth of Field Calculator (`/depth-of-field-calculator/`)

Existing features:

- Sensors: full frame, APS-C 1.5x, APS-C 1.6x, Micro Four Thirds, 1-inch, smartphone main (1/1.28"), medium format 44 x 33 mm, each with a circle of confusion.
- Inputs: focal length, aperture, subject distance with units in cm, m, in or ft.
- Results: near sharp limit, far sharp limit (or infinity), total depth of field, hyperfocal distance, front and behind split, and a bokeh blur radius preview.

Upgrades:

- Custom circle of confusion field with the standard formula noted (sensor diagonal divided by 1500), and a source comment in code.
- Chart of depth of field against aperture for the current lens.
- Shareable URL with the inputs.
- Phone presets per lens (main, ultra-wide, tele) labelled as approximate.

### 32. Exposure Triangle Simulator (`/exposure-triangle-simulator/`)

Existing features:

- Ambient lighting presets from dim night street (EV 3) to bright direct sunlight (EV 15); aperture, shutter (1/2 s to 1/2000 s) and ISO.
- Live scene canvas showing background blur, motion streak and grain; exposure meter and camera EV at ISO 100.

Upgrades:

- "Lock one, balance the others" mode: change aperture and the simulator suggests matching shutter speed.
- Full-stop and third-stop scales.
- Practical scenarios: "Child running indoors", "Night street in Karachi", "Landscape at midday".
- A short quiz mode for students, with answers explained.

### 33. Golden Hour and Sunrise Time Calculator (`/golden-hour-calculator/`)

Existing features:

- NOAA solar position algorithm in pure TypeScript with no network request.
- Latitude, longitude and date inputs; optional browser geolocation on a button press, never stored.
- Sunrise, sunset, solar noon, morning and evening golden hour and blue hour, with "N/A at this latitude/date" for polar cases.

Upgrades:

- City search from a small bundled list (Karachi, Lahore, Islamabad, Dubai, London, New York and others) so most users never type coordinates.
- Times in the location's time zone, not only the browser's, with the zone shown.
- A month view table and an ICS download for one shoot date.
- Solar elevation chart for the day.

### 34. Camera Focal Length Equivalent (`/focal-length-equivalent/`)

Existing features:

- Camera sensor and target sensor from the same sensor list; marked focal length and lens maximum aperture.
- Results: equivalent focal length on the target, equivalent depth-of-field aperture, diagonal and horizontal angle of view, crop multipliers; works in both directions.

Upgrades:

- Phone lens presets (13 mm-equivalent ultra-wide, 24 mm main, 77 mm tele) clearly labelled as equivalents.
- Field of view diagram that shows both framings over a sample photo.
- Custom sensor size input in mm.
- Shareable URL.

### Build order for the upgrades

Highest search demand and lowest effort first:

1. Known gaps 1 to 6 (they affect every page).
2. Background Remover full-resolution export and shadow presets, then Background Blur & Replace.
3. EXIF Viewer & Remover and GPS Remover (per-tag keep list, proof after strip, folder drop).
4. Blur, Pixelate and Redact, then Screenshot Auto-Redact (review list, Pakistani patterns).
5. Meme Maker (free text boxes, RTL captions).
6. Object Eraser and AI Upscaler (Workers, full resolution).
7. Photo to Colouring Page, Line Art and Stencil.
8. Print Size Chooser and Depth of Field Calculator.
9. Cross-Stitch and Diamond Painting.
10. Auto Face Blur (model, exclusions).
11. The remaining fun effects, compare tools and camera maths tools.

## 4. UI and UX

### Home page

- Top: the Background Remover in the split view (drop zone on the start side, the cutout on a checkerboard on the end side), with a "Try the sample portrait" button so the page is never empty.
- Below it: six group cards, one per menu group (AI Fixes, Privacy, Fun Effects, Craft & Print, Compare, Camera Maths). Each card shows a tiny before and after made from the same generated sample portrait, the group's tool list and a one-line purpose. The current `HomeDirectorySection` component is the starting point.
- Then the sponsor list, the two latest blog posts and the home FAQ.

### Menu groups (34 tools, so named groups are required)

| Group | Tools |
|---|---|
| AI Fixes | Background Remover, Background Blur & Replace, AI Upscaler, Old Photo Restorer, Object Eraser |
| Privacy | EXIF Viewer & Remover, GPS Location Remover, Metadata Editor, Photo Date Fixer, Auto Face Blur, Blur, Pixelate and Redact, Screenshot Auto-Redact, Hide Text in Image |
| Fun Effects | Sketch and Cartoon, Meme Maker, ASCII, Pixel Art, Emoji Mosaic, Halftone, Mirror and Symmetry, Date Stamp |
| Craft & Print | Colouring Page, Line Art, Stencil, Cross-Stitch, Diamond Painting, Print Size Chooser |
| Compare | Similarity Compare, Pixel Peeper, Difference Highlighter |
| Camera Maths | Depth of Field, Exposure Triangle, Golden Hour, Focal Length Equivalent |

### Tool page anatomy

1. Breadcrumb (Home > group > tool), the H1 and a two-sentence intro (server-rendered).
2. The split workbench: input panel on the start side, output panel on the end side, same height, with a thin settings strip between them on desktop. The wand divider sits on the output.
3. The result bar under the panels: file size before and after, pixel size, the settings used, "Download", "Download all (ZIP)" where batch applies, and "Reset".
4. Sponsor list in a sticky right rail on desktop (1024 px and wider); below the result bar on mobile, never inside the workbench.
5. "How to use" steps, the "about" explainer with tips and limits, the FAQ, then related tools (3 to 6) and the linked blog post.

Camera Maths tools use the same split: inputs on the start side, results and the chart on the end side.

### States

- **Empty:** every workbench offers a generated sample (portrait, document or landscape from `makeSamplePhotoFile`) so the first click shows a real result. The drop zone lists accepted formats (JPG, PNG, WebP), says "Your photos stay on this device", and accepts drag, click and Ctrl+V.
- **Loading:** model and OCR downloads show a percentage and the file size, then "cached" on later visits. Heavy jobs (cutout, upscale, inpaint, OCR, face detection, batch metadata) run in a Worker with a progress bar and Cancel.
- **Errors, written for people:** "This is a HEIC photo. Convert it to JPG in Image Studio first." "The model could not download, so we used a simpler cutout. Edges may need the brush." "This PNG has no hidden message, or it was re-saved by a chat app." Never a stack trace.
- **Success, with the next action:** after a cutout, offer "Add a background" and "Blur the background"; after stripping GPS, offer "Blur faces too"; after a colouring page, offer "Print-ready PDF".

### Mobile at 360 px

- Panels stack: input, settings, output. The wand divider becomes a full-width before/after toggle plus a horizontal drag.
- Brush tools get a "move" and "paint" mode switch so scrolling does not paint.
- Tap targets 44 px or more; no sideways scroll; the consent banner never covers the download button.

### Accessibility (WCAG 2.2 AA)

- Every control has a label; status lines use `aria-live="polite"`.
- The wand divider is a slider (`role="slider"`, arrow keys move 1%, Page Up and Page Down move 10%).
- Brush and box tools have a keyboard alternative: add a box by typing x, y, width and height.
- Focus rings in `--tk-accent-2`; colour is never the only signal (redaction boxes also get a dashed outline in review mode).
- `prefers-reduced-motion` turns off the sparkle and fades.

### Autosave and reset

- Settings persist in the existing keys: `picfixer:exif:settings`, `picfixer:redact:settings`, `picfixer:effects:settings`, `picfixer:pixelart:settings`, `picfixer:ascii:settings`, `picfixer:craft:settings`, `picfixer:camera:settings`, `picfixer:locale`. Photos and messages are never saved.
- Cached model files live in CacheStorage or IndexedDB; the cookie policy lists them and each AI tool has "Clear downloaded model".
- Each tool has "Reset to defaults".

### Undo, sharing and print

- Undo and redo for brush strokes, boxes and text layers (20 steps).
- Shareable URLs for Camera Maths inputs (`?sensor=apsc-15&f=50&n=1.8&d=2m`). Never for anything photo-related.
- Print styles for the colouring page, cross-stitch and diamond charts, the print size table and the golden hour table: no header, no sponsor list, black on white.

### Performance budget

- Under 150 KB gzip JS per tool route, with the model runtime, OCR and ZIP code loaded on demand and excluded from the count (write their sizes down).
- LCP under 2.5 s on 4G, CLS under 0.1, INP under 200 ms. The split panels reserve their height before an image loads.

## 5. Visual identity

### Theme: "Magic violet with soft peach"

A quiet magic trick, not a fairground. Violet is reserved for the "wand" actions (the main button, the divider handle, the active tab). Soft peach, like warm skin tones in a portrait, is the page background and the "after" accents. Plenty of white space around the two panels, so the before and after are the loudest thing on the page.

### Fonts (exactly 2 families)

| Role | Font | Weights | Notes |
|---|---|---|---|
| Headings, tool names, the lockup | **Sora** | 600, 700 | Geometric with soft open shapes; modern and a little playful. font-data.json lists only `latin` and `latin-ext` subsets, so no Cyrillic |
| Body, labels, slider values, EXIF tables | **Manrope** | 400, 600 | Very legible at small sizes; has `cyrillic`, `cyrillic-ext`, `greek`, `latin`, `latin-ext` and `vietnamese`. Use `font-variant-numeric: tabular-nums` for pixel counts, scores and times |

```ts
// apps/picfixer/app/layout.tsx
import { Sora, Manrope } from "next/font/google";

const display = Sora({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const body = Manrope({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "600"],
  variable: "--font-body",
  display: "swap",
});
```

### Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `--tk-brand` | `#8B5CF6` | `#8B5CF6` | Main action buttons, divider handle, active tab, mask overlay tint (fills only, never text on white) |
| `--tk-brand-ink` | `#0B0518` | `#0B0518` | Text on the brand colour |
| `--tk-accent-2` | `#B4482C` | `#FFB59A` | Links, the "After" label, focus ring, secondary buttons (deep peach light, soft peach dark) |
| `--tk-bg` | `#FFF8F4` | `#141022` | Page background |
| `--tk-surface` | `#FFFFFF` | `#1E1830` | Input and output panels, cards |
| `--tk-ink` | `#1F1830` | `#F3EEFA` | Body text |
| `--tk-muted` | `#675E73` | `#B2A8C2` | Help text, captions, EXIF field names |
| `--tk-border` | `#EBDDD6` | `#3A3150` | Dividers, table rules |
| `--tk-success` | `#157A43` | `#4ADE80` | "GPS removed", passed checks |
| `--tk-warning` | `#9A5B00` | `#FBBF24` | "Model not cached", soft print ratings |
| `--tk-danger` | `#C02646` | `#FB7185` | Errors, "location found" |

Note: the current `app/theme.css` uses `--tk-ink` for a near-black button colour and `--tk-text` for body text. Align it with the token names above when the identity is applied, and keep `site.theme.accent` equal to `#8B5CF6`.

Contrast measured with `node scripts/contrast.mjs` (10 Dec 2026):

| Pair | Light | Dark |
|---|---|---|
| Ink on bg | 16.23:1 | 16.35:1 |
| Muted on bg | 5.83:1 | 8.23:1 |
| Accent-2 on bg | 5.12:1 | 10.94:1 |
| Accent-2 on surface | 5.38:1 | 10.03:1 |
| Brand-ink on brand | 4.73:1 | 4.73:1 |
| Success on bg | 5.13:1 | 10.69:1 |
| Warning on bg | 5.16:1 | 11.16:1 |
| Danger on bg | 5.54:1 | 6.92:1 |

White on `#8B5CF6` is only about 4.2:1, so buttons use the near-black brand ink. Where violet must appear as text (a "magic" link in a hero), use `#6D3FE0` in light mode (6.11:1 on white, 5.81:1 on bg) and `#B49BFB` in dark mode (8.01:1 on bg). Re-measure any colour you change.

### Layout: `split`

- **Header:** a top bar. Logo on the start side; a "Drop a photo" pill button in the centre that opens a quick picker ("Remove background", "Strip location", "Blur faces", "Make it a colouring page"); the grouped mega menu and the language switcher (each language in its own name) on the end side. On mobile the menu becomes a full-screen sheet with the six groups as accordions.
- **Home:** split hero (Background Remover), six group cards, sponsors, posts, FAQ.
- **Tool page grid:** at 1024 px and wider, a 12-column grid: input panel 5 columns, settings strip 2 columns, output panel 5 columns, and the sponsor rail outside the grid at 280 px. Between 640 and 1023 px the settings strip moves under both panels. Under 640 px everything stacks.
- **Panels and cards:** 18 px radius (12 px for small elements), no panel borders but a soft violet-tinted shadow (`0 2px 6px` at 6% violet plus `0 10px 28px` at 7% ink), pill-shaped buttons, a 1 px `--tk-border` only on tables. Icons are duotone (violet stroke at 1.75 px with a peach fill), rounded joins.
- **Signature detail: the wand divider.** On every split view, the boundary between before and after carries a slim violet wand handle with a four-point sparkle at its tip. Dragging it turns the output panel into a wipe comparison of the same photo. It is already built in `SplitWandCompare.tsx` and must stay unmirrored in RTL locales so photos never flip.
- **Motion:** when a result finishes, three sparkle dots on the wand tip fade in and out over 400 ms, and the output fades in over 200 ms. Under `prefers-reduced-motion` both are off and the result simply appears.

### How this differs from its sisters

Image Studio (imgshrink) is a darkroom-amber `studio` workspace with Bricolage Grotesque, a settings column and film-frame corner marks; Collage, GIF & Mockup Desk (gifdesk) is a playful pink `canvas` board with Righteous and floating toolbars; Image Tools (pixelkit) is a teal and graphite `dashboard` with Space Grotesk and summary tiles. Photo Magic is the only one built around two equal before and after panels, the only violet and peach palette, the only one with Sora, and the only one with the wand divider.

### Logo prompt

> Minimal flat vector logo mark for "Photo Magic", a free in-browser photo fixing and effects tool. Concept: the tip of a slim magic wand angled in from the lower left, with a four-point sparkle at its tip, hovering just above the head of a simple rounded portrait silhouette (head and shoulders) inside a soft rounded square. Colours: magic violet #8B5CF6 for the wand and the square outline, soft peach #FFB59A for the portrait silhouette, a tiny deep peach #B4482C sparkle centre, transparent background. Style: flat vector, geometric, friendly rounded ends, even 2 px stroke at 64 px size, no gradients, no shadows, no text. Must stay readable at 16 px as a favicon. Centred, generous padding, 1:1.

**Negative prompt:** text, letters, wizard hat, star field, realistic face, facial features, 3D, glossy, gradient, photo, glitter texture, hairline strokes, clutter, drop shadow.

**Variants:**

- **Favicon:** the peach portrait with the violet sparkle only (no wand), at 16 and 32 px.
- **Horizontal lockup:** the mark plus "Photo Magic" in Sora 700, "Magic" in `#6D3FE0` (text-safe violet).
- **Dark mode:** square outline in `#A98BFA`, portrait in `#FFB59A`, on `#141022`.

Deliverables in `public/brand/`: `mark.svg`, `lockup.svg`, `lockup-dark.svg`, `favicon.ico` (16, 32, 48), `apple-touch-icon.png` (180 px), `og.png` (1200 x 630). `app/icon.png` and `app/apple-icon.png` are regenerated from the mark.

## 6. Languages

English stays at the root; 10 locales under prefixes: `es` Spanish, `pt` Portuguese, `fr` French, `de` German, `ru` Russian, `ar` Arabic, `ur` Urdu, `hi` Hindi, `id` Indonesian, `zh` Chinese (Simplified). `site.config.ts` already lists all 11.

**Routing**

- `app/[locale]/...` with `generateStaticParams` for the 10 locales; page components shared with the root.
- English slugs in every locale (`/es/remove-gps-from-photos/`).
- No redirect by IP or browser language. A dismissible "Ver esta página en Español?" bar compares `navigator.language` with the page locale; the choice is saved in `picfixer:locale`.

**Messages**

- Typed JSON per locale in `messages/<locale>.json` (tool labels, errors, steps, FAQs, page text), shared strings in `packages/ui/messages/`.
- Missing keys fall back to English at runtime, and the missing-key check fails CI. A locale is published only when complete.

**Formatting**

- `Intl.NumberFormat` for file sizes, percentages, SSIM scores and stitch counts; `Intl.DateTimeFormat` for EXIF dates and golden hour times.
- `ar`: Arabic-Indic or Latin digits as a user setting (default Latin for EXIF values, since they are copied into other software).
- `ur`: lakh/crore grouping option for large counts where it reads naturally (drill counts); no currency on this site.
- `hi`: lakh grouping (`en-IN` style) for large counts.

**RTL for `ar` and `ur`**

- `dir="rtl"` and logical CSS properties; input panel on the start side.
- Mirror arrows and chevrons, never photos, previews or the wand wipe direction.
- Number inputs, coordinates, EXIF tables, charts and the ASCII output stay LTR (`<bdi>` or `dir="ltr"`).

**Fonts per script** (2 families per locale)

| Locale | Heading | Body |
|---|---|---|
| `es`, `pt`, `fr`, `de`, `id` | Sora | Manrope |
| `ru` | Manrope 600 (Sora has no Cyrillic) | Manrope |
| `ar` | Noto Naskh Arabic 700 | Noto Naskh Arabic 400 |
| `ur` | Noto Nastaliq Urdu 700, line height 2.0 or more | Noto Naskh Arabic 400 for long text and labels |
| `hi` | Sora (brand and Latin only) | Noto Sans Devanagari 400, 600 |
| `zh` | System stack (`"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`) | System stack |

Script fonts load only in that locale's layout.

**Localised content beyond words**

| Tool | What changes per locale |
|---|---|
| Screenshot Auto-Redact | `ur`: CNIC format and Pakistani mobile numbers (`03xx`, `+92`), `PK` IBANs. `hi`: Aadhaar-style 12-digit numbers, Indian mobile format, PAN. `es`, `pt`, `fr`, `de`: local phone formats and IBANs. OCR language data for Urdu, Arabic and Hindi |
| Meme Maker | RTL captions for `ar` and `ur`, Devanagari for `hi`, CJK system font for `zh`, accented letters for Latin locales |
| Photo to Colouring Page, Stencil, Cross-Stitch, Diamond Painting | A4 default everywhere except `en` visitors with a US locale, who get Letter; sizes in cm with an inches toggle |
| Photo Print Size Chooser | Local print sizes: `ur` and `hi` passport and 4R shop sizes; `en` US sizes; others A-series first |
| Golden Hour Calculator | City list per locale (Karachi, Lahore, Islamabad for `ur`; Delhi, Mumbai for `hi`; Madrid, Mexico City for `es`; São Paulo, Lisbon for `pt`; Jakarta for `id`; Moscow for `ru`; Riyadh, Cairo, Dubai for `ar`; Beijing, Shanghai for `zh`) |
| Depth of Field, Focal Length | Metric distances by default; feet toggle |
| EXIF and GPS tools, Privacy copy | `de` and `fr`: GDPR wording checked by a native reader; `ur`: Pakistan's data protection context in plain words |

**Rollout order**

| Order | Locales | Reason |
|---|---|---|
| 1 | `es`, `pt` | Very large social audiences searching for background removal and memes in their own language |
| 2 | `hi`, `ur` | Profile pictures, WhatsApp sharing, ID redaction, and the owner's home market |
| 3 | `id`, `fr`, `de` | `de` and `fr` value the privacy tools; `id` is a large mobile audience |
| 4 | `ar`, `ru`, `zh` | Large audiences that need the most RTL and font work, done last once the layout is proven |

**SEO per locale**

- Translated title, description, H1, intro and FAQ written natively ("Quitar fondo de imagen gratis", "Foto se location kaise hataein"), not word for word.
- hreflang for all 11 plus `x-default` to English; a locale sitemap with `xhtml:link` alternates; `inLanguage` in JSON-LD.

## 7. Technical SEO

- **Rendering:** static export. H1, intro, steps, explainer, FAQ and related links render at build time in `app/<slug>/page.tsx` through `ToolPage` and `content/toolContent.tsx`; workbenches are client islands loaded after the text.
- **URLs:** `trailingSlash: true`, lowercase, English slugs, one canonical per page (`https://picfixer.netlify.app/<slug>/`, locale pages self-canonical).
- **Robots and sitemap:** `robots.txt` allows all and points to `sitemap.xml`; the sitemap lists every ready tool, blog index, posts, about, contact, legal and sponsor pages with hreflang alternates and real `lastModified` dates. Any tool ever set back to `ready: false` gets `noindex` and leaves the sitemap.
- **Metadata:** Open Graph and Twitter `summary_large_image` per page, with a generated 1200 x 630 OG image per tool showing a before and after split in the brand colours.
- **JSON-LD:** `WebSite` and `Organization` (founder as `Person`) on home, plus an `ItemList` of the 34 tools; `WebApplication` per tool (`applicationCategory: "MultimediaApplication"` for photo tools, `"UtilitiesApplication"` for Camera Maths, `operatingSystem: "Any"`, price 0); `BreadcrumbList` everywhere; `FAQPage` only where the FAQ is visible; `HowTo` on tools that show numbered steps.
- **Error pages:** a custom 404 with a search box over the 34 tool names and the six group links.
- **Performance:** `display: "swap"` for both fonts; preload only Sora; images in AVIF or WebP with width and height; sample images generated on demand, not shipped; the model runtime, OCR, ZIP and Workers load only after the user acts.
- **Headers (`netlify.toml`):** long cache (`max-age=31536000, immutable`) for `/_next/static/*`, `/models/*` and `/ocr/*`; short cache for HTML. Security headers: CSP with `default-src 'self'`, `img-src 'self' data: blob:`, `worker-src 'self' blob:`, `connect-src 'self'` plus the GA4 hosts, `script-src 'self'` plus the GA4 loader and `'wasm-unsafe-eval'` for the model and OCR WASM; `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` allowing `geolocation=(self)` only (Golden Hour) and denying camera and microphone. Self-hosting model files (Known gap 3) is required for this CSP.
- **Internal links:** 3 to 6 related tools per page (from `related` in `site.config.ts`), the group hub on the home page, the blog post per tool, and sister sites from the shared catalog (Image Studio for resize and print layout, gifdesk for collages, pixelkit for favicons and watermarks).
- **Monitoring:** Google Search Console and Bing Webmaster verification files in `public/`; Lighthouse CI with all four scores at 95 or above on home and five sample tools; a link checker in CI.

## 8. On-page SEO

Titles are 60 characters or fewer and descriptions 140 to 160 characters (counted). H1 values match `site.config.ts`.

### AI Fixes

#### Background Remover (`/`)
- **Intent:** cut a subject out of a photo for free without uploading it.
- **Keywords:** remove background from photo; free background remover; transparent png maker; remove background without upload.
- **Title:** Remove Background from Photo Free - Photo Magic (47)
- **Meta description:** Cut subjects cleanly out of portraits and product photos in your browser. Refine edges with a brush and export transparent PNGs or ZIP batches privately. (153)
- **H1:** Remove Background from Photo Free in Your Browser
- **Intro:** Drop a photo and get a clean cutout on a transparent background in one click. Fix stray edges with the keep and erase brushes, then download a PNG or put the subject on a plain colour.
- **How to use:** drop a photo or try the sample; press Run Magic Cutout; drag the wand to check edges; brush fixes; download PNG or ZIP.
- **FAQ:** Is my photo uploaded? Why does the first run take longer? How do I fix hair edges? Can I put a white background for a marketplace? Can I do many photos at once?
- **Related:** Background Blur & Replace, Object Eraser, Photo to Colouring Page, Blur, Pixelate and Redact.

#### Background Blur & Replace (`/background-blur-and-replace/`)
- **Intent:** portrait-mode blur or a new background on an existing photo.
- **Keywords:** blur photo background; replace photo background; portrait mode online; change background colour of photo.
- **Title:** Blur or Replace Photo Background Online - Photo Magic (53)
- **Meta description:** Blur distracting photo backgrounds like DSLR bokeh or replace them with solid colours, gradients or custom scenes locally in your browser without uploads. (154)
- **H1:** Background Blur and Replace - Portrait Mode Online
- **Intro:** Keep the person sharp and soften everything behind them, or swap the background for a plain colour or your own picture. It all happens on your device.
- **How to use:** drop a photo; choose blur, colour or custom backdrop; adjust strength; compare with the wand; download.
- **FAQ:** Does it work on group photos? Can I use my own background image? Why do edges look pasted and how do I fix it? Will it work offline?
- **Related:** Background Remover, Old Photo Restorer, Depth of Field Calculator.

#### AI Upscaler (`/ai-upscaler/`)
- **Intent:** make a small photo bigger for printing or a profile.
- **Keywords:** image upscaler; enlarge photo 4x free; upscale small image; increase image resolution online.
- **Title:** Upscale Image 2x and 4x Free in Browser - Photo Magic (53)
- **Meta description:** Enlarge low-resolution photos 2x or 4x in your browser with sharp tiled processing, a before-and-after wipe slider and no upload of your pictures at all. (153)
- **H1:** AI Image Upscaler 2x and 4x in Browser
- **Intro:** Enlarge a small photo two or four times and keep edges crisp. Compare the result with the wand slider and check how big it will print.
- **How to use:** drop a photo; pick 2x or 4x; wait for the tiles; compare; download PNG.
- **FAQ:** Can it add detail that was never there? Why is 4x slow on my phone? What size can I print after upscaling? Is the photo uploaded?
- **Related:** Old Photo Restorer, Pixel Peeper, Photo Print Size Chooser, Background Remover.

#### Old Photo Restorer (`/old-photo-restorer/`)
- **Intent:** fix a faded, yellowed or scratched family print scan.
- **Keywords:** old photo restorer; fix scratched photo; restore faded photo; remove yellow from old photo.
- **Title:** Restore Old Faded and Scratched Photos - Photo Magic (52)
- **Meta description:** Repair faded vintage prints, restore colour contrast, balance warm yellow casts and paint over scratches and dust spots locally right in your browser. (150)
- **H1:** Old Photo Restorer - Fix Scratches and Faded Prints
- **Intro:** Bring back contrast in a washed-out scan and neutralise the yellow of old paper in one click. Then paint over scratches and creases to fill them from nearby detail.
- **How to use:** scan or photograph the print flat; drop it; press Restore Photo; paint scratches; erase; download.
- **FAQ:** How should I scan an old print? Can it colourise black and white photos? Why does a repaired patch look soft? Is the original changed?
- **Related:** Object Eraser, AI Upscaler, Photo Print Size Chooser, Photo to Sketch and Cartoon.

#### Image Object Eraser (`/object-eraser/`)
- **Intent:** remove a person, wire or blemish from a photo.
- **Keywords:** remove object from photo; image object eraser; remove person from photo free; photo blemish remover.
- **Title:** Remove Objects from Photos Free - Photo Magic (45)
- **Meta description:** Paint over stray objects, photobombers, wires or blemishes in any photo and fill the masked zone cleanly from surrounding pixels inside your browser. (149)
- **H1:** Image Object Eraser - Remove Unwanted Items Cleanly
- **Intro:** Brush over what you want gone and the gap is filled from the pixels around it. Works best on small objects against grass, sky, walls or sand.
- **How to use:** drop a photo; brush the object with a little margin; press Erase Masked Area; repeat; download.
- **FAQ:** Why does a big object leave a smudge? Can I undo a stroke? Does it work on faces? Is anything uploaded?
- **Related:** Old Photo Restorer, Blur, Pixelate and Redact, Background Remover, Background Blur & Replace.

### Privacy

#### EXIF Viewer & Remover (`/exif-viewer-remover/`)
- **Intent:** see what a photo reveals and strip it before sharing.
- **Keywords:** exif viewer; remove exif data; strip photo metadata; check photo location; exif remover online.
- **Title:** EXIF Viewer and Remover, No Upload - Photo Magic (48)
- **Meta description:** Inspect hidden EXIF, XMP and IPTC camera tags plus GPS coordinates on a map-free list, then strip all metadata losslessly without re-encoding pixels. (149)
- **H1:** EXIF Metadata Viewer and Privacy Remover
- **Intro:** See every tag your phone or camera saved in a photo, with location and serial numbers highlighted. Strip them all, or only GPS, without touching image quality.
- **How to use:** drop photos; read the highlighted fields; choose strip all or GPS only; download one file or a ZIP.
- **FAQ:** What is EXIF data? Does stripping reduce quality? Do WhatsApp and Facebook remove it? Will my photo turn sideways after stripping? Does it work on PNG?
- **Related:** GPS Location Remover Batch, Image Metadata Editor, Photo Date Fixer, Blur, Pixelate and Redact.

#### GPS Location Remover Batch (`/remove-gps-from-photos/`)
- **Intent:** remove location from many photos at once, keeping dates.
- **Keywords:** remove gps from photos; remove location from photo; strip photo location batch; delete geotag.
- **Title:** Remove GPS Location from Photos in Batch - Photo Magic (54)
- **Meta description:** Strip exact latitude, longitude and altitude GPS tags from dozens of JPG photos at once while keeping camera, date and orientation tags safely intact. (150)
- **H1:** Remove GPS Location from Photos in Batch
- **Intro:** Drop a whole folder of phone photos and remove only the location tags. Dates and camera details stay, so your albums still sort, and pixels are not re-compressed.
- **How to use:** drop photos or a folder; keep the GPS-only preset; check the count; download the ZIP.
- **FAQ:** Can the location still be guessed from the picture itself? Are dates kept? How many photos can I do at once? Does it work on iPhone photos?
- **Related:** EXIF Viewer & Remover, Image Metadata Editor, Photo Date Fixer, Blur, Pixelate and Redact.

#### Image Metadata Editor (`/image-metadata-editor/`)
- **Intent:** change date taken, author or copyright in a JPG.
- **Keywords:** edit exif data online; change photo date taken; add copyright to photo metadata; jpeg exif editor.
- **Title:** Edit Photo EXIF Date, Author and Copyright - Photo Magic (56)
- **Meta description:** Update Date Taken, photographer artist name, copyright notice, camera model and description directly inside JPG EXIF tags locally with zero quality loss. (153)
- **H1:** Edit Image EXIF Metadata Without Re-encoding
- **Intro:** Fix a wrong capture date or add your name and copyright to a JPG. The image data is not re-encoded, so quality does not change.
- **How to use:** drop a JPG; edit the fields; press Write EXIF Tags; download.
- **FAQ:** Which fields can I edit? Why only JPG? Will Lightroom and Windows see the copyright? Does it change image quality?
- **Related:** EXIF Viewer & Remover, Photo Date Fixer, GPS Location Remover Batch, Photo Date Stamp Adder.

#### Photo Date Fixer for Albums (`/photo-date-fixer/`)
- **Intent:** fix wrong or missing dates so albums sort correctly.
- **Keywords:** fix photo date; change date taken in batch; shift exif time; whatsapp photo wrong date.
- **Title:** Fix Wrong Photo Dates in Batch - Photo Magic (44)
- **Meta description:** Parse capture dates from filenames like IMG_20240312 or shift all EXIF timestamps by hours and days across a batch so travel albums sort properly. (146)
- **H1:** Fix and Shift Photo Dates in Batch for Albums
- **Intro:** Read the date from file names, shift every photo by a few hours after a time zone mistake, or set one date for a scanned set. Albums then sort in the right order.
- **How to use:** drop photos; choose filename, shift or fixed date; preview; press Fix Batch Dates; download the ZIP.
- **FAQ:** Why do WhatsApp photos show the wrong date? How do I fix a camera that was on the wrong time zone? Does it work with PNG? Are the files re-compressed?
- **Related:** Image Metadata Editor, EXIF Viewer & Remover, Photo Date Stamp Adder, GPS Location Remover Batch.

#### Auto Face Blur (`/auto-face-blur/`)
- **Intent:** hide faces in group, school or event photos.
- **Keywords:** blur faces in photo; auto face blur; anonymize faces; pixelate faces online.
- **Title:** Blur Faces in Photos Automatically - Photo Magic (48)
- **Meta description:** Detect faces automatically in group or classroom photos, pixelate or black out every face with irreversible pixels, and click individual faces to keep clear. (157)
- **H1:** Automatic Face Blur for Group and Event Photos
- **Intro:** Find the faces in a group photo and cover them with a solid box, pixelation or blur. Leave one face clear when you need to, and check every face before you save.
- **How to use:** drop a photo; press Detect & Blur Faces; review; add or remove faces; download.
- **FAQ:** Can a blurred face be recovered? Why was a face missed? Is face data stored? Can I keep one person's face visible?
- **Related:** Blur, Pixelate and Redact, Screenshot Auto-Redact, GPS Location Remover Batch, Background Blur & Replace.

#### Blur, Pixelate and Redact (`/blur-pixelate-redact/`)
- **Intent:** hide part of a photo or document image.
- **Keywords:** redact image; black out text in image; pixelate part of image; blur part of photo.
- **Title:** Blur, Pixelate or Black Out Part of a Photo - Photo Magic (57)
- **Meta description:** Draw solid black redaction boxes, mosaic pixelation or smooth blur over ID numbers, faces and plates directly in your browser with irreversible pixel export. (157)
- **H1:** Blur, Pixelate or Black Out Sensitive Photo Areas
- **Intro:** Drag a box or paint over anything private, such as an ID number, a house number or a number plate. Solid black is the default because blurred text can sometimes be read back.
- **How to use:** drop an image; pick box or brush; pick the method; draw; download.
- **FAQ:** Is blur safe for text? Is the hidden part really gone from the file? Can I redact a PDF? Does it remove metadata too?
- **Related:** Screenshot Auto-Redact, Auto Face Blur, EXIF Viewer & Remover, Hide Text in Image.

#### Screenshot Auto-Redact (`/screenshot-auto-redact/`)
- **Intent:** hide emails, numbers and IDs in a screenshot before posting.
- **Keywords:** redact screenshot; hide phone number in screenshot; hide email in screenshot; blur personal info.
- **Title:** Auto-Redact Emails and Numbers in Screenshots - Photo Magic (59)
- **Meta description:** Scan screenshots locally in your browser to find email addresses, phone numbers, card digits and national ID numbers, review boxes and black them out. (150)
- **H1:** Screenshot Auto-Redact - Emails, Phones and IDs
- **Intro:** The page reads the text in your screenshot on your device and marks emails, phone numbers, card numbers and ID numbers such as a CNIC. Check the boxes, then black them out.
- **How to use:** drop a screenshot or try the sample receipt; press Scan & Redact PII; review; download.
- **FAQ:** Is the text sent anywhere? Which ID formats are found? Why was a number missed? Does it read Urdu?
- **Related:** Blur, Pixelate and Redact, Auto Face Blur, Hide Text in Image, EXIF Viewer & Remover.

#### Hide Text in Image (`/hide-text-in-image/`)
- **Intent:** hide or reveal a secret message in a picture.
- **Keywords:** hide text in image; steganography online; hide message in picture; decode hidden message image.
- **Title:** Hide Secret Text in an Image (PNG) - Photo Magic (48)
- **Meta description:** Embed hidden notes inside lossless PNG pixels using LSB steganography with optional AES-GCM password encryption locally in your browser, plus instant decode. (157)
- **H1:** Hide Secret Text Inside a PNG Image (Steganography)
- **Intro:** Type a message, add a password if you want, and get a PNG that looks the same but carries your text. Open the PNG here later to read it back.
- **How to use:** drop a cover image; type the message; add a password; press Embed & Build PNG; to read, drop the PNG and press Reveal.
- **FAQ:** Why must it be PNG? Does WhatsApp destroy the message? How much text fits? What happens if I forget the password?
- **Related:** EXIF Viewer & Remover, Blur, Pixelate and Redact, Image Similarity Compare, Image Difference Highlighter.

### Fun Effects

#### Photo to Sketch and Cartoon (`/photo-to-sketch-cartoon/`)
- **Intent:** turn a photo into a pencil drawing or cartoon.
- **Keywords:** photo to sketch; photo to pencil drawing; cartoonize photo; turn picture into cartoon.
- **Title:** Photo to Pencil Sketch and Cartoon Free - Photo Magic (53)
- **Meta description:** Transform any portrait or landscape into a graphite pencil sketch or cel-shaded cartoon illustration in your browser with edge and tone controls. (145)
- **H1:** Photo to Pencil Sketch and Cartoon Converter
- **Intro:** Pick pencil sketch or cartoon and see your photo redrawn in a second. Drag the wand to compare with the original.
- **How to use:** drop a photo; choose the style; adjust; download PNG.
- **FAQ:** Which photos work best? Can I print it? Is it uploaded? Can I make the lines darker?
- **Related:** Photo to Colouring Page, Image to Line Art, Halftone, Photo to Pixel Art.

#### Meme Maker (`/meme-maker/`)
- **Intent:** make a meme from your own photo with no watermark.
- **Keywords:** meme maker; meme generator no watermark; add text to meme; make a meme from photo.
- **Title:** Free Meme Maker, No Watermark - Photo Magic (43)
- **Meta description:** Create classic top-and-bottom memes or multi-box social captions with outlined typography, clean built-in templates and instant PNG/JPG export, watermark-free. (159)
- **H1:** Free Meme Maker With Custom Captions and No Watermark
- **Intro:** Use your own picture or a blank panel, type the top and bottom lines, and save. No watermark, no sign-up.
- **How to use:** drop a photo or pick a blank; type captions; choose colour; download PNG or JPG.
- **FAQ:** Can I write in Urdu or Arabic? Are there famous meme templates? Is there a watermark? What size works on Instagram?
- **Related:** Emoji Mosaic, Photo to Pixel Art, Mirror and Symmetry, Photo Date Stamp Adder.

#### Image to ASCII (`/image-to-ascii/`)
- **Intent:** convert a picture into text art.
- **Keywords:** image to ascii; ascii art generator; photo to text art; picture to ascii.
- **Title:** Image to ASCII Art Converter - Photo Magic (42)
- **Meta description:** Turn photos and logos into crisp monospace ASCII text art, detailed Unicode block art or coloured HTML characters with one-click copy and PNG export. (149)
- **H1:** Image to ASCII Art Converter - Text and PNG
- **Intro:** Turn a photo or logo into characters you can paste anywhere. Choose classic ASCII, shaded blocks or 0 and 1, and set the width.
- **How to use:** drop an image; choose the ramp; set width; copy text or download PNG.
- **FAQ:** Why does it look stretched? Which width fits a chat message? Can I keep colours? Does it work on logos?
- **Related:** Photo to Pixel Art, Emoji Mosaic, Halftone, Photo to Sketch and Cartoon.

#### Photo to Pixel Art (`/photo-to-pixel-art/`)
- **Intent:** make retro pixel art from a photo.
- **Keywords:** photo to pixel art; pixel art converter; 8 bit photo; pico 8 palette.
- **Title:** Photo to Pixel Art Converter - Photo Magic (42)
- **Meta description:** Convert photos into clean retro pixel art with adjustable block size, Game Boy or PICO-8 colour palettes, optional dithering and crisp integer upscaling. (153)
- **H1:** Photo to Pixel Art Converter - Retro Palettes
- **Intro:** Shrink a photo into chunky pixels and limit it to a classic palette. Turn dithering on for smooth shading and download a sharp enlarged copy.
- **How to use:** drop a photo; set block size; pick a palette and dithering; download.
- **FAQ:** What is dithering? Which block size suits an avatar? Can I use it in a game? Why does the export look blurry in some viewers?
- **Related:** Cross-Stitch Pattern, Diamond Painting Grid, Emoji Mosaic, Image to ASCII.

#### Emoji Mosaic (`/emoji-mosaic/`)
- **Intent:** rebuild a photo from emoji.
- **Keywords:** emoji mosaic; photo to emoji; emoji art generator; emoji picture maker.
- **Title:** Turn a Photo into Emoji Mosaic Art - Photo Magic (48)
- **Meta description:** Rebuild portraits and icons from nearest-colour emoji in your browser. Set the tile size, copy the emoji grid as text or download a PNG poster for free. (152)
- **H1:** Turn Any Photo Into an Emoji Mosaic Art Grid
- **Intro:** Each small square of your photo becomes the emoji closest in colour. Copy the grid into a chat or save it as a picture.
- **How to use:** drop a photo; set tile size; copy or download.
- **FAQ:** Why does it look different on my friend's phone? How big can the text version be? Does it work with logos? Can I print it?
- **Related:** Photo to Pixel Art, Image to ASCII, Meme Maker, Halftone.

#### Image to Dot Matrix and Halftone (`/halftone-generator/`)
- **Intent:** halftone dots for print, posters or screen printing.
- **Keywords:** halftone generator; halftone effect; cmyk halftone svg; dot pattern from image.
- **Title:** Halftone and Dot Pattern Generator (SVG) - Photo Magic (54)
- **Meta description:** Turn photos into retro print halftone dots, line screens or 4-plate CMYK separations in your browser with editable dot spacing, screen angle, SVG and PNG. (154)
- **H1:** Halftone and Dot Matrix Screen Generator (SVG & PNG)
- **Intro:** Redraw a photo as round dots, squares or lines, in black ink or four CMYK plates. Download a vector SVG for print or a PNG.
- **How to use:** drop a photo; pick shape and colour mode; set spacing and angle; download SVG or PNG.
- **FAQ:** What screen angle should I use? Can I screen print the CMYK plates? What dot spacing suits A3? Why is the SVG large?
- **Related:** Image to Stencil, Photo to Sketch and Cartoon, Image to Line Art, Image to ASCII.

#### Image Mirror and Symmetry Maker (`/mirror-image-symmetry/`)
- **Intent:** mirror half a photo or make a kaleidoscope.
- **Keywords:** mirror image; photo symmetry; kaleidoscope photo; mirror half of photo.
- **Title:** Mirror Image and Kaleidoscope Maker - Photo Magic (49)
- **Meta description:** Create seamless left-right mirror doubles, 4-way quad reflections or radial kaleidoscope mandalas from any photo with a live draggable symmetry axis. (149)
- **H1:** Mirror Image and Kaleidoscope Symmetry Maker
- **Intro:** Reflect one half of a photo onto the other, make a four-way mirror or a kaleidoscope. Drag the mirror line until it looks right.
- **How to use:** drop a photo; choose the mode; drag the axis; download.
- **FAQ:** How do I make a symmetrical face? Can I choose the number of slices? Is the original kept? What size is the export?
- **Related:** Meme Maker, Halftone, Photo to Sketch and Cartoon, Photo to Pixel Art.

Note: the current meta description uses "seamless", which is on the banned list. Replace it with: "Create left-right mirror doubles, 4-way quad reflections or radial kaleidoscope mandalas from any photo, with a mirror line you can drag live in your browser." (158)

#### Photo Date Stamp Adder (`/photo-date-stamp/`)
- **Intent:** add a date to photos, often in the retro camera style.
- **Keywords:** add date stamp to photo; date stamp app; retro date stamp; add date to pictures batch.
- **Title:** Add Date Stamp to Photos, Retro or Clean - Photo Magic (54)
- **Meta description:** Read EXIF capture dates automatically and stamp a classic 90s glowing orange digital date or clean minimalist caption across single photos or ZIP batches. (154)
- **H1:** Add Retro LCD or Clean Date Stamps to Photos
- **Intro:** The date each photo was taken is read from the file and stamped in the corner, in the orange camera style or a clean badge. Do a whole album at once.
- **How to use:** drop photos; choose style and format; set an override if needed; download ZIP.
- **FAQ:** Where does the date come from? What if a photo has no date? Can I choose the corner? Is the original kept?
- **Related:** Photo Date Fixer, Image Metadata Editor, Meme Maker, EXIF Viewer & Remover.

### Craft & Print

#### Photo to Colouring Page (`/photo-to-colouring-page/`)
- **Intent:** printable colouring sheet from a family or pet photo.
- **Keywords:** photo to coloring page; turn picture into coloring page; printable coloring page from photo; colouring sheet maker.
- **Title:** Turn a Photo into a Colouring Page - Photo Magic (48)
- **Meta description:** Convert family portraits, pets and scenery into clean black outlines on bright white paper sized for A4 or US Letter printing at 300 DPI in your browser. (153)
- **H1:** Turn Any Photo Into a Printable Colouring Page
- **Intro:** Get clean black outlines on white paper from a photo of your child, your cat or your street. Make lines bolder for small children and print on A4 or Letter.
- **How to use:** drop a photo; choose page size; adjust lines; download and print.
- **FAQ:** Which photos make good colouring pages? How do I get fewer lines? Can I print it at home? Is the photo uploaded?
- **Related:** Image to Line Art, Photo to Sketch and Cartoon, Image to Stencil, Background Remover.

#### Image to Line Art (`/photo-to-line-art/`)
- **Intent:** vector line drawing from a photo.
- **Keywords:** photo to line art; image to svg line drawing; line drawing from photo; vector line art.
- **Title:** Photo to Line Art (SVG and PNG) - Photo Magic (45)
- **Meta description:** Trace photographs into smooth minimalist vector strokes on transparent or paper backgrounds with adjustable stroke width and clean SVG or PNG downloads. (152)
- **H1:** Photo to Vector Line Art Converter (SVG & PNG)
- **Intro:** Trace the main lines of a photo into a clean SVG you can scale, cut or engrave. Set the stroke width and how much detail to keep.
- **How to use:** drop a photo; adjust threshold and smoothing; set stroke; download SVG or PNG.
- **FAQ:** Can I use the SVG with a laser cutter? Why are there tiny strokes? Can I change the line colour? Which photos trace best?
- **Related:** Photo to Colouring Page, Image to Stencil, Halftone, Photo to Sketch and Cartoon.

#### Image to Stencil and Cutout (`/photo-to-stencil/`)
- **Intent:** stencil for spray paint or a cutting machine.
- **Keywords:** photo to stencil; stencil maker; svg stencil; cricut stencil from photo.
- **Title:** Photo to Stencil Maker with Bridges (SVG) - Photo Magic (55)
- **Meta description:** Convert photos into single or two-layer craft stencils with small-island cleanup and structural bridges so floating centres hold together when cut as SVG. (154)
- **H1:** Photo to Stencil Cutout Generator with Bridges (SVG)
- **Intro:** Turn a photo into a one or two-layer stencil. Tiny specks are removed and bridges keep the middle of letters and eyes from falling out when cut.
- **How to use:** drop a photo; choose layers; adjust threshold; check the bridges; download SVG.
- **FAQ:** What are stencil bridges? Will it work with Cricut or Silhouette? How thin can parts be? What size should I cut?
- **Related:** Image to Line Art, Photo to Colouring Page, Halftone, Cross-Stitch Pattern.

#### Image to Cross-Stitch Pattern (`/cross-stitch-pattern/`)
- **Intent:** cross-stitch chart from a photo.
- **Keywords:** photo to cross stitch pattern; cross stitch pattern maker; embroidery chart from photo; cross stitch chart generator.
- **Title:** Photo to Cross-Stitch Pattern Maker - Photo Magic (49)
- **Meta description:** Quantise any picture into an embroidery grid with up to 36 cotton floss colours, clear pattern symbols, stitch counts per shade and printable chart sheets. (155)
- **H1:** Turn a Photo Into a Printable Cross-Stitch Pattern
- **Intro:** Choose your Aida count and the photo becomes a symbol chart with a colour legend and stitch counts. Print it on A4 or Letter.
- **How to use:** drop a photo; choose Aida count and colours; check the legend; print or download.
- **FAQ:** Which Aida count should I use? How big will the finished piece be? Why are the thread codes not a brand's numbers? How many colours is sensible?
- **Related:** Diamond Painting Grid, Photo to Pixel Art, Photo Print Size Chooser, Photo to Colouring Page.

#### Image to Diamond Painting Grid (`/diamond-painting-grid/`)
- **Intent:** custom diamond painting chart and drill count.
- **Keywords:** custom diamond painting pattern; photo to diamond painting; diamond painting chart maker; drill count.
- **Title:** Photo to Diamond Painting Chart - Photo Magic (45)
- **Meta description:** Generate custom diamond painting grids sized in cm with round or square drill symbols, per-colour bag counts plus 10% spare margin and printable guides. (152)
- **H1:** Image to Diamond Painting Chart and Drill Legend
- **Intro:** Pick square or round drills and a canvas size in centimetres. You get a symbol chart and how many drills of each colour to buy, with 10% spare.
- **How to use:** drop a photo; choose drill and size; review the legend; print.
- **FAQ:** Square or round drills? Why add 10% spare? What canvas size suits a portrait? Can I print the chart in parts?
- **Related:** Cross-Stitch Pattern, Photo to Pixel Art, Photo Print Size Chooser, Halftone.

#### Photo Print Size Chooser (`/photo-print-size-chooser/`)
- **Intent:** will my photo print sharp at this size.
- **Keywords:** photo print size calculator; what size can I print my photo; dpi for printing; megapixels to print size.
- **Title:** What Size Can I Print My Photo? - Photo Magic (45)
- **Meta description:** Drop a photo or enter pixel dimensions to see which print sizes from 4x6 to A2 stay sharp, acceptable or soft at 300, 240 and 150 DPI in cm and inches. (151)
- **H1:** Photo Print Size and DPI Sharpness Checker
- **Intro:** See at a glance which print sizes your photo can handle, from 4 x 6 inches to a poster. Each size is rated at 300, 240 and 150 DPI.
- **How to use:** drop a photo or type pixels; choose cm or inches; read the ratings.
- **FAQ:** What DPI do print shops need? Will a phone photo print at A3? Does upscaling help? Why does my print crop the edges?
- **Related:** AI Upscaler, Old Photo Restorer, Pixel Peeper, Cross-Stitch Pattern.

### Compare

#### Image Similarity Compare (`/image-similarity-compare/`)
- **Intent:** how similar are two images.
- **Keywords:** compare two images; image similarity; ssim calculator; check if two images are the same.
- **Title:** Compare Two Images: SSIM and Similarity - Photo Magic (53)
- **Meta description:** Measure visual similarity between two photos locally with perceptual dHash, structural SSIM score, RMS pixel delta and an interactive colour diff heatmap. (154)
- **H1:** Compare Two Images - SSIM, Hash Score and Heatmap
- **Intro:** Drop two images to get a similarity score, a structural SSIM value and a heatmap of where they differ. Useful for checking re-saves and edits.
- **How to use:** drop image A and B; read the scores; drag the wand over the heatmap.
- **FAQ:** What does SSIM mean? What dHash distance means "same photo"? Do sizes need to match? Is anything uploaded?
- **Related:** Image Difference Highlighter, Pixel Peeper, Hide Text in Image, AI Upscaler.

#### Image Pixel Peeper (`/pixel-peeper/`)
- **Intent:** zoom two images together to compare sharpness.
- **Keywords:** pixel peeper; compare image sharpness; zoom compare two images; rgb pixel value.
- **Title:** Pixel Peeper: Synced 800% Zoom Compare - Photo Magic (52)
- **Meta description:** Compare sharpness, noise or compression artefacts across two images with synchronised pan, up to 800% nearest-neighbour zoom and live pixel RGB readouts. (153)
- **H1:** Pixel Peeper - Synced 800% Zoom and RGB Inspector
- **Intro:** Zoom into two images at the same spot and pan them together up to 800%. Read the exact colour of any pixel under the pointer.
- **How to use:** drop two images; zoom; pan; read values.
- **FAQ:** Why nearest-neighbour zoom? Can I compare different sizes? Does it work on phones? How do I copy a hex value?
- **Related:** Image Similarity Compare, Image Difference Highlighter, AI Upscaler, Photo Print Size Chooser.

#### Image Difference Highlighter (`/image-difference-highlighter/`)
- **Intent:** find what changed between two screenshots.
- **Keywords:** screenshot diff; find difference between two images; visual diff tool; highlight image changes.
- **Title:** Highlight Differences Between Two Images - Photo Magic (54)
- **Meta description:** Pinpoint UI regressions, subtle edits or altered pixels between two screenshots with configurable sensitivity, red bounding masks and changed region counts. (156)
- **H1:** Highlight Exact Pixel Changes Between Screenshots
- **Intro:** Drop a before and after screenshot and every changed area is boxed in red, with the number of regions and the share of pixels changed.
- **How to use:** drop both images; set sensitivity; review boxes; download the overlay.
- **FAQ:** Why are tiny font changes flagged? Do images need the same size? Can I ignore an area? Can I use it for spot the difference?
- **Related:** Image Similarity Compare, Pixel Peeper, Screenshot Auto-Redact, Hide Text in Image.

### Camera Maths

#### Depth of Field Calculator (`/depth-of-field-calculator/`)
- **Intent:** how much will be in focus.
- **Keywords:** depth of field calculator; hyperfocal distance calculator; dof calculator; circle of confusion.
- **Title:** Depth of Field and Hyperfocal Calculator - Photo Magic (54)
- **Meta description:** Calculate near sharp limit, far sharp limit, total depth of field and hyperfocal distance for any camera sensor, focal length, aperture and subject distance. (157)
- **H1:** Depth of Field and Hyperfocal Distance Calculator
- **Intro:** Enter your sensor, lens, aperture and distance to see where sharpness starts and ends. The hyperfocal distance tells you where to focus for landscapes.
- **How to use:** choose sensor; enter focal length, aperture, distance; read the limits.
- **FAQ:** What is hyperfocal distance? Why does my phone show so much in focus? What circle of confusion is used? Is more in front or behind the subject?
- **Related:** Focal Length Equivalent, Exposure Triangle Simulator, Background Blur & Replace, Golden Hour Calculator.

#### Exposure Triangle Simulator (`/exposure-triangle-simulator/`)
- **Intent:** learn aperture, shutter speed and ISO by playing.
- **Keywords:** exposure triangle simulator; camera simulator; aperture shutter iso explained; exposure value calculator.
- **Title:** Exposure Triangle Simulator - Photo Magic (41)
- **Meta description:** Adjust aperture, shutter speed and ISO interactively in your browser to see live EV metering, background blur depth, motion blur trails and grain noise. (152)
- **H1:** Interactive Exposure Triangle Simulator (ISO, Shutter, f-Stop)
- **Intro:** Change aperture, shutter speed and ISO and watch a scene get brighter, blurrier or grainier. The meter shows when the exposure is right.
- **How to use:** pick the light; move the three settings; watch the meter and the scene.
- **FAQ:** What is one stop? Why does high ISO look grainy? Which shutter speed freezes a running child? What is EV?
- **Related:** Depth of Field Calculator, Focal Length Equivalent, Golden Hour Calculator, Photo Print Size Chooser.

#### Golden Hour and Sunrise Time Calculator (`/golden-hour-calculator/`)
- **Intent:** when is golden hour today at my location.
- **Keywords:** golden hour calculator; golden hour today; blue hour time; sunrise sunset time for photography.
- **Title:** Golden Hour and Blue Hour Calculator - Photo Magic (50)
- **Meta description:** Compute exact sunrise, sunset, golden hour, blue hour and solar noon windows for any latitude, longitude and date in your browser using solar astronomy math. (157)
- **H1:** Golden Hour, Blue Hour and Sun Position Calculator
- **Intro:** Pick a place and a date to see sunrise, sunset, golden hour and blue hour. Location lookup is optional and never stored.
- **How to use:** choose a city or use your location; pick the date; read the times.
- **FAQ:** What is golden hour? How long does it last in Lahore in winter? Why is there no golden hour some days near the poles? Is my location saved?
- **Related:** Exposure Triangle Simulator, Depth of Field Calculator, Focal Length Equivalent, Photo Date Stamp Adder.

#### Camera Focal Length Equivalent (`/focal-length-equivalent/`)
- **Intent:** what a lens equals on another sensor.
- **Keywords:** focal length equivalent; crop factor calculator; full frame equivalent; 35mm equivalent focal length.
- **Title:** Focal Length Equivalent and Crop Factor - Photo Magic (53)
- **Meta description:** Convert lens focal length and aperture across smartphone sensors, Micro Four Thirds, APS-C, full frame and medium format with horizontal and diagonal AoV. (154)
- **H1:** 35mm Focal Length Equivalent and Crop Factor Calculator
- **Intro:** Enter a lens and two cameras to get the matching focal length and the aperture that gives the same depth of field, plus the angle of view.
- **How to use:** choose the camera sensor; enter focal length and aperture; choose the target sensor; read the result.
- **FAQ:** What is crop factor? Does crop factor change the aperture? What is my phone's lens in full frame terms? Is the angle of view diagonal or horizontal?
- **Related:** Depth of Field Calculator, Exposure Triangle Simulator, Golden Hour Calculator, Photo Print Size Chooser.

### Site pages

| Page | Title | Meta description |
|---|---|---|
| Home | Remove Background from Photo Free - Photo Magic (47) | Remove photo backgrounds, blur faces, strip EXIF and turn pictures into sketches or pixel art. Free, private and processed in your browser, never uploaded. (155) |
| About | About Photo Magic and Its Maker (31) | Why Photo Magic runs every photo fix and effect on your own device, who builds it, and how to reach the maker, Shoaib Arif, with ideas or bug reports. (150) |
| Contact | Contact - Photo Magic (21) | Email Shoaib Arif about Photo Magic: bug reports, effect requests, privacy questions and sponsorship. No contact form, just a direct email address. (147) |
| Privacy | Privacy Policy - Photo Magic (28) | How Photo Magic treats your data: photos and AI models run on your device, analytics only with consent, and what the browser stores and how to clear it. (152) |
| Cookies | Cookie Policy - Photo Magic (27) | Every cookie and browser storage key Photo Magic uses, including cached AI model files, what each one does, how long it lasts and how to change it. (147) |
| Sponsors | Sponsor Photo Magic (19) | Show your brand beside free photo tools for background removal, privacy scrubbing and fun effects. See the current sponsors and how to book a slot. (147) |

### Blog posts

Both posts already exist as entries in `content/blog-meta.ts` and `content/posts.tsx`. Review them against these outlines and `docs/PROJECT_RULES.md` (A5).

**Post 1: Remove the location from your photos before you post them**

- **Slug:** `remove-location-from-photos-before-sharing`
- **Angle:** a hands-on check with three files: an iPhone photo converted to JPG, an Android JPG and a screenshot. Open each in EXIF Viewer & Remover, list what was stored (GPS, device model, date taken), strip it, re-open and show the fields gone.
- **Sections:** why location hides in photos; the three-file test; stripping one photo; stripping a whole folder; what the picture itself gives away (street signs, house numbers, school uniforms); common mistakes; FAQ.
- **Links:** EXIF Viewer & Remover, GPS Location Remover Batch, Blur, Pixelate and Redact; the colouring page post; Image Studio as a sister site.
- **Verify first:** what each messaging and social app does with metadata on the day of writing, with app versions recorded. Do not repeat claims from other sites.

**Post 2: Turn a family photo into a colouring page your kids will actually use**

- **Slug:** `turn-photo-into-colouring-page`
- **Angle:** two real photos, a busy birthday party picture that gives a messy page and a simple portrait against a plain wall that works. Show the settings that worked, how removing the background first helps, and how it printed on A4 on a home inkjet.
- **Sections:** what makes a photo colourable; the two tests; settings by age; printing; common mistakes (dark photos, too much detail, low resolution); FAQ.
- **Links:** Photo to Colouring Page, Image to Line Art, Background Remover; the location post; gifdesk as a sister site for turning finished pages into a collage.
- **Verify first:** use your own screenshots and your own print result; no stock images.

## 9. Quality bar: not vibe coded

**Writing**

- No em dashes or en dashes anywhere, in any language, including alt text, JSON-LD and OG images.
- No stock phrases from the banned list in `docs/PROJECT_RULES.md` ("unlock", "seamless", "elevate", "delve", "robust", "in today's fast-paced world" and the rest). The current config and guides still contain "seamless" and "seamlessly": remove them.
- No fake testimonials, user counts, accuracy percentages or "trusted by" lines.
- Say plainly what each engine is. "Upscaled with Lanczos3 resampling and edge sharpening" is better than "AI magic". Never claim a Worker, a model or a feature that the code does not have.
- Real examples: a CNIC photo for a bank form in Karachi, a school sports day photo in Lahore, a 3.4 MB iPhone HEIC from a trip to Hunza, an A4 colouring page printed on a home inkjet.

**Design**

- No gradient hero, no emoji icon soup (emoji appear only as Emoji Mosaic output), no lorem ipsum, no stock photos. Demo images are the generated samples.
- No default component-library look: the split panels, wand divider, duotone icons and peach background are the identity.
- 8 px spacing scale (4 px for tight controls), applied through tokens.
- Real empty states with a sample, never a blank grey box.

**Code**

- TypeScript strict, no `any` without a comment.
- Pure functions in `lib/` with unit tests based on real worked examples: a known EXIF file with GPS that comes out without GPS and with an unchanged image data hash; a CNIC string and a non-CNIC 13-digit string; a 4000 x 3000 photo rated "sharp" at 8 x 10 in at 300 DPI; DOF for 50 mm f/1.8 at 2 m on full frame against a published reference; solar times for a fixed date in Lahore against a NOAA reference; stego round trip with and without a password, and with a wrong password.
- Edge cases in tests: zero-size images, 1 x 1 images, images with no metadata, corrupt JPEG segments, latitude at the poles, aperture f/0 rejected.
- No dead code or commented-out blocks; the bundle check passes.

**Accuracy**

- Each formula cites its source in a code comment (NOAA solar position algorithm, thin-lens depth of field, Rec. 601 or 709 luma used for grayscale, SSIM as defined by Wang et al.).
- Data that can change (sensor sizes for phone models, print shop sizes, ID number formats) lives in one dated data file with a "last checked" date shown on the page.
- The thread palette stays the project's own open palette unless the owner confirms a licence-free brand list.

## 10. Definition of done

- [ ] Known gaps 1 to 7 in section 3 fixed: full-resolution export, Workers for heavy jobs, self-hosted model and OCR files, honest engine copy, banned words removed, emoji mosaic description trimmed, locale routing added.
- [ ] Every tool has its upgrades from section 3 built, or each skipped upgrade written down with a reason.
- [ ] All 34 tools work in current Chrome, Edge, Firefox and Safari on desktop and on a mid-range Android phone, including a 12 MP photo in each AI and restore tool.
- [ ] Redaction outputs checked: no recoverable original pixels under solid boxes, and metadata stripped.
- [ ] 11 locales published in the rollout order, each fully translated and reviewed, with the missing-key check at 0 and the RTL check passed for `ar` and `ur`.
- [ ] hreflang, locale sitemaps, canonical URLs, robots.txt, OG images per tool and JSON-LD validated.
- [ ] Titles and descriptions from section 8 applied, with lengths checked, and the two blog posts reviewed.
- [ ] Identity applied: Sora and Manrope only, tokens in `app/theme.css` with contrast re-measured, the `split` layout and the wand divider on every tool.
- [ ] Logo files in `public/brand/` (mark, lockups, favicon, apple-touch-icon, OG) and `app/icon.png` updated.
- [ ] Accessibility: keyboard use of the wand slider and brush alternatives, screen reader labels and live regions, axe with no serious issues.
- [ ] `npm test`, typecheck, build and the bundle check pass; model and OCR sizes recorded.
- [ ] Lighthouse 95 or above in all four categories on home and five tools, mobile profile.
- [ ] Legal pages (privacy explaining on-device models and cached files, cookies listing every key, terms, disclaimer) and the sponsor list with 5 slots beside every tool.
- [ ] Consent banner and GA4 with Consent Mode v2; no GA request before consent.
- [ ] Deployed to https://picfixer.netlify.app and checked live.
