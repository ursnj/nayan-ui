export const toolWorkflows = {
  'api-payloads': {
    title: 'JSON API Payloads',
    description:
      'Inspect, format, compare, and transform JSON from APIs. Use a representative response to check nested fields and share a readable test fixture.',
    workflow: [
      { slug: 'json-formatter', text: 'Format a sample response so reviewers can read its objects and arrays without running the request.' },
      { slug: 'json-path-finder', text: 'Find the nested field the application actually consumes and check its shape.' },
      { slug: 'json-schema-validator', text: 'Check a second sample against the contract, including a missing or wrongly typed field.' }
    ]
  },
  'data-validation': {
    title: 'Data and Markup Validation',
    description:
      'Check whether a payload parses, conforms to its expected structure, or contains the values you plan to use. Pull a small failing sample out of the larger file when debugging.',
    workflow: [
      { slug: 'json-validator', text: 'Start with syntax when a JSON payload fails to load.' },
      { slug: 'json-schema-validator', text: 'Check required fields and types after the sample parses successfully.' },
      { slug: 'xml-validator', text: 'For XML feeds, check that tags and the root element are well formed before querying the document.' }
    ]
  },
  'spreadsheet-import': {
    title: 'Spreadsheet Data Imports',
    description:
      'Prepare CSV, TSV, or XLSX data for a spreadsheet. Check a few records against the source before relying on column names, counts, or calculated totals.',
    workflow: [
      { slug: 'json-to-csv', text: 'Create a small CSV sample and check quotes and commas in text values.' },
      { slug: 'xml-to-tsv', text: 'Choose tab-separated output when your receiving tool expects tabs or when values often contain commas.' },
      { slug: 'json-to-excel', text: 'Use a workbook when you want a file that opens with named columns in a spreadsheet.' }
    ]
  },
  'config-conversion': {
    title: 'Configuration Format Conversion',
    description:
      'Move structured settings between JSON, YAML, and XML. Compare the resulting nesting and scalar types before committing a converted configuration.',
    workflow: [
      { slug: 'json-to-yaml', text: 'Convert the source mapping and inspect the indentation of nested lists.' },
      { slug: 'yaml-to-json', text: 'Check how booleans, numbers, and quoted strings come back in JSON.' },
      { slug: 'json-flatten-unflatten', text: 'Flatten a copy when you need to inspect nested keys as rows or map them to settings names.' }
    ]
  },
  'xml-feeds': {
    title: 'XML Feed Processing',
    description: 'Format and validate XML feeds, locate records with XPath, and send repeating elements to spreadsheets or JSON-based systems.',
    workflow: [
      { slug: 'xml-validator', text: 'Check that the feed is well formed before investigating an import error.' },
      { slug: 'xpath-tester', text: 'Select a few records to verify the path and any attribute filters.' },
      { slug: 'xml-to-json', text: 'Compare single and repeated element shapes before using the result in code.' }
    ]
  },
  'web-image-prep': {
    title: 'Web Image Optimization',
    description:
      'Prepare an image for its actual placement. Choose the framing first, set dimensions for the slot, and check sharpness and file size before publishing.',
    workflow: [
      { slug: 'crop-image', text: 'Set the crop to the intended aspect ratio while keeping the subject visible.' },
      { slug: 'resize-image', text: 'Choose pixel dimensions that match the display slot and its target screen density.' },
      { slug: 'compress-image', text: 'Compare the compressed version at display size, especially if the image contains text.' }
    ]
  },
  'image-assets': {
    title: 'Reusable Image Assets',
    description:
      'Prepare icons, previews, and shareable graphics by choosing formats based on where the asset will appear and checking the result at that size.',
    workflow: [
      { slug: 'convert-image', text: 'Pick a file format appropriate for transparency, photographs, or the target application.' },
      { slug: 'favicon-generator', text: 'Create a site icon bundle and inspect the smallest version to see whether the mark is readable.' },
      { slug: 'image-to-base64', text: 'Create a data URL only when you need to embed a small image in a fixture or document.' }
    ]
  },
  'image-inspection': {
    title: 'Colors and File Metadata',
    description: 'Sample image colors and inspect photo or PDF metadata. Check which properties are present before sharing an exported copy.',
    workflow: [
      { slug: 'image-color-picker', text: 'Sample a central flat pixel and compare it with nearby colors if the image has been compressed.' },
      { slug: 'color-converter', text: 'Convert the sampled color to the notation used in the application or design token.' },
      { slug: 'image-exif-viewer', text: 'For photographs, look for exposure settings and any location data the source still contains.' }
    ]
  },
  'pdf-page-editing': {
    title: 'PDF Page Editing',
    description:
      'Assemble and fix the pages of a PDF before numbering or sharing it. A quick review of the opening page, section breaks, and final page catches ordering mistakes.',
    workflow: [
      { slug: 'merge-pdf', text: 'Arrange the source files in document order before combining them.' },
      { slug: 'organize-pdf', text: 'Move or remove individual pages from the merged copy.' },
      { slug: 'page-numbers-pdf', text: 'Add page labels after the final order is settled.' }
    ]
  },
  'pdf-review-sharing': {
    title: 'PDF Review and Sharing',
    description:
      'Prepare a PDF for delivery by checking its document properties, adding a review label or password where appropriate, and confirming the final file is readable.',
    workflow: [
      { slug: 'pdf-info', text: 'Check page count, dimensions, and protection status on a copy of the source.' },
      { slug: 'pdf-metadata-editor', text: 'Review the title and author that will be visible in document properties.' },
      { slug: 'protect-pdf', text: 'Apply an opening password when required and verify it in a viewer before sending the file.' }
    ]
  },
  'pdf-to-editable': {
    title: 'PDF Content Extraction',
    description:
      'Recover selectable text or embedded images from a PDF for editing or reuse. Choose the output based on whether you need text, a workbook, or source images.',
    workflow: [
      { slug: 'pdf-to-text', text: 'Test whether the PDF contains usable selectable text and check its reading order.' },
      { slug: 'pdf-to-word', text: 'Move the text into a document when you need to revise paragraphs or add new material.' },
      { slug: 'extract-images-from-pdf', text: 'Recover images as separate files when you only need the embedded graphics.' }
    ]
  },
  'documents-to-pdf': {
    title: 'Document to PDF Conversion',
    description:
      'Create a PDF from Word, Excel, PowerPoint, markup, or images. Start from the source format and inspect the generated pages before distribution.',
    workflow: [
      { slug: 'word-to-pdf', text: 'Convert a DOCX memo and check paragraphs and heading order.' },
      { slug: 'excel-to-pdf', text: 'For a workbook, review wide tables and values that wrap across lines.' },
      { slug: 'image-to-pdf', text: 'Choose fit and orientation for photos or scans so all required details stay visible.' }
    ]
  },
  'crawl-and-index': {
    title: 'Sitemaps and Crawl Rules',
    description:
      'Prepare a sitemap with canonical public URLs and check that robots.txt rules allow crawlers to reach the pages you want discovered.',
    workflow: [
      { slug: 'sitemap-generator', text: 'Collect a set of public URLs and review the crawl depth used to find them.' },
      { slug: 'sitemap-validator', text: 'Check the XML and compare its URLs against the canonical pages.' },
      { slug: 'robots-validator', text: 'Review the crawler groups and path rules against a few representative URLs.' }
    ]
  },
  'search-and-social-previews': {
    title: 'Search and Social Previews',
    description: 'Write concrete page titles and descriptions, then check how the published metadata renders in search-style and social previews.',
    workflow: [
      { slug: 'meta-tag-generator', text: 'Prepare the head markup with the intended title, description, and absolute image URL.' },
      { slug: 'open-graph-preview', text: 'Fetch the public page and confirm that it exposes the expected image and text.' },
      { slug: 'serp-snippet-preview', text: 'Check whether the most important words remain visible if the title or description is shortened.' }
    ]
  },
  'campaign-links': {
    title: 'Campaign URLs and QR Codes',
    description: 'Build, inspect, and test links with campaign parameters before putting them in an email, printed handout, or QR code.',
    workflow: [
      { slug: 'utm-campaign-builder', text: 'Build the URL using the naming conventions from your campaign reporting.' },
      { slug: 'url-encoder-decoder', text: 'Inspect individual query values when characters may be interpreted as separators.' },
      { slug: 'qr-code-generator', text: 'After checking the final URL, generate a QR code and scan it at the intended size.' }
    ]
  },
  'text-cleanup': {
    title: 'Text Cleanup and Comparison',
    description:
      'Clean or transform text in a controlled order. Keep a sample of the original so you can compare results before applying the transformation to a larger file.',
    workflow: [
      { slug: 'regex-tester', text: 'Check a pattern against both expected matches and examples that should be skipped.' },
      { slug: 'find-and-replace', text: 'Apply the replacement on a small sample and inspect surrounding punctuation.' },
      { slug: 'text-compare', text: 'Compare the original and transformed text before publishing or importing it.' }
    ]
  },
  'copy-editing': {
    title: 'Copy Editing and Markdown',
    description: 'Check the length, structure, and final presentation of copy before sending it to an editor, publisher, or document export.',
    workflow: [
      { slug: 'word-counter', text: 'Measure the whole draft or an individual section against the brief.' },
      { slug: 'character-counter', text: 'Check short fields with tighter limits such as headlines and labels.' },
      { slug: 'markdown-preview', text: 'Preview copy with headings, links, lists, and code before publishing.' }
    ]
  },
  'text-encoding': {
    title: 'Text Encoding and Decoding',
    description:
      'Work with byte representations, Base64, URL encoding, and simple text substitutions. Choose the representation the destination expects and test a short round trip.',
    workflow: [
      { slug: 'text-to-binary', text: 'Check how the input is represented as numeric bytes.' },
      { slug: 'base64-encoder-decoder', text: 'Encode a short fixture and decode it to verify the original text.' },
      { slug: 'url-encoder-decoder', text: 'When embedding text in a URL, convert the query value with URL component encoding.' }
    ]
  },
  'frontend-assets': {
    title: 'Frontend Assets and Markup',
    description: 'Prepare CSS, HTML, colors, and image assets for a website. Check generated output in a browser at the intended display size.',
    workflow: [
      { slug: 'color-converter', text: 'Choose a color notation that fits the style system and verify the channel values.' },
      { slug: 'css-gradient-generator', text: 'Adjust color stops and test the generated gradient behind actual content.' },
      { slug: 'html-entity-encoder-decoder', text: 'Escape markup characters in example text before placing it in an HTML source document.' }
    ]
  },
  'developer-debugging': {
    title: 'Developer Debugging Utilities',
    description:
      'Inspect timestamps, test identifiers, and convert sample values while debugging an application. Use known inputs first so the expected result is easy to verify.',
    workflow: [
      { slug: 'timestamp-converter', text: 'Check whether a numeric time is in seconds or milliseconds and verify the UTC result.' },
      { slug: 'jwt-decoder', text: 'Inspect claims on a test token and compare the expiry time with a known value.' },
      { slug: 'uuid-generator', text: 'Give each mock record a distinct identifier for repeatable fixture setup.' }
    ]
  },
  'repository-maintenance': {
    title: 'Pull Request and Dependency Review',
    description:
      'Review changes in a repository you maintain. Combine the CLI findings with the actual diff and the project’s own tests before approving a change.',
    workflow: [
      { slug: 'ai-code-reviewer', text: 'Inspect findings from a local dry review and match them to the changed lines.' },
      { slug: 'ai-code-scanner', text: 'Check the proposed dependency changes and lockfile resolution before merging an update.' },
      { slug: 'json-diff', text: 'Compare JSON fixtures or snapshots when a change affects an API response.' }
    ]
  }
} as const;

export type ToolWorkflowId = keyof typeof toolWorkflows;
