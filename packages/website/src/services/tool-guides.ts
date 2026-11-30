import type { ToolWorkflowId } from './tool-workflows';

interface ToolGuide {
  description: string;
  steps: readonly string[];
  example: string;
  related: readonly string[];
  topics: readonly ToolWorkflowId[];
}

export const toolGuides = {
  'json-formatter': {
    description: 'Pretty-print nested JSON with two spaces, four spaces, or tabs so object fields and arrays are easier to review.',
    steps: [
      'Paste a JSON object or array into Input JSON and choose an indentation style.',
      'Select Format, then copy the result into a review, fixture, or configuration file.'
    ],
    example: 'Format {"team":{"active":true}} with two spaces. The active field appears on its own indented line inside team.',
    related: ['json-validator', 'json-minifier'],
    topics: ['api-payloads']
  },
  'json-minifier': {
    description: 'Compact a JSON API payload by removing whitespace between tokens while preserving the spaces inside string values.',
    steps: [
      'Paste valid JSON in the input editor and select Minify.',
      'Check that the compact output still contains the expected keys and text, then copy it.'
    ],
    example: 'A formatted object with the value "New York" becomes {"city":"New York"} on one line, with the space inside the city name preserved.',
    related: ['json-formatter', 'json-validator'],
    topics: ['api-payloads']
  },
  'json-validator': {
    description: 'Check JSON syntax before submitting a request, importing data, or using a sample payload in a test.',
    steps: [
      'Paste the JSON and run validation. If parsing fails, inspect the location or token mentioned in the message.',
      'Fix the syntax and validate again before testing required fields against a schema.'
    ],
    example: '{"id":17,} fails because of the trailing comma. Removing that comma produces a valid JSON object.',
    related: ['json-formatter', 'json-schema-validator'],
    topics: ['data-validation', 'api-payloads']
  },
  'json-to-csv': {
    description: 'Turn an array of JSON records into comma-separated rows for spreadsheet imports and data checks.',
    steps: [
      'Paste an array of objects with field names you want to use as columns, then convert it.',
      'Inspect the header and check how values containing commas or quotes are represented before importing.'
    ],
    example: 'For [{"city":"Paris, Texas","visits":3}], the city must stay in a single CSV field despite the comma in the value.',
    related: ['csv-to-json', 'json-to-excel'],
    topics: ['spreadsheet-import', 'api-payloads']
  },
  'json-to-tsv': {
    description: 'Convert JSON records into tab-separated columns for spreadsheet pastes, terminal tools, and tab-delimited imports.',
    steps: [
      'Paste an array of objects and generate the TSV output.',
      'Check that each record occupies one line and paste a sample into the destination spreadsheet.'
    ],
    example: 'A record with name "Ada" and score 9 produces one data line with Ada and 9 separated by a tab.',
    related: ['json-to-csv', 'xml-to-tsv'],
    topics: ['spreadsheet-import']
  },
  'json-to-excel': {
    description: 'Export an array of JSON objects to an XLSX workbook with property names as columns.',
    steps: [
      'Paste representative records and run the Excel conversion.',
      'Open the downloaded workbook to confirm that the headers and cell values match the source.'
    ],
    example: 'An array of inventory records with sku and quantity fields creates an XLSX sheet with a column for each field.',
    related: ['json-to-csv', 'excel-to-pdf'],
    topics: ['spreadsheet-import', 'api-payloads']
  },
  'csv-to-json': {
    description: 'Convert a CSV with a header row to a JSON array for APIs, fixtures, or data import scripts.',
    steps: [
      'Paste the CSV with its header row and select the matching delimiter.',
      'Convert the rows and verify that the header names map to the intended JSON keys.'
    ],
    example: 'With the header city,visits, a row such as "Paris, Texas",3 keeps the city together as one field.',
    related: ['json-to-csv', 'csv-to-xml'],
    topics: ['spreadsheet-import', 'api-payloads']
  },
  'json-to-yaml': {
    description: 'Convert JSON objects and arrays into indented YAML for configuration files and readable fixtures.',
    steps: ['Paste valid JSON and convert it to YAML.', 'Check that list nesting and scalar types match the configuration your application expects.'],
    example: 'A JSON array of two environment names becomes a YAML list with one dash-prefixed entry per name.',
    related: ['yaml-to-json', 'json-validator'],
    topics: ['config-conversion']
  },
  'yaml-to-json': {
    description: 'Convert a YAML mapping or list to JSON for API payloads and tools that expect JSON configuration.',
    steps: [
      'Paste a YAML sample with consistent indentation and run the conversion.',
      'Check numbers, booleans, and quoted strings in the resulting JSON before using it.'
    ],
    example: 'The mapping enabled: true and retries: 3 should produce a boolean and a number in the JSON output.',
    related: ['json-to-yaml', 'json-validator'],
    topics: ['config-conversion', 'data-validation']
  },
  'json-to-xml': {
    description: 'Convert structured JSON into XML with a named root for XML-based tools and integrations.',
    steps: [
      'Paste a JSON object and choose a root tag that follows XML naming rules.',
      'Convert the data and check the generated element structure against the receiving system’s expected format.'
    ],
    example: 'Use inventory as the root tag for {"quantity":3} to put the quantity element inside an inventory element.',
    related: ['xml-to-json', 'xml-validator'],
    topics: ['config-conversion', 'xml-feeds']
  },
  'json-to-typescript': {
    description: 'Generate TypeScript interfaces from a sample JSON response to give API consumers a typed starting point.',
    steps: [
      'Paste a representative response and set a root interface name that describes the data.',
      'Copy the generated interfaces and review fields that can be absent, null, or different across responses.'
    ],
    example: 'A sample with {"id":42,"name":"Ada"} gives you the starting types id as number and name as string.',
    related: ['json-schema-validator', 'json-diff'],
    topics: ['api-payloads', 'developer-debugging']
  },
  'json-diff': {
    description: 'Compare two JSON payloads to identify fields that were added, removed, or changed between versions.',
    steps: [
      'Paste the baseline response into Original JSON and the new sample into Modified JSON.',
      'Compare the payloads and review each reported change against the intended contract.'
    ],
    example: 'Changing status from "draft" to "published" and adding publishedAt should surface both changes separately.',
    related: ['json-formatter', 'json-schema-validator'],
    topics: ['api-payloads', 'repository-maintenance']
  },
  'json-path-finder': {
    description: 'Find values inside a nested JSON object or array with a path that points to an exact field.',
    steps: [
      'Paste a response with nested data and start the path at the root symbol $.',
      'Add property names and zero-based indexes one level at a time to narrow the result.'
    ],
    example: 'For {"users":[{"name":"Ada"}]}, the path $.users[0].name returns "Ada".',
    related: ['json-formatter', 'xpath-tester'],
    topics: ['api-payloads']
  },
  'json-schema-validator': {
    description: 'Check sample JSON against a schema that defines the expected fields and value types for a payload.',
    steps: [
      'Paste the sample into JSON Data and the schema into JSON Schema.',
      'Run validation and use the reported field to distinguish a missing value from a value of the wrong type.'
    ],
    example: 'A schema requiring id to be an integer can catch {"id":"17"} even though that payload is syntactically valid JSON.',
    related: ['json-validator', 'json-to-typescript'],
    topics: ['data-validation', 'api-payloads']
  },
  'json-flatten-unflatten': {
    description: 'Flatten nested JSON to delimiter-separated keys or expand those keys back into a nested structure.',
    steps: [
      'Choose the conversion direction and set the separator used between key segments.',
      'Convert the object and check whether a literal key already contains the chosen separator.'
    ],
    example: 'With a dot delimiter, flattening {"server":{"port":8080}} produces a field keyed as server.port.',
    related: ['json-path-finder', 'json-to-csv'],
    topics: ['config-conversion', 'api-payloads']
  },
  'json-query-string-converter': {
    description: 'Turn query parameters into a JSON object or build a URL query string from JSON values.',
    steps: [
      'Choose the conversion direction, then paste the query string or JSON object.',
      'Check how spaces, repeated keys, and special characters appear before appending the result to a URL.'
    ],
    example: 'Converting q=blue%20shoes&page=2 gives you a decoded search value of "blue shoes" and a page parameter to inspect.',
    related: ['url-encoder-decoder', 'utm-campaign-builder'],
    topics: ['api-payloads', 'campaign-links']
  },
  'xml-formatter': {
    description: 'Indent XML for review so the nesting of elements and the boundaries of repeating records are easy to see.',
    steps: [
      'Paste the XML into the input editor and choose an indentation width.',
      'Select Format and compare the tree structure, especially if text and child elements are mixed.'
    ],
    example: 'Format <catalog><book><title>Atlas</title></book></catalog> to see the title nested inside the book record.',
    related: ['xml-validator', 'xml-minifier'],
    topics: ['xml-feeds', 'data-validation']
  },
  'xml-minifier': {
    description: 'Compact XML by removing formatting whitespace for smaller payloads and compact test fixtures.',
    steps: [
      'Paste well-formed XML and select Minify.',
      'Compare mixed-content elements before using the output, because spacing around inline tags may carry meaning.'
    ],
    example: 'A catalog with indented book elements can be represented compactly on one line for a test fixture.',
    related: ['xml-formatter', 'xml-validator'],
    topics: ['xml-feeds']
  },
  'xml-validator': {
    description: 'Check that XML is well formed before querying it, importing a feed, or debugging a converter.',
    steps: [
      'Paste the document and run validation to look for malformed tags, invalid entities, or mismatched markup.',
      'Correct the reported issue and confirm that the revised document parses successfully.'
    ],
    example: '<items><item></items> fails because item is still open. Close it before closing items.',
    related: ['xml-formatter', 'xpath-tester'],
    topics: ['xml-feeds', 'data-validation']
  },
  'xml-to-json': {
    description: 'Convert elements, attributes, and repeated records from XML into JSON for JavaScript or API tooling.',
    steps: [
      'Paste a sample of the XML and convert it to JSON.',
      'Inspect the generated shapes for both single and repeated elements before relying on them in code.'
    ],
    example: 'Convert a catalog with two book elements and check that both records remain available in the output.',
    related: ['json-to-xml', 'xpath-tester'],
    topics: ['xml-feeds', 'config-conversion']
  },
  'xml-to-yaml': {
    description: 'Convert XML into YAML to inspect its hierarchy in a readable configuration-style format.',
    steps: [
      'Paste a well-formed XML sample and run the conversion.',
      'Review the resulting mappings and lists, paying attention to attributes and repeated element names.'
    ],
    example: 'A catalog with two book entries should still contain both titles after conversion, regardless of how the list is indented.',
    related: ['yaml-to-xml', 'xml-to-json'],
    topics: ['xml-feeds', 'config-conversion']
  },
  'xml-to-csv': {
    description: 'Convert repeating XML records to comma-separated rows for spreadsheet imports and audits.',
    steps: [
      'Paste a document with several records that share the same element structure.',
      'Convert it and check the inferred rows and columns before importing the CSV.'
    ],
    example: 'A catalog with repeated book elements is a useful sample for checking that each title lands on its own row.',
    related: ['csv-to-xml', 'xml-to-excel'],
    topics: ['spreadsheet-import', 'xml-feeds']
  },
  'xml-to-tsv': {
    description: 'Extract tab-separated rows from repeating elements in an XML document.',
    steps: [
      'Paste representative XML records and run the conversion.',
      'Paste a short sample into a spreadsheet and confirm that fields land in separate columns.'
    ],
    example: 'For an XML catalog, check that a title containing a comma stays in one cell when imported with tabs as separators.',
    related: ['xml-to-csv', 'json-to-tsv'],
    topics: ['spreadsheet-import', 'xml-feeds']
  },
  'xml-to-excel': {
    description: 'Convert repeating XML records into an XLSX workbook for review, filtering, and workbook-based reporting.',
    steps: ['Paste the XML and export the workbook.', 'Open the result and check that the expected field names and record count match the XML.'],
    example: 'For three product elements, check that all three products are represented on the sheet and that identifiers remain readable.',
    related: ['xml-to-csv', 'excel-to-pdf'],
    topics: ['spreadsheet-import', 'xml-feeds']
  },
  'csv-to-xml': {
    description: 'Convert a CSV with column headings to XML with a configurable root element and repeating row element.',
    steps: [
      'Paste the CSV, choose its delimiter, and name the root and row tags.',
      'Convert the data and check that field headings work as element names for your receiving system.'
    ],
    example: 'For a two-row inventory CSV, choose inventory as the root and product as the row tag to create two product elements.',
    related: ['xml-to-csv', 'csv-to-json'],
    topics: ['spreadsheet-import', 'xml-feeds']
  },
  'yaml-to-xml': {
    description: 'Convert YAML mappings and lists to XML for applications that import element-based data.',
    steps: ['Paste an indented YAML sample and choose an XML root tag.', 'Run the conversion and validate the resulting XML before importing it.'],
    example: 'Wrap a YAML mapping with a host field in a settings root element for a simple XML configuration sample.',
    related: ['xml-to-yaml', 'yaml-to-json'],
    topics: ['config-conversion', 'xml-feeds']
  },
  'xpath-tester': {
    description: 'Test an XPath expression against XML and inspect the nodes or values selected by your query.',
    steps: [
      'Paste valid XML and start with a simple element path that you know should match.',
      'Add an attribute condition or narrower child path, then confirm that unwanted nodes are excluded.'
    ],
    example: "Use //book[@available='true']/title to check that the result contains titles only for available books.",
    related: ['xml-validator', 'json-path-finder'],
    topics: ['xml-feeds', 'data-validation']
  },
  'compress-image': {
    description: 'Reduce image file size with an adjustable quality setting and compare the compressed result with the original.',
    steps: [
      'Upload the image files and set the quality before starting compression.',
      'Compare bytes saved and inspect edges, text, and transparency at the intended display size before downloading.'
    ],
    example: 'Compress a product photo at two quality settings and choose the smaller version that keeps labels legible.',
    related: ['resize-image', 'convert-image'],
    topics: ['web-image-prep']
  },
  'resize-image': {
    description: 'Resize images to a target width or percentage and control whether the original proportions are preserved.',
    steps: [
      'Upload the files, choose Pixels or Percent, and set the dimensions or scale.',
      'Keep the aspect ratio selected for a proportional resize, then download the result and check its dimensions.'
    ],
    example: 'A 1600 × 900 screenshot resized to 800 pixels wide with the ratio kept becomes 800 × 450.',
    related: ['crop-image', 'compress-image'],
    topics: ['web-image-prep']
  },
  'crop-image': {
    description: 'Crop an image using a visual selection or exact X, Y, width, and height values.',
    steps: [
      'Upload an image and draw a rectangle over the area to retain.',
      'Fine-tune the position and size before cropping, then check the preview for clipped details.'
    ],
    example: 'For a square avatar, set the crop width and height to the same value and center the subject inside it.',
    related: ['resize-image', 'flip-image'],
    topics: ['web-image-prep']
  },
  'convert-image': {
    description: 'Convert images to JPG, PNG, WebP, or GIF and check transparency and motion in the downloaded output.',
    steps: [
      'Upload the images and choose the desired output format.',
      'Convert the batch, then open a result in its target application to check color, transparency, and frame behavior.'
    ],
    example: 'Convert an opaque product photo to WebP for web delivery, then compare its size and appearance against the source.',
    related: ['compress-image', 'image-to-base64'],
    topics: ['web-image-prep', 'image-assets']
  },
  'watermark-image': {
    description: 'Add a text watermark to images with controls for font size, opacity, color, and position.',
    steps: [
      'Upload the images and enter the label to place on them.',
      'Set the position and opacity, then check that the result stays readable over both light and dark areas.'
    ],
    example: 'Place Draft in a corner of a preview photo and lower its opacity enough to keep the subject visible.',
    related: ['resize-image', 'watermark-pdf'],
    topics: ['web-image-prep', 'image-assets']
  },
  'rotate-image': {
    description: 'Rotate or flip uploaded images in batches and inspect each result before downloading.',
    steps: [
      'Upload the images and use the rotation or flip controls. Apply the choice to the batch when appropriate.',
      'Check each preview for readable text and the orientation you expect.'
    ],
    example: 'A quarter turn changes the orientation of a 1200 × 800 photo to 800 × 1200.',
    related: ['flip-image', 'resize-image'],
    topics: ['web-image-prep']
  },
  'flip-image': {
    description: 'Mirror photos or graphics horizontally or vertically and download the previewed result.',
    steps: [
      'Upload an image and toggle the horizontal or vertical flip.',
      'Inspect faces, logos, or text in the preview before downloading the flipped version.'
    ],
    example: 'Horizontal flip moves an object at the left edge to the right edge while keeping it at the same height.',
    related: ['rotate-image', 'crop-image'],
    topics: ['web-image-prep']
  },
  'html-to-image': {
    description: 'Capture a full webpage or viewport as a PNG in Chrome DevTools, then crop or convert the screenshot as needed.',
    steps: [
      'Set the viewport to the width you want to document, and wait for the page to finish rendering.',
      'Capture the page and inspect the screenshot for clipped menus, lazy-loaded images, or other missing details.'
    ],
    example: 'For a release note, capture the relevant viewport and crop it to focus on the changed interface.',
    related: ['convert-image', 'crop-image'],
    topics: ['web-image-prep', 'frontend-assets']
  },
  'image-to-base64': {
    description: 'Encode an uploaded image as raw Base64 or a data URL, or decode Base64 into a downloadable image.',
    steps: [
      'Upload an image to encode it, or switch to decode mode and paste a data URL or raw Base64.',
      'Copy the form your consumer expects. Keep the MIME prefix when embedding an image as a data URL.'
    ],
    example: 'For a small PNG icon, use the value beginning data:image/png;base64, as the image source in a test page.',
    related: ['base64-encoder-decoder', 'convert-image'],
    topics: ['image-assets', 'text-encoding']
  },
  'image-color-picker': {
    description: 'Sample a pixel from an image and read its HEX, RGB, and HSL values or copy a dominant color from the palette.',
    steps: [
      'Upload a reference image and click the exact pixel you want to sample.',
      'Copy the desired color format and sample nearby pixels if the area is shaded or anti-aliased.'
    ],
    example: 'Pick from the center of a flat logo shape instead of its softened edge when matching a brand fill.',
    related: ['color-converter', 'css-gradient-generator'],
    topics: ['image-inspection', 'frontend-assets']
  },
  'image-exif-viewer': {
    description: 'Inspect EXIF fields stored in a photo, such as exposure details, camera information, and GPS coordinates when present.',
    steps: [
      'Upload the original camera JPEG if it is available.',
      'Check the displayed fields before sharing the image. Compare an exported copy if you want to see whether it still carries those fields.'
    ],
    example: 'A phone photo may show coordinates in the original while a messaging app’s exported copy has no GPS field.',
    related: ['image-color-picker', 'pdf-metadata-editor'],
    topics: ['image-inspection']
  },
  'favicon-generator': {
    description: 'Generate a favicon bundle from an uploaded image, including icon sizes, a web app manifest, and HTML markup.',
    steps: [
      'Upload a square source with a recognizable shape and enter the app name for the manifest.',
      'Download the bundle and check the smallest icon at actual size before adding the files to your site.'
    ],
    example: 'A bold mark on a simple background stays recognizable at 16 × 16 pixels in a browser tab.',
    related: ['resize-image', 'convert-image'],
    topics: ['image-assets', 'frontend-assets']
  },
  'merge-pdf': {
    description: 'Combine multiple PDF files into one document and control their order before merging.',
    steps: [
      'Upload at least two PDFs and drag the files into the order they should appear.',
      'Merge, then check the join between documents and verify the final page count before sharing.'
    ],
    example: 'Put a one-page cover before a three-page report to produce a four-page PDF with the cover first.',
    related: ['organize-pdf', 'page-numbers-pdf'],
    topics: ['pdf-page-editing']
  },
  'split-pdf': {
    description: 'Extract one or more page ranges from a PDF with one-based page numbers.',
    steps: [
      'Upload the PDF and enter the page ranges or individual pages you want to extract.',
      'Run the split and check the opening and closing page of each downloaded document.'
    ],
    example: 'Enter 1-3,6 to request the first three pages as one range and page six as a separate selection.',
    related: ['organize-pdf', 'merge-pdf'],
    topics: ['pdf-page-editing']
  },
  'compress-pdf': {
    description: 'Re-save a PDF into a compact file and check how much space the result saves.',
    steps: [
      'Upload the PDF and run compression.',
      'Compare the reported sizes, then open the download and confirm the text and images are readable.'
    ],
    example: 'Try a report before attaching it to an email. A PDF that has already been optimized may shrink very little.',
    related: ['pdf-info', 'extract-images-from-pdf'],
    topics: ['pdf-review-sharing']
  },
  'rotate-pdf': {
    description: 'Rotate a PDF by 90°, 180°, or 270° and download a copy with the corrected page orientation.',
    steps: [
      'Upload a PDF and select the angle that makes the text upright.',
      'Apply the rotation and check that both the first and last pages open upright in the download.'
    ],
    example: 'Rotate a bundle of sideways receipts by a quarter turn to make the entire scan readable.',
    related: ['organize-pdf', 'pdf-to-image'],
    topics: ['pdf-page-editing']
  },
  'watermark-pdf': {
    description: 'Stamp text on PDF pages with adjustable opacity, font size, placement, and rotation.',
    steps: [
      'Upload the PDF and enter the watermark text.',
      'Choose a placement and opacity, then review pages with dense text and dark backgrounds in the downloaded file.'
    ],
    example: 'Apply a light Draft watermark before circulating a report for comments and check that the report remains readable.',
    related: ['protect-pdf', 'watermark-image'],
    topics: ['pdf-review-sharing']
  },
  'page-numbers-pdf': {
    description: 'Add page numbers to a PDF with a custom format, starting number, and position.',
    steps: [
      'Upload the document and enter a number format using placeholders such as {current} and {total}.',
      'Set the starting number and placement. Open the result to check the first and last labels.'
    ],
    example: 'Use Page {current} of {total} on a report after assembling its sections into one PDF.',
    related: ['merge-pdf', 'organize-pdf'],
    topics: ['pdf-page-editing']
  },
  'protect-pdf': {
    description: 'Add an opening password to a PDF and verify the protected file before sending it.',
    steps: [
      'Upload the PDF and enter a password you can store securely.',
      'Download the protected copy and test it in a PDF viewer before sharing the file and password separately.'
    ],
    example: 'For a confidential draft, verify that the downloaded file prompts for the password when opened.',
    related: ['unlock-pdf', 'pdf-metadata-editor'],
    topics: ['pdf-review-sharing']
  },
  'unlock-pdf': {
    description: 'Save an unlocked copy of a password-protected PDF when you know its opening password.',
    steps: [
      'Upload the protected PDF and enter the password you use to open it.',
      'Download the result and check that the pages are intact and the password prompt is gone.'
    ],
    example: 'Unlock an archived copy you own before merging it with other pages, then apply protection to the finished bundle if needed.',
    related: ['protect-pdf', 'pdf-info'],
    topics: ['pdf-review-sharing']
  },
  'image-to-pdf': {
    description: 'Convert image files into a PDF and choose page orientation and image fit.',
    steps: [
      'Upload the images in the intended order, then choose the orientation and fit.',
      'Generate the PDF and review pages for clipping, legibility, and consistent ordering.'
    ],
    example: 'Put photographed receipts into one document and choose a fit that keeps each receipt fully visible.',
    related: ['merge-pdf', 'pdf-to-image'],
    topics: ['documents-to-pdf', 'pdf-page-editing']
  },
  'pdf-to-image': {
    description: 'Render PDF pages as PNG or JPEG images to use as thumbnails, previews, or visual references.',
    steps: [
      'Upload the PDF, select PNG or JPEG, and analyze the document to list its pages.',
      'Download the page you want and check line art and small text at the intended display size.'
    ],
    example: 'Render a report’s first page as a PNG to preserve both text and page graphics in a thumbnail.',
    related: ['extract-images-from-pdf', 'pdf-to-text'],
    topics: ['pdf-review-sharing', 'image-assets']
  },
  'organize-pdf': {
    description: 'Reorder or remove pages within a PDF and save the revised document.',
    steps: [
      'Upload the file and use the page controls to move or delete entries.',
      'Check the order against the original, then download and confirm that the page count is correct.'
    ],
    example: 'Move a contents page directly after the cover and remove an accidental blank scan before sending a copy.',
    related: ['merge-pdf', 'split-pdf'],
    topics: ['pdf-page-editing']
  },
  'crop-pdf': {
    description: 'Adjust the visible margins on PDF pages using separate percentages for each edge.',
    steps: [
      'Upload the PDF and set the crop amounts for top, right, bottom, and left.',
      'Choose which pages receive the crop and inspect the edges of the output for cut-off content.'
    ],
    example: 'Trim a wide scan border from the left while keeping the printed page number at the bottom visible.',
    related: ['pdf-to-image', 'rotate-pdf'],
    topics: ['pdf-page-editing']
  },
  'repair-pdf': {
    description: 'Attempt to recover a readable copy of a damaged PDF by parsing and re-saving its document structure.',
    steps: [
      'Upload a copy of the damaged file so you can keep the original for recovery.',
      'Download any recovered PDF and open several pages to see which content survived.'
    ],
    example: 'A file with damaged bookkeeping can sometimes be recovered if its page objects are still readable.',
    related: ['pdf-info', 'compress-pdf'],
    topics: ['pdf-page-editing', 'pdf-review-sharing']
  },
  'html-to-pdf': {
    description: 'Convert simple HTML content into a PDF with a document title and a selected page size.',
    steps: [
      'Paste an HTML fragment and select the desired title and page size.',
      'Generate the file and check headings, paragraph breaks, and page breaks before printing.'
    ],
    example: 'Try a short notice with a heading and a few paragraphs, then compare how it fits A4 and Letter pages.',
    related: ['markdown-to-pdf', 'html-to-image'],
    topics: ['documents-to-pdf']
  },
  'word-to-pdf': {
    description: 'Convert content from a Word document to PDF and review the resulting layout before sharing.',
    steps: [
      'Upload a DOCX document and start the conversion.',
      'Check the PDF against the original for headings, line breaks, and content that depends on Word formatting.'
    ],
    example: 'Export a text-heavy memo and check that all paragraphs appear in order in the PDF.',
    related: ['pdf-to-word', 'markdown-to-pdf'],
    topics: ['documents-to-pdf']
  },
  'pdf-to-word': {
    description: 'Extract PDF text into an editable DOCX document for revising or reusing copy.',
    steps: [
      'Upload a PDF with selectable text and convert it to Word.',
      'Open the DOCX and review text order, headings, and formatting before editing.'
    ],
    example: 'For a text report, check that the opening paragraph from each PDF page appears in the Word output before reformatting it.',
    related: ['pdf-to-text', 'word-to-pdf'],
    topics: ['pdf-to-editable']
  },
  'excel-to-pdf': {
    description: 'Turn content from an XLSX workbook into a PDF for reading, printing, or sending a worksheet snapshot.',
    steps: ['Upload the workbook and start the conversion.', 'Review the PDF for long cell values, wide tables, and page breaks.'],
    example: 'For a small inventory workbook, verify that the item names and quantities appear together and remain easy to read.',
    related: ['pdf-to-excel', 'json-to-excel'],
    topics: ['documents-to-pdf', 'spreadsheet-import']
  },
  'pdf-to-excel': {
    description: 'Extract selectable PDF text to an XLSX workbook for sorting or manual cleanup.',
    steps: [
      'Upload a PDF with a text layer and convert it to Excel.',
      'Check whether columns, totals, and row order survived extraction before calculating with the data.'
    ],
    example: 'Start with one page of a report and compare several workbook cells against the original PDF values.',
    related: ['pdf-to-text', 'excel-to-pdf'],
    topics: ['pdf-to-editable', 'spreadsheet-import']
  },
  'ppt-to-pdf': {
    description: 'Create a PDF from a PPTX presentation and check how the slide content carries over.',
    steps: [
      'Upload the PowerPoint file and run the conversion.',
      'Review the slides against the PDF when the source relies on visual layout or animations.'
    ],
    example: 'Use a text-heavy deck for sharing meeting notes and confirm that its slide titles appear in the expected order.',
    related: ['pdf-to-ppt', 'merge-pdf'],
    topics: ['documents-to-pdf']
  },
  'pdf-to-ppt': {
    description: 'Move selectable PDF text into an editable PowerPoint deck with one generated slide per source page.',
    steps: ['Upload the PDF and convert it to a PPTX file.', 'Open the deck, then review the text and recreate any graphics or layout you need.'],
    example: 'A two-page briefing yields two slides that can serve as the starting point for a presentation.',
    related: ['pdf-to-image', 'ppt-to-pdf'],
    topics: ['pdf-to-editable']
  },
  'pdf-to-markdown': {
    description: 'Extract text from a PDF into Markdown for documentation drafts and content reuse.',
    steps: [
      'Upload a PDF with selectable text and run the conversion.',
      'Preview the Markdown and check reading order, inferred headings, and tables before publishing.'
    ],
    example: 'Convert a text report, then compare its section headings with the Markdown structure in a preview.',
    related: ['pdf-to-text', 'markdown-preview'],
    topics: ['pdf-to-editable']
  },
  'markdown-to-pdf': {
    description: 'Export Markdown to a PDF with a document title and selected paper size.',
    steps: ['Paste the Markdown, enter a title, and choose the page size.', 'Download the PDF and review headings, code blocks, and page breaks.'],
    example: 'Export meeting notes with headings and bullet points, then check that a new page does not interrupt a key list.',
    related: ['markdown-preview', 'html-to-pdf'],
    topics: ['documents-to-pdf', 'copy-editing']
  },
  'pdf-to-text': {
    description: 'Extract the text layer of a PDF for searching, copying, or reviewing in a plain-text editor.',
    steps: [
      'Upload a PDF and run extraction.',
      'Review the resulting reading order before copying or downloading the text. An image-only scan needs OCR to recover its words.'
    ],
    example: 'Extract an emailed report and search the result for a specific invoice reference.',
    related: ['pdf-to-markdown', 'pdf-info'],
    topics: ['pdf-to-editable']
  },
  'pdf-metadata-editor': {
    description: 'Read and edit PDF document properties such as title, author, subject, and keywords.',
    steps: [
      'Upload the PDF to view its current properties.',
      'Update the intended fields, save a copy, and reopen that copy to verify the metadata.'
    ],
    example: 'Replace an old working title in the document properties before delivering the final report.',
    related: ['pdf-info', 'image-exif-viewer'],
    topics: ['pdf-review-sharing', 'image-inspection']
  },
  'pdf-info': {
    description: 'Inspect PDF page counts, dimensions, version, encryption status, and document metadata.',
    steps: [
      'Upload a PDF and review the basic file and page properties.',
      'Use the result to confirm document length or diagnose a page-size mismatch before editing.'
    ],
    example: 'Check the page dimensions of a scan before combining it with a set of A4 report pages.',
    related: ['pdf-metadata-editor', 'compress-pdf'],
    topics: ['pdf-review-sharing', 'pdf-page-editing']
  },
  'sign-pdf': {
    description: 'Place a drawn signature on a selected PDF page and control its placement and width.',
    steps: [
      'Upload the PDF and draw the signature you intend to add.',
      'Choose the page, corner, and width, then inspect the downloaded file for placement. Check any separate digital-signature requirement before submitting.'
    ],
    example: 'On a two-page approval form, place the drawn signature on page 2 and confirm that it fits the signature area.',
    related: ['protect-pdf', 'organize-pdf'],
    topics: ['pdf-review-sharing']
  },
  'extract-images-from-pdf': {
    description: 'Extract supported embedded raster images from a PDF into a ZIP archive for reuse or inspection.',
    steps: [
      'Upload the PDF and run image extraction.',
      'Download the archive and inspect the images. Use page rendering if you need the surrounding layout or vector graphics as well.'
    ],
    example: 'Recover a photograph embedded in a report without including the caption and surrounding paragraph in the image.',
    related: ['pdf-to-image', 'image-color-picker'],
    topics: ['pdf-to-editable', 'image-assets']
  },
  'ai-code-reviewer': {
    description: 'Use the Nayan AI CLI to review a GitHub pull request and compare the findings against the actual diff.',
    steps: [
      'Run a dry review on a pull request you can access so that you can inspect the output first.',
      'Check the highest-impact findings against the changed files and tests before deciding what to share.'
    ],
    example: 'For a pull request that changes validation, confirm that a reported edge case can be reproduced with a small local test.',
    related: ['ai-code-scanner', 'json-diff'],
    topics: ['repository-maintenance']
  },
  'ai-code-scanner': {
    description: 'Review package vulnerability findings and proposed dependency updates with the Nayan AI CLI.',
    steps: [
      'Run the scanner on a repository you maintain and review the dependency changes it proposes.',
      'Check the lockfile diff, release notes, and test results before merging any update.'
    ],
    example: 'If a patch updates a transitive dependency, confirm that the lockfile resolves the intended fixed version.',
    related: ['ai-code-reviewer', 'json-diff'],
    topics: ['repository-maintenance']
  },
  'sitemap-generator': {
    description: 'Generate an XML sitemap by crawling public pages from a starting URL with limits for depth and URL count.',
    steps: [
      'Enter a public starting URL and choose how far the crawl should follow links.',
      'Review the collected URLs, edit the downloaded XML if any URLs should be excluded, and validate it before publishing.'
    ],
    example: 'Start at your home page and check whether a linked documentation section appears within the selected crawl depth.',
    related: ['sitemap-validator', 'robots-validator'],
    topics: ['crawl-and-index']
  },
  'sitemap-validator': {
    description: 'Check sitemap XML and listed URLs from pasted content or a public sitemap URL.',
    steps: [
      'Paste the sitemap or fetch it by URL, then run validation.',
      'Review any XML or URL issues and recheck the corrected file before submitting it.'
    ],
    example: 'Check that the loc element for a page points to the absolute canonical URL you want search engines to find.',
    related: ['sitemap-generator', 'robots-validator'],
    topics: ['crawl-and-index', 'data-validation']
  },
  'robots-generator': {
    description: 'Build a robots.txt file with user-agent groups, allow and disallow rules, and sitemap URLs.',
    steps: [
      'Add a user-agent group and enter the paths it should be allowed or disallowed to crawl.',
      'Generate the text and verify it against the actual public paths before placing the file at the site root.'
    ],
    example: 'If you add Disallow: /sandbox/, first check that the same prefix does not contain a page you want crawlers to reach.',
    related: ['robots-validator', 'sitemap-generator'],
    topics: ['crawl-and-index']
  },
  'robots-validator': {
    description: 'Inspect robots.txt rules and directives from pasted content or a public URL.',
    steps: [
      'Fetch or paste the robots.txt file and begin validation.',
      'Check the intended crawler group and compare its path rules with representative public URLs.'
    ],
    example: 'Review /preview/ and /previews/ separately because small differences in a path prefix can change the crawl rules that apply.',
    related: ['robots-generator', 'sitemap-validator'],
    topics: ['crawl-and-index', 'data-validation']
  },
  'meta-tag-generator': {
    description: 'Generate page metadata and social preview tags from a title, description, canonical page URL, and image.',
    steps: [
      'Fill in the page details and use the absolute URL for the intended social image.',
      'Add the generated markup to the page head and check the published page with Open Graph Preview.'
    ],
    example: 'For a product announcement, use a short statement of what launched and a public image showing the product.',
    related: ['open-graph-preview', 'serp-snippet-preview'],
    topics: ['search-and-social-previews', 'frontend-assets']
  },
  'open-graph-preview': {
    description: 'Fetch a public page’s Open Graph and Twitter Card metadata to preview its title, description, and image.',
    steps: [
      'Enter a public page URL and load a preview from its current metadata.',
      'Check the displayed image and wording against the published page and confirm the image is accessible without signing in.'
    ],
    example: 'Preview a new article before sharing it so you can catch a generic homepage image or an outdated description.',
    related: ['meta-tag-generator', 'serp-snippet-preview'],
    topics: ['search-and-social-previews']
  },
  'url-encoder-decoder': {
    description: 'Encode or decode a URL component, such as a query value, or work with a full URI.',
    steps: [
      'Paste the text and choose whether you are processing a single component or a full URI.',
      'Check the result for encoded separators and avoid re-encoding a value you have already escaped.'
    ],
    example: 'Encoding the component blue shoes & bags keeps the ampersand inside the query value instead of starting a new parameter.',
    related: ['json-query-string-converter', 'utm-campaign-builder'],
    topics: ['campaign-links', 'text-encoding']
  },
  'keyword-density': {
    description: 'Measure word frequency and find repeated terms in a draft with an optional target keyword filter.',
    steps: [
      'Paste the draft and choose a minimum word length to reduce noise from short words.',
      'Review the target phrase in context and revise repeated wording where the repetition makes the text harder to read.'
    ],
    example: 'Compare a product page before and after editing repeated adjectives to see which terms still dominate the copy.',
    related: ['word-counter', 'serp-snippet-preview'],
    topics: ['search-and-social-previews', 'copy-editing']
  },
  'serp-snippet-preview': {
    description: 'Preview a page title, URL, and description in a search-style result while editing the wording.',
    steps: [
      'Enter the page’s current title, URL, and description to see them together.',
      'Move essential information early in the title and description, then compare a shorter draft.'
    ],
    example: 'For a recipe page, put the dish name early so it remains clear if later words are truncated.',
    related: ['meta-tag-generator', 'character-counter'],
    topics: ['search-and-social-previews']
  },
  'schema-markup-generator': {
    description: 'Build JSON-LD structured data for a supported page type and review the generated markup.',
    steps: [
      'Select the schema type that describes the visible page and complete the relevant fields.',
      'Check that the result uses the real URLs and facts from the published page before adding it to the document.'
    ],
    example: 'For an article, compare the generated headline, author, and image URL with what readers see on the page.',
    related: ['meta-tag-generator', 'json-validator'],
    topics: ['search-and-social-previews', 'frontend-assets']
  },
  'utm-campaign-builder': {
    description: 'Build a campaign URL with UTM parameters for source, medium, name, and optional content or term.',
    steps: [
      'Enter the landing-page URL and choose consistent names for source, medium, and campaign.',
      'Copy the result and open it to check that existing query values and the destination still work.'
    ],
    example: 'Use newsletter as the source and email as the medium. Add content=header when comparing placements in the same send.',
    related: ['url-encoder-decoder', 'qr-code-generator'],
    topics: ['campaign-links']
  },
  'uuid-generator': {
    description: 'Generate one or more random version 4 UUIDs for test records, fixtures, and identifiers.',
    steps: [
      'Set the number of IDs and select Generate.',
      'Copy one UUID or the whole list and keep each identifier as a string in the receiving fixture.'
    ],
    example: 'Generate three UUIDs for three mock order records so the fixture has distinct IDs for testing.',
    related: ['number-base-converter', 'hash-generator'],
    topics: ['developer-debugging']
  },
  'color-converter': {
    description: 'Convert a HEX color to RGB and HSL values for CSS, design tokens, and design review.',
    steps: [
      'Type a HEX value or choose a color with the picker.',
      'Copy the representation that fits your CSS or compare the values against a design token.'
    ],
    example: 'Enter #ffffff and confirm that the RGB channels are all 255.',
    related: ['image-color-picker', 'css-gradient-generator'],
    topics: ['frontend-assets', 'image-inspection']
  },
  'jwt-decoder': {
    description: 'Inspect the decoded header and payload of a test JSON Web Token and review timestamp claims.',
    steps: [
      'Paste a test token to view the decoded header and payload.',
      'Compare fields such as issuer, audience, and expiry with your application configuration. Verify the signature in the application that accepts the token.'
    ],
    example: 'When a test token expires unexpectedly, compare its exp field with the expected UTC time using Timestamp Converter.',
    related: ['base64-encoder-decoder', 'timestamp-converter'],
    topics: ['developer-debugging', 'api-payloads']
  },
  'timestamp-converter': {
    description: 'Convert Unix timestamps and readable date strings to inspect UTC values and debug time mismatches.',
    steps: [
      'Paste a Unix timestamp or enter a date string that includes its timezone when available.',
      'Confirm the timestamp unit and compare the UTC result with a known event.'
    ],
    example: '1700000000 seconds corresponds to 2023-11-14 22:13:20 UTC.',
    related: ['jwt-decoder', 'cron-expression-parser'],
    topics: ['developer-debugging']
  },
  'css-minifier': {
    description: 'Compact CSS for a small stylesheet, snippet, or fixture by removing formatting whitespace.',
    steps: [
      'Paste the CSS and run minification.',
      'Test the result in the browser and check content strings and calculations before replacing a stylesheet.'
    ],
    example: 'Minify a small set of component styles and confirm that a quoted content value still shows the intended text.',
    related: ['html-minifier', 'css-gradient-generator'],
    topics: ['frontend-assets']
  },
  'html-minifier': {
    description: 'Compact HTML markup and check spacing-sensitive content before using the output.',
    steps: [
      'Paste the HTML source and run minification.',
      'Render the output and check any inline text or preformatted sections where whitespace matters.'
    ],
    example: 'Compare a short document before and after minifying it to check that text around inline links still reads correctly.',
    related: ['css-minifier', 'html-entity-encoder-decoder'],
    topics: ['frontend-assets']
  },
  'qr-code-generator': {
    description: 'Generate a QR code from a URL or plain text and choose a PNG size for the intended placement.',
    steps: [
      'Enter the final URL or text and choose a suitable size.',
      'Download the PNG and scan it with a phone at the actual placement size before distributing it.'
    ],
    example: 'Create a QR code for a campaign landing page and test it on both a screen and a printed sample.',
    related: ['utm-campaign-builder', 'resize-image'],
    topics: ['campaign-links', 'image-assets']
  },
  'password-generator': {
    description: 'Generate random passwords with selectable length, character sets, and ambiguous-character exclusions.',
    steps: [
      'Set a length and select the character sets the destination accepts.',
      'Generate a fresh password for each account and save it in a password manager.'
    ],
    example: 'Exclude ambiguous characters when a temporary password needs to be transcribed from a printed handoff.',
    related: ['uuid-generator', 'hash-generator'],
    topics: ['developer-debugging', 'repository-maintenance']
  },
  'number-base-converter': {
    description: 'Convert an integer between decimal, binary, octal, and hexadecimal representations.',
    steps: [
      'Select the input base and enter a number that uses only digits valid for that base.',
      'Compare the output representations when checking an identifier, bit pattern, or byte value.'
    ],
    example: 'Decimal 255 is FF in hexadecimal, 377 in octal, and 11111111 in binary.',
    related: ['text-to-binary', 'color-converter'],
    topics: ['developer-debugging', 'text-encoding']
  },
  'html-entity-encoder-decoder': {
    description: 'Escape characters as HTML entities or decode entities to inspect the original text.',
    steps: [
      'Paste the string and choose whether to encode or decode it.',
      'Use the result in the intended markup context and preview it to see how the browser interprets it.'
    ],
    example: 'Encode A & B to get A &amp; B when storing the text in an HTML source document.',
    related: ['html-minifier', 'markdown-preview'],
    topics: ['frontend-assets', 'text-encoding']
  },
  'css-gradient-generator': {
    description: 'Build a CSS gradient by choosing colors, stop positions, and the direction or gradient mode.',
    steps: [
      'Set the gradient type and add the colors you want to blend.',
      'Adjust the stops and copy the generated CSS when the preview matches your design.'
    ],
    example: 'Move a blue-to-white gradient’s white stop farther down to keep more blue visible behind the heading.',
    related: ['color-converter', 'image-color-picker'],
    topics: ['frontend-assets']
  },
  'cron-expression-parser': {
    description: 'Read a cron expression field by field before configuring a recurring task.',
    steps: [
      'Enter the expression used by your scheduler and inspect the parsed schedule.',
      'Confirm the scheduler’s timezone and syntax rules before enabling the job.'
    ],
    example: 'The five-field expression */15 9-17 * * 1-5 describes quarter-hour intervals during hours 9 through 17 on weekdays.',
    related: ['timestamp-converter', 'regex-tester'],
    topics: ['developer-debugging']
  },
  'text-compare': {
    description: 'Compare two versions of text and review additions and deletions before publishing edits.',
    steps: ['Paste the baseline into Original Text and the revision into Modified Text.', 'Run the comparison and review edited lines in context.'],
    example: 'Remove an outdated sentence and add its replacement to check both changes in the comparison.',
    related: ['json-diff', 'find-and-replace'],
    topics: ['text-cleanup', 'copy-editing']
  },
  'character-counter': {
    description: 'Count characters with and without spaces to check copy against a field or message limit.',
    steps: [
      'Paste the exact text you intend to use, including any line breaks.',
      'Compare the count with the destination’s own rules, particularly when your text contains emoji or combining marks.'
    ],
    example: 'For Hello world, the space makes the count 11 with spaces and 10 without spaces.',
    related: ['word-counter', 'serp-snippet-preview'],
    topics: ['copy-editing']
  },
  'word-counter': {
    description: 'Count words in a draft and review its length before submitting or editing the text.',
    steps: [
      'Paste the draft you intend to measure and check the word total.',
      'Confirm tricky cases against your publisher’s counting rules, such as hyphenated terms and abbreviations.'
    ],
    example: 'Paste an introduction separately to measure how much space it takes within a longer article.',
    related: ['character-counter', 'keyword-density'],
    topics: ['copy-editing']
  },
  'case-converter': {
    description: 'Convert text among uppercase, lowercase, title case, and developer naming styles such as snake_case.',
    steps: [
      'Paste a phrase or identifier and choose the capitalization style you need.',
      'Check acronyms and punctuation in the result before copying it into code or a heading.'
    ],
    example: 'Convert orderStatus to snake_case to get order_status.',
    related: ['slug-generator', 'line-sorter'],
    topics: ['text-cleanup', 'copy-editing']
  },
  'lorem-ipsum-generator': {
    description: 'Generate placeholder text in a chosen amount to test how a layout handles realistic copy length.',
    steps: [
      'Choose the output type and count for the space you want to test.',
      'Paste the generated text into a design and test the layout at its smallest supported width.'
    ],
    example: 'Generate two paragraphs to check whether a card grows naturally when its description runs long.',
    related: ['word-counter', 'markdown-preview'],
    topics: ['copy-editing', 'frontend-assets']
  },
  'text-reverser': {
    description: 'Reverse the order of text and inspect the output before copying it into a puzzle or test fixture.',
    steps: [
      'Paste a short text sample and run the reversal.',
      'Check the output if the sample contains emoji or letters built from combining characters.'
    ],
    example: 'Reversing abc123 produces 321cba.',
    related: ['case-converter', 'text-to-binary'],
    topics: ['text-cleanup', 'text-encoding']
  },
  'slug-generator': {
    description: 'Turn a title or phrase into a lowercase, hyphen-separated slug for a URL segment.',
    steps: [
      'Enter the title or heading you want to use as the basis for the slug.',
      'Check for uniqueness and confirm the slug matches the route pattern used by your site.'
    ],
    example: 'A title such as Summer Sale 2026 becomes summer-sale-2026.',
    related: ['url-encoder-decoder', 'case-converter'],
    topics: ['text-cleanup', 'campaign-links']
  },
  'markdown-preview': {
    description: 'Preview headings, lists, links, and code as you edit Markdown in the browser.',
    steps: [
      'Paste or edit the Markdown in the input pane.',
      'Review the preview and check links and heading structure before publishing to your target platform.'
    ],
    example: 'Paste a short README with a fenced code block and verify that the code stays distinct from the surrounding prose.',
    related: ['markdown-to-pdf', 'html-entity-encoder-decoder'],
    topics: ['copy-editing', 'frontend-assets']
  },
  'base64-encoder-decoder': {
    description: 'Encode plain text as Base64 or decode a Base64 value back to text.',
    steps: [
      'Choose Encode or Decode and paste the input in the expected format.',
      'Compare the result with your test fixture and check padding or special characters if the values differ.'
    ],
    example: 'Encoding Hello produces SGVsbG8=.',
    related: ['image-to-base64', 'text-to-binary'],
    topics: ['text-encoding', 'developer-debugging']
  },
  'hash-generator': {
    description: 'Generate hashes of text to compare exact inputs or create known digests for test cases.',
    steps: [
      'Paste the exact text, including any spaces or newlines, and generate the hashes.',
      'Compare the result for the same algorithm and input encoding.'
    ],
    example: 'Hash hello and then repeat with a trailing space to see how one extra character changes the digest.',
    related: ['base64-encoder-decoder', 'uuid-generator'],
    topics: ['developer-debugging', 'text-encoding']
  },
  'regex-tester': {
    description: 'Test a JavaScript regular expression and its flags against sample text, then inspect its matches.',
    steps: [
      'Enter the pattern and flags, and include both expected matches and counterexamples in the test string.',
      'Inspect match boundaries and add a counterexample before using the pattern in a replacement or validation rule.'
    ],
    example: 'With the g flag, \\d+ finds both 42 and 17 in Order 42, item 17.',
    related: ['find-and-replace', 'xpath-tester'],
    topics: ['text-cleanup', 'data-validation']
  },
  'text-to-binary': {
    description: 'Encode text bytes in binary, hexadecimal, octal, or decimal, or decode the values back into text.',
    steps: [
      'Select Encode or Decode and choose the numeric representation.',
      'Check a short round trip to confirm that separators and the selected base match the other tool.'
    ],
    example: 'The text A encodes to 01000001 in binary or 41 in hexadecimal.',
    related: ['number-base-converter', 'base64-encoder-decoder'],
    topics: ['text-encoding', 'developer-debugging']
  },
  'find-and-replace': {
    description: 'Replace text using a literal search or regular expression and review the updated result.',
    steps: [
      'Enter the search and replacement values, then choose the matching options.',
      'Run the replacement on a short sample first and compare the result against the original.'
    ],
    example: 'Find an old product name in a paragraph and check nearby punctuation and words before applying the change to a full page.',
    related: ['regex-tester', 'text-compare'],
    topics: ['text-cleanup', 'copy-editing']
  },
  'line-sorter': {
    description: 'Sort one item per line and optionally trim whitespace, remove blanks, or deduplicate entries.',
    steps: [
      'Paste a list and choose the sorting order and cleanup options.',
      'Compare the output against the source when original line order or whitespace has meaning.'
    ],
    example: 'Sort an alphabetic list of labels and enable duplicate removal when the same label appears twice.',
    related: ['find-and-replace', 'text-compare'],
    topics: ['text-cleanup']
  },
  'rot13-caesar-cipher': {
    description: 'Shift letters with ROT13 or a chosen Caesar rotation to inspect simple substitution ciphers.',
    steps: ['Paste the text and apply ROT13 or choose a rotation amount.', 'Use Decode with the same shift to recover the input.'],
    example: 'Applying ROT13 to Hello gives Uryyb. It is useful for puzzles and spoilers.',
    related: ['base64-encoder-decoder', 'morse-code-converter'],
    topics: ['text-encoding']
  },
  'morse-code-converter': {
    description: 'Convert text into Morse symbols or decode dot-and-dash notation back to readable text.',
    steps: [
      'Choose the conversion direction and paste the text or Morse code.',
      'Check spacing between letters and words, using the separator shown by the tool.'
    ],
    example: 'Encode SOS to get ... --- ....',
    related: ['text-to-binary', 'rot13-caesar-cipher'],
    topics: ['text-encoding']
  },
  'letter-frequency-analyzer': {
    description: 'Count letter occurrences to inspect a text sample, word puzzle, or frequency distribution.',
    steps: [
      'Paste a representative sample and inspect the counts and percentages.',
      'Use equally sized samples when comparing patterns between two passages.'
    ],
    example: 'In banana, a appears three times, n appears twice, and b appears once.',
    related: ['character-counter', 'word-counter'],
    topics: ['copy-editing', 'text-encoding']
  }
} as const satisfies Record<string, ToolGuide>;

export type ToolSlug = keyof typeof toolGuides;

export function findToolGuide(path: string): ToolGuide | undefined {
  const slug = /^\/tools\/([^/]+)$/.exec(path)?.[1];
  if (slug && Object.hasOwn(toolGuides, slug)) return toolGuides[slug as ToolSlug];
}
